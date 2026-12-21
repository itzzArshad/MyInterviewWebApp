package com.academy.user;

import com.academy.common.AppTime;
import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDate;
import java.util.Collection;
import java.util.HashSet;
import java.util.List;
import java.util.Set;

@Service
public class ActivityService {

    /** A day in the activity history: opened the app, and whether the training session was finished. */
    public record Day(LocalDate date, boolean completed) {
    }

    private final ActivityLogRepository repo;
    private final AppTime time;

    public ActivityService(ActivityLogRepository repo, AppTime time) {
        this.repo = repo;
        this.time = time;
    }

    public void touchToday(Long userId) {
        LocalDate today = time.today();
        if (repo.existsByUserIdAndActivityDate(userId, today)) return;
        try {
            repo.save(new ActivityLog(userId, today));
        } catch (DataIntegrityViolationException ignored) {
            // concurrent insert for the same day - fine
        }
    }

    /** Marks today active and counts one more completed item (concept or quiz). */
    @Transactional
    public void recordCompletion(Long userId) {
        touchToday(userId);
        repo.incrementItemsCompleted(userId, time.today());
    }

    /** Sets whether today's training session is complete (it can become un-complete only on the same day). */
    @Transactional
    public void setSessionCompleted(Long userId, boolean completed) {
        touchToday(userId);
        repo.findByUserIdAndActivityDate(userId, time.today()).ifPresent(a -> a.setSessionCompleted(completed));
    }

    public List<Day> daysSince(Long userId, LocalDate from) {
        return repo.findByUserIdAndActivityDateGreaterThanEqualOrderByActivityDateDesc(userId, from)
                .stream().map(a -> new Day(a.getActivityDate(), a.isSessionCompleted())).toList();
    }

    /** Days you trained; opening the app is not enough. One missed day in any seven is a rest day, not a reset. */
    public int sessionStreak(Long userId) {
        return streak(userId).days();
    }

    public Streak streak(Long userId) {
        LocalDate today = time.today();
        return currentStreak(daysSince(userId, today.minusDays(400)).stream()
                .filter(Day::completed).map(Day::date).toList(), today);
    }

    /** @param restDayLeft whether one more missed day would still keep the streak */
    public record Streak(int days, boolean restDayLeft) {
    }

    /**
     * Walks back from today counting trained days. Today is never held against you before it is over, and a
     * single missed day is forgiven when the previous forgiven one is at least a week away. Two in a row end it.
     */
    public static Streak currentStreak(Collection<LocalDate> trained, LocalDate today) {
        Set<LocalDate> days = new HashSet<>(trained);
        int count = 0;
        LocalDate lastRest = null, newestRest = null;
        for (LocalDate d = today; ; d = d.minusDays(1)) {
            if (days.contains(d)) {
                count++;
                if (newestRest == null) newestRest = lastRest; // only a rest day with training before it was "used"
            } else if (!d.equals(today)) {
                if (lastRest != null && lastRest.toEpochDay() - d.toEpochDay() < 7) break;
                lastRest = d;
            }
        }
        boolean left = newestRest == null || today.toEpochDay() - newestRest.toEpochDay() >= 7;
        return new Streak(count, left);
    }
}
