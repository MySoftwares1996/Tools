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
    private fun prefs(ctx: Context) = ctx.getSharedPreferences("tools_prefs", Context.MODE_PRIVATE)

    fun bundledVersion(ctx: Context): Int =
        JSONObject(ctx.assets.open("ui/manifest.json").bufferedReader().readText()).getInt("version")

    private fun downloadedVersion(ctx: Context): Int = if (dir(ctx).isDirectory) prefs(ctx).getInt("ui_version", 0) else 0

    /** Version of the screens that are actually in use. */
    fun activeVersion(ctx: Context): Int = maxOf(bundledVersion(ctx), downloadedVersion(ctx))

    /** After an APK update the bundled screens may be newer than a downloaded copy: drop the stale copy. */
    fun dropStale(ctx: Context) {
        if (downloadedVersion(ctx) <= bundledVersion(ctx)) dir(ctx).deleteRecursively()
    }

    private fun fetch(url: String): ByteArray {
        val c = URL("$url?t=${System.currentTimeMillis()}").openConnection() as HttpURLConnection
        c.connectTimeout = 15000; c.readTimeout = 30000; c.setRequestProperty("Cache-Control", "no-cache")
        try { return c.inputStream.use { it.readBytes() } } finally { c.disconnect() }
    }

    /** Returns the new version number if screens were downloaded, else null. */
    suspend fun check(ctx: Context): Int? = withContext(Dispatchers.IO) {
        val m = JSONObject(String(fetch(BASE + "manifest.json")))
        val v = m.getInt("version")
        if (v <= activeVersion(ctx) || m.optInt("minAppVersion", 1) > BuildConfig.VERSION_CODE) return@withContext null
        val files = m.getJSONArray("files")
        val tmp = File(ctx.filesDir, "ui_tmp").apply { deleteRecursively(); mkdirs() }
        for (i in 0 until files.length()) {
            val name = files.getString(i)
            require(SAFE_NAME.matches(name)) { "bad file name" }
            File(tmp, name).writeBytes(fetch(BASE + name))
        }
        File(tmp, "manifest.json").writeBytes(m.toString().toByteArray())
        val cur = dir(ctx)
        cur.deleteRecursively()
        if (!tmp.renameTo(cur)) error("could not install ui")
        prefs(ctx).edit().putInt("ui_version", v).apply()
        v
    }
}
