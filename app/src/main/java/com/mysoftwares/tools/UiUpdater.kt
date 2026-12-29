package com.mysoftwares.tools

import android.content.Context
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.withContext
import org.json.JSONObject
import java.io.File
import java.net.HttpURLConnection
import java.net.URL

/**
 * Over-the-air updates for the screens (HTML/CSS/JS) with NO APK build or reinstall.
 * Pushing changed files in app/src/main/assets/ui/ (and bumping "version" in manifest.json)
 * to the main branch is enough: the app downloads them and uses them instead of the bundled copy.
 * A manifest "minAppVersion" keeps new screens from loading in an app too old to support them.
 */
object UiUpdater {
    private const val BASE = "https://raw.githubusercontent.com/${BuildConfig.UPDATE_REPO}/main/app/src/main/assets/ui/"
    private val SAFE_NAME = Regex("^[A-Za-z0-9._-]+$")

    fun dir(ctx: Context) = File(ctx.filesDir, "ui_current")
    private fun prefs(ctx: Context) = ctx.getSharedPreferences(Config.PREFS, Context.MODE_PRIVATE)

    fun bundledVersion(ctx: Context): Int =
        JSONObject(ctx.assets.open("ui/manifest.json").bufferedReader().readText()).getInt("version")

    private fun downloadedVersion(ctx: Context): Int = if (dir(ctx).isDirectory) prefs(ctx).getInt("ui_version", 0) else 0

    /** Version of the screens that are actually in use. */
    fun activeVersion(ctx: Context): Int = maxOf(bundledVersion(ctx), downloadedVersion(ctx))

    /** After an APK update the bundled screens may be newer than a downloaded copy: drop the stale copy. */
    fun dropStale(ctx: Context) {
        // an emptied file (sudden power loss) would leave a blank app: go back to the screens inside the APK
        val damaged = listOf("index.html", "app.js", "style.css").any { File(dir(ctx), it).length() == 0L }
        if (damaged || downloadedVersion(ctx) <= bundledVersion(ctx)) dir(ctx).deleteRecursively()
    }

    private val running = java.util.concurrent.atomic.AtomicBoolean(false)

    private fun fetch(url: String): ByteArray {
        val c = URL("$url?t=${System.currentTimeMillis()}").openConnection() as HttpURLConnection
        c.connectTimeout = 15000; c.readTimeout = 30000; c.setRequestProperty("Cache-Control", "no-cache")
        try {
            return c.inputStream.use { it.readCapped(Config.MAX_UI_FILE_BYTES) }
        } finally { c.disconnect() }
    }

    /** Returns the new version number if screens were downloaded, else null. */
    suspend fun check(ctx: Context): Int? = withContext(Dispatchers.IO) {
        if (!running.compareAndSet(false, true)) return@withContext null   // a check is already in progress
        try { doCheck(ctx) } finally { running.set(false) }
    }

    /** The public key of the certificate this app was installed with: the only key trusted to sign screen updates. */
    private fun trustedKey(ctx: Context): java.security.PublicKey {
        val pm = ctx.packageManager
        val sig = if (android.os.Build.VERSION.SDK_INT >= 28) {
            val si = pm.getPackageInfo(ctx.packageName, android.content.pm.PackageManager.GET_SIGNING_CERTIFICATES).signingInfo
            (if (si.hasMultipleSigners()) si.apkContentsSigners else si.signingCertificateHistory).last()
        } else {
            @Suppress("DEPRECATION") pm.getPackageInfo(ctx.packageName, android.content.pm.PackageManager.GET_SIGNATURES).signatures.last()
        }
        return java.security.cert.CertificateFactory.getInstance("X.509")
            .generateCertificate(sig.toByteArray().inputStream()).publicKey
    }

    private fun doCheck(ctx: Context): Int? {
        val manifestBytes = fetch(BASE + "manifest.json")
        val m = JSONObject(String(manifestBytes))
        val v = m.getInt("version")
        if (v <= activeVersion(ctx) || m.optInt("minAppVersion", 1) > BuildConfig.VERSION_CODE) return null

        // 1. the list of file hashes must carry a valid signature from our own signing key
        val sumBytes = try { fetch(BASE + "ui.sum") } catch (e: java.io.FileNotFoundException) { throw SecurityException("This interface update is not signed yet. Try again in a few minutes.") }
        val sigBytes = try { fetch(BASE + "ui.sig") } catch (e: java.io.FileNotFoundException) { throw SecurityException("This interface update is not signed yet. Try again in a few minutes.") }
        if (!UiVerify.verifySignature(sumBytes, sigBytes, trustedKey(ctx))) throw SecurityException("Interface update rejected: bad signature")
        val sums = UiVerify.parseSum(String(sumBytes)) ?: throw SecurityException("Interface update rejected: bad file list")
        // 2. the manifest we read, and every file it lists, must match the signed hashes exactly
        if (!UiVerify.fileMatches("manifest.json", manifestBytes, sums)) throw SecurityException("This interface update is not signed yet. Try again in a few minutes.")

        val files = m.getJSONArray("files")
        val tmp = File(ctx.filesDir, "ui_tmp").apply { deleteRecursively(); mkdirs() }
        for (i in 0 until files.length()) {
            val name = files.getString(i)
            require(SAFE_NAME.matches(name) && name.substringAfterLast('.') in Config.UI_FILE_TYPES) { "bad file name" }
            val bytes = fetch(BASE + name)
            if (!UiVerify.fileMatches(name, bytes, sums)) { tmp.deleteRecursively(); throw SecurityException("Interface update rejected: $name does not match its signature") }
            SafeFile.writeSynced(File(tmp, name), bytes)
        }
        require(File(tmp, "index.html").isFile && File(tmp, "app.js").isFile) { "incomplete ui update" }
        SafeFile.writeSynced(File(tmp, "manifest.json"), manifestBytes)
        val cur = dir(ctx)
        cur.deleteRecursively()
        if (!tmp.renameTo(cur)) error("could not install ui")
        prefs(ctx).edit().putInt("ui_version", v).apply()
        return v
    }
}
