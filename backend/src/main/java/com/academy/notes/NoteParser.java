package com.academy.notes;

import com.academy.lesson.LessonParser;
import org.springframework.stereotype.Component;
import org.yaml.snakeyaml.LoaderOptions;
import org.yaml.snakeyaml.Yaml;
import org.yaml.snakeyaml.constructor.SafeConstructor;

import java.util.*;
import java.util.regex.Pattern;

/**
 * Parses a note: optional front matter (title, summary, tags, topic), then the body.
 * Notes are the user's own words, so nothing they wrote is ever trimmed away.
 */
@Component
public class NoteParser {

    public static final int MAX_LENGTH = 500_000;
    private static final Pattern FENCE = Pattern.compile("^\\s{0,3}(`{3,}|~{3,}).*$");
    private static final Pattern H1 = Pattern.compile("^#\\s+(.+?)\\s*#*\\s*$");
    private static final Pattern H2 = Pattern.compile("^##\\s+.+$");

    public record ParsedNote(String source, String title, String summary, List<String> tags, String topic, String body,
                             int sections, List<String> errors, List<String> warnings) {
        public boolean valid() {
            return errors.isEmpty();
        }
    }

    public ParsedNote parse(String raw) {
        List<String> errors = new ArrayList<>();
        List<String> warnings = new ArrayList<>();
        if (raw == null || raw.isBlank()) return new ParsedNote("", null, null, List.of(), null, "", 0, List.of("The note is empty."), List.of());
        if (raw.length() > MAX_LENGTH) {
            return new ParsedNote("", null, null, List.of(), null, "", 0, List.of("The note is too long (max " + MAX_LENGTH + " characters)."), List.of());
        }
        String original = LessonParser.normalise(raw);
        String text = original;

        String title = null, summary = null, topic = null;
        List<String> tags = new ArrayList<>();
        if (text.startsWith("---\n")) {
            int end = text.indexOf("\n---", 4);
            if (end < 0) {
                errors.add("Front matter starts with '---' but is never closed.");
            } else {
                try {
                    Object loaded = new Yaml(new SafeConstructor(new LoaderOptions())).load(text.substring(4, end));
                    if (loaded instanceof Map<?, ?> m) {
                        title = str(m.get("title"));
                        summary = str(m.get("summary"));
                        topic = str(m.get("topic"));
                        Object t = m.get("tags");
                        if (t instanceof List<?> l) l.forEach(x -> tags.add(String.valueOf(x)));
                        else if (t != null) tags.addAll(Arrays.asList(String.valueOf(t).split(",")));
                    }
                } catch (Exception e) {
                    errors.add("Front matter is not valid YAML: " + e.getMessage().lines().findFirst().orElse(""));
                }
                int after = text.indexOf('\n', end + 1);
                text = after < 0 ? "" : text.substring(after + 1).strip();
            }
        }

        // Without a front matter title, a leading "# Title" becomes the title. A repeat of the title is dropped too.
        String[] lines = text.split("\n", -1);
        var h1 = H1.matcher(lines[0]);
        if (h1.matches()) {
            String heading = h1.group(1).replaceAll("[*_`]", "").strip();
            if (title == null || title.strip().equalsIgnoreCase(heading)) {
                title = heading;
                text = String.join("\n", Arrays.copyOfRange(lines, 1, lines.length));
            }
        }
        String body = text.strip();

        if (title == null || title.isBlank()) errors.add("Add a title: `title:` in the front matter or a `# Heading` on the first line.");
        if (body.isBlank()) errors.add("The note has no content.");

        int sections = 0;
        boolean fence = false;
        for (String l : body.split("\n")) {
            if (FENCE.matcher(l).matches()) fence = !fence;
            if (!fence && H2.matcher(l).matches()) sections++;
        }

        return new ParsedNote(original, title == null ? null : title.strip(), summary, normaliseTags(tags), topic, body, sections,
                List.copyOf(errors), List.copyOf(warnings));
    }

    public static List<String> normaliseTags(Collection<String> raw) {
        LinkedHashSet<String> out = new LinkedHashSet<>();
        for (String t : raw) {
            String s = t.strip().toLowerCase(Locale.ROOT).replaceAll("^#", "").replaceAll("[^a-z0-9+#.]+", "-").replaceAll("^-+|-+$", "");
            if (!s.isEmpty() && s.length() <= 40) out.add(s);
            if (out.size() == 10) break;
        }
        return List.copyOf(out);
    }

    private static String str(Object o) {
        if (o == null) return null;
        String s = String.valueOf(o).strip();
        return s.isEmpty() ? null : s;
    }
}
