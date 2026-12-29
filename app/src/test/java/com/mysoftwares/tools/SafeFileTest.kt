package com.mysoftwares.tools

import org.junit.Assert.*
import org.junit.Rule
import org.junit.Test
import org.junit.rules.TemporaryFolder
import java.io.File

class SafeFileTest {
    @get:Rule val dir = TemporaryFolder()
    private val decode = { b: ByteArray -> String(b).also { require(it.startsWith("ok")) { "damaged" } } }
    private fun f() = File(dir.root, "vault.bin")
    private fun save(s: String) = SafeFile.replace(f(), s.toByteArray(), keepPrevious = true)

    @Test fun nothingSavedYet() = assertNull(SafeFile.read(f(), decode))
    @Test fun readsTheNewestVersion() { save("ok1"); save("ok2"); assertEquals("ok2", SafeFile.read(f(), decode)); assertFalse(File(dir.root, "vault.bin.tmp").exists()) }
    @Test fun emptyAfterPowerLossFallsBack() { save("ok1"); save("ok2"); f().writeBytes(ByteArray(0)); var told = false; assertEquals("ok1", SafeFile.read(f(), decode) { told = true }); assertTrue(told) }
    @Test fun damagedFallsBack() { save("ok1"); save("ok2"); f().writeText("xx"); assertEquals("ok1", SafeFile.read(f(), decode)) }
    @Test fun missingBetweenTheTwoMovesFallsBack() { save("ok1"); save("ok2"); f().delete(); assertEquals("ok1", SafeFile.read(f(), decode)) }
    @Test fun anEmptyFileNeverReplacesTheGoodBackup() { save("ok1"); save("ok2"); f().writeBytes(ByteArray(0)); save("ok3"); assertEquals("ok3", SafeFile.read(f(), decode)); f().delete(); assertEquals("ok1", SafeFile.read(f(), decode)) }
    @Test(expected = IllegalArgumentException::class) fun bothDamagedIsReported() { save("ok1"); save("ok2"); f().writeText("xx"); SafeFile.backupOf(f()).writeText("yy"); SafeFile.read(f(), decode) }
    @Test(expected = IllegalStateException::class) fun emptyWithoutBackupIsReported() { f().writeBytes(ByteArray(0)); SafeFile.read(f(), decode) }
}
