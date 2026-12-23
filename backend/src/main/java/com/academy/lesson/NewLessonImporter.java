package com.academy.lesson;

import com.academy.curriculum.Concept;
import com.academy.curriculum.ConceptRepository;
import com.academy.github.GitHubContentClient;
import com.academy.lesson.LessonParser.ParsedLesson;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.stereotype.Component;
import org.springframework.transaction.support.TransactionTemplate;

import java.time.Duration;
import java.util.Map;
import java.util.Optional;
import java.util.concurrent.atomic.AtomicLong;

/**
 * Brings in lessons that were written straight into the content repo (by the daily cloud task).
 *
 * Runs when you open the app, not on a timer, so an unused app leaves the database asleep. It only fills topics
 * that have no lesson: a lesson you saved, edited or have not backed up yet is never replaced.
 */
@Component
public class NewLessonImporter {

    private static final Logger log = LoggerFactory.getLogger(NewLessonImporter.class);
    private static final long EVERY_NANOS = Duration.ofMinutes(30).toNanos();

    private final GitHubContentClient github;
    private final ConceptRepository concepts;
    private final LessonParser parser;
    private final LessonWriter writer;
    private final TransactionTemplate tx;
    private final AtomicLong nextCheck = new AtomicLong(System.nanoTime());

    public NewLessonImporter(GitHubContentClient github, ConceptRepository concepts, LessonParser parser,
                             LessonWriter writer, TransactionTemplate tx) {
        this.github = github;
        this.concepts = concepts;
        this.parser = parser;
        this.writer = writer;
        this.tx = tx;
    }

    /** Checks in the background, at most every 30 minutes. New lessons show on the next page you open. */
    public void checkSoon() {
        if (!github.enabled()) return;
        long now = System.nanoTime(), due = nextCheck.get();
        if (now - due < 0 || !nextCheck.compareAndSet(due, now + EVERY_NANOS)) return;
        Thread.ofVirtual().name("lesson-import").start(() -> {
            try {
                importNew();
            } catch (RuntimeException e) {
                log.warn("Could not check GitHub for new lessons: {}", e.getMessage());
            }
        });
    }

    /** @return how many lessons were added */
    int importNew() {
        int added = 0;
        for (Map.Entry<String, String> file : github.listFiles(".md").entrySet()) {
            String path = file.getKey();
            if (path.startsWith("notes/")) continue;
            String slug = path.substring(path.lastIndexOf('/') + 1).replaceFirst("\\.md$", "");
            if (waiting(slug).isEmpty()) continue;
            ParsedLesson parsed = parser.parse(github.read(path), 0);
            if (!parsed.valid()) {
                log.warn("Lesson file {} was not added: {}", path, String.join("; ", parsed.errors()));
                continue;
            }
            boolean saved = Boolean.TRUE.equals(tx.execute(s -> waiting(slug).map(c -> {
                writer.publish(c, parsed, Concept.ContentSource.USER).markSynced(path, file.getValue());
                return true;
            }).orElse(false)));
            if (saved) added++;
        }
        if (added > 0) log.info("Added {} new lessons from GitHub", added);
        return added;
    }

    /** The topic, if it has no lesson. A delete that has not reached GitHub yet leaves an error: do not bring that one back. */
    private Optional<Concept> waiting(String slug) {
        return concepts.findBySlug(slug).filter(c -> c.getStatus() == Concept.Status.PLANNED && c.getGithubError() == null);
    }
}
