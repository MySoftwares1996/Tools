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

    private fun prefs(ctx: Context) = ctx.getSharedPreferences(Config.PREFS, Context.MODE_PRIVATE)
    fun hour(ctx: Context) = prefs(ctx).getInt("remind_hour", Config.REMINDER_HOUR)

    /** Daily check at the chosen hour. Re-created whenever the chosen hour changes; otherwise the existing schedule is kept. */
    fun schedule(ctx: Context) {
        val hour = hour(ctx)
        val now = LocalDateTime.now()
        var next = now.toLocalDate().atTime(LocalTime.of(hour, 0))
        if (!next.isAfter(now)) next = next.plusDays(1)
        val delay = ChronoUnit.MINUTES.between(now, next)
        val req = PeriodicWorkRequestBuilder<ReminderWorker>(24, TimeUnit.HOURS)
            .setInitialDelay(delay, TimeUnit.MINUTES).build()
        val p = prefs(ctx)
        val policy = if (p.getInt("remind_hour_sched", -1) == hour) ExistingPeriodicWorkPolicy.KEEP else ExistingPeriodicWorkPolicy.CANCEL_AND_REENQUEUE
        WorkManager.getInstance(ctx).enqueueUniquePeriodicWork("date-reminders", policy, req)
        p.edit().putInt("remind_hour_sched", hour).apply()
    }

    fun canNotify(ctx: Context) =
        (Build.VERSION.SDK_INT < 33 ||
            ContextCompat.checkSelfPermission(ctx, Manifest.permission.POST_NOTIFICATIONS) == PackageManager.PERMISSION_GRANTED) &&
            NotificationManagerCompat.from(ctx).areNotificationsEnabled()

    fun nextOccurrence(month: Int, day: Int, today: LocalDate): LocalDate = ReminderMath.nextOccurrence(month, day, today)

    /**
     * Reminders for [day]. For today this follows the usual schedule (30, 7, 1 days before and on the day). For a day that was
     * skipped earlier ([daysAgo] > 0) only "it happened" items are shown, labelled as missed.
     */
    private fun notifyExpiries(ctx: Context, day: LocalDate, daysAgo: Int, open: PendingIntent) {
        val arr = JSONArray(Vault(ctx, "cards.bin").loadText() ?: return)
        for (i in 0 until arr.length()) try {
            val o = arr.getJSONObject(i)
            val exp = o.optString("expiry").takeIf { it.isNotBlank() }?.let { LocalDate.parse(it) } ?: continue
            val delta = ChronoUnit.DAYS.between(day, exp).toInt()
            if (delta !in (if (daysAgo == 0) setOf(30, 7, 1, 0) else setOf(0))) continue
            val text = if (daysAgo > 0) "Missed: your ID expired ${ReminderMath.daysAgoText(daysAgo)}"
                else "Your ID " + when (delta) { 0 -> "expires today"; 1 -> "expires tomorrow"; else -> "expires in $delta days" }
            val n = NotificationCompat.Builder(ctx, CHANNEL).setSmallIcon(R.drawable.ic_launcher_fg)
                .setContentTitle("🪪 " + o.getString("title")).setContentText(text)
                .setContentIntent(open).setAutoCancel(true).build()
            NotificationManagerCompat.from(ctx).notify(("exp" + o.getString("id") + delta + daysAgo).hashCode(), n)
        } catch (e: Exception) { AppLog.add(ctx, "reminders", "skipped one ID card: $e") }
    }

    private fun notifyDates(ctx: Context, day: LocalDate, daysAgo: Int, open: PendingIntent) {
        val arr = JSONArray(Vault(ctx, "dates.bin").loadText() ?: return)
        for (i in 0 until arr.length()) try {
            val o = arr.getJSONObject(i)
            val occ = ReminderMath.nextOccurrence(o.getInt("month"), o.getInt("day"), day)
            val delta = ChronoUnit.DAYS.between(day, occ).toInt()
            if (daysAgo > 0 && delta != 0) continue
            val remind = o.optJSONArray("remind") ?: JSONArray("[0,1]")
            if (daysAgo == 0 && (0 until remind.length()).none { remind.getInt(it) == delta }) continue
            val whenText = if (daysAgo > 0) "Missed: it was ${ReminderMath.daysAgoText(daysAgo)}" else when (delta) { 0 -> "Today"; 1 -> "Tomorrow"; else -> "In $delta days" }
            val emoji = if (o.optString("kind") == "birthday") "🎂" else "⭐"
            val year = o.optInt("year", 0)
            val age = if (year > 0) " · ${if (daysAgo > 0) "turned" else "turns"} ${occ.year - year}" else ""
            val n = NotificationCompat.Builder(ctx, CHANNEL)
                .setSmallIcon(R.drawable.ic_launcher_fg)
                .setContentTitle("$emoji ${o.getString("title")}")
                .setContentText(whenText + (if (o.optString("kind") == "birthday") age else ""))
                .setContentIntent(open).setAutoCancel(true).build()
            NotificationManagerCompat.from(ctx).notify((o.getString("id") + delta + daysAgo).hashCode(), n)
        } catch (e: Exception) { AppLog.add(ctx, "reminders", "skipped one date: $e") }
    }

    /** Checks today, plus any days skipped since the last successful run (up to a week), then remembers that it ran. */
    fun notifyDue(ctx: Context) {
        if (!canNotify(ctx)) return   // do not advance the "last checked" day: it is caught up once notifications are allowed again
        val today = LocalDate.now()
        if (Build.VERSION.SDK_INT >= 26)
            ctx.getSystemService(NotificationManager::class.java)
                .createNotificationChannel(NotificationChannel(CHANNEL, "Birthdays & important dates", NotificationManager.IMPORTANCE_DEFAULT))
        val open = PendingIntent.getActivity(ctx, 0, Intent(ctx, MainActivity::class.java), PendingIntent.FLAG_IMMUTABLE)
        val p = prefs(ctx)
        val last = p.getLong("remind_last", -1L).takeIf { it >= 0 }?.let { LocalDate.ofEpochDay(it) }
        for (day in ReminderMath.daysToCheck(last, today)) {
            val ago = ChronoUnit.DAYS.between(day, today).toInt()
            try { notifyExpiries(ctx, day, ago, open) } catch (e: Exception) { AppLog.add(ctx, "reminders", "ID expiry check failed: $e") }
            notifyDates(ctx, day, ago, open)
        }
        p.edit().putLong("remind_last", today.toEpochDay()).apply()
    }
}

class ReminderWorker(ctx: Context, p: WorkerParameters) : CoroutineWorker(ctx, p) {
    override suspend fun doWork(): Result = try { Reminders.notifyDue(applicationContext); DatesWidget.refresh(applicationContext); Result.success() }
    catch (e: Exception) { AppLog.add(applicationContext, "reminders", "daily check failed: $e"); Result.success() }
}
