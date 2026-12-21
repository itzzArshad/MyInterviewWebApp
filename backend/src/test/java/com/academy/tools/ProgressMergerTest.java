package com.academy.tools;

import org.flywaydb.core.Flyway;
import org.junit.jupiter.api.AfterEach;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;

import java.io.Reader;
import java.nio.file.Files;
import java.nio.file.Path;
import java.sql.*;
import java.util.Properties;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

/** Two real PostgreSQL schemas stand in for the old and new databases; their ids are deliberately different. */
class ProgressMergerTest {

    private static final String OLD = "merge_old", NEW = "merge_new";
    private Connection old, now;

    @BeforeEach
    void setUp() throws Exception {
        old = freshSchema(OLD);
        now = freshSchema(NEW);
        // The new database starts its ids far away, so any un-translated id breaks a foreign key.
        for (String t : new String[]{"app_user", "concept", "quiz_question", "interview_item", "review_card", "mock_session", "note_folder"}) {
            run(now, "alter table " + t + " alter column id restart with 5000");
        }
        for (Connection c : new Connection[]{old, now}) {
            run(c, "insert into app_user (username, password_hash, created_at) values ('me', 'x', now())");
            run(c, "insert into learning_path (slug, title) values ('p', 'P')");
            run(c, "insert into subject (path_id, slug, title) select id, 'java', 'Java' from learning_path");
            run(c, "insert into chapter (subject_id, slug, title) select id, 'c', 'C' from subject");
            lesson(c, "hashmap", true);
            question(c, "hashmap", "q1", "What is a bucket?");
        }
        question(old, "hashmap", "q2", "Old wording");
        question(now, "hashmap", "q2", "Completely new question");
        item(old, "hashmap", "Q1", "Explain HashMap");
        item(now, "hashmap", "Q1", "Explain HashMap");
    }

    @AfterEach
    void tearDown() throws Exception {
        old.rollback();
        now.rollback();
        old.close();
        now.close();
        try (Connection c = connect("public")) {
            c.createStatement().execute("drop schema if exists " + OLD + " cascade; drop schema if exists " + NEW + " cascade");
        }
    }

    @Test
    void copiesHistoryWithTranslatedIdsAndASecondRunChangesNothing() throws Exception {
        progress(old, "hashmap", "COMPLETED", 80, "2026-12-10");
        attempt(old, "q1", "2026-12-10 10:00:00.123456+00");
        card(old, "Q", "q1", 8, "2026-12-10");
        run(old, "insert into review_log (card_id, user_id, grade, interval_days, reviewed_at) select id, user_id, 3, 8, '2026-12-10' from review_card");
        run(old, "insert into mistake (user_id, question_id, concept_id, given_answer, note, last_wrong_at, created_at) "
                + "select u.id, q.id, q.concept_id, '2', 'mixed up buckets', '2026-12-09', '2026-12-09' from app_user u, quiz_question q where question_key = 'q1'");
        run(old, "insert into mock_session (user_id, plan_json, started_at, finished_at, score_pct) select u.id, "
                + "'[{\"key\":\"QA-' || i.id || '\",\"limitSec\":180},{\"key\":\"QZ-' || q.id || '\",\"limitSec\":90}]', '2026-12-11', '2026-12-11', 70 "
                + "from app_user u, interview_item i, quiz_question q where q.question_key = 'q1'");
        run(old, "insert into interview_answer (user_id, mock_session_id, mode, source, item_id, concept_id, duration_sec, points_total, points_covered, score_pct, created_at) "
                + "select u.id, m.id, 'MOCK', 'QA', i.id, i.concept_id, 60, 4, 3, 75, '2026-12-11' from app_user u, mock_session m, interview_item i");
        run(old, "insert into activity_log (user_id, activity_date, session_completed) select id, '2026-12-10', true from app_user");

        new ProgressMerger(old, now).merge();

        long q1 = number(now, "select id from quiz_question where question_key = 'q1'");
        assertThat(q1).isGreaterThanOrEqualTo(5000);
        assertThat(text(now, "select status || mastery from concept_progress")).isEqualTo("COMPLETED80");
        assertThat(text(now, "select question_ids from quiz_attempt")).isEqualTo(String.valueOf(q1));
        assertThat(number(now, "select question_id from quiz_answer")).isEqualTo(q1);
        assertThat(text(now, "select source_key from review_card")).isEqualTo("Q:" + q1);
        assertThat(number(now, "select interval_days from review_card")).isEqualTo(8);
        assertThat(number(now, "select count(*) from review_log")).isEqualTo(1);
        assertThat(text(now, "select note from mistake")).isEqualTo("mixed up buckets");
        assertThat(text(now, "select plan_json from mock_session"))
                .contains("QA-" + number(now, "select id from interview_item"), "QZ-" + q1);
        assertThat(number(now, "select mock_session_id from interview_answer")).isEqualTo(number(now, "select id from mock_session"));
        assertThat(text(now, "select session_completed::text from activity_log")).isEqualTo("true");

        var again = new ProgressMerger(old, now).merge();
        assertThat(again.counts().values()).allSatisfy(c -> {
            assertThat(c.added).isZero();
            assertThat(c.updated).isZero();
        });
    }

    @Test
    void newerActivityWinsAndNothingNewIsLost() throws Exception {
        // lesson finished in the old database, then re-quizzed in the new one
        progress(old, "hashmap", "COMPLETED", 40, "2026-12-10");
        progress(now, "hashmap", "IN_PROGRESS", 90, "2026-12-25");
        attempt(now, "q1", "2026-12-25 10:00:00+00");
        // q1 was reviewed more recently in the new database; the explain card only in the old one
        card(old, "Q", "q1", 3, "2026-12-10");
        card(now, "Q", "q1", 20, "2026-12-25");
        card(old, "E", null, 15, "2026-12-12");
        card(now, "E", null, 0, null);
        run(now, "insert into activity_log (user_id, activity_date) select id, '2026-12-25' from app_user");
        run(old, "insert into activity_log (user_id, activity_date, session_completed) select id, '2026-12-25', true from app_user");

        new ProgressMerger(old, now).merge();

        assertThat(text(now, "select status || mastery || last_viewed_at::date from concept_progress")).isEqualTo("COMPLETED902026-12-25");
        assertThat(number(now, "select interval_days from review_card where card_type = 'QUIZ'")).isEqualTo(20);
        assertThat(number(now, "select interval_days from review_card where card_type = 'EXPLAIN'")).isEqualTo(15);
        assertThat(number(now, "select count(*) from activity_log where session_completed")).isEqualTo(1);
    }

    @Test
    void historyOfARewrittenQuestionIsSkippedNotAttachedToTheNewOne() throws Exception {
        attempt(old, "q2", "2026-12-10 10:00:00+00");
        card(old, "Q", "q2", 5, "2026-12-10");

        var report = new ProgressMerger(old, now).merge();

        assertThat(report.of("Quiz attempts").skipped).isEqualTo(1);
        assertThat(report.of("Revision cards").skipped).isEqualTo(1);
        assertThat(number(now, "select count(*) from review_card")).isZero();
    }

    @Test
    void recoversLessonsAndNotesThatNeverReachedGitHub() throws Exception {
        lesson(old, "streams", true);
        question(old, "streams", "q1", "What is lazy?");
        lesson(now, "streams", false);
        attempt(old, "streams", "q1", "2026-12-10 10:00:00+00");
        run(old, "insert into note_folder (user_id, name, created_at) select id, 'Back End', now() from app_user");
        run(old, "insert into note_folder (user_id, parent_id, name, created_at) select user_id, id, 'Kafka', now() from note_folder");
        run(old, "insert into note (user_id, folder_id, concept_id, slug, title, body_md, source_md, created_at, updated_at) "
                + "select u.id, f.id, c.id, 'groups', 'Groups', 'b', 's', now(), now() from app_user u, note_folder f, concept c where f.name = 'Kafka' and c.slug = 'hashmap'");
        run(old, "insert into note (user_id, concept_id, slug, title, body_md, source_md, pinned, created_at, updated_at) "
                + "select u.id, c.id, 'micro', 'Micro', 'b', 's', true, now(), now() from app_user u, concept c where c.slug = 'hashmap'");
        // already restored from GitHub: the folder's name was rebuilt from its path, and the lesson link was lost
        run(now, "insert into note_folder (user_id, name, created_at) select id, 'Back end', now() from app_user");
        run(now, "insert into note (user_id, slug, title, body_md, source_md, created_at, updated_at) select id, 'micro', 'Micro', 'mine', 's', now(), now() from app_user");

        var report = new ProgressMerger(old, now).merge();

        assertThat(report.notices()).contains("Recovered lesson: streams", "Recovered note: Groups");
        assertThat(text(now, "select status from concept where slug = 'streams'")).isEqualTo("PUBLISHED");
        assertThat(number(now, "select count(*) from quiz_answer")).isEqualTo(1);
        assertThat(text(now, "select p.name || '/' || f.name from note n join note_folder f on f.id = n.folder_id join note_folder p on p.id = f.parent_id where n.slug = 'groups'"))
                .isEqualTo("Back end/Kafka");
        assertThat(text(now, "select n.body_md || c.slug || n.pinned from note n join concept c on c.id = n.concept_id where n.slug = 'micro'"))
                .isEqualTo("minehashmaptrue");
    }

    @Test
    void refusesToGuessWhenThereIsNotExactlyOneUser() throws Exception {
        run(now, "insert into app_user (username, password_hash, created_at) values ('other', 'x', now())");
        assertThatThrownBy(() -> new ProgressMerger(old, now).merge()).hasMessageContaining("exactly one user in the new database");
    }

    // ---------------------------------------------------------------- fixtures

    private static void lesson(Connection c, String slug, boolean published) throws SQLException {
        run(c, "insert into concept (chapter_id, slug, title, status, content_source, body_md, updated_at) select id, '" + slug + "', '" + slug + "', "
                + (published ? "'PUBLISHED', 'USER', 'body'" : "'PLANNED', 'SEED', null") + ", now() from chapter");
    }

    private static void question(Connection c, String lesson, String key, String prompt) throws SQLException {
        run(c, "insert into quiz_question (concept_id, question_key, type, difficulty, prompt_md, explanation_md) select id, '" + key
                + "', 'MCQ', 'BEGINNER', '" + prompt + "', 'e' from concept where slug = '" + lesson + "'");
    }

    private static void item(Connection c, String lesson, String key, String text) throws SQLException {
        run(c, "insert into interview_item (concept_id, item_key, question_md, answer_md) select id, '" + key + "', '" + text + "', 'a' from concept where slug = '" + lesson + "'");
    }

    private static void progress(Connection c, String lesson, String status, int mastery, String day) throws SQLException {
        run(c, "insert into concept_progress (user_id, concept_id, status, mastery, last_viewed_at) select u.id, c.id, '" + status + "', " + mastery
                + ", '" + day + "' from app_user u, concept c where c.slug = '" + lesson + "'");
    }

    private static void attempt(Connection c, String key, String at) throws SQLException {
        attempt(c, "hashmap", key, at);
    }

    private static void attempt(Connection c, String lesson, String key, String at) throws SQLException {
        String q = " from app_user u, quiz_question q join concept c on c.id = q.concept_id where c.slug = '" + lesson + "' and q.question_key = '" + key + "'";
        run(c, "insert into quiz_attempt (user_id, concept_id, question_ids, started_at, finished_at, score, total) select u.id, c.id, q.id::text, '" + at + "', '" + at + "', 1, 1" + q);
        run(c, "insert into quiz_answer (attempt_id, question_id, given_answer, is_correct, answered_at) select a.id, a.question_ids::bigint, '1', true, a.started_at "
                + "from quiz_attempt a where not exists (select 1 from quiz_answer x where x.attempt_id = a.id)");
    }

    private static void card(Connection c, String type, String key, int interval, String reviewed) throws SQLException {
        String when = reviewed == null ? "null" : "'" + reviewed + "'";
        String common = interval + ", 1, now(), " + when + ", now() from app_user u, ";
        run(c, type.equals("Q")
                ? "insert into review_card (user_id, card_type, source_key, concept_id, question_id, interval_days, repetitions, due_at, last_reviewed_at, created_at) "
                + "select u.id, 'QUIZ', 'Q:' || q.id, q.concept_id, q.id, " + common + "quiz_question q where q.question_key = '" + key + "'"
                : "insert into review_card (user_id, card_type, source_key, concept_id, interval_days, repetitions, due_at, last_reviewed_at, created_at) "
                + "select u.id, 'EXPLAIN', 'E:' || c.id, c.id, " + common + "concept c where c.slug = 'hashmap'");
    }

    // ---------------------------------------------------------------- database

    private static Connection freshSchema(String schema) throws Exception {
        try (Connection c = connect("public")) {
            c.createStatement().execute("drop schema if exists " + schema + " cascade");
        }
        Properties p = credentials();
        Flyway.configure().dataSource(url(schema), p.getProperty("user"), p.getProperty("password")).schemas(schema).load().migrate();
        Connection c = connect(schema);
        c.setAutoCommit(false);
        return c;
    }

    private static Connection connect(String schema) throws Exception {
        return DriverManager.getConnection(url(schema), credentials());
    }

    private static String url(String schema) {
        String base = System.getenv().getOrDefault("TEST_DATABASE_URL", "jdbc:postgresql://localhost:5432/academy_test");
        return base + (base.contains("?") ? "&" : "?") + "currentSchema=" + schema;
    }

    private static Properties credentials() throws Exception {
        Properties file = new Properties();
        Path env = Path.of(".env.local");
        if (Files.exists(env)) try (Reader r = Files.newBufferedReader(env)) {
            file.load(r);
        }
        Properties p = new Properties();
        p.setProperty("user", setting(file, "ACADEMY_DB_USERNAME", "academy"));
        p.setProperty("password", setting(file, "ACADEMY_DB_PASSWORD", ""));
        return p;
    }

    private static String setting(Properties file, String key, String fallback) {
        String env = System.getenv(key);
        return env != null ? env : file.getProperty(key, fallback);
    }

    private static void run(Connection c, String sql) throws SQLException {
        try (Statement s = c.createStatement()) {
            s.executeUpdate(sql);
        }
    }

    private static String text(Connection c, String sql) throws SQLException {
        try (Statement s = c.createStatement(); ResultSet r = s.executeQuery(sql)) {
            assertThat(r.next()).as("a row for: " + sql).isTrue();
            String v = r.getString(1);
            assertThat(r.next()).as("only one row for: " + sql).isFalse();
            return v;
        }
    }

    private static long number(Connection c, String sql) throws SQLException {
        return Long.parseLong(text(c, sql));
    }
}
