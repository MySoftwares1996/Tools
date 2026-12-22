package com.mysoftwares.tools

/** Tunable values in one place. */
object Config {
    const val PREFS = "tools_prefs"
    const val AUTO_LOCK_MS = 30_000L          // re-lock after this long in the background
    const val CLIPBOARD_CLEAR_MS = 60_000L    // wipe copied passwords/PINs after this long
    const val REMINDER_HOUR = 9
    const val AUTO_BACKUP_HOUR = 2            // auto-backup runs around 2:30 at night               // daily reminder check time (24h)
    const val PBKDF2_ITERATIONS = 210_000
    const val MIN_BACKUP_PASSWORD = 8
    const val HISTORY_KEEP_DEFAULT = 5         // old passwords remembered per login
    const val BACKUP_KEEP = 10                // how many dated backup files to keep in the folder
    const val MAX_IMAGE_DIM = 1800            // photos are downscaled to this many pixels on the long side
    const val MAX_IMAGE_BYTES = 1_500_000
    const val MAX_UI_FILE_BYTES = 2_000_000   // largest single file accepted from an OTA UI update
    const val MAX_BACKUP_BYTES = 120_000_000   // backups now also hold ID photos
    val UI_FILE_TYPES = setOf("html", "js", "css", "json", "svg", "png")
}

/** Reads at most [max] bytes, throwing if the stream has more (API 26 safe). */
fun java.io.InputStream.readCapped(max: Int): ByteArray {
    val out = java.io.ByteArrayOutputStream()
    val buf = ByteArray(8192)
    while (true) {
        val n = read(buf)
        if (n < 0) break
        out.write(buf, 0, n)
        require(out.size() <= max) { "File is too large" }
    }
    return out.toByteArray()
}
