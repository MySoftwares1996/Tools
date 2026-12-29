package com.mysoftwares.tools

import java.io.File
import java.io.FileOutputStream
import java.nio.file.Files
import java.nio.file.StandardCopyOption

/**
 * Files that survive a dead battery or a frozen phone. Replacing a file without first forcing the new one onto the disk
 * can leave it empty after a sudden power loss, so the bytes are synced before the swap, and the previous version is
 * kept next to it (".bak") as a fallback.
 */
object SafeFile {
    fun backupOf(f: File) = File(f.parentFile, f.name + ".bak")

    /** Writes and waits until the bytes are really on the disk. */
    fun writeSynced(f: File, bytes: ByteArray) = FileOutputStream(f).use { it.write(bytes); it.flush(); it.fd.sync() }

    fun replace(target: File, bytes: ByteArray, keepPrevious: Boolean = false) {
        val tmp = File(target.parentFile, target.name + ".tmp")
        writeSynced(tmp, bytes)
        if (keepPrevious && target.length() > 0) move(target, backupOf(target))   // an empty file never replaces a good backup
        move(tmp, target)
    }

    /** Decodes [f], or its previous version when [f] is missing, empty or damaged. Null = nothing was ever saved. */
    fun <T> read(f: File, decode: (ByteArray) -> T, onFallback: (Exception?) -> Unit = {}): T? {
        val bak = backupOf(f)
        if (!f.exists() && !bak.exists()) return null
        var problem: Exception? = null
        if (f.length() > 0) try { return decode(f.readBytes()) } catch (e: Exception) { problem = e }
        if (bak.length() > 0) { val v = decode(bak.readBytes()); onFallback(problem); return v }
        throw problem ?: IllegalStateException("${f.name} is empty")
    }

    private fun move(from: File, to: File) { Files.move(from.toPath(), to.toPath(), StandardCopyOption.ATOMIC_MOVE, StandardCopyOption.REPLACE_EXISTING) }
}
