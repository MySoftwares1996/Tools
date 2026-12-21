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
)

/** Entries are stored as one AES-256-GCM encrypted file; the key lives in the Android Keystore. */
class Vault(context: Context) {
    private val file = File(context.filesDir, "vault.bin")

    private fun key(): SecretKey {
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

    fun load(): List<Entry> {
        if (!file.exists()) return emptyList()
        val raw = file.readBytes()
        val cipher = Cipher.getInstance("AES/GCM/NoPadding")
        cipher.init(Cipher.DECRYPT_MODE, key(), GCMParameterSpec(128, raw.copyOfRange(0, 12)))
        return fromJson(String(cipher.doFinal(raw, 12, raw.size - 12)))
    }

    fun save(entries: List<Entry>) {
        val cipher = Cipher.getInstance("AES/GCM/NoPadding")
        cipher.init(Cipher.ENCRYPT_MODE, key())
        val tmp = File(file.parentFile, "vault.tmp")
        tmp.writeBytes(cipher.iv + cipher.doFinal(toJson(entries).toByteArray()))
        tmp.renameTo(file)
    }

    companion object {
        private const val ALIAS = "tools_vault_key"

        fun toJson(entries: List<Entry>): String {
            val arr = JSONArray()
            entries.forEach {
                arr.put(JSONObject().put("id", it.id).put("type", it.type.name).put("name", it.name)
                    .put("link", it.link).put("username", it.username).put("secret", it.secret))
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
                )
            }
        }
    }
}
