package com.academy.tools;

import java.sql.*;
import java.text.Normalizer;
import java.util.*;
import java.util.regex.Matcher;
import java.util.regex.Pattern;
import java.util.stream.Collectors;

/**
 * Copies learning history from one Academy database into another that already has its own.
 *
 * <p>Row ids differ between databases, so everything is matched on stable identity: concepts and notes by slug,
 * quiz and interview questions by lesson + key <em>and identical text</em> (a rewritten question is a different
 * question), events by their exact timestamp. When both sides have something, the most recent activity wins and
 * nothing in the target is deleted. Running it twice changes nothing the second time.
 *
 * <p>Uses plain JDBC. The caller owns the transaction on {@code target}; {@code source} is only read.
 */
public class ProgressMerger {

    /** What happened to one kind of record. */
    public static final class Count {
        public int added, updated, unchanged, skipped;

        @Override
        public String toString() {
            return added + " added, " + updated + " updated, " + unchanged + " already there"
                    + (skipped > 0 ? ", " + skipped + " skipped" : "");
        }
    }

    public record Report(Map<String, Count> counts, List<String> notices) {
        public Count of(String label) {
            return counts.get(label);
        }
    }

    private static final int MIN_SCHEMA = 5;
    private static final Pattern PLAN_KEY = Pattern.compile("^(QA|QZ)-(\\d+)$");

    private final Connection source;
    private final Connection target;
    private final Map<String, Count> counts = new LinkedHashMap<>();
    private final List<String> notices = new ArrayList<>();

    private long oldUser, newUser;
    private final Map<Long, Long> concepts = new HashMap<>();
    private final Map<Long, Long> questions = new HashMap<>();
    private final Map<Long, Long> interviewItems = new HashMap<>();
    private final Map<Long, Long> cards = new HashMap<>();
    private final Map<Long, Long> mocks = new HashMap<>();

    public ProgressMerger(Connection source, Connection target) {
        this.source = source;
        this.target = target;
    }

    public Report merge() throws SQLException {
        checkSchemas();
        oldUser = onlyUser(source, "old");
        newUser = onlyUser(target, "new");

        lessons();
        mapQuestions();
        conceptProgress();      // before attempts: needs to know what was quizzed in the new database
        quizAttempts();
        reviewCards();
        reviewLog();
        mistakes();
        mockInterviews();
        interviewAnswers();
        activity();
        notes();
        return new Report(counts, notices);
    }

    // ================================================================ preconditions

    private void checkSchemas() throws SQLException {
        int from = schemaVersion(source), to = schemaVersion(target);
        if (from < MIN_SCHEMA) throw new IllegalStateException("The old database is at schema v" + from + "; v" + MIN_SCHEMA + " or later is needed.");
        if (to < from) throw new IllegalStateException("The new database (v" + to + ") is older than the old one (v" + from + "). Deploy the latest app to it first.");
    }

    private static int schemaVersion(Connection c) throws SQLException {
        return query(c, "select version from flyway_schema_history where success and version is not null").stream()
                .mapToInt(r -> Integer.parseInt(str(r, "version"))).max().orElse(0);
    }

    private static long onlyUser(Connection c, String which) throws SQLException {
        List<Map<String, Object>> users = query(c, "select id from app_user");
        if (users.size() != 1) throw new IllegalStateException("Expected exactly one user in the " + which + " database, found " + users.size() + ".");
        return id(users.get(0), "id");
    }

    // ================================================================ lessons and questions

    /** Maps topics by slug, and brings over lessons that exist only in the old database. */
    private void lessons() throws SQLException {
        Count n = count("Lessons missing from the new database");
        Map<String, Map<String, Object>> bySlug = index(query(target, "select id, slug, status, content_source from concept"), "slug");
        for (Map<String, Object> old : query(source, "select * from concept")) {
            Map<String, Object> now = bySlug.get(str(old, "slug"));
            if (now == null) {
                if ("PUBLISHED".equals(old.get("status"))) {
                    n.skipped++;
                    notices.add("Lesson '" + old.get("slug") + "' is not in the new curriculum, so its history was skipped.");
                }
                continue;
            }
            long newId = id(now, "id");
            concepts.put(id(old, "id"), newId);
            if (!"PUBLISHED".equals(old.get("status"))) continue;
            // USER + not published means it was deliberately deleted in the new app: leave it deleted.
            if ("PUBLISHED".equals(now.get("status")) || "USER".equals(now.get("content_source"))) {
                n.unchanged++;
                continue;
            }
            Map<String, Object> set = pick(old, "difficulty", "status", "summary", "body_md", "related_slugs", "est_minutes",
                    "content_hash", "source_md", "content_source", "updated_at", "github_path", "github_sha", "github_synced_at", "github_error");
            update("concept", set, "id", newId);
            copyChildren("quiz_question", "question_key", id(old, "id"), newId);
            copyChildren("interview_item", "item_key", id(old, "id"), newId);
            n.added++;
            notices.add("Recovered lesson: " + old.get("title"));
        }
    }

    private void copyChildren(String table, String key, long oldConcept, long newConcept) throws SQLException {
        Map<String, Map<String, Object>> existing = index(query(target, "select id, " + key + " from " + table + " where concept_id = ?", newConcept), key);
        for (Map<String, Object> row : query(source, "select * from " + table + " where concept_id = ?", oldConcept)) {
            Map<String, Object> values = without(row, "id");
            values.put("concept_id", newConcept);
            Map<String, Object> there = existing.get(str(row, key));
            if (there == null) insert(table, values);
            else update(table, values, "id", id(there, "id"));
        }
    }

    private void mapQuestions() throws SQLException {
        mapByText("quiz_question", "question_key", "prompt_md", questions);
        mapByText("interview_item", "item_key", "question_md", interviewItems);
    }

    private void mapByText(String table, String key, String text, Map<Long, Long> map) throws SQLException {
        Map<String, Long> now = new HashMap<>();
        String sql = "select id, concept_id, " + key + ", " + text + " from " + table;
        for (Map<String, Object> r : query(target, sql)) now.put(r.get("concept_id") + "|" + r.get(key) + "|" + r.get(text), id(r, "id"));
        for (Map<String, Object> r : query(source, sql)) {
            Long newId = now.get(concepts.get(id(r, "concept_id")) + "|" + r.get(key) + "|" + r.get(text));
            if (newId != null) map.put(id(r, "id"), newId);
        }
    }

    // ================================================================ progress

    private void conceptProgress() throws SQLException {
        Count n = count("Lesson progress");
        Set<Long> quizzedNow = query(target, "select distinct concept_id from quiz_attempt where user_id = ? and finished_at is not null and mode <> 'DRILL'", newUser)
                .stream().map(r -> id(r, "concept_id")).collect(Collectors.toSet());
        Map<Object, Map<String, Object>> mine = new HashMap<>();
        for (Map<String, Object> r : query(target, "select * from concept_progress where user_id = ?", newUser)) mine.put(id(r, "concept_id"), r);

        for (Map<String, Object> old : query(source, "select * from concept_progress where user_id = ?", oldUser)) {
            Long concept = concepts.get(id(old, "concept_id"));
            if (concept == null) {
                n.skipped++;
                continue;
            }
            Map<String, Object> now = mine.get(concept);
            if (now == null) {
                Map<String, Object> row = new LinkedHashMap<>(old);
                row.put("user_id", newUser);
                row.put("concept_id", concept);
                insertNoId("concept_progress", row);
                n.added++;
                continue;
            }
            Map<String, Object> merged = new LinkedHashMap<>();
            merged.put("status", rank(str(old, "status")) > rank(str(now, "status")) ? old.get("status") : now.get("status"));
            merged.put("mastery", quizzedNow.contains(concept) ? now.get("mastery") : old.get("mastery"));
            merged.put("bookmarked", bool(old, "bookmarked") || bool(now, "bookmarked"));
            merged.put("last_viewed_at", latest(time(old, "last_viewed_at"), time(now, "last_viewed_at")));
            merged.put("completed_at", earliest(time(old, "completed_at"), time(now, "completed_at")));
            if (same(merged, now)) {
                n.unchanged++;
                continue;
            }
            execute("update concept_progress set status = ?, mastery = ?, bookmarked = ?, last_viewed_at = ?, completed_at = ? where user_id = ? and concept_id = ?",
                    merged.get("status"), merged.get("mastery"), merged.get("bookmarked"), merged.get("last_viewed_at"), merged.get("completed_at"), newUser, concept);
            n.updated++;
        }
    }

    private static int rank(String status) {
        return List.of("NOT_STARTED", "IN_PROGRESS", "COMPLETED").indexOf(status);
    }

    private void quizAttempts() throws SQLException {
        Count n = count("Quiz attempts");
        Set<String> have = query(target, "select concept_id, started_at from quiz_attempt where user_id = ?", newUser).stream()
                .map(r -> r.get("concept_id") + "|" + r.get("started_at")).collect(Collectors.toSet());
        for (Map<String, Object> old : query(source, "select * from quiz_attempt where user_id = ? and finished_at is not null order by id", oldUser)) {
            Long concept = concepts.get(id(old, "concept_id"));
            List<String> ids = Arrays.stream(str(old, "question_ids").split(",")).map(Long::valueOf).map(questions::get)
                    .filter(Objects::nonNull).map(String::valueOf).toList();
            if (concept != null && have.contains(concept + "|" + old.get("started_at"))) {
                n.unchanged++;
                continue;
            }
            if (concept == null || ids.isEmpty()) {
                n.skipped++;
                continue;
            }
            Map<String, Object> row = without(old, "id");
            row.put("user_id", newUser);
            row.put("concept_id", concept);
            row.put("question_ids", String.join(",", ids));
            long attempt = insert("quiz_attempt", row);
            for (Map<String, Object> a : query(source, "select * from quiz_answer where attempt_id = ?", id(old, "id"))) {
                Long question = questions.get(id(a, "question_id"));
                if (question == null) continue;
                Map<String, Object> answer = without(a, "id");
                answer.put("attempt_id", attempt);
                answer.put("question_id", question);
                insert("quiz_answer", answer);
            }
            n.added++;
        }
    }

    // ================================================================ revision

    private void reviewCards() throws SQLException {
        Count n = count("Revision cards");
        Map<String, Map<String, Object>> mine = index(query(target, "select * from review_card where user_id = ?", newUser), "source_key");
        for (Map<String, Object> old : query(source, "select * from review_card where user_id = ?", oldUser)) {
            Long concept = concepts.get(id(old, "concept_id"));
            Long question = old.get("question_id") == null ? null : questions.get(id(old, "question_id"));
            Long item = old.get("interview_item_id") == null ? null : interviewItems.get(id(old, "interview_item_id"));
            String key = concept == null ? null : switch (str(old, "card_type")) {
                case "EXPLAIN" -> "E:" + concept;
                case "INTERVIEW" -> item == null ? null : "I:" + item;
                default -> question == null ? null : "Q:" + question;
            };
            if (key == null) {
                n.skipped++;
                continue;
            }
            Map<String, Object> now = mine.get(key);
            if (now == null) {
                Map<String, Object> row = without(old, "id");
                row.put("user_id", newUser);
                row.put("source_key", key);
                row.put("concept_id", concept);
                row.put("question_id", question);
                row.put("interview_item_id", item);
                cards.put(id(old, "id"), insert("review_card", row));
                n.added++;
                continue;
            }
            cards.put(id(old, "id"), id(now, "id"));
            Timestamp was = time(old, "last_reviewed_at"), is = time(now, "last_reviewed_at");
            if (was != null && (is == null || was.after(is))) {
                update("review_card", pick(old, "ease", "interval_days", "repetitions", "lapses", "due_at", "last_reviewed_at"), "id", id(now, "id"));
                n.updated++;
            } else {
                n.unchanged++;
            }
        }
    }

    private void reviewLog() throws SQLException {
        Count n = count("Revision history");
        Set<String> have = query(target, "select card_id, reviewed_at from review_log where user_id = ?", newUser).stream()
                .map(r -> r.get("card_id") + "|" + r.get("reviewed_at")).collect(Collectors.toSet());
        for (Map<String, Object> old : query(source, "select * from review_log where user_id = ? order by id", oldUser)) {
            Long card = cards.get(id(old, "card_id"));
            if (card == null) n.skipped++;
            else if (have.contains(card + "|" + old.get("reviewed_at"))) n.unchanged++;
            else {
                Map<String, Object> row = without(old, "id");
                row.put("card_id", card);
                row.put("user_id", newUser);
                insert("review_log", row);
                n.added++;
            }
        }
    }

    private void mistakes() throws SQLException {
        Count n = count("Mistake journal");
        Map<Long, Map<String, Object>> mine = new HashMap<>();
        for (Map<String, Object> r : query(target, "select * from mistake where user_id = ?", newUser)) mine.put(id(r, "question_id"), r);
        for (Map<String, Object> old : query(source, "select * from mistake where user_id = ?", oldUser)) {
            Long question = questions.get(id(old, "question_id"));
            if (question == null) {
                n.skipped++;
                continue;
            }
            Map<String, Object> now = mine.get(question);
            if (now == null) {
                Map<String, Object> row = without(old, "id");
                row.put("user_id", newUser);
                row.put("question_id", question);
                row.put("concept_id", concepts.get(id(old, "concept_id")));
                insert("mistake", row);
                n.added++;
                continue;
            }
            Map<String, Object> later = time(old, "last_wrong_at").after(time(now, "last_wrong_at")) ? old : now;
            Map<String, Object> merged = pick(later, "given_answer", "resolved", "last_wrong_at");
            merged.put("times", Math.max(num(old, "times"), num(now, "times")));
            merged.put("note", joinNotes(str(now, "note"), str(old, "note")));
            merged.put("created_at", earliest(time(old, "created_at"), time(now, "created_at")));
            if (same(merged, now)) n.unchanged++;
            else {
                update("mistake", merged, "id", id(now, "id"));
                n.updated++;
            }
        }
    }

    /** Your own words are never dropped: if both sides have a different note, keep both. */
    private static String joinNotes(String now, String old) {
        if (old == null || (now != null && now.contains(old))) return now;
        if (now == null || old.contains(now)) return old;
        String both = now + "\n\n" + old;
        return both.length() <= 2000 ? both : now;
    }

    // ================================================================ interviews

    private void mockInterviews() throws SQLException {
        Count n = count("Mock interviews");
        Map<String, Long> have = new HashMap<>();
        for (Map<String, Object> r : query(target, "select id, started_at from mock_session where user_id = ?", newUser)) have.put(str(r, "started_at"), id(r, "id"));
        for (Map<String, Object> old : query(source, "select * from mock_session where user_id = ? and finished_at is not null order by id", oldUser)) {
            Long there = have.get(str(old, "started_at"));
            if (there != null) {
                mocks.put(id(old, "id"), there);
                n.unchanged++;
                continue;
            }
            Map<String, Object> row = without(old, "id");
            row.put("user_id", newUser);
            row.put("plan_json", translatePlan(str(old, "plan_json")));
            mocks.put(id(old, "id"), insert("mock_session", row));
            n.added++;
        }
    }

    /** The plan refers to questions as QA-&lt;id&gt; / QZ-&lt;id&gt;; questions that no longer exist are dropped from it. */
    private String translatePlan(String plan) {
        try {
            var json = new com.fasterxml.jackson.databind.ObjectMapper();
            var out = json.createArrayNode();
            for (var entry : json.readTree(plan)) {
                Matcher m = PLAN_KEY.matcher(entry.path("key").asText());
                if (!m.matches()) continue;
                Long newId = ("QA".equals(m.group(1)) ? interviewItems : questions).get(Long.valueOf(m.group(2)));
                if (newId != null) out.add(((com.fasterxml.jackson.databind.node.ObjectNode) entry).put("key", m.group(1) + "-" + newId));
            }
            return json.writeValueAsString(out);
        } catch (com.fasterxml.jackson.core.JsonProcessingException e) {
            throw new IllegalStateException("Unreadable mock interview plan", e);
        }
    }

    private void interviewAnswers() throws SQLException {
        Count n = count("Interview answers");
        Set<String> have = query(target, "select created_at from interview_answer where user_id = ?", newUser).stream()
                .map(r -> str(r, "created_at")).collect(Collectors.toSet());
        for (Map<String, Object> old : query(source, "select * from interview_answer where user_id = ? order by id", oldUser)) {
            Long item = ("QA".equals(old.get("source")) ? interviewItems : questions).get(id(old, "item_id"));
            Long concept = concepts.get(id(old, "concept_id"));
            if (have.contains(str(old, "created_at"))) n.unchanged++;
            else if (item == null || concept == null) n.skipped++;
            else {
                Map<String, Object> row = without(old, "id");
                row.put("user_id", newUser);
                row.put("item_id", item);
                row.put("concept_id", concept);
                row.put("mock_session_id", old.get("mock_session_id") == null ? null : mocks.get(id(old, "mock_session_id")));
                insert("interview_answer", row);
                n.added++;
            }
        }
    }

    // ================================================================ activity (streak and heatmap)

    private void activity() throws SQLException {
        Count n = count("Active days (streak)");
        Map<String, Map<String, Object>> mine = index(query(target, "select * from activity_log where user_id = ?", newUser), "activity_date");
        for (Map<String, Object> old : query(source, "select * from activity_log where user_id = ?", oldUser)) {
            Map<String, Object> now = mine.get(str(old, "activity_date"));
            if (now == null) {
                Map<String, Object> row = without(old, "id");
                row.put("user_id", newUser);
                insert("activity_log", row);
                n.added++;
                continue;
            }
            Map<String, Object> merged = new LinkedHashMap<>();
            merged.put("minutes", Math.max(num(old, "minutes"), num(now, "minutes")));
            merged.put("items_completed", Math.max(num(old, "items_completed"), num(now, "items_completed")));
            merged.put("session_completed", bool(old, "session_completed") || bool(now, "session_completed"));
            if (same(merged, now)) n.unchanged++;
            else {
                update("activity_log", merged, "id", id(now, "id"));
                n.updated++;
            }
        }
    }

    // ================================================================ notes

    private void notes() throws SQLException {
        Count n = count("Notes");
        Map<Long, Map<String, Object>> oldFolders = new HashMap<>();
        for (Map<String, Object> f : query(source, "select * from note_folder where user_id = ?", oldUser)) oldFolders.put(id(f, "id"), f);
        Map<String, Map<String, Object>> mine = index(query(target, "select id, slug, concept_id, pinned, favorite from note where user_id = ?", newUser), "slug");

        for (Map<String, Object> old : query(source, "select * from note where user_id = ?", oldUser)) {
            Long concept = old.get("concept_id") == null ? null : concepts.get(id(old, "concept_id"));
            Map<String, Object> now = mine.get(str(old, "slug"));
            if (now == null) {
                Map<String, Object> row = without(old, "id");
                row.put("user_id", newUser);
                row.put("concept_id", concept);
                row.put("folder_id", old.get("folder_id") == null ? null : folder(id(old, "folder_id"), oldFolders));
                insert("note", row);
                n.added++;
                notices.add("Recovered note: " + old.get("title"));
                continue;
            }
            // Same note restored from GitHub: keep its text, but bring back what the file does not carry.
            Map<String, Object> merged = new LinkedHashMap<>();
            merged.put("concept_id", now.get("concept_id") != null ? now.get("concept_id") : concept);
            merged.put("pinned", bool(old, "pinned") || bool(now, "pinned"));
            merged.put("favorite", bool(old, "favorite") || bool(now, "favorite"));
            if (same(merged, now)) n.unchanged++;
            else {
                update("note", merged, "id", id(now, "id"));
                n.updated++;
            }
        }
    }

    /** Finds or creates the matching folder path; names are compared loosely (GitHub restore changes their case). */
    private Long folder(long oldId, Map<Long, Map<String, Object>> oldFolders) throws SQLException {
        Map<String, Object> old = oldFolders.get(oldId);
        Long parent = old.get("parent_id") == null ? null : folder(id(old, "parent_id"), oldFolders);
        for (Map<String, Object> f : query(target, "select id, parent_id, name from note_folder where user_id = ?", newUser)) {
            Long p = f.get("parent_id") == null ? null : id(f, "parent_id");
            if (Objects.equals(p, parent) && loose(str(f, "name")).equals(loose(str(old, "name")))) return id(f, "id");
        }
        Map<String, Object> row = without(old, "id");
        row.put("user_id", newUser);
        row.put("parent_id", parent);
        return insert("note_folder", row);
    }

    private static String loose(String s) {
        return Normalizer.normalize(s, Normalizer.Form.NFD).replaceAll("\\p{M}", "").toLowerCase(Locale.ROOT)
                .replaceAll("[^a-z0-9]+", "-").replaceAll("^-+|-+$", "");
    }

    // ================================================================ small JDBC helpers

    private Count count(String label) {
        return counts.computeIfAbsent(label, k -> new Count());
    }

    private static List<Map<String, Object>> query(Connection c, String sql, Object... args) throws SQLException {
        try (PreparedStatement ps = c.prepareStatement(sql)) {
            bind(ps, args);
            try (ResultSet rs = ps.executeQuery()) {
                ResultSetMetaData meta = rs.getMetaData();
                List<Map<String, Object>> rows = new ArrayList<>();
                while (rs.next()) {
                    Map<String, Object> row = new LinkedHashMap<>();
                    for (int i = 1; i <= meta.getColumnCount(); i++) row.put(meta.getColumnName(i), rs.getObject(i));
                    rows.add(row);
                }
                return rows;
            }
        }
    }

    private void execute(String sql, Object... args) throws SQLException {
        try (PreparedStatement ps = target.prepareStatement(sql)) {
            bind(ps, args);
            ps.executeUpdate();
        }
    }

    private void insertNoId(String table, Map<String, Object> row) throws SQLException {
        execute(insertSql(table, row), row.values().toArray());
    }

    private long insert(String table, Map<String, Object> row) throws SQLException {
        try (PreparedStatement ps = target.prepareStatement(insertSql(table, row) + " returning id")) {
            bind(ps, row.values().toArray());
            try (ResultSet rs = ps.executeQuery()) {
                rs.next();
                return rs.getLong(1);
            }
        }
    }

    private static String insertSql(String table, Map<String, Object> row) {
        return "insert into " + table + " (" + String.join(", ", row.keySet()) + ") values ("
                + String.join(", ", Collections.nCopies(row.size(), "?")) + ")";
    }

    private void update(String table, Map<String, Object> set, String key, long keyValue) throws SQLException {
        List<Object> args = new ArrayList<>(set.values());
        args.add(keyValue);
        execute("update " + table + " set " + set.keySet().stream().map(c -> c + " = ?").collect(Collectors.joining(", "))
                + " where " + key + " = ?", args.toArray());
    }

    private static void bind(PreparedStatement ps, Object... args) throws SQLException {
        for (int i = 0; i < args.length; i++) ps.setObject(i + 1, args[i]);
    }

    private static Map<String, Map<String, Object>> index(List<Map<String, Object>> rows, String key) {
        Map<String, Map<String, Object>> out = new HashMap<>();
        rows.forEach(r -> out.put(str(r, key), r));
        return out;
    }

    private static Map<String, Object> without(Map<String, Object> row, String column) {
        Map<String, Object> copy = new LinkedHashMap<>(row);
        copy.remove(column);
        return copy;
    }

    private static Map<String, Object> pick(Map<String, Object> row, String... columns) {
        Map<String, Object> out = new LinkedHashMap<>();
        for (String c : columns) out.put(c, row.get(c));
        return out;
    }

    private static boolean same(Map<String, Object> merged, Map<String, Object> now) {
        return merged.entrySet().stream().allMatch(e -> Objects.equals(String.valueOf(e.getValue()), String.valueOf(now.get(e.getKey()))));
    }

    private static long id(Map<String, Object> row, String column) {
        return ((Number) row.get(column)).longValue();
    }

    private static int num(Map<String, Object> row, String column) {
        return ((Number) row.get(column)).intValue();
    }

    private static boolean bool(Map<String, Object> row, String column) {
        return Boolean.TRUE.equals(row.get(column));
    }

    private static Timestamp time(Map<String, Object> row, String column) {
        return (Timestamp) row.get(column);
    }

    private static String str(Map<String, Object> row, String column) {
        Object v = row.get(column);
        return v == null ? null : v.toString();
    }

    private static Timestamp latest(Timestamp a, Timestamp b) {
        return a == null ? b : b == null || a.after(b) ? a : b;
    }

    private static Timestamp earliest(Timestamp a, Timestamp b) {
        return a == null ? b : b == null || a.before(b) ? a : b;
    }
}
