package com.academy.notes;

import com.academy.lesson.LessonParser;
import org.springframework.stereotype.Component;
import org.yaml.snakeyaml.LoaderOptions;
import org.yaml.snakeyaml.Yaml;
import org.yaml.snakeyaml.constructor.SafeConstructor;

import java.util.*;
import java.util.regex.Pattern;

/**
 * Parses a pasted note (from the notes prompt, or any Markdown): optional front matter
 * (title, summary, tags), then the body. Tolerates what chat apps add around an answer —
 * an intro line ("Sure! Here are your notes…") and a closing offer ("Let me know if…") are removed.
 */
@Component
public class NoteParser {

    public static final int MAX_LENGTH = 500_000;
    private static final Pattern FENCE = Pattern.compile("^\\s{0,3}(`{3,}|~{3,}).*$");
    private static final Pattern H1 = Pattern.compile("^#\\s+(.+?)\\s*#*\\s*$");
    private static final Pattern H2 = Pattern.compile("^##\\s+.+$");
    private static final Pattern CHATTY_END = Pattern.compile(
            "^(let me know|would you like|i hope|feel free|want me to|if you('d| would)? like|happy to|do you want|shall i)\\b.*",
            Pattern.CASE_INSENSITIVE);

    public record ParsedNote(String source, String title, String summary, List<String> tags, String body,
                             int sections, List<String> errors, List<String> warnings) {
        public boolean valid() {
            return errors.isEmpty();
        }
    }

    public ParsedNote parse(String raw) {
        List<String> errors = new ArrayList<>();
        List<String> warnings = new ArrayList<>();
        if (raw == null || raw.isBlank()) return new ParsedNote("", null, null, List.of(), "", 0, List.of("The note is empty."), List.of());
        if (raw.length() > MAX_LENGTH) {
            return new ParsedNote("", null, null, List.of(), "", 0, List.of("The note is too long (max " + MAX_LENGTH + " characters)."), List.of());
        }
        String original = LessonParser.normalise(raw);
        String text = original;

        // Drop a chat intro before the front matter / first heading ("Sure! Here are your notes on …").
        if (!text.startsWith("---") && !text.startsWith("#")) {
            int at = firstStructureLine(text);
            if (at > 0 && at < 400) {
                text = text.substring(at).strip();
                warnings.add("Removed the chat's intro text before the notes.");
            }
        }

        String title = null, summary = null;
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

        // A leading "# Title" becomes the title (and is not repeated in the body).
        String[] lines = text.split("\n", -1);
        if (lines.length > 0 && H1.matcher(lines[0]).matches()) {
            var m = H1.matcher(lines[0]);
            m.matches();
            if (title == null) title = m.group(1).replaceAll("[*_`]", "").strip();
            text = String.join("\n", Arrays.copyOfRange(lines, 1, lines.length)).strip();
        }

        // Drop a trailing chat offer ("Let me know if you'd like …").
        List<String> paragraphs = new ArrayList<>(Arrays.asList(text.split("\n{2,}")));
        while (!paragraphs.isEmpty() && CHATTY_END.matcher(paragraphs.get(paragraphs.size() - 1).replaceAll("^[*_>\\s]+", "").strip()).matches()) {
            paragraphs.remove(paragraphs.size() - 1);
            warnings.add("Removed the chat's closing offer after the notes.");
        }
        String body = String.join("\n\n", paragraphs).strip();

        if (title == null || title.isBlank()) errors.add("Add a title: `title:` in the front matter or a `# Heading` on the first line.");
        if (body.isBlank()) errors.add("The note has no content.");

        int sections = 0;
        boolean fence = false;
        for (String l : body.split("\n")) {
            if (FENCE.matcher(l).matches()) fence = !fence;
            if (!fence && H2.matcher(l).matches()) sections++;
        }
        if (sections == 0 && !body.isBlank()) warnings.add("No '## ' headings — the note will have no table of contents.");

        return new ParsedNote(original, title == null ? null : title.strip(), summary, normaliseTags(tags), body, sections,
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

    private static int firstStructureLine(String text) {
        int pos = 0;
        for (String line : text.split("\n", -1)) {
            if (line.equals("---") || line.startsWith("# ") || line.startsWith("## ")) return pos;
            pos += line.length() + 1;
        }
        return -1;
    }

    private static String str(Object o) {
        if (o == null) return null;
        String s = String.valueOf(o).strip();
        return s.isEmpty() ? null : s;
    }
}
