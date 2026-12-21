package com.mysoftwares.tools

import android.content.Context
import android.net.Uri
import androidx.documentfile.provider.DocumentFile
import android.util.Base64
import org.json.JSONArray
import org.json.JSONObject
import java.io.File
import java.security.SecureRandom
import javax.crypto.Cipher
import javax.crypto.SecretKeyFactory
import javax.crypto.spec.GCMParameterSpec
import javax.crypto.spec.PBEKeySpec
import javax.crypto.spec.SecretKeySpec

/**
 * Backups are encrypted with a password you choose (PBKDF2 + AES-256-GCM), so the file is safe
 * to keep on Google Drive. Layout: "TLB1" | salt(16) | iv(12) | ciphertext.
 * The folder is chosen with Android's folder picker; pick "Google Drive" in its side menu.
 */
object Backup {
    const val FILE_NAME = "tools-backup.tlb"
    private val MAGIC = "TLB1".toByteArray()

    private fun key(password: String, salt: ByteArray): SecretKeySpec {
        val f = SecretKeyFactory.getInstance("PBKDF2WithHmacSHA256")
        val k = f.generateSecret(PBEKeySpec(password.toCharArray(), salt, Config.PBKDF2_ITERATIONS, 256)).encoded
        return SecretKeySpec(k, "AES")
    }

    fun encrypt(payload: String, password: String): ByteArray {
        val rnd = SecureRandom()
        val salt = ByteArray(16).also(rnd::nextBytes)
        val iv = ByteArray(12).also(rnd::nextBytes)
        val c = Cipher.getInstance("AES/GCM/NoPadding")
        c.init(Cipher.ENCRYPT_MODE, key(password, salt), GCMParameterSpec(128, iv))
        return MAGIC + salt + iv + c.doFinal(payload.toByteArray())
    }

    /** Throws if the file is not a Tools backup or the password is wrong. */
    fun decrypt(data: ByteArray, password: String): String {
        require(data.size > 32 + 16 && data.copyOfRange(0, 4).contentEquals(MAGIC)) { "Not a Tools backup file" }
        val c = Cipher.getInstance("AES/GCM/NoPadding")
        c.init(Cipher.DECRYPT_MODE, key(password, data.copyOfRange(4, 20)), GCMParameterSpec(128, data.copyOfRange(20, 32)))
        return String(c.doFinal(data, 32, data.size - 32))
    }

    /** Everything that goes into a backup: logins, notes, dates, ID cards and their (decrypted) photos. */
    fun buildPayload(ctx: Context, entries: List<Entry>): String {
        val media = JSONObject()
        val crypto = Vault(ctx, "cards.bin")
        File(ctx.filesDir, "media").listFiles { f -> f.name.endsWith(".enc") }?.forEach { f ->
            media.put(f.name.removeSuffix(".enc"), Base64.encodeToString(crypto.loadBytes(f), Base64.NO_WRAP))
        }
        return JSONObject()
            .put("entries", JSONArray(Vault.toJson(entries)))
            .put("notes", JSONArray(Vault(ctx, "notes.bin").loadText() ?: "[]"))
            .put("dates", JSONArray(Vault(ctx, "dates.bin").loadText() ?: "[]"))
            .put("cards", JSONArray(crypto.loadText() ?: "[]"))
            .put("media", media).toString()
    }

    fun folderName(ctx: Context, tree: Uri): String? = DocumentFile.fromTreeUri(ctx, tree)?.name

    @Synchronized fun writeToFolder(ctx: Context, tree: Uri, bytes: ByteArray) {
        val dir = DocumentFile.fromTreeUri(ctx, tree) ?: error("Backup folder not available")
        // Write a new file first and only then replace the old backup, so a failure never loses the last good one.
        val tmpName = "$FILE_NAME.new"
        dir.findFile(tmpName)?.delete()
        val tmp = dir.createFile("application/octet-stream", tmpName) ?: error("Could not create file in folder")
        ctx.contentResolver.openOutputStream(tmp.uri, "wt")!!.use { it.write(bytes) }
        check(tmp.length() == bytes.size.toLong()) { "Backup file was not written completely" }
        dir.findFile(FILE_NAME)?.delete()
        if (!tmp.renameTo(FILE_NAME)) error("Saved as $tmpName (could not rename it)")
    }

    fun read(ctx: Context, uri: Uri): ByteArray {
        return ctx.contentResolver.openInputStream(uri)?.use { it.readCapped(Config.MAX_BACKUP_BYTES) } ?: error("Cannot open file")
    }
}
