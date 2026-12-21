package com.mysoftwares.tools

import android.content.Context
import android.content.Intent
import android.net.Uri
import android.provider.Settings
import androidx.core.content.FileProvider
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.withContext
import org.json.JSONObject
import java.io.File
import java.net.HttpURLConnection
import java.net.URL

data class UpdateInfo(val versionCode: Int, val versionName: String, val apkUrl: String)

/**
 * Over-the-air updates for a native app: the CI publishes a signed APK as a GitHub Release
 * tagged "build-<versionCode>". The app checks the latest release, downloads the APK and
 * hands it to Android's installer (same signing key => installs over the current version).
 */
object Updater {
    private fun get(url: String): HttpURLConnection =
        (URL(url).openConnection() as HttpURLConnection).apply {
            connectTimeout = 15000; readTimeout = 30000
            setRequestProperty("Accept", "application/vnd.github+json")
        }

    suspend fun check(): UpdateInfo? = withContext(Dispatchers.IO) {
        val c = get("https://api.github.com/repos/${BuildConfig.UPDATE_REPO}/releases/latest")
        try {
            val json = JSONObject(c.inputStream.bufferedReader().readText())
            val code = json.getString("tag_name").removePrefix("build-").toIntOrNull() ?: return@withContext null
            if (code <= BuildConfig.VERSION_CODE) return@withContext null
            val assets = json.getJSONArray("assets")
            for (i in 0 until assets.length()) {
                val a = assets.getJSONObject(i)
                if (a.getString("name").endsWith(".apk"))
                    return@withContext UpdateInfo(code, json.optString("name", "build $code"), a.getString("browser_download_url"))
            }
            null
        } finally { c.disconnect() }
    }

    /** Returns false if the user must first allow "install unknown apps" for Tools. */
    suspend fun downloadAndInstall(context: Context, info: UpdateInfo): Boolean {
        val host = Uri.parse(info.apkUrl).host ?: ""
        require(info.apkUrl.startsWith("https://") && (host == "github.com" || host.endsWith(".githubusercontent.com"))) { "Untrusted update URL" }
        if (!context.packageManager.canRequestPackageInstalls()) {
            context.startActivity(
                Intent(Settings.ACTION_MANAGE_UNKNOWN_APP_SOURCES, Uri.parse("package:${context.packageName}"))
                    .addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)
            )
            return false
        }
        val apk = withContext(Dispatchers.IO) {
            val dir = File(context.cacheDir, "updates").apply { mkdirs() }
            val out = File(dir, "tools-update.apk")
            val c = get(info.apkUrl)
            try { c.inputStream.use { i -> out.outputStream().use { i.copyTo(it) } } } finally { c.disconnect() }
            out
        }
        val uri = FileProvider.getUriForFile(context, "${context.packageName}.fileprovider", apk)
        context.startActivity(
            Intent(Intent.ACTION_VIEW)
                .setDataAndType(uri, "application/vnd.android.package-archive")
                .addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION or Intent.FLAG_ACTIVITY_NEW_TASK)
        )
        return true
    }
}
