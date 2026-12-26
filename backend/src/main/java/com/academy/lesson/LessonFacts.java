package com.academy.lesson;

import java.io.IOException;
import java.io.InputStream;
import java.io.UncheckedIOException;
import java.nio.charset.StandardCharsets;
import java.util.stream.Collectors;
import java.util.stream.Stream;

/**
 * Checked facts for topics that change faster than a chat's training data (versions, API names, deprecations).
 * Optional files in {@code prompts/facts/}, named after a subject, a chapter or a topic, are added to the lesson prompt.
 */
public final class LessonFacts {

    private static final String INTRO = """
            CHECKED FACTS — these were verified against the official documentation and may be newer than what you know
            - Where they differ from your memory, they win. Never teach an API they call old or removed.
            - Use only library APIs that appear here or that you have verified yourself (by compiling, or in the official documentation). If you can do neither, explain the idea in words instead of inventing a method.
            - They are background, not a list to cover: use only what this topic needs, in your own words.

            """;

    private LessonFacts() {
    }

    /** The section for the prompt, or an empty string when nothing is recorded for this topic. */
    public static String of(String subjectSlug, String chapterSlug, String slug) {
        String facts = Stream.of(subjectSlug, chapterSlug, slug).distinct().map(LessonFacts::read)
                .filter(s -> !s.isEmpty()).collect(Collectors.joining("\n"));
        return facts.isEmpty() ? "" : "\n" + INTRO + facts + "\n";
    }

    private static String read(String name) {
        try (InputStream in = LessonFacts.class.getResourceAsStream("/prompts/facts/" + name + ".md")) {
            return in == null ? "" : new String(in.readAllBytes(), StandardCharsets.UTF_8).replace("\r\n", "\n").strip();
        } catch (IOException e) {
            throw new UncheckedIOException(e);
        }
    }
}
