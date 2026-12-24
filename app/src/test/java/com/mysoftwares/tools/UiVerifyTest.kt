package com.mysoftwares.tools

import org.junit.Assert.assertEquals
import org.junit.Assert.assertFalse
import org.junit.Assert.assertNotNull
import org.junit.Assert.assertNull
import org.junit.Assert.assertTrue
import org.junit.Test
import java.security.KeyPairGenerator
import java.security.Signature

class UiVerifyTest {
    private fun sign(alg: String, keyAlg: String, size: Int, data: ByteArray): Triple<java.security.PublicKey, ByteArray, java.security.PublicKey> {
        val kp = KeyPairGenerator.getInstance(keyAlg).apply { initialize(size) }.generateKeyPair()
        val other = KeyPairGenerator.getInstance(keyAlg).apply { initialize(size) }.generateKeyPair()
        val sig = Signature.getInstance(alg).run { initSign(kp.private); update(data); sign() }
        return Triple(kp.public, sig, other.public)
    }

    @Test fun sha256KnownValue() {
        assertEquals("ba7816bf8f01cfea414140de5dae2223b00361a396177a9cb410ff61f20015ad", UiVerify.sha256Hex("abc".toByteArray()))
    }

    @Test fun rsaSignatureAcceptsGoodRejectsTamperedAndForeignKey() {
        val data = "hash  app.js\n".toByteArray()
        val (pub, sig, foreign) = sign("SHA256withRSA", "RSA", 2048, data)
        assertTrue(UiVerify.verifySignature(data, sig, pub))
        assertFalse(UiVerify.verifySignature("hash  app.jx\n".toByteArray(), sig, pub))
        assertFalse(UiVerify.verifySignature(data, sig, foreign))
        assertFalse(UiVerify.verifySignature(data, sig.copyOf(10), pub))
        assertFalse(UiVerify.verifySignature(data, ByteArray(0), pub))
    }

    @Test fun ecSignatureAcceptsGoodRejectsTampered() {
        val data = "x".toByteArray()
        val (pub, sig, foreign) = sign("SHA256withECDSA", "EC", 256, data)
        assertTrue(UiVerify.verifySignature(data, sig, pub))
        assertFalse(UiVerify.verifySignature("y".toByteArray(), sig, pub))
        assertFalse(UiVerify.verifySignature(data, sig, foreign))
    }

    @Test fun parseSumReadsSha256sumFormat() {
        val h = "a".repeat(64); val g = "B".repeat(64)
        val m = UiVerify.parseSum("$h  app.js\n$g *style.css\n\n")
        assertNotNull(m)
        assertEquals(h, m!!["app.js"]); assertEquals("b".repeat(64), m["style.css"])
    }

    @Test fun parseSumRejectsMalformedAndDuplicateAndPathTricks() {
        val h = "a".repeat(64)
        assertNull(UiVerify.parseSum("zz  app.js"))
        assertNull(UiVerify.parseSum("$h  ../app.js"))
        assertNull(UiVerify.parseSum("$h  a/b.js"))
        assertNull(UiVerify.parseSum("$h  app.js\n$h  app.js"))
        assertNull(UiVerify.parseSum("${"a".repeat(63)}  app.js"))
    }

    @Test fun fileMustMatchListedHashExactly() {
        val body = "console.log(1)".toByteArray()
        val sums = mapOf("app.js" to UiVerify.sha256Hex(body))
        assertTrue(UiVerify.fileMatches("app.js", body, sums))
        assertFalse(UiVerify.fileMatches("app.js", "console.log(2)".toByteArray(), sums))
        assertFalse(UiVerify.fileMatches("other.js", body, sums))   // not in the signed list
    }
}
