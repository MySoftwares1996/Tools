package com.mysoftwares.tools

import org.junit.Assert.assertEquals
import org.junit.Assert.assertTrue
import org.junit.Test

class VaultJsonTest {
    private val nasty = listOf("", " ", "<script>alert(1)</script>", "\"quoted\" & 'single'", "ధన్యవాదాలు 🙏 ₹5,00,000", "line1\nline2\ttab", "back\\slash")

    private fun make(n: Int) = (0 until n).map { i ->
        Entry(
            id = "e$i", type = if (i % 5 == 0) EntryType.BANK else EntryType.WEB,
            name = (if (i % 1000 == 0) "a".repeat(3000) else nasty[i % nasty.size]) + " #$i", link = "https://site$i.in/login", username = "user$i@gmail.com",
            secret = nasty[(i + 3) % nasty.size] + "Pw$i", fav = i % 50 == 0,
            history = "[{\"s\":\"old$i\",\"t\":1}]", totp = if (i % 7 == 0) "GEZDGNBVGY3TQOJQ" else "", changed = 1_700_000_000_000L + i,
        )
    }

    @Test fun hundredThousandEntriesRoundTripExactly() {
        val src = make(100_000)
        val t0 = System.nanoTime()
        val back = Vault.fromJson(Vault.toJson(src))
        val ms = (System.nanoTime() - t0) / 1_000_000
        assertEquals(src.size, back.size)
        assertEquals(src, back)
        println("100,000 entries: serialise + parse in $ms ms")
        assertTrue("serialise+parse took $ms ms", ms < 15_000)
    }

    @Test fun missingOptionalFieldsUseDefaults() {
        val e = Vault.fromJson("""[{"id":"1","type":"WEB","name":"n","secret":"s"}]""").single()
        assertEquals("", e.username); assertEquals("[]", e.history); assertEquals(0L, e.changed); assertEquals(false, e.fav)
    }

    @Test(expected = Exception::class) fun unknownTypeIsRejectedNotSilentlyDropped() {
        Vault.fromJson("""[{"id":"1","type":"NOPE","name":"n","secret":"s"}]""")
    }
}
