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
import android.graphics.Bitmap
import android.graphics.BitmapFactory
import android.graphics.Matrix
import android.util.Base64
import androidx.exifinterface.media.ExifInterface
import org.json.JSONArray
import java.io.ByteArrayOutputStream
import java.util.UUID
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
    private val cardsStore by lazy { Vault(this, "cards.bin") }
    private val mediaDir by lazy { File(filesDir, "media").apply { mkdirs() } }
    private var pendingSlot = ""
    private var cameraFile: File? = null
    private val galleryPicker = registerForActivityResult(ActivityResultContracts.PickVisualMedia()) { uri ->
        if (uri != null) importImage(uri, null)
    }
    private val takePhoto = registerForActivityResult(ActivityResultContracts.TakePicture()) { ok ->
        val f = cameraFile
        if (ok && f != null) importImage(Uri.fromFile(f), f) else f?.delete()
    }
    private val scansDir by lazy { File(filesDir, "scans").apply { mkdirs() } }
    private val scanStore by lazy { Vault(this, "cards.bin") }   // only used for its encrypt/decrypt of bytes
    private val trashStore by lazy { Vault(this, "trash.bin") }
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

    private val pickImport = registerForActivityResult(ActivityResultContracts.OpenDocument()) { uri ->
        if (uri == null) return@registerForActivityResult
        lifecycleScope.launch {
            try {
                val text = withContext(Dispatchers.IO) { contentResolver.openInputStream(uri)!!.use { it.readCapped(5_000_000) }.toString(Charsets.UTF_8) }
                emit("importFile", JSONObject().put("text", text))
            } catch (e: Exception) { toast("Could not read that file: ${e.message}") }
        }
    }

    private val notifPermission = registerForActivityResult(ActivityResultContracts.RequestPermission()) { ok ->
        emit("toast", JSONObject().put("message", if (ok) "Reminders on" else "Notifications are off, so reminders can't show"))
    }
    /** Scanned pages are kept as JPEGs in the cache while you pick a filter, then become one PDF. */
    private val workDir get() = File(cacheDir, "scanwork").apply { mkdirs() }

    private val docScan = registerForActivityResult(ActivityResultContracts.StartIntentSenderForResult()) { res ->
        if (res.resultCode != RESULT_OK) return@registerForActivityResult
        val pages = GmsDocumentScanningResult.fromActivityResultIntent(res.data)?.pages ?: return@registerForActivityResult
        lifecycleScope.launch {
            try {
                withContext(Dispatchers.IO) {
                    workDir.deleteRecursively()
                    pages.forEachIndexed { i, p ->
                        contentResolver.openInputStream(p.imageUri)!!.use { inp -> File(workDir, "page_$i.jpg").outputStream().use { inp.copyTo(it) } }
                    }
                }
                emit("scanPages", JSONObject().put("count", pages.size))
            } catch (e: Exception) { toast("Could not read the scan: ${e.message}") }
        }
    }
    /** Auto-cropped single photo for an ID card slot. */
    private val idScan = registerForActivityResult(ActivityResultContracts.StartIntentSenderForResult()) { res ->
        if (res.resultCode != RESULT_OK) return@registerForActivityResult
        val uri = GmsDocumentScanningResult.fromActivityResultIntent(res.data)?.pages?.firstOrNull()?.imageUri ?: return@registerForActivityResult
        importImage(uri, null)   // saved straight away, as before; use "Crop / filter" on the photo afterwards if needed
    }

    private fun startScanner(pageLimit: Int, launch: (IntentSenderRequest) -> Unit) {
        val o = GmsDocumentScannerOptions.Builder().setGalleryImportAllowed(true).setPageLimit(pageLimit)
            .setResultFormats(GmsDocumentScannerOptions.RESULT_FORMAT_JPEG)
            .setScannerMode(GmsDocumentScannerOptions.SCANNER_MODE_FULL).build()
        GmsDocumentScanning.getClient(o).getStartScanIntent(this)
            .addOnSuccessListener { launch(IntentSenderRequest.Builder(it).build()) }
            .addOnFailureListener { toast("Scanner unavailable: ${it.message}. It needs Google Play services.") }
    }

    private fun ocrPdf(name: String): String {
        val f = plainScan(name, "scanview") ?: error("Scan not found")
        val rec = com.google.mlkit.vision.text.TextRecognition.getClient(com.google.mlkit.vision.text.latin.TextRecognizerOptions.DEFAULT_OPTIONS)
        val sb = StringBuilder()
        try {
            android.os.ParcelFileDescriptor.open(f, android.os.ParcelFileDescriptor.MODE_READ_ONLY).use { pfd ->
                android.graphics.pdf.PdfRenderer(pfd).use { r ->
                    for (i in 0 until minOf(r.pageCount, 30)) {
                        val bmp = r.openPage(i).use { p ->
                            val w = 1600; val h = maxOf(1, Math.round(w.toFloat() * p.height / p.width))
                            android.graphics.Bitmap.createBitmap(w, h, android.graphics.Bitmap.Config.ARGB_8888).also { b ->
                                b.eraseColor(android.graphics.Color.WHITE)
                                p.render(b, null, null, android.graphics.pdf.PdfRenderer.Page.RENDER_MODE_FOR_DISPLAY)
                            }
                        }
                        val t = com.google.android.gms.tasks.Tasks.await(rec.process(com.google.mlkit.vision.common.InputImage.fromBitmap(bmp, 0))).text
                        bmp.recycle()
                        if (r.pageCount > 1) sb.append("— Page ").append(i + 1).append(" —\n")
                        sb.append(t.trim()).append("\n\n")
                    }
                }
            }
        } finally { rec.close() }
        return sb.toString().trim()
    }

    private fun dataUrl(bytes: ByteArray) = "data:image/jpeg;base64," + Base64.encodeToString(bytes, Base64.NO_WRAP)

    private fun buildPdf(count: Int): String {
        val doc = android.graphics.pdf.PdfDocument()
        val paint = android.graphics.Paint(android.graphics.Paint.FILTER_BITMAP_FLAG)
        for (i in 0 until count) {
            val f = File(workDir, "out_$i.jpg").takeIf { it.isFile } ?: File(workDir, "page_$i.jpg")
            val bmp = BitmapFactory.decodeFile(f.path) ?: continue
            val w = 595; val h = maxOf(1, Math.round(595f * bmp.height / bmp.width))   // A4 width in points
            val page = doc.startPage(android.graphics.pdf.PdfDocument.PageInfo.Builder(w, h, i + 1).create())
            page.canvas.drawBitmap(bmp, null, android.graphics.Rect(0, 0, w, h), paint)
            doc.finishPage(page); bmp.recycle()
        }
        val name = "scan-" + SimpleDateFormat("yyyyMMdd-HHmmss", Locale.US).format(Date()) + ".pdf"
        try {
            val bos = java.io.ByteArrayOutputStream(); doc.writeTo(bos)
            scanStore.saveBytes(File(scansDir, "$name.enc"), bos.toByteArray())   // scans are stored encrypted
        } finally { doc.close() }
        return name
    }

    @SuppressLint("SetJavaScriptEnabled")
    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        prefs.getString("tree", null)?.let { treeUri = Uri.parse(it); folderName = Backup.folderName(this, Uri.parse(it)) }
        UiUpdater.dropStale(this)
        Reminders.schedule(this)
        File(cacheDir, "share").deleteRecursively(); File(cacheDir, "camera").deleteRecursively(); File(cacheDir, "scanwork").deleteRecursively(); wipeTemp()
        File(cacheDir, "updates").deleteRecursively()   // the downloaded APK is no longer needed once the app starts
        AppLog.install(this); applyBars(); applySecure()   // no decrypted leftovers

        val uiDir = UiUpdater.dir(this)
        val loader = WebViewAssetLoader.Builder().addPathHandler("/ui/") { path -> serve(uiDir, path) }.build()
        web = object : WebView(this) {
            /** Keyboards must not remember names, passwords or notes typed in the vault. */
            override fun onCreateInputConnection(outAttrs: android.view.inputmethod.EditorInfo): android.view.inputmethod.InputConnection? {
                val c = super.onCreateInputConnection(outAttrs)
                outAttrs.imeOptions = outAttrs.imeOptions or android.view.inputmethod.EditorInfo.IME_FLAG_NO_PERSONALIZED_LEARNING
                return c
            }
        }.apply {
            layoutParams = ViewGroup.LayoutParams(ViewGroup.LayoutParams.MATCH_PARENT, ViewGroup.LayoutParams.MATCH_PARENT)
            settings.javaScriptEnabled = true
            settings.textZoom = prefs.getInt("text_zoom", 100)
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
        val lockSec = prefs.getInt("auto_lock_s", (Config.AUTO_LOCK_MS / 1000).toInt())
        // Coming back from a screen Tools opened itself (scanner, camera, file picker, share sheet) gets a longer grace
        // period, so taking a photo or adjusting a scan doesn't lock the app and lose that work.
        val limitMs = if (leftForOwnScreen) maxOf(lockSec * 1000L, 180_000L) else lockSec * 1000L
        leftForOwnScreen = false
        if (unlocked && lockSec > 0 && System.currentTimeMillis() - lockedAt > limitMs) {
            unlocked = false; synchronized(entries) { entries.clear() }; emit("locked", JSONObject())
        }
        if (!unlocked) authenticate()
    }

    @Volatile private var leftForOwnScreen = false
    override fun startActivityForResult(intent: Intent, requestCode: Int, options: Bundle?) { leftForOwnScreen = true; super.startActivityForResult(intent, requestCode, options) }
    override fun startIntentSenderForResult(intent: android.content.IntentSender, requestCode: Int, fillInIntent: Intent?, flagsMask: Int, flagsValues: Int, extraFlags: Int, options: Bundle?) {
        leftForOwnScreen = true; super.startIntentSenderForResult(intent, requestCode, fillInIntent, flagsMask, flagsValues, extraFlags, options)
    }

    override fun onStop() { super.onStop(); lockedAt = System.currentTimeMillis(); wipeTemp() }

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
        .put("broken", vaultBroken).put("historyKeep", prefs.getInt("history_keep", Config.HISTORY_KEEP_DEFAULT))
            .put("autoLockSec", prefs.getInt("auto_lock_s", (Config.AUTO_LOCK_MS / 1000).toInt())).put("clipSec", prefs.getInt("clip_s", (Config.CLIPBOARD_CLEAR_MS / 1000).toInt())).put("theme", prefs.getInt("theme", 0)).put("textZoom", prefs.getInt("text_zoom", 100)).put("remindHour", Reminders.hour(this@MainActivity)).put("haptics", prefs.getBoolean("haptics", true)).put("secure", prefs.getBoolean("secure", false)).put("widgetNames", prefs.getBoolean("widget_names", true)).put("accent", prefs.getInt("accent", 0))
        .put("backupPw", AutoBackup.hasPassword(this)).put("autoOn", prefs.getBoolean("auto_on", false)).put("autoDays", prefs.getInt("auto_days", 1))
        .put("lastAuto", prefs.getLong("last_auto", 0)).put("lastAutoMsg", prefs.getString("last_auto_msg", "") ?: "").put("folderName", folderName ?: JSONObject.NULL).put("lastBackup", prefs.getLong("last_backup", 0))

    private fun emit(event: String, payload: JSONObject) = runOnUiThread {
        if (::web.isInitialized)
            web.evaluateJavascript("window.onNative && onNative(${JSONObject.quote(event)}, ${JSONObject.quote(payload.toString())})", null)
    }

    /** Android's own bars follow the theme chosen in the app (0 = same as the phone, 1 = light, 2 = dark), with buttons that stay visible on them. */
    private fun applyBars() {
        val night = when (prefs.getInt("theme", 0)) {
            1 -> false
            2 -> true
            else -> resources.configuration.uiMode and android.content.res.Configuration.UI_MODE_NIGHT_MASK == android.content.res.Configuration.UI_MODE_NIGHT_YES
        }
        // Android 12+: the opening screen and system popups also follow the theme chosen in Tools (AUTO = same as the phone)
        if (Build.VERSION.SDK_INT >= 31) {
            val (mode, splash) = when (prefs.getInt("theme", 0)) {
                1 -> android.app.UiModeManager.MODE_NIGHT_NO to R.style.Theme_Tools_SplashLight
                2 -> android.app.UiModeManager.MODE_NIGHT_YES to R.style.Theme_Tools_SplashDark
                else -> android.app.UiModeManager.MODE_NIGHT_AUTO to R.style.Theme_Tools
            }
            getSystemService(android.app.UiModeManager::class.java).setApplicationNightMode(mode)
            splashScreen.setSplashScreenTheme(splash)
        }
        val c = android.graphics.Color.parseColor(if (night) "#131218" else "#F5F4F9")   // same as --bg in style.css
        window.statusBarColor = c; window.navigationBarColor = c
        window.setBackgroundDrawable(android.graphics.drawable.ColorDrawable(c))
        androidx.core.view.WindowInsetsControllerCompat(window, window.decorView).apply { isAppearanceLightStatusBars = !night; isAppearanceLightNavigationBars = !night }
    }
    override fun onConfigurationChanged(newConfig: android.content.res.Configuration) { super.onConfigurationChanged(newConfig); applyBars() }

    private fun applySecure() {
        if (prefs.getBoolean("secure", false)) window.addFlags(android.view.WindowManager.LayoutParams.FLAG_SECURE)
        else window.clearFlags(android.view.WindowManager.LayoutParams.FLAG_SECURE)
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

    private val MEDIA_ID = Regex("^[a-f0-9-]{36}$")

    /** Reads a photo, fixes its rotation, shrinks it, and returns JPEG bytes. */
    private fun processImage(uri: Uri): ByteArray {
        val max = Config.MAX_IMAGE_DIM
        val bounds = BitmapFactory.Options().apply { inJustDecodeBounds = true }
        contentResolver.openInputStream(uri)!!.use { BitmapFactory.decodeStream(it, null, bounds) }
        require(bounds.outWidth > 0) { "Not an image" }
        var s = 1
        while (bounds.outWidth / (s * 2) >= max || bounds.outHeight / (s * 2) >= max) s *= 2
        val bmp = contentResolver.openInputStream(uri)!!.use {
            BitmapFactory.decodeStream(it, null, BitmapFactory.Options().apply { inSampleSize = s })
        } ?: error("Could not read the image")
        val rotation = contentResolver.openInputStream(uri)!!.use {
            when (ExifInterface(it).getAttributeInt(ExifInterface.TAG_ORIENTATION, 1)) {
                ExifInterface.ORIENTATION_ROTATE_90 -> 90f; ExifInterface.ORIENTATION_ROTATE_180 -> 180f
                ExifInterface.ORIENTATION_ROTATE_270 -> 270f; else -> 0f
            }
        }
        val scale = minOf(1f, max.toFloat() / maxOf(bmp.width, bmp.height))
        val m = Matrix().apply { postRotate(rotation); postScale(scale, scale) }
        val out = Bitmap.createBitmap(bmp, 0, 0, bmp.width, bmp.height, m, true)
        fun jpeg(q: Int) = ByteArrayOutputStream().also { out.compress(Bitmap.CompressFormat.JPEG, q, it) }.toByteArray()
        var b = jpeg(82)
        if (b.size > Config.MAX_IMAGE_BYTES) b = jpeg(65)
        return b
    }

    private fun importImage(uri: Uri, tmp: File?) {
        val slot = pendingSlot
        lifecycleScope.launch {
            try {
                val id = withContext(Dispatchers.IO) {
                    val bytes = processImage(uri)
                    UUID.randomUUID().toString().also { cardsStore.saveBytes(File(mediaDir, "$it.enc"), bytes) }
                }
                emit("image", JSONObject().put("slot", slot).put("id", id))
            } catch (e: Exception) { toast("Could not add photo: ${e.message}") }
            finally { tmp?.delete() }
        }
    }

    private fun mediaFile(id: String): File? = if (MEDIA_ID.matches(id)) File(mediaDir, "$id.enc").takeIf { it.isFile } else null

    /** The encrypted file behind a scan name like scan-20261221-234601.pdf. */
    private fun scanFile(name: String): File? =
        if (Regex("^[A-Za-z0-9._-]+\\.pdf$").matches(name)) File(scansDir, "$name.enc").takeIf { it.isFile } else null

    /** A decrypted temporary copy (in cache), removed again when the app leaves the screen or locks. */
    private fun plainScan(name: String, dir: String): File? {
        val enc = scanFile(name) ?: return null
        val out = File(File(cacheDir, dir).apply { mkdirs() }, name)
        if (!out.isFile) out.writeBytes(scanStore.loadBytes(enc))
        return out
    }

    private fun wipeTemp() { File(cacheDir, "scanview").deleteRecursively() }

    /** Older versions saved scans as plain PDFs: encrypt those once. */
    private fun migrateScans() {
        scansDir.listFiles { f -> f.name.endsWith(".pdf") }?.forEach { f ->
            try { scanStore.saveBytes(File(scansDir, f.name + ".enc"), f.readBytes()); f.delete() } catch (e: Exception) { AppLog.add(this, "scan migrate", e.toString()) }
        }
    }

    /** An exception thrown from a JavaScript bridge method would crash the whole app. */
    private inline fun safe(block: () -> Unit) {
        try { block() } catch (e: Exception) { AppLog.add(this, "bridge", e.stackTraceToString()); toast("Something went wrong: ${e.message}") }
    }

    private fun readStore(store: Vault, what: String): String = try { store.loadText() ?: "[]" } catch (e: Exception) {
        AppLog.add(this, "storage", "$what: $e"); toast("Your $what could not be read. Restore them from a backup."); "[]"
    }

    private inner class Bridge {
        @JavascriptInterface fun cards(): String = if (!unlocked) "[]" else readStore(cardsStore, "IDs")
        @JavascriptInterface fun saveCards(json: String) = safe { if (unlocked && !vaultBroken) cardsStore.saveText(JSONArray(json).toString()) }

        /** source = "camera" or "gallery"; the result arrives as an "image" event for this slot. */
        @JavascriptInterface fun pickImage(slot: String, source: String) {
            if (!unlocked) return
            pendingSlot = slot
            runOnUiThread {
                if (source == "camera") {
                    val f = File(File(cacheDir, "camera").apply { mkdirs() }, "cap.jpg")
                    cameraFile = f
                    takePhoto.launch(FileProvider.getUriForFile(this@MainActivity, "$packageName.fileprovider", f))
                } else galleryPicker.launch(androidx.activity.result.PickVisualMediaRequest(ActivityResultContracts.PickVisualMedia.ImageOnly))
            }
        }
        @JavascriptInterface fun getImage(id: String): String {
            if (!unlocked) return ""
            val f = mediaFile(id) ?: return ""
            return try { "data:image/jpeg;base64," + Base64.encodeToString(cardsStore.loadBytes(f), Base64.NO_WRAP) } catch (e: Exception) { "" }
        }
        @JavascriptInterface fun deleteImage(id: String) { if (unlocked) mediaFile(id)?.delete() }
        @JavascriptInterface fun shareImage(id: String) {
            if (!unlocked) return
            val f = mediaFile(id) ?: return
            lifecycleScope.launch {
                try {
                    val out = withContext(Dispatchers.IO) {
                        File(File(cacheDir, "share").apply { mkdirs() }, "photo-${System.currentTimeMillis()}.jpg").also { it.writeBytes(cardsStore.loadBytes(f)) }
                    }
                    startActivity(Intent.createChooser(
                        Intent(Intent.ACTION_SEND).setType("image/jpeg")
                            .putExtra(Intent.EXTRA_STREAM, FileProvider.getUriForFile(this@MainActivity, "$packageName.fileprovider", out))
                            .addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION), "Share photo"))
                    main.postDelayed({ out.delete() }, 10 * 60_000L)   // the decrypted copy does not stay around
                } catch (e: Exception) { toast("Could not share: ${e.message}") }
            }
        }
        /** Removes photos no card refers to (left by cancelled edits). Recent files are kept, they may still be in an open form. */
        @JavascriptInterface fun cleanMedia() = safe {
            if (!unlocked || vaultBroken) return@safe
            val used = HashSet<String>()
            val arr = JSONArray(cardsStore.loadText() ?: return@safe)   // no readable ID list: never delete photos
            for (i in 0 until arr.length()) { val o = arr.getJSONObject(i); used.add(o.optString("front")); used.add(o.optString("back")) }
            mediaDir.listFiles()?.forEach { f ->
                if (f.name.removeSuffix(".enc") !in used && System.currentTimeMillis() - f.lastModified() > 10 * 60_000L) f.delete()
            }
        }

        @JavascriptInterface fun notes(): String = if (!unlocked) "[]" else readStore(notesStore, "notes")
        @JavascriptInterface fun saveNotes(json: String) = safe { if (unlocked && !vaultBroken) notesStore.saveText(JSONArray(json).toString()) }
        @JavascriptInterface fun dates(): String = if (!unlocked) "[]" else readStore(datesStore, "dates")
        @JavascriptInterface fun saveDates(json: String) = safe { if (unlocked && !vaultBroken) { datesStore.saveText(JSONArray(json).toString()); DatesWidget.refresh(this@MainActivity) } }
        @JavascriptInterface fun trash(): String = if (!unlocked) "[]" else try { trashStore.loadText() ?: "[]" } catch (e: Exception) { "[]" }
        @JavascriptInterface fun saveTrash(json: String) = safe { if (unlocked && !vaultBroken && json.length < 3_000_000) trashStore.saveText(JSONArray(json).toString()) }
        @JavascriptInterface fun logText(): String = if (!unlocked) "" else AppLog.text(this@MainActivity)
        @JavascriptInterface fun clearLog() { if (unlocked) AppLog.clear(this@MainActivity) }
        @JavascriptInterface fun shareText(title: String, text: String) {
            if (!unlocked) return
            runOnUiThread { startActivity(Intent.createChooser(Intent(Intent.ACTION_SEND).setType("text/plain").putExtra(Intent.EXTRA_TEXT, text), title)) }
        }

        @JavascriptInterface fun notificationsOn(): Boolean = Reminders.canNotify(this@MainActivity)
        @JavascriptInterface fun requestNotifications() {
            runOnUiThread {
                if (Build.VERSION.SDK_INT >= 33 && !Reminders.canNotify(this@MainActivity))
                    notifPermission.launch(android.Manifest.permission.POST_NOTIFICATIONS)
            }
        }

        @JavascriptInterface fun scanQr() {
            if (!unlocked) return
            runOnUiThread {
                GmsBarcodeScanning.getClient(this@MainActivity, GmsBarcodeScannerOptions.Builder().enableAutoZoom().build())
                    .startScan()
                    .addOnSuccessListener { emit("qr", JSONObject().put("value", it.rawValue ?: "")) }
                    .addOnFailureListener { if (it.message?.contains("cancel", true) != true) toast("Scanner unavailable: ${it.message}") }
            }
        }
        @JavascriptInterface fun scanDocument() { if (unlocked) runOnUiThread { startScanner(20) { docScan.launch(it) } } }
        /** Auto-crop scanner for one ID card side; the result arrives as an "image" event for this slot. */
        @JavascriptInterface fun scanIdPhoto(slot: String) {
            if (!unlocked) return
            pendingSlot = slot
            runOnUiThread { startScanner(1) { idScan.launch(it) } }
        }
        @JavascriptInterface fun scanPage(i: Int): String {
            if (!unlocked) return ""
            val f = File(workDir, "page_$i.jpg"); return if (f.isFile) dataUrl(f.readBytes()) else ""
        }
        @JavascriptInterface fun putPage(i: Int, url: String) = safe {
            if (!unlocked) return@safe
            File(workDir, "out_$i.jpg").writeBytes(Base64.decode(url.substringAfter("base64,"), Base64.NO_WRAP))
        }
        @JavascriptInterface fun finishPdf(count: Int) {
            if (!unlocked) return
            lifecycleScope.launch {
                try {
                    val name = withContext(Dispatchers.IO) { buildPdf(count) }
                    workDir.deleteRecursively()
                    emit("scans", JSONObject().put("message", "Saved ${name}"))
                } catch (e: Exception) { toast("Could not build the PDF: ${e.message}") }
            }
        }
        @JavascriptInterface fun discardScan() { workDir.deleteRecursively() }
        /** Replaces a stored photo with an edited (filtered/rotated) version. */
        @JavascriptInterface fun replaceImage(id: String, url: String): Boolean {
            if (!unlocked) return false
            val f = mediaFile(id) ?: return false
            return try {
                val bytes = Base64.decode(url.substringAfter("base64,"), Base64.NO_WRAP)
                val o = BitmapFactory.Options().apply { inJustDecodeBounds = true }
                BitmapFactory.decodeByteArray(bytes, 0, bytes.size, o)
                require(o.outWidth > 0 && bytes.size <= 3_000_000) { "bad image" }
                cardsStore.saveBytes(f, bytes); true
            } catch (e: Exception) { toast("Could not save the edit: ${e.message}"); false }
        }
        @JavascriptInterface fun listScans(): String {
            if (!unlocked) return "[]"
            val arr = JSONArray()
            migrateScans()
            scansDir.listFiles { f -> f.name.endsWith(".pdf.enc") }?.sortedByDescending { it.lastModified() }?.forEach {
                arr.put(JSONObject().put("name", it.name.removeSuffix(".enc")).put("size", maxOf(0L, it.length() - 28)).put("time", it.lastModified()))
            }
            return arr.toString()
        }
        @JavascriptInterface fun shareScan(name: String) {
            if (!unlocked) return
            val f = try { plainScan(name, "share") } catch (e: Exception) { toast("Could not open: ${e.message}"); null } ?: return
            main.postDelayed({ f.delete() }, 10 * 60_000L)
            runOnUiThread {
                val uri = FileProvider.getUriForFile(this@MainActivity, "$packageName.fileprovider", f)
                startActivity(Intent.createChooser(
                    Intent(Intent.ACTION_SEND).setType("application/pdf").putExtra(Intent.EXTRA_STREAM, uri)
                        .addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION), "Save or share"))
            }
        }
        /** Renders page [i] of a saved scan so it can be viewed inside the app (no PDF app needed). Returns "" if it fails. */
        @JavascriptInterface fun scanPreview(name: String, i: Int): String {
            if (!unlocked) return ""
            return try {
                val f = plainScan(name, "scanview") ?: return ""
                android.os.ParcelFileDescriptor.open(f, android.os.ParcelFileDescriptor.MODE_READ_ONLY).use { pfd ->
                    android.graphics.pdf.PdfRenderer(pfd).use { r ->
                        if (i < 0 || i >= r.pageCount) return ""
                        r.openPage(i).use { p ->
                            val w = 1100; val h = maxOf(1, Math.round(w.toFloat() * p.height / p.width))
                            val bmp = android.graphics.Bitmap.createBitmap(w, h, android.graphics.Bitmap.Config.ARGB_8888)
                            bmp.eraseColor(android.graphics.Color.WHITE)
                            p.render(bmp, null, null, android.graphics.pdf.PdfRenderer.Page.RENDER_MODE_FOR_DISPLAY)
                            val out = java.io.ByteArrayOutputStream(); bmp.compress(android.graphics.Bitmap.CompressFormat.JPEG, 85, out); bmp.recycle()
                            "data:image/jpeg;base64," + Base64.encodeToString(out.toByteArray(), Base64.NO_WRAP)
                        }
                    }
                }
            } catch (e: Exception) { "" }
        }
        /** Reads the text of a saved scan on the phone (ML Kit, no upload) and sends it back as an "ocr" event. */
        @JavascriptInterface fun ocrScan(name: String) {
            if (!unlocked) return
            lifecycleScope.launch {
                try {
                    val text = withContext(Dispatchers.IO) { ocrPdf(name) }
                    emit("ocr", JSONObject().put("name", name).put("text", text))
                } catch (e: Exception) {
                    AppLog.add(this@MainActivity, "ocr", e.toString())
                    emit("ocr", JSONObject().put("name", name).put("error", e.message ?: "Text recognition failed"))
                }
            }
        }
        @JavascriptInterface fun scanPageCount(name: String): Int {
            if (!unlocked) return 0
            return try { val f = plainScan(name, "scanview") ?: return 0; android.os.ParcelFileDescriptor.open(f, android.os.ParcelFileDescriptor.MODE_READ_ONLY).use { android.graphics.pdf.PdfRenderer(it).use { r -> r.pageCount } } } catch (e: Exception) { 0 }
        }
        /** Opens the PDF in whatever PDF app is installed. */
        @JavascriptInterface fun openScan(name: String) {
            if (!unlocked) return
            val f = try { plainScan(name, "share") } catch (e: Exception) { toast("Could not open: ${e.message}"); null } ?: return
            main.postDelayed({ f.delete() }, 10 * 60_000L)
            runOnUiThread {
                val uri = FileProvider.getUriForFile(this@MainActivity, "$packageName.fileprovider", f)
                try {
                    startActivity(Intent(Intent.ACTION_VIEW).setDataAndType(uri, "application/pdf").addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION))
                } catch (e: Exception) { toast("No PDF app found. Use the in-app viewer or Share.") }
            }
        }
        @JavascriptInterface fun deleteScan(name: String) {
            if (!unlocked) return
            scanFile(name)?.delete(); File(File(cacheDir, "scanview"), name).delete(); File(File(cacheDir, "share"), name).delete()
            try { val o = JSONObject(prefs.getString("scan_titles", "{}") ?: "{}"); if (o.has(name)) { o.remove(name); prefs.edit().putString("scan_titles", o.toString()).apply() } } catch (e: Exception) {}
        }

        @JavascriptInterface fun state(): String = stateJson().toString()
        @JavascriptInterface fun unlock() { runOnUiThread { authenticate() } }
        @JavascriptInterface fun list(): String = if (!unlocked) "[]" else synchronized(entries) { Vault.toJson(entries) }

        @JavascriptInterface fun upsert(json: String) = safe {
            if (!unlocked || vaultBroken) return@safe
            val e = Vault.fromJson("[$json]").first()
            require(JSONArray(e.history).length() <= 30) { "History too long" }
            require(e.name.length <= 200 && e.secret.length <= 500 && e.link.length <= 500 && e.username.length <= 300) { "Entry too long" }
            require(e.totp.length <= 300) { "2FA secret too long" }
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
        @JavascriptInterface fun setHistoryKeep(n: Int) { if (unlocked) prefs.edit().putInt("history_keep", n.coerceIn(0, 20)).apply() }
        @JavascriptInterface fun finishOnboarding() { if (unlocked) prefs.edit().putBoolean("onboarded", true).apply() }

        @JavascriptInterface fun copy(label: String, value: String, sensitive: Boolean) {
            if (!unlocked) return
            runOnUiThread {
                val cm = getSystemService(Context.CLIPBOARD_SERVICE) as ClipboardManager
                val clip = ClipData.newPlainText(label, value)
                if (sensitive && Build.VERSION.SDK_INT >= 33)
                    clip.description.extras = PersistableBundle().apply { putBoolean("android.content.extra.IS_SENSITIVE", true) }
                cm.setPrimaryClip(clip)
                val clipSec = prefs.getInt("clip_s", (Config.CLIPBOARD_CLEAR_MS / 1000).toInt())
                Toast.makeText(this@MainActivity, if (sensitive && clipSec > 0) "$label copied (clears in ${if (clipSec >= 60) "${clipSec / 60} min" else "$clipSec s"})" else "$label copied", Toast.LENGTH_SHORT).show()
                if (sensitive && clipSec > 0) main.postDelayed({
                    // only wipe it if it is still what we copied
                    if (cm.primaryClip?.getItemAt(0)?.text?.toString() == value) {
                        if (Build.VERSION.SDK_INT >= 28) cm.clearPrimaryClip() else cm.setPrimaryClip(ClipData.newPlainText("", ""))
                    }
                }, clipSec * 1000L)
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
            if (!unlocked) return
            val u = if ("://" in link) link else "https://$link"
            if (!u.startsWith("http://") && !u.startsWith("https://")) return
            runOnUiThread { runCatching { startActivity(Intent(Intent.ACTION_VIEW, Uri.parse(u))) } }
        }

        @JavascriptInterface fun chooseFolder() { if (unlocked) runOnUiThread { pickFolder.launch(treeUri) } }
        @JavascriptInterface fun lockNow() { runOnUiThread { if (unlocked) { wipeTemp(); unlocked = false; synchronized(entries) { entries.clear() }; emit("locked", JSONObject()) } } }
        @JavascriptInterface fun pickImportFile() { if (unlocked) runOnUiThread { pickImport.launch(arrayOf("*/*")) } }
        @JavascriptInterface fun setSetting(key: String, v: Int) {
            if (!unlocked) return
            val ok = when (key) { "auto_lock_s" -> v in setOf(0, 15, 30, 60, 300); "clip_s" -> v in setOf(0, 15, 30, 60, 120); "theme" -> v in 0..2; "accent" -> v in 0..4; "secure" -> v in 0..1; "widget_names" -> v in 0..1; "text_zoom" -> v in setOf(90, 100, 115, 130); "remind_hour" -> v in setOf(7, 8, 9, 10, 12, 18, 20); "haptics" -> v in 0..1; else -> false }
            if (!ok) return
            if (key == "secure") { prefs.edit().putBoolean("secure", v == 1).apply(); runOnUiThread { applySecure() } }
            else if (key == "widget_names") { prefs.edit().putBoolean("widget_names", v == 1).apply(); DatesWidget.refresh(this@MainActivity) }
            else if (key == "text_zoom") { prefs.edit().putInt(key, v).apply(); runOnUiThread { web.settings.textZoom = v } }
            else if (key == "haptics") prefs.edit().putBoolean("haptics", v == 1).apply()
            else if (key == "remind_hour") { prefs.edit().putInt(key, v).apply(); Reminders.schedule(this@MainActivity) }
            else { prefs.edit().putInt(key, v).apply(); if (key == "theme") runOnUiThread { applyBars() } }
        }
        /** A short, gentle vibration for taps (0 = light tick, 1 = success, 2 = warning). Needs no permission. */
        @JavascriptInterface fun haptic(kind: Int) {
            if (!unlocked || !prefs.getBoolean("haptics", true)) return
            runOnUiThread {
                val c = when (kind) {
                    1 -> if (Build.VERSION.SDK_INT >= 30) android.view.HapticFeedbackConstants.CONFIRM else android.view.HapticFeedbackConstants.KEYBOARD_TAP
                    2 -> if (Build.VERSION.SDK_INT >= 30) android.view.HapticFeedbackConstants.REJECT else android.view.HapticFeedbackConstants.LONG_PRESS
                    else -> android.view.HapticFeedbackConstants.CLOCK_TICK
                }
                web.performHapticFeedback(c)
            }
        }
        @JavascriptInterface fun scanTitles(): String = if (!unlocked) "{}" else prefs.getString("scan_titles", "{}") ?: "{}"
        @JavascriptInterface fun renameScan(name: String, title: String) = safe {
            if (!unlocked || scanFile(name) == null) return@safe
            val o = JSONObject(prefs.getString("scan_titles", "{}") ?: "{}")
            val t = title.trim().take(80)
            if (t.isEmpty()) o.remove(name) else o.put(name, t)
            prefs.edit().putString("scan_titles", o.toString()).apply()
        }
        @JavascriptInterface fun pickRestoreFile() { if (unlocked) runOnUiThread { pickFile.launch(arrayOf("*/*")) } }

        @JavascriptInterface fun backupNow(password: String) {
            lifecycleScope.launch {
                val r = JSONObject()
                try {
                    check(unlocked) { "Vault is locked, unlock and try again" }
                    check(!vaultBroken) { "Saved data could not be read, so there is nothing safe to back up" }
                    val tree = treeUri ?: error("Choose a backup folder first")
                    // An empty password means "use the saved one"; a typed one is checked and becomes the saved one.
                    val pw = if (password.isNotEmpty()) {
                        require(password.length >= Config.MIN_BACKUP_PASSWORD) { "Password must be at least ${Config.MIN_BACKUP_PASSWORD} characters" }
                        AutoBackup.setPassword(this@MainActivity, password); password
                    } else AutoBackup.savedPassword(this@MainActivity) ?: error("Set a backup password first")
                    val bytes = withContext(Dispatchers.Default) {
                        Backup.encrypt(Backup.buildPayload(this@MainActivity, synchronized(entries) { entries.toList() }), pw)
                    }
                    val savedAs = withContext(Dispatchers.IO) { Backup.writeToFolder(this@MainActivity, tree, bytes) }
                    val now = System.currentTimeMillis()
                    prefs.edit().putLong("last_backup", now).apply()
                    r.put("message", "Backup saved: $savedAs").put("lastBackup", now)
                } catch (e: Exception) { r.put("message", "Backup failed: ${e.message}") }
                emit("backup", r)
            }
        }

        /** Sets or changes the one backup password (used by manual and automatic backups). Older backups keep their own password. */
        @JavascriptInterface fun setBackupPassword(password: String) {
            val r = JSONObject()
            try {
                check(unlocked) { "Vault is locked, unlock and try again" }
                require(password.length >= Config.MIN_BACKUP_PASSWORD) { "Password must be at least ${Config.MIN_BACKUP_PASSWORD} characters" }
                AutoBackup.setPassword(this@MainActivity, password)
                r.put("ok", true).put("message", "Backup password saved")
            } catch (e: Exception) { r.put("ok", false).put("message", "Could not save the password: ${e.message}") }
            emit("backuppw", r)
        }

        /** Turns scheduled backup on/off. Turning it on makes one backup straight away, to prove it works. */
        @JavascriptInterface fun setAutoBackup(on: Boolean, days: Int, password: String) {
            if (!unlocked) return
            lifecycleScope.launch {
                val r = JSONObject()
                try {
                    if (!on) { AutoBackup.disable(this@MainActivity); r.put("ok", true).put("message", "Auto-backup turned off") }
                    else {
                        check(treeUri != null) { "Choose a backup folder first" }
                        check(!vaultBroken) { "Saved data could not be read, so there is nothing safe to back up" }
                        require(days == 1 || days == 7) { "Bad schedule" }
                        if (password.isNotEmpty()) {
                            require(password.length >= Config.MIN_BACKUP_PASSWORD) { "Password must be at least ${Config.MIN_BACKUP_PASSWORD} characters" }
                            AutoBackup.setPassword(this@MainActivity, password)
                        }
                        check(AutoBackup.hasPassword(this@MainActivity)) { "Set a backup password first" }
                        withContext(Dispatchers.IO) { AutoBackup.run(this@MainActivity) }
                        AutoBackup.enable(this@MainActivity, days)
                        r.put("ok", true).put("message", if (days == 1) "Auto-backup on: every night" else "Auto-backup on: every week")
                    }
                } catch (e: Exception) { r.put("ok", false).put("message", "Auto-backup: ${e.message}") }
                emit("autobackup", r)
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
                        val notes = root.optJSONArray("notes")?.let { mergeById(notesStore.loadTextOrNull(), it) }
                        val dates = root.optJSONArray("dates")?.let { mergeById(datesStore.loadTextOrNull(), it) }
                        val cards = root.optJSONArray("cards")?.let { mergeById(cardsStore.loadTextOrNull(), it) }
                        root.optJSONObject("media")?.let { m ->
                            m.keys().forEach { id ->
                                if (MEDIA_ID.matches(id)) cardsStore.saveBytes(File(mediaDir, "$id.enc"), Base64.decode(m.getString(id), Base64.NO_WRAP))
                            }
                        }
                        root.optJSONObject("scans")?.let { sc ->
                            sc.keys().forEach { n ->
                                if (Regex("^[A-Za-z0-9._-]+\\.pdf$").matches(n)) scanStore.saveBytes(File(scansDir, "$n.enc"), Base64.decode(sc.getString(n), Base64.NO_WRAP))
                            }
                        }
                        root.optJSONObject("scanTitles")?.let { st ->
                            val cur = JSONObject(prefs.getString("scan_titles", "{}") ?: "{}")
                            st.keys().forEach { k -> cur.put(k, st.getString(k)) }
                            prefs.edit().putString("scan_titles", cur.toString()).apply()
                        }
                        synchronized(entries) {
                            list.forEach { e ->
                                val i = entries.indexOfFirst { it.id == e.id }
                                if (i >= 0) entries[i] = e else entries.add(e)
                            }
                            vault.save(entries.toList())
                        }
                        notes?.let(notesStore::saveText); dates?.let(datesStore::saveText); cards?.let(cardsStore::saveText)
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
                } catch (e: Exception) { AppLog.add(this@MainActivity, "interface update", e.toString()); if (manual) emit("toast", JSONObject().put("message", "Update check failed: ${e.message}")) }
                try {
                    val info = Updater.check()
                    if (info != null) { pendingApk = info; emit("apk", JSONObject().put("versionName", info.versionName)) }
                    else if (manual) emit("toast", JSONObject().put("message", "App is up to date (v${BuildConfig.VERSION_NAME})"))
                } catch (e: Exception) {
                    AppLog.add(this@MainActivity, "app update check", e.toString())
                    if (manual) emit("toast", JSONObject().put("message", "Could not check for a new app version (no internet?)"))
                }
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
