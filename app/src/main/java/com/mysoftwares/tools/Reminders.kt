package com.mysoftwares.tools

import android.Manifest
import android.app.NotificationChannel
import android.app.NotificationManager
import android.app.PendingIntent
import android.content.Context
import android.content.Intent
import android.content.pm.PackageManager
import android.os.Build
import androidx.core.app.NotificationCompat
import androidx.core.app.NotificationManagerCompat
import androidx.core.content.ContextCompat
import androidx.work.CoroutineWorker
import androidx.work.ExistingPeriodicWorkPolicy
import androidx.work.PeriodicWorkRequestBuilder
import androidx.work.WorkManager
import androidx.work.WorkerParameters
import org.json.JSONArray
import java.time.LocalDate
import java.time.LocalDateTime
import java.time.LocalTime
import java.time.temporal.ChronoUnit
import java.util.concurrent.TimeUnit

/** Daily 9:00 check of birthdays / important dates. Works while the app is closed and after reboot. */
object Reminders {
    private const val CHANNEL = "dates"

    fun schedule(ctx: Context) {
        val now = LocalDateTime.now()
        var next = now.toLocalDate().atTime(LocalTime.of(Config.REMINDER_HOUR, 0))
        if (!next.isAfter(now)) next = next.plusDays(1)
        val delay = ChronoUnit.MINUTES.between(now, next)
        val req = PeriodicWorkRequestBuilder<ReminderWorker>(24, TimeUnit.HOURS)
            .setInitialDelay(delay, TimeUnit.MINUTES).build()
        WorkManager.getInstance(ctx).enqueueUniquePeriodicWork("date-reminders", ExistingPeriodicWorkPolicy.KEEP, req)
    }

    fun canNotify(ctx: Context) =
        (Build.VERSION.SDK_INT < 33 ||
            ContextCompat.checkSelfPermission(ctx, Manifest.permission.POST_NOTIFICATIONS) == PackageManager.PERMISSION_GRANTED) &&
            NotificationManagerCompat.from(ctx).areNotificationsEnabled()

    /** Next time this month/day happens on or after [today] (29 Feb becomes 28 Feb in non-leap years). */
    fun nextOccurrence(month: Int, day: Int, today: LocalDate): LocalDate {
        fun inYear(y: Int) = LocalDate.of(y, month, minOf(day, java.time.YearMonth.of(y, month).lengthOfMonth()))
        val d = inYear(today.year)
        return if (d.isBefore(today)) inYear(today.year + 1) else d
    }

    /** ID cards with an expiry date: reminders 30, 7 and 1 day before, and on the day. */
    private fun notifyExpiries(ctx: Context, today: LocalDate, open: PendingIntent) {
        val arr = JSONArray(Vault(ctx, "cards.bin").loadText() ?: return)
        for (i in 0 until arr.length()) try {
            val o = arr.getJSONObject(i)
            val exp = o.optString("expiry").takeIf { it.isNotBlank() }?.let { LocalDate.parse(it) } ?: continue
            val delta = ChronoUnit.DAYS.between(today, exp).toInt()
            if (delta !in setOf(30, 7, 1, 0)) continue
            val whenText = when (delta) { 0 -> "expires today"; 1 -> "expires tomorrow"; else -> "expires in $delta days" }
            val n = NotificationCompat.Builder(ctx, CHANNEL).setSmallIcon(R.drawable.ic_launcher_fg)
                .setContentTitle("🪪 " + o.getString("title")).setContentText("Your ID $whenText")
                .setContentIntent(open).setAutoCancel(true).build()
            NotificationManagerCompat.from(ctx).notify(("exp" + o.getString("id") + delta).hashCode(), n)
        } catch (e: Exception) { /* skip one bad card */ }
    }

    fun notifyDue(ctx: Context) {
        if (!canNotify(ctx)) return
        val today = LocalDate.now()
        if (Build.VERSION.SDK_INT >= 26)
            ctx.getSystemService(NotificationManager::class.java)
                .createNotificationChannel(NotificationChannel(CHANNEL, "Birthdays & important dates", NotificationManager.IMPORTANCE_DEFAULT))
        val open = PendingIntent.getActivity(ctx, 0, Intent(ctx, MainActivity::class.java), PendingIntent.FLAG_IMMUTABLE)
        try { notifyExpiries(ctx, today, open) } catch (e: Exception) { }
        val arr = JSONArray(Vault(ctx, "dates.bin").loadText() ?: return)
        for (i in 0 until arr.length()) try {
            val o = arr.getJSONObject(i)
            val occ = nextOccurrence(o.getInt("month"), o.getInt("day"), today)
            val delta = ChronoUnit.DAYS.between(today, occ).toInt()
            val remind = o.optJSONArray("remind") ?: JSONArray("[0,1]")
            if ((0 until remind.length()).none { remind.getInt(it) == delta }) continue
            val whenText = when (delta) { 0 -> "Today"; 1 -> "Tomorrow"; else -> "In $delta days" }
            val emoji = if (o.optString("kind") == "birthday") "🎂" else "⭐"
            val year = o.optInt("year", 0)
            val age = if (year > 0) " · turns ${occ.year - year}" else ""
            val n = NotificationCompat.Builder(ctx, CHANNEL)
                .setSmallIcon(R.drawable.ic_launcher_fg)
                .setContentTitle("$emoji ${o.getString("title")}")
                .setContentText(whenText + (if (o.optString("kind") == "birthday") age else ""))
                .setContentIntent(open).setAutoCancel(true).build()
            NotificationManagerCompat.from(ctx).notify((o.getString("id") + delta).hashCode(), n)
        } catch (e: Exception) { /* skip one malformed date, keep the rest */ }
    }
}

class ReminderWorker(ctx: Context, p: WorkerParameters) : CoroutineWorker(ctx, p) {
    override suspend fun doWork(): Result = try { Reminders.notifyDue(applicationContext); DatesWidget.refresh(applicationContext); Result.success() }
    catch (e: Exception) { Result.success() }
}
