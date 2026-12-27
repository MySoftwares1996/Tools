package com.mysoftwares.tools

import android.app.NotificationChannel
import android.app.NotificationManager
import android.content.Context
import android.net.Uri
import androidx.core.app.NotificationCompat
import androidx.core.app.NotificationManagerCompat
import androidx.work.*
import java.time.LocalDateTime
import java.time.LocalTime
import java.time.temporal.ChronoUnit
import java.util.concurrent.TimeUnit

/**
 * Scheduled backup to the folder you chose (e.g. a Google Drive folder). The backup password is kept
 * encrypted with the app's Keystore key so the job can run while the app is closed.
 */
object AutoBackup {
    private const val WORK = "auto-backup"
    private const val CHANNEL = "backup"
    private fun prefs(ctx: Context) = ctx.getSharedPreferences(Config.PREFS, Context.MODE_PRIVATE)
    private fun pwStore(ctx: Context) = Vault(ctx, "autopw.bin")

    fun hasPassword(ctx: Context) = try { pwStore(ctx).loadText() != null } catch (e: Exception) { false }
    fun setPassword(ctx: Context, pw: String) = pwStore(ctx).saveText(pw)
    /** The one saved backup password, used for manual and scheduled backups alike. */
    fun savedPassword(ctx: Context): String? = try { pwStore(ctx).loadText() } catch (e: Exception) { null }

    /** Makes one backup now. Throws if something is wrong. */
    fun run(ctx: Context): String {
        val p = prefs(ctx)
        val tree = Uri.parse(p.getString("tree", null) ?: error("No backup folder chosen"))
        val pw = pwStore(ctx).loadText() ?: error("No backup password saved")
        val bytes = Backup.encrypt(Backup.buildPayload(ctx, Vault(ctx).load()), pw)
        Backup.writeToFolder(ctx, tree, bytes)
        val now = System.currentTimeMillis()
        p.edit().putLong("last_backup", now).putLong("last_auto", now).putString("last_auto_msg", "OK").apply()
        return "Backup saved"
    }

    fun enable(ctx: Context, days: Int) {
        val now = LocalDateTime.now()
        var next = now.toLocalDate().atTime(LocalTime.of(Config.AUTO_BACKUP_HOUR, 30))
        if (!next.isAfter(now)) next = next.plusDays(1)
        val req = PeriodicWorkRequestBuilder<AutoBackupWorker>(days.toLong(), TimeUnit.DAYS)
            .setInitialDelay(ChronoUnit.MINUTES.between(now, next), TimeUnit.MINUTES)
            .setConstraints(Constraints.Builder().setRequiredNetworkType(NetworkType.CONNECTED).setRequiresBatteryNotLow(true).build())
            .build()
        WorkManager.getInstance(ctx).enqueueUniquePeriodicWork(WORK, ExistingPeriodicWorkPolicy.UPDATE, req)
        prefs(ctx).edit().putBoolean("auto_on", true).putInt("auto_days", days).apply()
    }

    fun disable(ctx: Context) {
        WorkManager.getInstance(ctx).cancelUniqueWork(WORK)
        prefs(ctx).edit().putBoolean("auto_on", false).apply()   // the saved backup password stays: manual backups still use it
    }

    fun notifyFailure(ctx: Context, msg: String) {
        prefs(ctx).edit().putString("last_auto_msg", msg).putLong("last_auto_try", System.currentTimeMillis()).apply()
        if (!Reminders.canNotify(ctx)) return
        ctx.getSystemService(NotificationManager::class.java)
            .createNotificationChannel(NotificationChannel(CHANNEL, "Backup problems", NotificationManager.IMPORTANCE_DEFAULT))
        val n = NotificationCompat.Builder(ctx, CHANNEL).setSmallIcon(R.drawable.ic_launcher_fg)
            .setContentTitle("Auto-backup failed").setContentText(msg).setAutoCancel(true).build()
        NotificationManagerCompat.from(ctx).notify(4242, n)
    }
}

class AutoBackupWorker(ctx: Context, p: WorkerParameters) : CoroutineWorker(ctx, p) {
    override suspend fun doWork(): Result {
        val ctx = applicationContext
        if (!ctx.getSharedPreferences(Config.PREFS, Context.MODE_PRIVATE).getBoolean("auto_on", false)) return Result.success()
        return try { AutoBackup.run(ctx); Result.success() }
        catch (e: Exception) {
            if (runAttemptCount < 3) Result.retry()
            else { AutoBackup.notifyFailure(ctx, e.message ?: "Unknown error"); Result.success() }
        }
    }
}
