package com.academy.tools;

import com.academy.lesson.LessonFacts;
import com.academy.lesson.LessonKind;
import com.academy.lesson.LessonParser;
import com.academy.lesson.LessonParser.ParsedLesson;
import org.yaml.snakeyaml.LoaderOptions;
import org.yaml.snakeyaml.Yaml;
import org.yaml.snakeyaml.constructor.SafeConstructor;

import java.io.IOException;
import java.io.InputStream;
import java.nio.charset.StandardCharsets;
import java.nio.file.*;
import java.util.*;
import java.util.stream.Collectors;
import java.util.stream.Stream;

/**
 * Lets the daily cloud task write lessons without the app or its database.
 *
 * <pre>
 * next   CONTENT_DIR COUNT   the next topics without a lesson, in course order (one file path per line)
 * prompt SLUG                the same prompt the app gives you for that topic
 * check  FILE...             the app's own parser, plus the limits the prompt asks for; exit code 1 when a file fails
 * </pre>
 */
public final class LessonDesk {

    record Topic(String subjectSlug, String subject, String chapterSlug, String chapter, String slug, String title) {
        String path() {
            return subjectSlug + "/" + chapterSlug + "/" + slug + ".md";
        }

        LessonKind kind() {
            return LessonKind.forChapter(chapterSlug);
        }
    }

    private LessonDesk() {
    }

    public static void main(String[] args) throws IOException {
        System.setOut(new java.io.PrintStream(System.out, true, StandardCharsets.UTF_8));
        switch (args.length == 0 ? "" : args[0]) {
            case "next" -> next(Path.of(args[1]), Integer.parseInt(args[2])).forEach(t -> System.out.println(t.path()));
            case "prompt" -> System.out.println(prompt(args[1]));
            case "check" -> {
                boolean ok = true;
                for (String file : Arrays.asList(args).subList(1, args.length)) {
                    List<String> problems = check(Path.of(file));
                    System.out.println((problems.isEmpty() ? "OK    " : "FAIL  ") + file);
                    problems.forEach(p -> System.out.println("      - " + p));
                    ok &= problems.isEmpty();
                }
                if (!ok) System.exit(1);
            }
            default -> {
                System.err.println("Usage: next CONTENT_DIR COUNT | prompt SLUG | check FILE...");
                System.exit(2);
            }
        }
    }

    /** Topics in course order that have no file in the content repo and no lesson built into the app. */
    static List<Topic> next(Path contentDir, int count) throws IOException {
        Set<String> written = new HashSet<>();
        try (Stream<Path> files = Files.walk(contentDir)) {
            files.filter(p -> !contentDir.relativize(p).startsWith("notes")) // your own notes are not lessons
                    .map(p -> p.getFileName().toString()).filter(n -> n.endsWith(".md")).forEach(n -> written.add(n.substring(0, n.length() - 3)));
        }
        return topics().stream()
                .filter(t -> !written.contains(t.slug()))
                .filter(t -> LessonDesk.class.getResource("/curriculum/" + t.subjectSlug() + "/" + t.slug() + ".md") == null)
                .limit(count).toList();
    }

    static String prompt(String slug) throws IOException {
        List<Topic> all = topics();
        Topic topic = find(slug);
        int at = all.indexOf(topic);
        LessonKind kind = topic.kind();
        return resource("/prompts/lesson-prompt.md")
                .replace("{{SECTIONS}}", resource("/" + kind.sectionsResource()).strip())
                .replace("{{COURSE_MAP}}", "Topics that come BEFORE this one:\n" + list(all.subList(0, at), topic)
                        + "\n\nTopics that come LATER, each with its own lesson:\n" + list(all.subList(at + 1, all.size()), topic))
                .replace("{{FACTS}}", LessonFacts.of(topic.subjectSlug(), topic.chapterSlug(), slug))
                .replace("{{WORDS}}", String.valueOf(kind.maxWords()))
                .replace("{{CODE_LINES}}", String.valueOf(kind.maxCodeLines()))
                .replace("{{QUIZ_NUMBER}}", String.valueOf(kind.sections() + 1))
                .replace("{{TITLE}}", topic.title())
                .replace("{{SUBJECT}}", topic.subject())
                .replace("{{CHAPTER}}", topic.chapter())
                .replace("{{KIND}}", kind.label());
    }

    static List<String> check(Path file) throws IOException {
        String slug = file.getFileName().toString().replaceFirst("\\.md$", "");
        Topic topic = find(slug);
        LessonKind kind = topic.kind();
        String text = Files.readString(file).replace("\r\n", "\n");
        ParsedLesson p = new LessonParser().parse(text, kind.sections());
        List<String> problems = new ArrayList<>(p.errors());
        problems.addAll(p.warnings());
        if (!file.toAbsolutePath().normalize().endsWith(Path.of(topic.path()))) problems.add("The file belongs at " + topic.path());
        if (!text.startsWith("---\n")) problems.add("The file must start with the front matter, without a code block around the lesson");
        if (p.difficulty() == null || p.minutes() == null || p.summary() == null) problems.add("Front matter needs difficulty, minutes and summary");
        if (p.questions().size() != 6) problems.add("Needs exactly 6 quiz questions, has " + p.questions().size());
        if (p.interview().size() != 4) problems.add("Needs exactly 4 interview questions in the given format, found " + p.interview().size());
        int words = words(p.body());
        if (words > kind.maxWords() * 1.1) problems.add("Too long: " + words + " words without code, at most " + kind.maxWords());
        return problems;
    }

    private static int words(String body) {
        String prose = body.replaceAll("(?ms)^\\s*(`{3,}|~{3,}).*?^\\s*\\1\\s*$", " ");
        return (int) Arrays.stream(prose.split("\\s+")).filter(w -> w.matches(".*[\\p{L}\\p{N}].*")).count();
    }

    /** Topics of this subject by chapter; other subjects only by name, to keep the prompt short. */
    private static String list(List<Topic> topics, Topic current) {
        Map<String, List<String>> lines = new LinkedHashMap<>();
        for (Topic t : topics) {
            if (t.subjectSlug().equals(current.subjectSlug())) {
                lines.computeIfAbsent("- " + t.chapter() + ": ", k -> new ArrayList<>()).add(t.title());
            } else {
                lines.putIfAbsent("- " + t.subject() + " (the whole subject)", List.of());
            }
        }
        return lines.isEmpty() ? "- none" : lines.entrySet().stream().map(l -> l.getKey() + String.join(", ", l.getValue())).collect(Collectors.joining("\n"));
    }

    private static Topic find(String slug) throws IOException {
        return topics().stream().filter(t -> t.slug().equals(slug)).findFirst()
                .orElseThrow(() -> new IllegalArgumentException("No topic with slug '" + slug + "'"));
    }

    static List<Topic> topics() throws IOException {
        Map<?, ?> root = new Yaml(new SafeConstructor(new LoaderOptions())).load(resource("/curriculum/curriculum.yml"));
        List<Topic> topics = new ArrayList<>();
        for (Map<?, ?> path : maps(root.get("paths"))) {
            for (Map<?, ?> s : maps(path.get("subjects"))) {
                for (Map<?, ?> ch : maps(s.get("chapters"))) {
                    for (Map<?, ?> concept : maps(ch.get("concepts"))) {
                        concept.forEach((slug, title) -> topics.add(new Topic(s.get("slug").toString(), s.get("title").toString(),
                                ch.get("slug").toString(), ch.get("title").toString(), slug.toString(), title.toString())));
                    }
                }
            }
        }
        return topics;
    }

    private static List<Map<?, ?>> maps(Object list) {
        List<Map<?, ?>> out = new ArrayList<>();
        if (list instanceof List<?> l) l.forEach(o -> out.add((Map<?, ?>) o));
        return out;
    }

    private static String resource(String path) throws IOException {
        try (InputStream in = LessonDesk.class.getResourceAsStream(path)) {
            if (in == null) throw new IOException("Missing " + path);
            return new String(in.readAllBytes(), StandardCharsets.UTF_8);
        }
    }
}
