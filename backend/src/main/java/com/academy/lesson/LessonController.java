package com.academy.lesson;

import com.academy.lesson.LessonDtos.*;
import jakarta.validation.Valid;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.Authentication;

import java.util.ArrayList;
import java.util.List;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api")
public class LessonController {

    private final LessonService lessons;
    private final com.academy.notes.NoteService notes;
    private final com.academy.auth.CurrentUser currentUser;

    public LessonController(LessonService lessons, com.academy.notes.NoteService notes, com.academy.auth.CurrentUser currentUser) {
        this.lessons = lessons;
        this.notes = notes;
        this.currentUser = currentUser;
    }

    @GetMapping("/lessons/{slug}/source")
    public Source source(@PathVariable String slug) {
        return lessons.source(slug);
    }

    @GetMapping("/lessons/{slug}/prompt")
    public Prompt prompt(@PathVariable String slug) {
        return lessons.prompt(slug);
    }

    @PostMapping(value = "/lessons/{slug}/preview", consumes = MediaType.APPLICATION_JSON_VALUE)
    public Preview preview(@PathVariable String slug, @Valid @RequestBody MarkdownRequest body) {
        return lessons.preview(slug, body.markdown());
    }

    @PutMapping(value = "/lessons/{slug}", consumes = MediaType.APPLICATION_JSON_VALUE)
    public SaveResult save(@PathVariable String slug, @Valid @RequestBody MarkdownRequest body) {
        return lessons.save(slug, body.markdown());
    }

    @DeleteMapping("/lessons/{slug}")
    public ResponseEntity<Void> delete(@PathVariable String slug) {
        lessons.delete(slug);
        return ResponseEntity.noContent().build();
    }

    @PostMapping("/lessons/{slug}/sync")
    public SyncView sync(@PathVariable String slug) {
        return lessons.sync(slug);
    }

    @GetMapping("/github/status")
    public GitHubStatus githubStatus() {
        return lessons.githubStatus();
    }

    /** Backs up lessons and notes. */
    @PostMapping("/github/push-all")
    public BulkResult pushAll(Authentication auth) {
        BulkResult l = lessons.pushAll();
        return merge(l, notes.pushAll(currentUser.require(auth).getId()));
    }

    /** Restores lessons and notes from the content repo. */
    @PostMapping("/github/pull")
    public BulkResult pull(Authentication auth) {
        BulkResult l = lessons.pullAll();
        return merge(l, notes.pullAll(currentUser.require(auth).getId()));
    }

    private static BulkResult merge(BulkResult a, BulkResult b) {
        List<String> messages = new ArrayList<>(a.messages());
        messages.addAll(b.messages());
        return new BulkResult(a.succeeded() + b.succeeded(), a.failed() + b.failed(), messages);
    }
}
