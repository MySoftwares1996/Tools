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
import androidx.compose.animation.Crossfade
import androidx.compose.animation.core.tween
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
            SoftTheme {
                if (!unlocked) LockScreen(::authenticate) else Crossfade(screen, animationSpec = tween(350), label = "screen") { current -> when (current) {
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
                } }
                if (unlocked) pwAction?.let { action ->
                    PasswordDialog(confirm = action is PwAction.Backup, onCancel = { pwAction = null }, onOk = { pw ->
                        pwAction = null; runBackupAction(action, pw)
                    })
                }
            }
        }
    }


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

