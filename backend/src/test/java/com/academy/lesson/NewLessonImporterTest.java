package com.academy.lesson;

import com.academy.curriculum.Concept;
import com.academy.curriculum.ConceptRepository;
import com.academy.github.GitHubContentClient;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.test.annotation.DirtiesContext;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.test.context.bean.override.mockito.MockitoBean;

import java.util.Map;

import static org.assertj.core.api.Assertions.assertThat;
import static org.mockito.Mockito.*;

@SpringBootTest
@ActiveProfiles("test")
@DirtiesContext(classMode = DirtiesContext.ClassMode.AFTER_EACH_TEST_METHOD)
class NewLessonImporterTest {

    @Autowired
    NewLessonImporter importer;
    @Autowired
    ConceptRepository concepts;
    @MockitoBean
    GitHubContentClient github;

    @Test
    void fillsEmptyTopicsAndNeverTouchesExistingLessons() {
        String seed = concepts.findBySlug("jdk-jre-jvm").orElseThrow().getSourceMd();
        when(github.listFiles(".md")).thenReturn(Map.of(
                "java/fundamentals/operators.md", "sha1",
                "java/fundamentals/jdk-jre-jvm.md", "sha2",
                "java/fundamentals/data-types-variables.md", "sha3",
                "notes/jvm-architecture.md", "sha4",
                "README.md", "sha5"));
        when(github.read("java/fundamentals/operators.md")).thenReturn(LessonAuthoringFlowTest.LESSON);
        when(github.read("java/fundamentals/data-types-variables.md")).thenReturn(LessonAuthoringFlowTest.LESSON.replace("answer: B", "answer: Z"));

        assertThat(importer.importNew()).isEqualTo(1);

        Concept added = concepts.findBySlug("operators").orElseThrow();
        assertThat(added.getStatus()).isEqualTo(Concept.Status.PUBLISHED);
        assertThat(added.getGithubPath()).isEqualTo("java/fundamentals/operators.md");
        assertThat(concepts.findBySlug("jdk-jre-jvm").orElseThrow().getSourceMd()).isEqualTo(seed);
        assertThat(concepts.findBySlug("data-types-variables").orElseThrow().getStatus()).isEqualTo(Concept.Status.PLANNED);
        assertThat(concepts.findBySlug("jvm-architecture").orElseThrow().getStatus()).isEqualTo(Concept.Status.PLANNED);
        verify(github, never()).read("java/fundamentals/jdk-jre-jvm.md");

        // the second look finds nothing new
        assertThat(importer.importNew()).isZero();
    }

    @Test
    void aLessonDeletedOnlyInTheAppDoesNotComeBack() {
        Concept c = concepts.findBySlug("operators").orElseThrow();
        c.markSyncFailed("Deleted in the app but not on GitHub");
        concepts.save(c);
        when(github.listFiles(".md")).thenReturn(Map.of("java/fundamentals/operators.md", "sha1"));
        assertThat(importer.importNew()).isZero();
    }
}
