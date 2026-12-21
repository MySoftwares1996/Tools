package com.mysoftwares.tools

import android.annotation.SuppressLint
import android.content.ClipData
import android.content.ClipboardManager
import android.content.Context
import android.content.Intent
import android.net.Uri
import android.os.Build
import android.os.Bundle
import android.os.PersistableBundle
import android.view.ViewGroup
import android.view.WindowManager
import android.webkit.JavascriptInterface
import android.webkit.WebResourceRequest
import android.webkit.WebResourceResponse
import android.webkit.WebSettings
import android.webkit.WebView
import android.webkit.WebViewClient
import android.widget.Toast
import androidx.activity.result.contract.ActivityResultContracts
import androidx.activity.addCallback
import androidx.biometric.BiometricManager
import androidx.biometric.BiometricManager.Authenticators.BIOMETRIC_WEAK
import androidx.biometric.BiometricManager.Authenticators.DEVICE_CREDENTIAL
import androidx.biometric.BiometricPrompt
import androidx.core.content.ContextCompat
import androidx.fragment.app.FragmentActivity
import androidx.lifecycle.lifecycleScope
import androidx.webkit.WebViewAssetLoader
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.launch
import kotlinx.coroutines.withContext
import androidx.activity.result.IntentSenderRequest
import androidx.core.content.FileProvider
import com.google.mlkit.vision.codescanner.GmsBarcodeScannerOptions
import com.google.mlkit.vision.codescanner.GmsBarcodeScanning
import com.google.mlkit.vision.documentscanner.GmsDocumentScannerOptions
import com.google.mlkit.vision.documentscanner.GmsDocumentScanning
import com.google.mlkit.vision.documentscanner.GmsDocumentScanningResult
import org.json.JSONArray
import org.json.JSONObject
import java.io.File
import java.text.SimpleDateFormat
import java.util.Date
import java.util.Locale

/**
 * Native shell: encryption, unlock, clipboard, backup and updates are Kotlin.
 * The screens are a local web page (assets/ui, or a newer downloaded copy) shown in a WebView
 * that can only talk to the app through the [Bridge] below.
 */
class MainActivity : FragmentActivity() {
    private lateinit var web: WebView
    private val vault by lazy { Vault(this) }
    private val notesStore by lazy { Vault(this, "notes.bin") }
    private val datesStore by lazy { Vault(this, "dates.bin") }
    private val scansDir by lazy { File(filesDir, "scans").apply { mkdirs() } }
    private val prefs by lazy { getSharedPreferences(Config.PREFS, MODE_PRIVATE) }

    private val entries = mutableListOf<Entry>()
    @Volatile private var unlocked = false
    @Volatile private var vaultBroken = false   // vault file could not be read: never overwrite it
    private var authenticating = false
    private val main = android.os.Handler(android.os.Looper.getMainLooper())
    private var lockedAt = 0L
    private var treeUri: Uri? = null
    private var folderName: String? = null
    private var restoreUri: Uri? = null
    private var pendingApk: UpdateInfo? = null

    private val pickFolder = registerForActivityResult(ActivityResultContracts.OpenDocumentTree()) { uri ->
        if (uri != null) {
            contentResolver.takePersistableUriPermission(
                uri, Intent.FLAG_GRANT_READ_URI_PERMISSION or Intent.FLAG_GRANT_WRITE_URI_PERMISSION)
            prefs.edit().putString("tree", uri.toString()).apply()
            treeUri = uri; folderName = Backup.folderName(this, uri)
            emit("folder", JSONObject().put("name", folderName ?: ""))
        }
    }
    private val pickFile = registerForActivityResult(ActivityResultContracts.OpenDocument()) { uri ->
        if (uri != null) { restoreUri = uri; emit("restorePicked", JSONObject()) }
    }

    private val notifPermission = registerForActivityResult(ActivityResultContracts.RequestPermission()) { ok ->
        emit("toast", JSONObject().put("message", if (ok) "Reminders on" else "Notifications are off, so reminders can't show"))
    }
    private val docScan = registerForActivityResult(ActivityResultContracts.StartIntentSenderForResult()) { res ->
        if (res.resultCode != RESULT_OK) return@registerForActivityResult
        val uri = GmsDocumentScanningResult.fromActivityResultIntent(res.data)?.pdf?.uri ?: return@registerForActivityResult
        lifecycleScope.launch {
            try {
                val name = "scan-" + SimpleDateFormat("yyyyMMdd-HHmmss", Locale.US).format(Date()) + ".pdf"
                withContext(Dispatchers.IO) {
                    contentResolver.openInputStream(uri)!!.use { i -> File(scansDir, name).outputStream().use { i.copyTo(it) } }
                }
                emit("scans", JSONObject().put("message", "Saved $name"))
            } catch (e: Exception) { toast("Could not save scan: ${e.message}") }
        }
    }

    @SuppressLint("SetJavaScriptEnabled")
    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        window.setFlags(WindowManager.LayoutParams.FLAG_SECURE, WindowManager.LayoutParams.FLAG_SECURE)
        prefs.getString("tree", null)?.let { treeUri = Uri.parse(it); folderName = Backup.folderName(this, Uri.parse(it)) }
        UiUpdater.dropStale(this)
        Reminders.schedule(this)

        val uiDir = UiUpdater.dir(this)
        val loader = WebViewAssetLoader.Builder().addPathHandler("/ui/") { path -> serve(uiDir, path) }.build()
        web = WebView(this).apply {
            layoutParams = ViewGroup.LayoutParams(ViewGroup.LayoutParams.MATCH_PARENT, ViewGroup.LayoutParams.MATCH_PARENT)
            settings.javaScriptEnabled = true
            settings.domStorageEnabled = false
            settings.allowFileAccess = false
            settings.allowContentAccess = false
            settings.cacheMode = WebSettings.LOAD_NO_CACHE
            setBackgroundColor(0)
            addJavascriptInterface(Bridge(), "Native")
            webViewClient = object : WebViewClient() {
                override fun shouldInterceptRequest(view: WebView, r: WebResourceRequest) = loader.shouldInterceptRequest(r.url)
                // The page never navigates anywhere else.
                override fun shouldOverrideUrlLoading(view: WebView, r: WebResourceRequest) = true
                // If the web view's process dies, rebuild the screen instead of crashing.
                override fun onRenderProcessGone(view: WebView, d: android.webkit.RenderProcessGoneDetail): Boolean {
                    runOnUiThread { recreate() }; return true
                }
            }
        }
        setContentView(web)
        web.loadUrl("https://appassets.androidplatform.net/ui/index.html")

        onBackPressedDispatcher.addCallback(this) {
            web.evaluateJavascript("window.Tools ? Tools.back() : false") { r ->
                if (r != "true") { isEnabled = false; onBackPressedDispatcher.onBackPressed() }
            }
        }
    }

    /** Downloaded screens win over the bundled ones, file by file. */
    private fun serve(uiDir: File, path: String): WebResourceResponse? {
        if (path.contains("..") || path.isEmpty()) return null
        val mime = when (path.substringAfterLast('.')) {
            "html" -> "text/html"; "js" -> "text/javascript"; "css" -> "text/css"
            "json" -> "application/json"; "svg" -> "image/svg+xml"; "png" -> "image/png"; else -> "application/octet-stream"
        }
        val f = File(uiDir, path)
        val stream = if (f.isFile && f.canonicalPath.startsWith(uiDir.canonicalPath)) f.inputStream()
        else try { assets.open("ui/$path") } catch (e: Exception) { return null }
        return WebResourceResponse(mime, "utf-8", stream)
    }

    override fun onStart() {
        super.onStart()
        // Re-lock if the app was in the background for more than 30 seconds.
        if (unlocked && System.currentTimeMillis() - lockedAt > Config.AUTO_LOCK_MS) {
            unlocked = false; synchronized(entries) { entries.clear() }; emit("locked", JSONObject())
        }
        if (!unlocked) authenticate()
    }

    override fun onStop() { super.onStop(); lockedAt = System.currentTimeMillis() }

    private fun authenticate() {
        if (authenticating || unlocked) return   // never stack two unlock prompts
        authenticating = true
        val auth = BIOMETRIC_WEAK or DEVICE_CREDENTIAL
        if (BiometricManager.from(this).canAuthenticate(auth) != BiometricManager.BIOMETRIC_SUCCESS) {
            authenticating = false; toast("Set a phone screen lock to protect your vault"); open(); return
        }
        BiometricPrompt(this, ContextCompat.getMainExecutor(this), object : BiometricPrompt.AuthenticationCallback() {
            override fun onAuthenticationSucceeded(result: BiometricPrompt.AuthenticationResult) { authenticating = false; open() }
            override fun onAuthenticationError(code: Int, msg: CharSequence) { authenticating = false }
        }).authenticate(
            BiometricPrompt.PromptInfo.Builder().setTitle("Unlock Tools").setAllowedAuthenticators(auth).build()
        )
    }

    private fun open() {
        authenticating = false
        try {
            synchronized(entries) { entries.clear(); entries.addAll(vault.load()) }
            vaultBroken = false
        } catch (e: Exception) {
            // Wrong/lost key or damaged file. Show an empty vault but refuse to save over the old data.
            vaultBroken = true
            toast("Your saved data could not be read. Restore from a backup. Nothing has been overwritten.")
        }
        unlocked = true
        emit("unlocked", stateJson())
    }

    private fun stateJson() = JSONObject()
        .put("unlocked", unlocked).put("versionName", BuildConfig.VERSION_NAME).put("versionCode", BuildConfig.VERSION_CODE)
        .put("uiVersion", UiUpdater.activeVersion(this)).put("onboarded", prefs.getBoolean("onboarded", false))
        .put("broken", vaultBroken).put("folderName", folderName ?: JSONObject.NULL).put("lastBackup", prefs.getLong("last_backup", 0))

    private fun emit(event: String, payload: JSONObject) = runOnUiThread {
        if (::web.isInitialized)
            web.evaluateJavascript("window.onNative && onNative(${JSONObject.quote(event)}, ${JSONObject.quote(payload.toString())})", null)
    }

    private fun toast(m: String) = runOnUiThread { Toast.makeText(this, m, Toast.LENGTH_LONG).show() }

    private fun mergeById(existing: String?, incoming: JSONArray): String {
        val out = JSONArray(existing ?: "[]")
        for (i in 0 until incoming.length()) {
            val o = incoming.getJSONObject(i)
            var at = -1
            for (j in 0 until out.length()) if (out.getJSONObject(j).optString("id") == o.optString("id")) at = j
            if (at >= 0) out.put(at, o) else out.put(o)
        }
        return out.toString()
    }

    private fun scanFile(name: String): File? =
        if (Regex("^[A-Za-z0-9._-]+\\.pdf$").matches(name)) File(scansDir, name).takeIf { it.isFile } else null

    /** An exception thrown from a JavaScript bridge method would crash the whole app. */
    private inline fun safe(block: () -> Unit) {
        try { block() } catch (e: Exception) { toast("Something went wrong: ${e.message}") }
    }

    private inner class Bridge {
        @JavascriptInterface fun notes(): String = if (!unlocked) "[]" else try { notesStore.loadText() ?: "[]" } catch (e: Exception) { "[]" }
        @JavascriptInterface fun saveNotes(json: String) = safe { if (unlocked && !vaultBroken) notesStore.saveText(JSONArray(json).toString()) }
        @JavascriptInterface fun dates(): String = if (!unlocked) "[]" else try { datesStore.loadText() ?: "[]" } catch (e: Exception) { "[]" }
        @JavascriptInterface fun saveDates(json: String) = safe { if (unlocked && !vaultBroken) datesStore.saveText(JSONArray(json).toString()) }

        @JavascriptInterface fun notificationsOn(): Boolean = Reminders.canNotify(this@MainActivity)
        @JavascriptInterface fun requestNotifications() {
            runOnUiThread {
                if (Build.VERSION.SDK_INT >= 33 && !Reminders.canNotify(this@MainActivity))
                    notifPermission.launch(android.Manifest.permission.POST_NOTIFICATIONS)
            }
        }

        @JavascriptInterface fun scanQr() {
            runOnUiThread {
                GmsBarcodeScanning.getClient(this@MainActivity, GmsBarcodeScannerOptions.Builder().enableAutoZoom().build())
                    .startScan()
                    .addOnSuccessListener { emit("qr", JSONObject().put("value", it.rawValue ?: "")) }
                    .addOnFailureListener { if (it.message?.contains("cancel", true) != true) toast("Scanner unavailable: ${it.message}") }
            }
        }
        @JavascriptInterface fun scanDocument() {
            runOnUiThread {
                val o = GmsDocumentScannerOptions.Builder().setGalleryImportAllowed(true).setPageLimit(20)
                    .setResultFormats(GmsDocumentScannerOptions.RESULT_FORMAT_PDF)
                    .setScannerMode(GmsDocumentScannerOptions.SCANNER_MODE_FULL).build()
                GmsDocumentScanning.getClient(o).getStartScanIntent(this@MainActivity)
                    .addOnSuccessListener { docScan.launch(IntentSenderRequest.Builder(it).build()) }
                    .addOnFailureListener { toast("Document scanner unavailable: ${it.message}") }
            }
        }
        @JavascriptInterface fun listScans(): String {
            val arr = JSONArray()
            scansDir.listFiles { f -> f.name.endsWith(".pdf") }?.sortedByDescending { it.lastModified() }?.forEach {
                arr.put(JSONObject().put("name", it.name).put("size", it.length()).put("time", it.lastModified()))
            }
            return arr.toString()
        }
        @JavascriptInterface fun shareScan(name: String) {
            val f = scanFile(name) ?: return
            runOnUiThread {
                val uri = FileProvider.getUriForFile(this@MainActivity, "$packageName.fileprovider", f)
                startActivity(Intent.createChooser(
                    Intent(Intent.ACTION_SEND).setType("application/pdf").putExtra(Intent.EXTRA_STREAM, uri)
                        .addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION), "Save or share"))
            }
        }
        @JavascriptInterface fun deleteScan(name: String) { scanFile(name)?.delete() }

        @JavascriptInterface fun state(): String = stateJson().toString()
        @JavascriptInterface fun unlock() { runOnUiThread { authenticate() } }
        @JavascriptInterface fun list(): String = if (!unlocked) "[]" else synchronized(entries) { Vault.toJson(entries) }

        @JavascriptInterface fun upsert(json: String) = safe {
            if (!unlocked || vaultBroken) return@safe
            val e = Vault.fromJson("[$json]").first()
            require(e.name.length <= 200 && e.secret.length <= 500 && e.link.length <= 500 && e.username.length <= 300) { "Entry too long" }
            synchronized(entries) {
                val i = entries.indexOfFirst { it.id == e.id }
                if (i >= 0) entries[i] = e else entries.add(e)
                vault.save(entries.toList())
            }
        }
        @JavascriptInterface fun remove(id: String) = safe {
            if (!unlocked || vaultBroken) return@safe
            synchronized(entries) { entries.removeAll { it.id == id }; vault.save(entries.toList()) }
        }
        @JavascriptInterface fun finishOnboarding() { prefs.edit().putBoolean("onboarded", true).apply() }

        @JavascriptInterface fun copy(label: String, value: String, sensitive: Boolean) {
            if (!unlocked) return
            runOnUiThread {
                val cm = getSystemService(Context.CLIPBOARD_SERVICE) as ClipboardManager
                val clip = ClipData.newPlainText(label, value)
                if (sensitive && Build.VERSION.SDK_INT >= 33)
                    clip.description.extras = PersistableBundle().apply { putBoolean("android.content.extra.IS_SENSITIVE", true) }
                cm.setPrimaryClip(clip)
                Toast.makeText(this@MainActivity, if (sensitive) "$label copied (clears in 1 min)" else "$label copied", Toast.LENGTH_SHORT).show()
                if (sensitive) main.postDelayed({
                    // only wipe it if it is still what we copied
                    if (cm.primaryClip?.getItemAt(0)?.text?.toString() == value) {
                        if (Build.VERSION.SDK_INT >= 28) cm.clearPrimaryClip() else cm.setPrimaryClip(ClipData.newPlainText("", ""))
                    }
                }, Config.CLIPBOARD_CLEAR_MS)
            }
        }
        /** Opens the saved portal in the in-app browser with the username and password filled in. */
        @JavascriptInterface fun openLogin(id: String) {
            if (!unlocked) return
            val e = synchronized(entries) { entries.firstOrNull { it.id == id } } ?: return
            // Logins are only ever opened over https; an http:// link is upgraded.
            val u = (if ("://" in e.link) e.link.trim() else "https://${e.link.trim()}").replaceFirst("http://", "https://")
            if (!u.startsWith("https://") || Uri.parse(u).host.isNullOrEmpty()) { toast("This portal link is not valid"); return }
            Autofill.set(u, e.username, e.secret)
            runOnUiThread { startActivity(Intent(this@MainActivity, BrowserActivity::class.java)) }
        }
        @JavascriptInterface fun openUrl(link: String) {
            val u = if ("://" in link) link else "https://$link"
            if (!u.startsWith("http://") && !u.startsWith("https://")) return
            runOnUiThread { runCatching { startActivity(Intent(Intent.ACTION_VIEW, Uri.parse(u))) } }
        }

        @JavascriptInterface fun chooseFolder() { runOnUiThread { pickFolder.launch(treeUri) } }
        @JavascriptInterface fun pickRestoreFile() { runOnUiThread { pickFile.launch(arrayOf("*/*")) } }

        @JavascriptInterface fun backupNow(password: String) {
            lifecycleScope.launch {
                val r = JSONObject()
                try {
                    check(unlocked) { "Vault is locked, unlock and try again" }
                    check(!vaultBroken) { "Saved data could not be read, so there is nothing safe to back up" }
                    val tree = treeUri ?: error("Choose a backup folder first")
                    val bytes = withContext(Dispatchers.Default) {
                        val payload = JSONObject()
                            .put("entries", JSONArray(Vault.toJson(synchronized(entries) { entries.toList() })))
                            .put("notes", JSONArray(notesStore.loadText() ?: "[]"))
                            .put("dates", JSONArray(datesStore.loadText() ?: "[]")).toString()
                        Backup.encrypt(payload, password)
                    }
                    withContext(Dispatchers.IO) { Backup.writeToFolder(this@MainActivity, tree, bytes) }
                    val now = System.currentTimeMillis()
                    prefs.edit().putLong("last_backup", now).apply()
                    r.put("message", "Backup saved to ${folderName ?: "folder"}").put("lastBackup", now)
                } catch (e: Exception) { r.put("message", "Backup failed: ${e.message}") }
                emit("backup", r)
            }
        }

        @JavascriptInterface fun restore(password: String) {
            lifecycleScope.launch {
                val r = JSONObject()
                try {
                    check(unlocked) { "Vault is locked, unlock and try again" }
                    val uri = restoreUri ?: error("No file chosen")
                    withContext(Dispatchers.IO) {
                        val text = Backup.decrypt(Backup.read(this@MainActivity, uri), password)
                        // Older backups are just a list of logins; newer ones also hold notes and dates.
                        val root = if (text.trimStart().startsWith("[")) JSONObject().put("entries", JSONArray(text)) else JSONObject(text)
                        val list = Vault.fromJson(root.optJSONArray("entries")?.toString() ?: "[]")
                        // Parse everything first, then write, so a bad file changes nothing.
                        val notes = root.optJSONArray("notes")?.let { mergeById(notesStore.loadText(), it) }
                        val dates = root.optJSONArray("dates")?.let { mergeById(datesStore.loadText(), it) }
                        synchronized(entries) {
                            list.forEach { e ->
                                val i = entries.indexOfFirst { it.id == e.id }
                                if (i >= 0) entries[i] = e else entries.add(e)
                            }
                            vault.save(entries.toList())
                        }
                        notes?.let(notesStore::saveText); dates?.let(datesStore::saveText)
                    }
                    vaultBroken = false
                    prefs.edit().putBoolean("onboarded", true).apply()
                    r.put("ok", true).put("message", "Backup restored")
                } catch (e: javax.crypto.AEADBadTagException) {
                    r.put("ok", false).put("message", "Wrong password, or the file is damaged")
                } catch (e: Exception) { r.put("ok", false).put("message", "Restore failed: ${e.message}") }
                emit("restore", r)
            }
        }

        /** Looks for a new APK and for new screens. Screens are downloaded straight away. */
        @JavascriptInterface fun checkUpdates(manual: Boolean) {
            lifecycleScope.launch {
                try {
                    val v = UiUpdater.check(this@MainActivity)
                    if (v != null) emit("ui", JSONObject().put("version", v))
                    else if (manual) emit("toast", JSONObject().put("message", "Interface is up to date"))
                } catch (e: Exception) { if (manual) emit("toast", JSONObject().put("message", "Update check failed: ${e.message}")) }
                try {
                    val info = Updater.check()
                    if (info != null) { pendingApk = info; emit("apk", JSONObject().put("versionName", info.versionName)) }
                    else if (manual) emit("toast", JSONObject().put("message", "App is up to date (v${BuildConfig.VERSION_NAME})"))
                } catch (_: Exception) { }
            }
        }
        @JavascriptInterface fun installApk() {
            val info = pendingApk ?: return
            lifecycleScope.launch {
                try {
                    toast("Downloading ${info.versionName}…")
                    if (!Updater.downloadAndInstall(this@MainActivity, info))
                        toast("Allow installs from Tools, then tap Install again")
                } catch (e: Exception) { toast("Update failed: ${e.message}") }
            }
        }
        @JavascriptInterface fun reload() { runOnUiThread { web.reload() } }
    }
}
