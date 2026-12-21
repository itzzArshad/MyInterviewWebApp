package com.academy.notes;

import com.academy.TestAuth;
import com.academy.github.GitHubContentClient;
import com.academy.github.GitHubProperties;
import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import jakarta.servlet.http.Cookie;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.http.MediaType;
import org.springframework.test.annotation.DirtiesContext;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.test.context.bean.override.mockito.MockitoBean;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.request.MockHttpServletRequestBuilder;
import org.springframework.test.web.servlet.request.MockMvcRequestBuilders;

import java.util.HashMap;
import java.util.List;
import java.util.Map;

import static org.assertj.core.api.Assertions.assertThat;
import static org.mockito.ArgumentMatchers.*;
import static org.mockito.Mockito.*;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

/** Notes end to end, with GitHub stubbed so file paths and moves can be checked. */
@SpringBootTest
@AutoConfigureMockMvc
@ActiveProfiles("test")
@DirtiesContext(classMode = DirtiesContext.ClassMode.AFTER_EACH_TEST_METHOD)
class NotesFlowTest {

    @Autowired
    MockMvc mvc;
    @Autowired
    ObjectMapper json;
    @MockitoBean
    GitHubContentClient github;

    Cookie auth;

    static final String NOTE = """
            ---
            title: Kafka consumer groups
            summary: How partitions are shared.
            tags: [kafka, messaging]
            ---
            ## Overview
            Each partition goes to one consumer in a group.

            > **Tip:** more consumers than partitions means idle consumers.
            """;

    @BeforeEach
    void setUp() throws Exception {
        auth = TestAuth.login(mvc);
        when(github.enabled()).thenReturn(true);
        when(github.properties()).thenReturn(new GitHubProperties("t", "me/content", "main", null));
        when(github.put(anyString(), anyString(), anyString(), any())).thenReturn("sha1");
    }

    private JsonNode call(MockHttpServletRequestBuilder req, Object body) throws Exception {
        req = req.cookie(auth);
        if (body != null) req = req.contentType(MediaType.APPLICATION_JSON).content(json.writeValueAsString(body));
        String s = mvc.perform(req).andExpect(status().is2xxSuccessful()).andReturn().getResponse().getContentAsString();
        return s.isEmpty() ? null : json.readTree(s);
    }

    private JsonNode get(String url) throws Exception {
        return call(MockMvcRequestBuilders.get(url), null);
    }

    private JsonNode post(String url, Object body) throws Exception {
        return call(MockMvcRequestBuilders.post(url), body);
    }

    @Test
    void createOrganiseSearchAndDelete() throws Exception {
        long backend = post("/api/notes/folders", Map.of("name", "Backend")).get("id").asLong();
        long messaging = post("/api/notes/folders", Map.of("name", "Messaging", "parentId", backend)).get("id").asLong();

        var body = new HashMap<String, Object>();
        body.put("markdown", NOTE);
        body.put("folderId", messaging);
        body.put("conceptSlug", "kafka");
        JsonNode note = post("/api/notes", body);
        long id = note.get("id").asLong();
        assertThat(note.get("slug").asText()).isEqualTo("kafka-consumer-groups");
        assertThat(note.get("folderPath").findValuesAsText("name")).containsExactly("Backend", "Messaging");
        assertThat(note.get("conceptTitle").asText()).isEqualTo("Kafka fundamentals");
        assertThat(note.get("sync").get("state").asText()).isEqualTo("SYNCED");
        verify(github).put(eq("notes/backend/messaging/kafka-consumer-groups.md"), contains("title: \"Kafka consumer groups\""), anyString(), isNull());

        // a second note with the same title gets its own file name
        assertThat(post("/api/notes", Map.of("markdown", NOTE)).get("slug").asText()).isEqualTo("kafka-consumer-groups-2");

        // listing, filtering, search
        assertThat(get("/api/notes?folder=" + messaging)).hasSize(1);
        assertThat(get("/api/notes?filter=unfiled")).hasSize(1);
        assertThat(get("/api/notes?tag=kafka")).hasSize(2);
        assertThat(get("/api/notes?q=IDLE")).hasSize(2);
        assertThat(get("/api/notes?q=zebra")).isEmpty();
        assertThat(get("/api/notes?concept=kafka")).hasSize(1);

        JsonNode tree = get("/api/notes/tree");
        assertThat(tree.get("total").asInt()).isEqualTo(2);
        assertThat(tree.get("folders")).hasSize(2);
        assertThat(tree.get("tags").findValuesAsText("tag")).containsExactly("kafka", "messaging");

        // pin + favourite + retag
        call(MockMvcRequestBuilders.patch("/api/notes/" + id), Map.of("pinned", true, "favorite", true, "tags", List.of("Kafka", "Interview")));
        JsonNode pinned = get("/api/notes?filter=pinned");
        assertThat(pinned).hasSize(1);
        assertThat(pinned.get(0).get("tags").findValuesAsText("")).isEmpty();
        assertThat(get("/api/notes/" + id).get("tags").toString()).contains("interview");
        assertThat(get("/api/notes").get(0).get("id").asLong()).isEqualTo(id); // pinned first

        // move the note to the top level → its GitHub file moves too
        when(github.put(eq("notes/kafka-consumer-groups.md"), anyString(), anyString(), any())).thenReturn("sha2");
        post("/api/notes/" + id + "/move", new HashMap<String, Object>() {{ put("folderId", null); }});
        verify(github).delete(eq("notes/backend/messaging/kafka-consumer-groups.md"), anyString());

        // deleting a folder keeps its notes (moved up a level)
        post("/api/notes/" + id + "/move", Map.of("folderId", messaging));
        call(MockMvcRequestBuilders.delete("/api/notes/folders/" + messaging), null);
        assertThat(get("/api/notes/" + id).get("folderId").asLong()).isEqualTo(backend);

        // edit content
        JsonNode edited = call(MockMvcRequestBuilders.patch("/api/notes/" + id), Map.of("markdown", NOTE.replace("How partitions are shared.", "Updated.")));
        assertThat(edited.get("summary").asText()).isEqualTo("Updated.");

        call(MockMvcRequestBuilders.delete("/api/notes/" + id), null);
        mvc.perform(MockMvcRequestBuilders.get("/api/notes/" + id).cookie(auth)).andExpect(status().isNotFound());
    }

    @Test
    void autosaveKeepsGitHubQuietUntilSynced() throws Exception {
        long id = post("/api/notes", Map.of("markdown", NOTE, "conceptSlug", "kafka", "sync", false)).get("id").asLong();
        JsonNode saved = call(MockMvcRequestBuilders.patch("/api/notes/" + id),
                Map.of("markdown", NOTE.replace("one consumer", "exactly one consumer"), "sync", false));
        assertThat(saved.get("bodyMd").asText()).contains("exactly one consumer");
        assertThat(saved.get("sync").get("state").asText()).isEqualTo("NOT_SYNCED");
        verify(github, never()).put(anyString(), anyString(), anyString(), any());

        assertThat(post("/api/notes/" + id + "/sync", null).get("state").asText()).isEqualTo("SYNCED");
        verify(github, times(1)).put(eq("notes/kafka-consumer-groups.md"), contains("topic: kafka"), anyString(), isNull());
    }

    @Test
    void restoringFromGitHubKeepsTheTopicLink() throws Exception {
        when(github.listFiles(".md")).thenReturn(Map.of("notes/kafka-basics.md", "sha9"));
        when(github.read("notes/kafka-basics.md")).thenReturn("---\ntitle: \"Kafka basics\"\ntopic: kafka\n---\n\nA log.\n");
        post("/api/github/pull", null);
        assertThat(get("/api/notes?concept=kafka")).hasSize(1);
    }

    @Test
    void foldersCannotBeMovedIntoThemselves() throws Exception {
        long a = post("/api/notes/folders", Map.of("name", "A")).get("id").asLong();
        long b = post("/api/notes/folders", Map.of("name", "B", "parentId", a)).get("id").asLong();
        mvc.perform(MockMvcRequestBuilders.post("/api/notes/folders/" + a + "/move").cookie(auth)
                        .contentType(MediaType.APPLICATION_JSON).content("{\"parentId\":" + b + "}"))
                .andExpect(status().isBadRequest());
    }

    @Test
    void invalidNoteIsRejected() throws Exception {
        mvc.perform(MockMvcRequestBuilders.post("/api/notes").cookie(auth).contentType(MediaType.APPLICATION_JSON)
                        .content("{\"markdown\":\"## no title\"}"))
                .andExpect(status().isUnprocessableEntity());
        JsonNode preview = post("/api/notes/preview", Map.of("markdown", NOTE));
        assertThat(preview.get("valid").asBoolean()).isTrue();
        assertThat(preview.get("sections").asInt()).isEqualTo(1);
    }
}
