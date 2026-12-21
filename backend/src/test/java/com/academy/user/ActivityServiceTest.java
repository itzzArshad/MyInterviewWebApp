package com.academy.user;

import org.junit.jupiter.api.Test;

import java.time.LocalDate;
import java.util.stream.IntStream;

import static org.assertj.core.api.Assertions.assertThat;

class ActivityServiceTest {

    private final LocalDate today = LocalDate.of(2026, 11, 15);

    private ActivityService.Streak streak(int... daysAgo) {
        return ActivityService.currentStreak(IntStream.of(daysAgo).mapToObj(today::minusDays).toList(), today);
    }

    @Test
    void countsConsecutiveDaysEndingToday() {
        assertThat(streak(0, 1, 2)).isEqualTo(new ActivityService.Streak(3, true));
    }

    @Test
    void todayIsNotHeldAgainstYouBeforeItIsOver() {
        assertThat(streak(1, 2)).isEqualTo(new ActivityService.Streak(2, true));
    }

    @Test
    void oneMissedDayIsARestDay() {
        assertThat(streak(0, 2, 3)).isEqualTo(new ActivityService.Streak(3, false));
        assertThat(streak(2, 3)).isEqualTo(new ActivityService.Streak(2, false)); // missed yesterday
    }

    @Test
    void twoMissedDaysInARowEndTheStreak() {
        assertThat(streak(3, 4, 5).days()).isZero();
        assertThat(streak(0, 3, 4).days()).isEqualTo(1);
    }

    @Test
    void aSecondRestDayWithinAWeekEndsTheStreak() {
        assertThat(streak(0, 2, 4, 5).days()).isEqualTo(2);              // missed 1 and 3 days ago
        assertThat(streak(0, 2, 3, 4, 5, 6, 7, 9).days()).isEqualTo(8);  // missed 1 and 8 days ago
    }

    @Test
    void theRestDayComesBackAfterAWeek() {
        assertThat(streak(0, 1, 2, 3, 4, 5, 6, 8).restDayLeft()).isTrue();
    }

    @Test
    void emptyHistoryIsZero() {
        assertThat(streak()).isEqualTo(new ActivityService.Streak(0, true));
    }
}
