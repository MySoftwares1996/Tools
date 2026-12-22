package com.mysoftwares.tools

import android.app.PendingIntent
import android.appwidget.AppWidgetManager
import android.appwidget.AppWidgetProvider
import android.content.ComponentName
import android.content.Context
import android.content.Intent
import android.widget.RemoteViews
import org.json.JSONArray
import java.time.LocalDate
import java.time.temporal.ChronoUnit

/** Home-screen widget: the next three birthdays / important dates. */
class DatesWidget : AppWidgetProvider() {
    override fun onUpdate(ctx: Context, mgr: AppWidgetManager, ids: IntArray) { ids.forEach { mgr.updateAppWidget(it, build(ctx)) } }

    companion object {
        /** Call after dates change so the widget shows them straight away. */
        fun refresh(ctx: Context) {
            try {
                val mgr = AppWidgetManager.getInstance(ctx)
                val ids = mgr.getAppWidgetIds(ComponentName(ctx, DatesWidget::class.java))
                ids.forEach { mgr.updateAppWidget(it, build(ctx)) }
            } catch (e: Exception) { AppLog.add(ctx, "widget", e.toString()) }
        }

        private fun build(ctx: Context): RemoteViews {
            val v = RemoteViews(ctx.packageName, R.layout.widget_dates)
            val names = ctx.getSharedPreferences(Config.PREFS, Context.MODE_PRIVATE).getBoolean("widget_names", true)
            val rows = listOf(R.id.w_1, R.id.w_2, R.id.w_3)
            rows.forEach { v.setTextViewText(it, "") }
            try {
                val arr = JSONArray(Vault(ctx, "dates.bin").loadText() ?: "[]")
                val today = LocalDate.now()
                val items = (0 until arr.length()).mapNotNull {
                    try {
                        val o = arr.getJSONObject(it)
                        val occ = Reminders.nextOccurrence(o.getInt("month"), o.getInt("day"), today)
                        Triple(ChronoUnit.DAYS.between(today, occ).toInt(), o.optString("title"), o.optString("kind"))
                    } catch (e: Exception) { null }
                }.sortedBy { it.first }.take(3)
                if (items.isEmpty()) v.setTextViewText(R.id.w_1, "No dates yet. Open Tools to add some.")
                items.forEachIndexed { i, (days, title, kind) ->
                    val whenText = when (days) { 0 -> "Today"; 1 -> "Tomorrow"; else -> "in $days days" }
                    val label = if (names) title else "A date"
                    v.setTextViewText(rows[i], (if (kind == "birthday") "🎂 " else "⭐ ") + label + " · " + whenText)
                }
            } catch (e: Exception) { v.setTextViewText(R.id.w_1, "Open Tools to see your dates") }
            val open = PendingIntent.getActivity(ctx, 0, Intent(ctx, MainActivity::class.java), PendingIntent.FLAG_IMMUTABLE)
            v.setOnClickPendingIntent(R.id.w_root, open)
            return v
        }
    }
}
