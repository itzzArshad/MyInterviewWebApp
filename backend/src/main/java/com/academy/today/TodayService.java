package com.academy.today;

import com.academy.common.AppTime;
import com.academy.common.ProgressEvent;
import com.academy.curriculum.CurriculumIndex;
import com.academy.curriculum.CurriculumIndex.Topic;
import com.academy.dashboard.DashboardDtos.ContinueItem;
import com.academy.dashboard.DashboardDtos.StudyQueue;
import com.academy.dashboard.DashboardDtos.TopicRef;
import com.academy.dashboard.DashboardService;
import com.academy.interview.InterviewAnswerRepository;
import com.academy.interview.InterviewService;
import com.academy.progress.ConceptProgress;
import com.academy.progress.ConceptProgressRepository;
import com.academy.quiz.QuizAttemptRepository;
import com.academy.quiz.QuizQuestion;
import com.academy.quiz.QuizQuestionRepository;
import com.academy.revision.RevisionDtos;
import com.academy.revision.ReviewService;
import com.academy.user.ActivityService;
import com.academy.user.AppUser;
import com.academy.user.AppUserRepository;
import org.springframework.context.event.EventListener;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDate;
import java.time.OffsetDateTime;
import java.util.*;
import java.util.stream.Collectors;

/**
 * The daily training session — the habit the whole app is built around:
 * <ol>
 *   <li><b>Revise</b> — clear today's due cards (or 20 of them)</li>
 *   <li><b>Learn</b> — read a part of a lesson, or take its quiz</li>
 *   <li><b>Think</b> — one debugging / predict-the-output drill</li>
 *   <li><b>Explain</b> — explain one interview question out loud</li>
 * </ol>
 * The day counts toward the streak after <em>one</em> real activity, because a habit survives on small days;
 * doing all four is the full session. Every step is derived from what you actually did, so the streak cannot be
 * earned by just opening the app.
 */
@Service
public class TodayService {

    private static final Set<QuizQuestion.Type> DRILL_TYPES =
            EnumSet.of(QuizQuestion.Type.FIND_BUG, QuizQuestion.Type.PREDICT_OUTPUT, QuizQuestion.Type.SCENARIO);

    public record Step(String key, String title, String description, boolean done, String detail) {
    }

    public record Drill(Long questionId, String conceptSlug, String conceptTitle, String type) {
    }

    /**
     * @param completed    the day counts toward the streak
     * @param fullSession  all four steps are done
     * @param weeklyGoal   days a week promised to train
     * @param week         the last seven days, oldest first
     * @param readyLessons published lessons still to study
     * @param toPrepare    next topic without a lesson
     */
    public record TodayView(LocalDate date, boolean completed, boolean fullSession, int streak, boolean restDayLeft, int weeklyGoal,
                            List<ActivityService.Day> week, List<Step> steps,
                            RevisionDtos.Stats revision, ContinueItem learn, Drill drill,
                            String explainKey, String explainQuestion, int readyLessons, TopicRef toPrepare) {
    }

    /** @param reviewed cards were actually recalled today — an empty queue ticks "revise" but does not earn the day */
    record Status(boolean revise, boolean reviewed, boolean learn, boolean think, boolean explain) {
        boolean completed() {
            return reviewed || learn || think || explain;
        }

        boolean full() {
            return revise && learn && think && explain;
        }
    }

    /** Recalling this many cards is enough for the day to count. */
    private static final int MIN_CARDS = 5;

    private final ReviewService reviews;
    private final InterviewService interview;
    private final DashboardService dashboard;
    private final QuizQuestionRepository questions;
    private final QuizAttemptRepository attempts;
    private final ConceptProgressRepository progress;
    private final InterviewAnswerRepository interviewAnswers;
    private final ActivityService activity;
    private final AppUserRepository users;
    private final CurriculumIndex index;
    private final AppTime time;

    public TodayService(ReviewService reviews, InterviewService interview, DashboardService dashboard,
                        QuizQuestionRepository questions, QuizAttemptRepository attempts,
                        ConceptProgressRepository progress, InterviewAnswerRepository interviewAnswers,
                        ActivityService activity, AppUserRepository users, CurriculumIndex index, AppTime time) {
        this.reviews = reviews;
        this.interview = interview;
        this.dashboard = dashboard;
        this.questions = questions;
        this.attempts = attempts;
        this.progress = progress;
        this.interviewAnswers = interviewAnswers;
        this.activity = activity;
        this.users = users;
        this.index = index;
        this.time = time;
    }

    @Transactional
    public TodayView today(AppUser user) {
        Long userId = user.getId();
        activity.touchToday(userId);
        RevisionDtos.Stats stats = reviews.stats(userId);
        Status s = status(userId, stats);
        if (s.completed()) activity.setSessionCompleted(userId, true);

        StudyQueue queue = dashboard.studyQueue(userId);
        ContinueItem next = queue.next();
        Drill drill = drill(userId);
        String explainKey = interview.nextExplainKey(userId);
        String explainQuestion = explainKey == null ? null : interview.question(explainKey).question();

        List<Step> steps = List.of(
                new Step("revise", "Revise", "Recall what is due before you forget it.", s.revise(),
                        stats.dueNow() == 0 ? (stats.reviewedToday() > 0 ? stats.reviewedToday() + " reviewed, all caught up" : "Nothing due today")
                                : stats.dueNow() + " due · " + stats.reviewedToday() + " reviewed"),
                new Step("learn", "Learn", "Read one short part of your lesson.", s.learn(),
                        next == null ? "Every published lesson is finished, add a new one" : next.title()),
                new Step("think", "Think", "One drill: find the bug, predict the output, or reason through a scenario.", s.think(),
                        drill == null ? "No drill questions yet" : drill.conceptTitle()),
                new Step("explain", "Explain", "Answer one interview question out loud, then score yourself.", s.explain(),
                        explainQuestion == null ? "The interview bank is empty" : stripMd(explainQuestion)));
        ActivityService.Streak streak = activity.streak(userId);
        return new TodayView(time.today(), s.completed(), s.full(), streak.days(), streak.restDayLeft(), user.getWeeklyGoal(), week(userId),
                steps, stats, next, drill, explainKey, explainQuestion, queue.ready(), queue.toPrepare());
    }

    @Transactional
    public void setWeeklyGoal(Long userId, int days) {
        users.findById(userId).orElseThrow().setWeeklyGoal(days);
    }

    private List<ActivityService.Day> week(Long userId) {
        LocalDate from = time.today().minusDays(6);
        Set<LocalDate> trained = activity.daysSince(userId, from).stream()
                .filter(ActivityService.Day::completed).map(ActivityService.Day::date).collect(Collectors.toSet());
        return from.datesUntil(time.today().plusDays(1))
                .map(d -> new ActivityService.Day(d, trained.contains(d))).toList();
    }

    /** Re-evaluates the day after any progress, so it counts the moment you did something. */
    @EventListener
    public void onProgress(ProgressEvent e) {
        if (status(e.userId(), reviews.stats(e.userId())).completed()) activity.setSessionCompleted(e.userId(), true);
    }

    Status status(Long userId, RevisionDtos.Stats stats) {
        OffsetDateTime start = time.startOf(time.today());
        boolean revise = stats.dueNow() == 0 || stats.reviewedToday() >= stats.dailyGoal();
        boolean reviewed = stats.reviewedToday() >= MIN_CARDS || (stats.reviewedToday() > 0 && stats.dueNow() == 0);
        boolean learn = progress.existsByUserIdAndLastPartAtGreaterThanEqual(userId, start)
                || attempts.existsByUserIdAndModeInAndFinishedAtGreaterThanEqual(userId, List.of("LESSON", "RETRY"), start)
                || progress.existsByUserIdAndCompletedAtGreaterThanEqual(userId, start);
        boolean think = attempts.existsByUserIdAndModeAndFinishedAtGreaterThanEqual(userId, "DRILL", start);
        boolean explain = interviewAnswers.existsByUserIdAndCreatedAtGreaterThanEqual(userId, start);
        return new Status(revise, reviewed, learn, think, explain);
    }

    /** Today's drill: stable for the whole day, preferring topics you have already studied. */
    private Drill drill(Long userId) {
        CurriculumIndex.Snapshot idx = index.load();
        Set<Long> studied = progress.findByUserId(userId).stream()
                .filter(p -> p.getStatus() != ConceptProgress.Status.NOT_STARTED)
                .map(ConceptProgress::getConceptId).collect(Collectors.toSet());
        List<QuizQuestion> all = questions.findAll().stream()
                .filter(q -> q.isActive() && q.getOptionsJson() != null && DRILL_TYPES.contains(q.getType()))
                .filter(q -> idx.topic(q.getConceptId()) != null && idx.topic(q.getConceptId()).published())
                .sorted(Comparator.comparing(QuizQuestion::getId))
                .toList();
        List<QuizQuestion> preferred = all.stream().filter(q -> studied.contains(q.getConceptId())).toList();
        List<QuizQuestion> pool = preferred.isEmpty() ? all : preferred;
        if (pool.isEmpty()) return null;
        long seed = time.today().toEpochDay() * 31 + userId;
        QuizQuestion q = pool.get((int) Math.floorMod(seed, pool.size()));
        Topic t = idx.topic(q.getConceptId());
        return new Drill(q.getId(), t.slug(), t.title(), q.getType().name());
    }

    private static String stripMd(String s) {
        String t = s.replaceAll("[*_`]", "").strip();
        return t.length() > 120 ? t.substring(0, 117) + "…" : t;
    }
}
