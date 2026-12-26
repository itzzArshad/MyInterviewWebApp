package com.academy.tools;

import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.io.TempDir;

import java.nio.file.Files;
import java.nio.file.Path;

import static org.assertj.core.api.Assertions.assertThat;

class LessonDeskTest {

    @TempDir
    Path content;

    @Test
    void nextSkipsTopicsThatAlreadyHaveALesson() throws Exception {
        // jdk-jre-jvm is built into the app
        assertThat(LessonDesk.next(content, 2)).extracting(LessonDesk.Topic::slug).containsExactly("jvm-architecture", "data-types-variables");
        Files.createDirectories(content.resolve("java/fundamentals"));
        Files.writeString(content.resolve("java/fundamentals/jvm-architecture.md"), "x");
        Files.createDirectories(content.resolve("notes"));
        Files.writeString(content.resolve("notes/data-types-variables.md"), "my note");
        assertThat(LessonDesk.next(content, 1)).extracting(LessonDesk.Topic::path).containsExactly("java/fundamentals/data-types-variables.md");
    }

    @Test
    void promptIsCompleteForEveryTopic() throws Exception {
        assertThat(LessonDesk.topics()).hasSizeGreaterThan(150);
        for (LessonDesk.Topic t : LessonDesk.topics()) {
            assertThat(LessonDesk.prompt(t.slug())).contains("TOPIC: " + t.title()).doesNotContain("{{");
        }
    }

    @Test
    void fastChangingTopicsCarryCheckedFacts() throws Exception {
        assertThat(LessonDesk.prompt("tool-calling")).contains("CHECKED FACTS", "Spring AI 2.1", "@ToolParam").doesNotContain("TokenTextSplitter");
        assertThat(LessonDesk.prompt("feign-grpc")).contains("CHECKED FACTS", "feature-complete");
        assertThat(LessonDesk.prompt("operators")).doesNotContain("CHECKED FACTS");
        assertThat(LessonDesk.prompt("hld-ai-gateway")).contains("Lesson type: High-level design problem");
    }

    @Test
    void checkNamesEveryProblem() throws Exception {
        Path file = content.resolve("java/fundamentals/operators.md");
        Files.createDirectories(file.getParent());
        Files.writeString(file, "---\ndifficulty: BEGINNER\n---\n## 1. What it is\n" + "word ".repeat(1200));
        assertThat(String.join("\n", LessonDesk.check(file)))
                .contains("Too long: ").contains("exactly 6 quiz questions, has 0").contains("exactly 4 interview questions").contains("minutes and summary");
    }
}
