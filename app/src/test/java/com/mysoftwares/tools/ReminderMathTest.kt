package com.mysoftwares.tools

import org.junit.Assert.assertEquals
import org.junit.Test
import java.time.LocalDate

class ReminderMathTest {
    private fun d(s: String) = LocalDate.parse(s)

    @Test fun nextOccurrenceLaterThisYearOrNextYear() {
        assertEquals(d("2026-12-25"), ReminderMath.nextOccurrence(12, 25, d("2026-12-24")))
        assertEquals(d("2026-12-24"), ReminderMath.nextOccurrence(12, 24, d("2026-12-24")))   // today counts
        assertEquals(d("2027-01-05"), ReminderMath.nextOccurrence(1, 5, d("2026-12-24")))     // wraps into next year
    }

    @Test fun leapDayFallsBackToFeb28InCommonYears() {
        assertEquals(d("2027-02-28"), ReminderMath.nextOccurrence(2, 29, d("2026-12-24")))
        assertEquals(d("2028-02-29"), ReminderMath.nextOccurrence(2, 29, d("2028-01-10")))
    }

    @Test fun thirtyFirstFitsShortMonths() {
        assertEquals(d("2026-04-30"), ReminderMath.nextOccurrence(4, 31, d("2026-04-01")))
    }

    @Test fun firstRunChecksOnlyToday() {
        assertEquals(listOf(d("2026-12-24")), ReminderMath.daysToCheck(null, d("2026-12-24")))
    }

    @Test fun sameDayRerunChecksTodayAgainSoNotificationsAreJustReplaced() {
        assertEquals(listOf(d("2026-12-24")), ReminderMath.daysToCheck(d("2026-12-24"), d("2026-12-24")))
    }

    @Test fun yesterdayRunMeansOnlyToday() {
        assertEquals(listOf(d("2026-12-24")), ReminderMath.daysToCheck(d("2026-12-23"), d("2026-12-24")))
    }

    @Test fun skippedDaysAreCaughtUpOldestFirst() {
        assertEquals(listOf(d("2026-12-22"), d("2026-12-23"), d("2026-12-24")), ReminderMath.daysToCheck(d("2026-12-21"), d("2026-12-24")))
    }

    @Test fun catchUpIsCappedAtAWeek() {
        val days = ReminderMath.daysToCheck(d("2026-06-01"), d("2026-12-24"))
        assertEquals(8, days.size)                      // 7 days back plus today
        assertEquals(d("2026-12-17"), days.first())
        assertEquals(d("2026-12-24"), days.last())
    }

    @Test fun clockMovedBackwardsDoesNotLoopOrCrash() {
        assertEquals(listOf(d("2026-12-24")), ReminderMath.daysToCheck(d("2027-03-01"), d("2026-12-24")))
    }

    @Test fun catchUpAcrossYearEnd() {
        assertEquals(listOf(d("2026-12-31"), d("2027-01-01")), ReminderMath.daysToCheck(d("2026-12-30"), d("2027-01-01")))
    }

    @Test fun agoText() {
        assertEquals("yesterday", ReminderMath.daysAgoText(1)); assertEquals("3 days ago", ReminderMath.daysAgoText(3))
    }
}
