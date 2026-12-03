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
    void stripsChatIntroAndClosingOfferAndUsesH1AsTitle() {
        var p = parser.parse("""
                Sure! Here are clean notes on Kafka consumer groups:

                # Kafka Consumer Groups

                ## Overview
                Partitions are split across consumers.

                Let me know if you'd like a diagram or more examples!
                """);
        assertThat(p.valid()).isTrue();
        assertThat(p.title()).isEqualTo("Kafka Consumer Groups");
        assertThat(p.body()).startsWith("## Overview").endsWith("consumers.");
        assertThat(p.warnings()).anySatisfy(w -> assertThat(w).contains("intro"))
                .anySatisfy(w -> assertThat(w).contains("closing offer"));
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
