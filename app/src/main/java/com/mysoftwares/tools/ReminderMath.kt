package com.mysoftwares.tools

import java.time.LocalDate
import java.time.YearMonth

/** Date arithmetic for reminders. Plain JVM code so it can be unit-tested. */
object ReminderMath {
    /** Next time this month/day happens on or after [today] (29 Feb becomes 28 Feb in non-leap years). */
    fun nextOccurrence(month: Int, day: Int, today: LocalDate): LocalDate {
        fun inYear(y: Int) = LocalDate.of(y, month, minOf(day, YearMonth.of(y, month).lengthOfMonth()))
        val d = inYear(today.year)
        return if (d.isBefore(today)) inYear(today.year + 1) else d
    }

    /**
     * The days a reminder run must look at, oldest first. Normally just [today]; if earlier runs were skipped (phone off,
     * app force-stopped, notifications blocked) the days since [lastChecked] are included, at most [maxBack] days back.
     */
    fun daysToCheck(lastChecked: LocalDate?, today: LocalDate, maxBack: Int = 7): List<LocalDate> {
        if (lastChecked == null || !lastChecked.isBefore(today)) return listOf(today)
        val start = maxOf(lastChecked.plusDays(1), today.minusDays(maxBack.toLong()))
        val out = ArrayList<LocalDate>()
        var d = start
        while (!d.isAfter(today)) { out.add(d); d = d.plusDays(1) }
        return out
    }

    fun daysAgoText(n: Int) = when (n) { 0 -> "today"; 1 -> "yesterday"; else -> "$n days ago" }
}
