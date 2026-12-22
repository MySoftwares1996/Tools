package com.mysoftwares.tools

import android.content.Context
import java.io.File
import java.text.SimpleDateFormat
import java.util.Date
import java.util.Locale

/** Small on-phone error log (no passwords: only error messages), so problems can be sent for diagnosis. */
object AppLog {
    private const val MAX_CHARS = 60_000
    private fun file(ctx: Context) = File(ctx.filesDir, "errors.log")

    @Synchronized fun add(ctx: Context, where: String, detail: String) {
        try {
            val f = file(ctx)
            val line = SimpleDateFormat("yyyy-MM-dd HH:mm:ss", Locale.US).format(Date()) + " [v" + BuildConfig.VERSION_NAME + "] " + where + ": " + detail.take(3000) + "\n"
            var text = (if (f.isFile) f.readText() else "") + line
            if (text.length > MAX_CHARS) text = text.takeLast(MAX_CHARS).substringAfter('\n')
            f.writeText(text)
        } catch (e: Exception) { /* logging must never crash the app */ }
    }

    @Synchronized fun text(ctx: Context): String = try { file(ctx).takeIf { it.isFile }?.readText() ?: "" } catch (e: Exception) { "" }
    @Synchronized fun clear(ctx: Context) { try { file(ctx).delete() } catch (e: Exception) {} }

    /** Records the stack trace of a crash, then lets Android handle it as usual. */
    fun install(ctx: Context) {
        val app = ctx.applicationContext
        val prev = Thread.getDefaultUncaughtExceptionHandler()
        Thread.setDefaultUncaughtExceptionHandler { t, e ->
            try { add(app, "CRASH in ${t.name}", e.stackTraceToString()) } catch (x: Throwable) {}
            prev?.uncaughtException(t, e)
        }
    }
}
