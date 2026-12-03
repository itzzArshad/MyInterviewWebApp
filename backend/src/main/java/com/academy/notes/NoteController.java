package com.academy.notes;

import com.academy.auth.CurrentUser;
import com.academy.lesson.LessonDtos.SyncView;
import com.academy.notes.NoteDtos.*;
import jakarta.validation.Valid;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/notes")
public class NoteController {

    private final NoteService notes;
    private final CurrentUser currentUser;

    public NoteController(NoteService notes, CurrentUser currentUser) {
        this.notes = notes;
        this.currentUser = currentUser;
    }

    private Long uid(Authentication auth) {
        return currentUser.require(auth).getId();
    }

    @GetMapping("/tree")
    public Tree tree(Authentication auth) {
        return notes.tree(uid(auth));
    }

    @GetMapping
    public List<NoteSummary> list(@RequestParam(required = false) Long folder,
                                  @RequestParam(required = false) String filter,
                                  @RequestParam(required = false) String tag,
                                  @RequestParam(required = false) String q,
                                  @RequestParam(required = false) String concept,
                                  Authentication auth) {
        return notes.list(uid(auth), folder, filter, tag, q, concept);
    }

    @GetMapping("/prompt-template")
    public PromptTemplate promptTemplate() {
        return notes.promptTemplate();
    }

    @PostMapping(value = "/preview", consumes = MediaType.APPLICATION_JSON_VALUE)
    public Preview preview(@Valid @RequestBody MarkdownRequest req) {
        return notes.preview(req.markdown());
    }

    @PostMapping(consumes = MediaType.APPLICATION_JSON_VALUE)
    public NoteDetail create(@Valid @RequestBody CreateRequest req, Authentication auth) {
        return notes.create(uid(auth), req);
    }

    @GetMapping("/{id}")
    public NoteDetail get(@PathVariable Long id, Authentication auth) {
        return notes.get(uid(auth), id);
    }

    @PatchMapping(value = "/{id}", consumes = MediaType.APPLICATION_JSON_VALUE)
    public NoteDetail update(@PathVariable Long id, @Valid @RequestBody UpdateRequest req, Authentication auth) {
        return notes.update(uid(auth), id, req);
    }

    @PostMapping(value = "/{id}/move", consumes = MediaType.APPLICATION_JSON_VALUE)
    public NoteDetail move(@PathVariable Long id, @RequestBody MoveRequest req, Authentication auth) {
        return notes.move(uid(auth), id, req.folderId());
    }

    @PostMapping("/{id}/sync")
    public SyncView sync(@PathVariable Long id, Authentication auth) {
        return notes.sync(uid(auth), id);
    }

    @DeleteMapping("/{id}")
    public ResponseEntity<Void> delete(@PathVariable Long id, Authentication auth) {
        notes.delete(uid(auth), id);
        return ResponseEntity.noContent().build();
    }

    // ---- folders

    @PostMapping(value = "/folders", consumes = MediaType.APPLICATION_JSON_VALUE)
    public FolderView createFolder(@Valid @RequestBody FolderCreate req, Authentication auth) {
        return notes.createFolder(uid(auth), req);
    }

    @PatchMapping(value = "/folders/{id}", consumes = MediaType.APPLICATION_JSON_VALUE)
    public ResponseEntity<Void> renameFolder(@PathVariable Long id, @Valid @RequestBody FolderRename req, Authentication auth) {
        notes.renameFolder(uid(auth), id, req.name());
        return ResponseEntity.noContent().build();
    }

    @PostMapping(value = "/folders/{id}/move", consumes = MediaType.APPLICATION_JSON_VALUE)
    public ResponseEntity<Void> moveFolder(@PathVariable Long id, @RequestBody FolderMove req, Authentication auth) {
        notes.moveFolder(uid(auth), id, req.parentId());
        return ResponseEntity.noContent().build();
    }

    @DeleteMapping("/folders/{id}")
    public ResponseEntity<Void> deleteFolder(@PathVariable Long id, Authentication auth) {
        notes.deleteFolder(uid(auth), id);
        return ResponseEntity.noContent().build();
    }
}
