package com.mysoftwares.tools

import android.app.Application
import android.content.ClipData
import android.content.ClipboardManager
import android.content.Context
import android.content.Intent
import android.net.Uri
import android.os.Build
import android.os.Bundle
import android.os.PersistableBundle
import android.view.WindowManager
import android.widget.Toast
import androidx.activity.compose.setContent
import androidx.activity.result.contract.ActivityResultContracts
import androidx.activity.viewModels
import androidx.biometric.BiometricManager.Authenticators.BIOMETRIC_WEAK
import androidx.biometric.BiometricManager.Authenticators.DEVICE_CREDENTIAL
import androidx.biometric.BiometricManager
import androidx.biometric.BiometricPrompt
import androidx.compose.foundation.layout.*
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.foundation.lazy.items
import androidx.compose.foundation.text.KeyboardOptions
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.filled.*
import androidx.compose.material3.*
import androidx.compose.runtime.*
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.platform.LocalContext
import androidx.compose.ui.text.input.KeyboardType
import androidx.compose.ui.text.input.PasswordVisualTransformation
import androidx.compose.ui.text.input.VisualTransformation
import androidx.compose.ui.unit.dp
import androidx.core.content.ContextCompat
import androidx.fragment.app.FragmentActivity
import androidx.lifecycle.AndroidViewModel
import androidx.lifecycle.lifecycleScope
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.launch
import kotlinx.coroutines.withContext

class VaultViewModel(app: Application) : AndroidViewModel(app) {
    private val vault = Vault(app)
    val entries = mutableStateListOf<Entry>()
    fun load() { entries.clear(); entries.addAll(vault.load()) }
    fun upsert(e: Entry) {
        val i = entries.indexOfFirst { it.id == e.id }
        if (i >= 0) entries[i] = e else entries.add(e)
        vault.save(entries.toList())
    }
    fun delete(e: Entry) { entries.remove(e); vault.save(entries.toList()) }
    fun clear() = entries.clear()
}

class MainActivity : FragmentActivity() {
    private val vm: VaultViewModel by viewModels()
    private enum class Screen { WELCOME, VAULT, BACKUP }
    private sealed interface PwAction { object Backup : PwAction; data class Restore(val uri: Uri) : PwAction }

    private val prefs by lazy { getSharedPreferences("tools_prefs", MODE_PRIVATE) }
    private var screen by mutableStateOf(Screen.VAULT)
    private var treeUri by mutableStateOf<Uri?>(null)
    private var folderName by mutableStateOf<String?>(null)
    private var lastBackup by mutableStateOf(0L)
    private var pwAction by mutableStateOf<PwAction?>(null)
    private var unlocked by mutableStateOf(false)

    private val pickFolder = registerForActivityResult(ActivityResultContracts.OpenDocumentTree()) { uri ->
        if (uri != null) {
            contentResolver.takePersistableUriPermission(
                uri, Intent.FLAG_GRANT_READ_URI_PERMISSION or Intent.FLAG_GRANT_WRITE_URI_PERMISSION)
            prefs.edit().putString("tree", uri.toString()).apply()
            treeUri = uri; folderName = Backup.folderName(this, uri)
        }
    }
    private val pickFile = registerForActivityResult(ActivityResultContracts.OpenDocument()) { uri ->
        if (uri != null) pwAction = PwAction.Restore(uri)
    }
    private var lockedAt = 0L

    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        window.setFlags(WindowManager.LayoutParams.FLAG_SECURE, WindowManager.LayoutParams.FLAG_SECURE)
        prefs.getString("tree", null)?.let { treeUri = Uri.parse(it); folderName = Backup.folderName(this, treeUri!!) }
        lastBackup = prefs.getLong("last_backup", 0)
        setContent {
            MaterialTheme(colorScheme = if (isSystemDarkTheme()) darkColorScheme() else lightColorScheme()) {
                if (!unlocked) LockScreen(::authenticate) else when (screen) {
                    Screen.WELCOME -> WelcomeScreen(
                        onStartFresh = { finishOnboarding() },
                        onRestore = { pickFile.launch(arrayOf("*/*")) })
                    Screen.BACKUP -> BackupScreen(
                        folderName, lastBackup, vm.entries.size,
                        onChooseFolder = { pickFolder.launch(treeUri) },
                        onBackupNow = {
                            if (treeUri == null) toast("Choose a backup folder first") else pwAction = PwAction.Backup
                        },
                        onRestore = { pickFile.launch(arrayOf("*/*")) },
                        onBack = { screen = Screen.VAULT })
                    Screen.VAULT -> VaultScreen(vm, ::checkUpdate, onBackup = { screen = Screen.BACKUP })
                }
                if (unlocked) pwAction?.let { action ->
                    PasswordDialog(confirm = action is PwAction.Backup, onCancel = { pwAction = null }, onOk = { pw ->
                        pwAction = null; runBackupAction(action, pw)
                    })
                }
            }
        }
    }

    @Composable private fun isSystemDarkTheme() = androidx.compose.foundation.isSystemInDarkTheme()

    override fun onStart() {
        super.onStart()
        // Re-lock if the app was in the background for more than 30 seconds.
        if (unlocked && System.currentTimeMillis() - lockedAt > 30_000) { unlocked = false; pwAction = null; vm.clear() }
        if (!unlocked) authenticate()
    }

    override fun onStop() { super.onStop(); lockedAt = System.currentTimeMillis() }

    private fun authenticate() {
        val auth = BIOMETRIC_WEAK or DEVICE_CREDENTIAL
        if (BiometricManager.from(this).canAuthenticate(auth) != BiometricManager.BIOMETRIC_SUCCESS) {
            // No screen lock on this phone: let the user in, but tell them to set one.
            Toast.makeText(this, "Set a phone screen lock to protect your vault", Toast.LENGTH_LONG).show()
            open(); return
        }
        val prompt = BiometricPrompt(this, ContextCompat.getMainExecutor(this),
            object : BiometricPrompt.AuthenticationCallback() {
                override fun onAuthenticationSucceeded(result: BiometricPrompt.AuthenticationResult) = open()
            })
        prompt.authenticate(
            BiometricPrompt.PromptInfo.Builder().setTitle("Unlock Tools")
                .setAllowedAuthenticators(auth).build()
        )
    }

    private fun open() {
        vm.load(); unlocked = true
        if (!prefs.getBoolean("onboarded", false) && vm.entries.isEmpty()) screen = Screen.WELCOME
    }

    private fun finishOnboarding() { prefs.edit().putBoolean("onboarded", true).apply(); screen = Screen.VAULT }

    private fun runBackupAction(action: PwAction, pw: String) = lifecycleScope.launch {
        try {
            when (action) {
                is PwAction.Backup -> {
                    val bytes = withContext(Dispatchers.Default) { Backup.encrypt(vm.entries.toList(), pw) }
                    withContext(Dispatchers.IO) { Backup.writeToFolder(this@MainActivity, treeUri!!, bytes) }
                    lastBackup = System.currentTimeMillis()
                    prefs.edit().putLong("last_backup", lastBackup).apply()
                    toast("Backup saved to ${folderName ?: "folder"}")
                }
                is PwAction.Restore -> {
                    val list = withContext(Dispatchers.IO) { Backup.decrypt(Backup.read(this@MainActivity, action.uri), pw) }
                    list.forEach(vm::upsert)
                    toast("Restored ${list.size} items")
                    finishOnboarding()
                }
            }
        } catch (e: javax.crypto.AEADBadTagException) {
            toast("Wrong password, or the file is damaged")
        } catch (e: Exception) { toast("Failed: ${e.message}") }
    }

    private fun checkUpdate(manual: Boolean = true) = lifecycleScope.launch {
        try {
            val info = Updater.check()
            if (info == null) { if (manual) toast("You're on the latest version") ; return@launch }
            toast("Downloading ${info.versionName}…")
            if (!Updater.downloadAndInstall(this@MainActivity, info))
                toast("Allow installs from Tools, then tap Check for updates again")
        } catch (e: Exception) { toast("Update check failed: ${e.message}") }
    }

    private fun toast(m: String) = Toast.makeText(this, m, Toast.LENGTH_LONG).show()
}

@Composable
fun LockScreen(onUnlock: () -> Unit) = Column(
    Modifier.fillMaxSize(), Arrangement.Center, Alignment.CenterHorizontally
) {
    Icon(Icons.Default.Lock, null, Modifier.size(64.dp))
    Spacer(Modifier.height(16.dp))
    Text("Tools is locked", style = MaterialTheme.typography.titleLarge)
    Spacer(Modifier.height(16.dp))
    Button(onClick = onUnlock) { Text("Unlock") }
}

@OptIn(ExperimentalMaterial3Api::class)
@Composable
fun VaultScreen(vm: VaultViewModel, onCheckUpdate: (Boolean) -> Unit, onBackup: () -> Unit) {
    var query by remember { mutableStateOf("") }
    var filter by remember { mutableStateOf<EntryType?>(null) }
    var editing by remember { mutableStateOf<Entry?>(null) }
    var adding by remember { mutableStateOf(false) }
    var menu by remember { mutableStateOf(false) }

    LaunchedEffect(Unit) { onCheckUpdate(false) } // silent check on open

    val shown = vm.entries.filter {
        (filter == null || it.type == filter) &&
            (query.isBlank() || it.name.contains(query, true) || it.username.contains(query, true))
    }.sortedBy { it.name.lowercase() }

    Scaffold(
        topBar = {
            TopAppBar(title = { Text("Tools") }, actions = {
                IconButton({ menu = true }) { Icon(Icons.Default.MoreVert, "Menu") }
                DropdownMenu(menu, { menu = false }) {
                    DropdownMenuItem(text = { Text("Backup & restore") }, onClick = { menu = false; onBackup() })
                    DropdownMenuItem(
                        text = { Text("Check for updates (v${BuildConfig.VERSION_NAME})") },
                        onClick = { menu = false; onCheckUpdate(true) })
                }
            })
        },
        floatingActionButton = {
            FloatingActionButton({ adding = true }) { Icon(Icons.Default.Add, "Add") }
        },
    ) { pad ->
        Column(Modifier.padding(pad).padding(horizontal = 16.dp)) {
            OutlinedTextField(query, { query = it }, Modifier.fillMaxWidth(),
                placeholder = { Text("Search") }, singleLine = true,
                leadingIcon = { Icon(Icons.Default.Search, null) })
            Row(Modifier.padding(vertical = 8.dp), horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                FilterChip(filter == null, { filter = null }, { Text("All") })
                FilterChip(filter == EntryType.WEB, { filter = EntryType.WEB }, { Text("Websites") })
                FilterChip(filter == EntryType.BANK, { filter = EntryType.BANK }, { Text("Mobile banking") })
            }
            if (shown.isEmpty()) Text("Nothing saved yet. Tap + to add.", Modifier.padding(24.dp))
            LazyColumn(verticalArrangement = Arrangement.spacedBy(8.dp), contentPadding = PaddingValues(bottom = 88.dp)) {
                items(shown, key = { it.id }) { EntryCard(it, onEdit = { e -> editing = e }) }
            }
        }
    }

    if (adding || editing != null) {
        EntryDialog(editing, onDismiss = { adding = false; editing = null },
            onSave = { vm.upsert(it); adding = false; editing = null },
            onDelete = { editing?.let(vm::delete); editing = null })
    }
}

@Composable
fun EntryCard(e: Entry, onEdit: (Entry) -> Unit) {
    val ctx = LocalContext.current
    var show by remember { mutableStateOf(false) }
    Card(Modifier.fillMaxWidth()) {
        Column(Modifier.padding(16.dp)) {
            Row(verticalAlignment = Alignment.CenterVertically) {
                Icon(if (e.type == EntryType.WEB) Icons.Default.Language else Icons.Default.AccountBalance, null)
                Spacer(Modifier.width(8.dp))
                Text(e.name, style = MaterialTheme.typography.titleMedium, modifier = Modifier.weight(1f))
                IconButton({ onEdit(e) }) { Icon(Icons.Default.Edit, "Edit") }
            }
            if (e.type == EntryType.WEB) {
                if (e.link.isNotBlank()) Text(e.link, color = MaterialTheme.typography.bodyMedium.color,
                    style = MaterialTheme.typography.bodySmall)
                Row(verticalAlignment = Alignment.CenterVertically) {
                    Text(e.username, Modifier.weight(1f))
                    IconButton({ copy(ctx, "Username", e.username, false) }) { Icon(Icons.Default.ContentCopy, "Copy username") }
                }
            }
            Row(verticalAlignment = Alignment.CenterVertically) {
                Text(if (show) e.secret else "•".repeat(e.secret.length.coerceIn(4, 12)), Modifier.weight(1f))
                IconButton({ show = !show }) {
                    Icon(if (show) Icons.Default.VisibilityOff else Icons.Default.Visibility, "Show")
                }
                IconButton({ copy(ctx, if (e.type == EntryType.WEB) "Password" else "PIN", e.secret, true) }) {
                    Icon(Icons.Default.ContentCopy, "Copy secret")
                }
                if (e.type == EntryType.WEB && e.link.isNotBlank())
                    IconButton({
                        val u = if ("://" in e.link) e.link else "https://${e.link}"
                        runCatching { ctx.startActivity(Intent(Intent.ACTION_VIEW, Uri.parse(u))) }
                    }) { Icon(Icons.Default.OpenInBrowser, "Open") }
            }
        }
    }
}

private fun copy(ctx: Context, label: String, value: String, sensitive: Boolean) {
    val cm = ctx.getSystemService(Context.CLIPBOARD_SERVICE) as ClipboardManager
    val clip = ClipData.newPlainText(label, value)
    if (sensitive && Build.VERSION.SDK_INT >= 33)
        clip.description.extras = PersistableBundle().apply { putBoolean("android.content.extra.IS_SENSITIVE", true) }
    cm.setPrimaryClip(clip)
    Toast.makeText(ctx, "$label copied", Toast.LENGTH_SHORT).show()
}

@Composable
fun EntryDialog(existing: Entry?, onDismiss: () -> Unit, onSave: (Entry) -> Unit, onDelete: () -> Unit) {
    var type by remember { mutableStateOf(existing?.type ?: EntryType.WEB) }
    var name by remember { mutableStateOf(existing?.name ?: "") }
    var link by remember { mutableStateOf(existing?.link ?: "") }
    var user by remember { mutableStateOf(existing?.username ?: "") }
    var secret by remember { mutableStateOf(existing?.secret ?: "") }
    val web = type == EntryType.WEB

    AlertDialog(
        onDismissRequest = onDismiss,
        title = { Text(if (existing == null) "Add" else "Edit") },
        text = {
            Column(verticalArrangement = Arrangement.spacedBy(8.dp)) {
                Row(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                    FilterChip(web, { type = EntryType.WEB }, { Text("Website / portal") })
                    FilterChip(!web, { type = EntryType.BANK }, { Text("Mobile banking") })
                }
                OutlinedTextField(name, { name = it }, label = { Text(if (web) "Website / app name" else "Banking name") }, singleLine = true)
                if (web) {
                    OutlinedTextField(link, { link = it }, label = { Text("Portal link") }, singleLine = true)
                    OutlinedTextField(user, { user = it }, label = { Text("Username") }, singleLine = true)
                    OutlinedTextField(secret, { secret = it }, label = { Text("Password") }, singleLine = true,
                        visualTransformation = PasswordVisualTransformation())
                } else {
                    OutlinedTextField(secret, { secret = it }, label = { Text("Login PIN") }, singleLine = true,
                        keyboardOptions = KeyboardOptions(keyboardType = KeyboardType.NumberPassword),
                        visualTransformation = PasswordVisualTransformation())
                }
            }
        },
        confirmButton = {
            TextButton(enabled = name.isNotBlank() && secret.isNotBlank(), onClick = {
                onSave(Entry(existing?.id ?: java.util.UUID.randomUUID().toString(), type, name.trim(),
                    if (web) link.trim() else "", if (web) user.trim() else "", secret))
            }) { Text("Save") }
        },
        dismissButton = {
            Row {
                if (existing != null) TextButton(onDelete) { Text("Delete") }
                TextButton(onDismiss) { Text("Cancel") }
            }
        },
    )
}
