package com.mysoftwares.tools

import java.security.MessageDigest
import java.security.PublicKey
import java.security.Signature

/**
 * Integrity checks for over-the-air screen updates. Plain JVM code (no Android classes) so it can be unit-tested.
 *
 * The CI signs a list of file hashes ("ui.sum", sha256sum format) with the same key that signs the APK.
 * The app trusts only that key: its own signing certificate. A downloaded file is used only if its hash is listed
 * in a ui.sum whose signature verifies, so changing files on GitHub without the key cannot change what runs in the app.
 */
object UiVerify {
    private val LINE = Regex("^([0-9a-fA-F]{64}) [ *]([A-Za-z0-9._-]+)$")

    fun sha256Hex(bytes: ByteArray): String =
        MessageDigest.getInstance("SHA-256").digest(bytes).joinToString("") { "%02x".format(it) }

    /** name -> lowercase hex hash. Returns null if any line is malformed or a name repeats. */
    fun parseSum(text: String): Map<String, String>? {
        val out = LinkedHashMap<String, String>()
        for (raw in text.lineSequence()) {
            val line = raw.trimEnd('\r')
            if (line.isBlank()) continue
            val m = LINE.matchEntire(line) ?: return null
            if (out.put(m.groupValues[2], m.groupValues[1].lowercase()) != null) return null
        }
        return out
    }

    fun verifySignature(data: ByteArray, signature: ByteArray, key: PublicKey): Boolean {
        val alg = when (key.algorithm) { "RSA" -> "SHA256withRSA"; "EC" -> "SHA256withECDSA"; else -> return false }
        return try {
            Signature.getInstance(alg).run { initVerify(key); update(data); verify(signature) }
        } catch (e: Exception) { false }
    }

    /** True if [bytes] is exactly the file the signed list names [name]. */
    fun fileMatches(name: String, bytes: ByteArray, sums: Map<String, String>): Boolean =
        sums[name]?.let { MessageDigest.isEqual(it.toByteArray(), sha256Hex(bytes).toByteArray()) } ?: false
}
