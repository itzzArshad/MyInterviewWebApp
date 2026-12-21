package com.academy.notes;

import org.junit.jupiter.api.Test;

import java.util.List;

import static org.assertj.core.api.Assertions.assertThat;

class NoteParserTest {

    private final NoteParser parser = new NoteParser();

    @Test
    void parsesFrontMatterAndBody() {
        var p = parser.parse("""
                ---
                title: Java Streams
                summary: Lazy pipelines over collections.
                tags: [Java, Streams, Java 8]
                ---

                ## Overview
                Streams are lazy.

                ## Cheat sheet
                - map, filter
                """);
        assertThat(p.valid()).isTrue();
        assertThat(p.title()).isEqualTo("Java Streams");
        assertThat(p.summary()).isEqualTo("Lazy pipelines over collections.");
        assertThat(p.tags()).containsExactly("java", "streams", "java-8");
        assertThat(p.sections()).isEqualTo(2);
        assertThat(p.body()).startsWith("## Overview").doesNotContain("---");
    }

    @Test
    void keepsEveryWordTheUserWrote() {
        var p = parser.parse("""
                ---
                title: "HashMap"
                topic: hashmap-internals
                ---

                # Not the title

                ## In my own words
                An array of buckets.

                I hope I remember that the hash decides the bucket.
                """);
        assertThat(p.valid()).isTrue();
        assertThat(p.topic()).isEqualTo("hashmap-internals");
        assertThat(p.body()).startsWith("# Not the title").endsWith("decides the bucket.");
    }

    @Test
    void aLeadingHeadingBecomesTheTitle() {
        var p = parser.parse("# Kafka Consumer Groups\n\nPartitions are split.");
        assertThat(p.title()).isEqualTo("Kafka Consumer Groups");
        assertThat(p.body()).isEqualTo("Partitions are split.");
    }

    @Test
    void requiresATitle() {
        var p = parser.parse("## Overview\nNo title here.");
        assertThat(p.valid()).isFalse();
        assertThat(p.errors().get(0)).contains("title");
    }

    @Test
    void codeFencesWithHeadingsInsideDoNotCountAsSections() {
        var p = parser.parse("# T\n\n## Real\n```md\n## not a section\n```\n");
        assertThat(p.sections()).isEqualTo(1);
    }

    @Test
    void tagsAreNormalisedAndLimited() {
        assertThat(NoteParser.normaliseTags(List.of(" #Spring Boot ", "spring-boot", "", "C++"))).containsExactly("spring-boot", "c++");
    }

    @Test
    void slugsAreFileSafe() {
        assertThat(NoteService.slugify("HashMap — Internals & Résumé!")).isEqualTo("hashmap-internals-resume");
    }
}
