package com.mysoftwares.tools

import android.content.Context
import android.security.keystore.KeyGenParameterSpec
import android.security.keystore.KeyProperties
import org.json.JSONArray
import org.json.JSONObject
import java.io.File
import java.security.KeyStore
import java.util.UUID
import javax.crypto.Cipher
import javax.crypto.KeyGenerator
import javax.crypto.SecretKey
import javax.crypto.spec.GCMParameterSpec

enum class EntryType { WEB, BANK }

/** WEB: name + link + username + secret(password). BANK: name(bank/app) + secret(login PIN). */
data class Entry(
    val id: String = UUID.randomUUID().toString(),
    val type: EntryType,
    val name: String,
    val link: String = "",
    val username: String = "",
    val secret: String,
    val fav: Boolean = false,
    val history: String = "[]",
    val totp: String = "",        // 2FA secret (base32), optional
    val changed: Long = 0,         // when the password last changed (ms), 0 = unknown   // JSON array of {s: old secret, t: time}: the last few passwords
)

/** Everything is stored as AES-256-GCM encrypted files; the key lives in the Android Keystore. */
class Vault(context: Context, private val name: String = "vault.bin") {
    private val ctx = context.applicationContext ?: context
    private val file = File(context.filesDir, name)

    private fun key(): SecretKey = synchronized(ALIAS) { loadOrCreateKey() }

    private fun loadOrCreateKey(): SecretKey {
        val ks = KeyStore.getInstance("AndroidKeyStore").apply { load(null) }
        (ks.getKey(ALIAS, null) as? SecretKey)?.let { return it }
        return KeyGenerator.getInstance(KeyProperties.KEY_ALGORITHM_AES, "AndroidKeyStore").apply {
            init(
                KeyGenParameterSpec.Builder(ALIAS, KeyProperties.PURPOSE_ENCRYPT or KeyProperties.PURPOSE_DECRYPT)
                    .setBlockModes(KeyProperties.BLOCK_MODE_GCM)
                    .setEncryptionPaddings(KeyProperties.ENCRYPTION_PADDING_NONE)
                    .setKeySize(256)
                    .build()
            )
        }.generateKey()
    }

    /** Decrypted text of this file, or null if nothing was saved yet. Falls back to the previous version if the file was cut off or damaged. */
    @Synchronized fun loadText(): String? {
        // An emptied notes/dates/IDs file with no earlier version holds nothing to protect. The logins file always reports it.
        if (name != "vault.bin" && file.exists() && file.length() == 0L && SafeFile.backupOf(file).length() == 0L) {
            AppLog.add(ctx, "storage", "$name was empty"); return null
        }
        return try {
            SafeFile.read(file, { String(decrypt(it)) }) { why -> AppLog.add(ctx, "storage", "$name was damaged (${why ?: "empty"}), used the previous version") }
        } catch (e: Exception) {
            val keep = File(file.parentFile, file.name + ".damaged")   // never lose what could not be read
            try { if (file.length() > 0 && !keep.exists()) file.copyTo(keep) } catch (x: Exception) { }
            throw e
        }
    }

    /** For restoring a backup: a damaged file must not stop the restore that repairs it. */
    fun loadTextOrNull(): String? = try { loadText() } catch (e: Exception) { AppLog.add(ctx, "storage", "$name could not be read: $e"); null }

    private fun decrypt(raw: ByteArray): ByteArray {
        val cipher = Cipher.getInstance("AES/GCM/NoPadding")
        cipher.init(Cipher.DECRYPT_MODE, key(), GCMParameterSpec(128, raw.copyOfRange(0, 12)))
        return cipher.doFinal(raw, 12, raw.size - 12)
    }

    private fun encrypt(plain: ByteArray): ByteArray {
        val cipher = Cipher.getInstance("AES/GCM/NoPadding")
        cipher.init(Cipher.ENCRYPT_MODE, key())
        return cipher.iv + cipher.doFinal(plain)
    }

    @Synchronized fun saveText(text: String) = SafeFile.replace(file, encrypt(text.toByteArray()), keepPrevious = true)

    /** Encrypts raw bytes (photos) with the same Keystore key: iv + ciphertext. */
    @Synchronized fun saveBytes(target: File, plain: ByteArray) = SafeFile.replace(target, encrypt(plain))

    @Synchronized fun loadBytes(source: File): ByteArray = decrypt(source.readBytes())

    fun load(): List<Entry> = loadText()?.let(::fromJson) ?: emptyList()
    fun save(entries: List<Entry>) = saveText(toJson(entries))

    companion object {
        private const val ALIAS = "tools_vault_key"

        fun toJson(entries: List<Entry>): String {
            val arr = JSONArray()
            entries.forEach {
                arr.put(JSONObject().put("id", it.id).put("type", it.type.name).put("name", it.name)
                    .put("link", it.link).put("username", it.username).put("secret", it.secret).put("fav", it.fav).put("totp", it.totp).put("changed", it.changed)
                    .put("history", JSONArray(it.history)))
            }
            return arr.toString()
        }

        fun fromJson(json: String): List<Entry> {
            val arr = JSONArray(json)
            return (0 until arr.length()).map {
                val o = arr.getJSONObject(it)
                Entry(
                    o.getString("id"), EntryType.valueOf(o.getString("type")), o.getString("name"),
                    o.optString("link"), o.optString("username"), o.getString("secret"),
                    o.optBoolean("fav", false),
                    o.optJSONArray("history")?.toString() ?: "[]", o.optString("totp"), o.optLong("changed", 0),
                )
            }
        }
    }
}
