package com.academy.notes;

import com.academy.lesson.LessonDtos.SyncView;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;

import java.time.OffsetDateTime;
import java.util.List;

public final class NoteDtos {
    private NoteDtos() {
    }

    public record FolderView(Long id, Long parentId, String name, int noteCount) {
    }

    public record TagCount(String tag, int count) {
    }

    public record Tree(List<FolderView> folders, List<TagCount> tags, int total, int pinned, int favorites, int unfiled) {
    }

    public record FolderRef(Long id, String name) {
    }

    public record NoteSummary(Long id, String title, String summary, List<String> tags, Long folderId, String folderPath,
                              boolean pinned, boolean favorite, OffsetDateTime updatedAt, String conceptSlug, String conceptTitle) {
    }

    public record NoteDetail(Long id, String slug, String title, String summary, List<String> tags, Long folderId,
                             List<FolderRef> folderPath, boolean pinned, boolean favorite, OffsetDateTime createdAt,
                             OffsetDateTime updatedAt, String conceptSlug, String conceptTitle, String bodyMd,
                             String sourceMd, SyncView sync) {
    }

    public record Preview(boolean valid, String title, String summary, List<String> tags, int sections, String body,
                          List<String> errors, List<String> warnings) {
    }

    public record MarkdownRequest(@NotNull @Size(max = NoteParser.MAX_LENGTH) String markdown) {
    }

    /** sync false = saved in the database only (autosave while typing); the client asks for the GitHub copy when done. */
    public record CreateRequest(@NotNull @Size(max = NoteParser.MAX_LENGTH) String markdown, Long folderId,
                                String conceptSlug, @Size(max = 10) List<String> tags, Boolean sync) {
    }

    /** Every field optional; conceptSlug "" unlinks the topic. */
    public record UpdateRequest(@Size(max = NoteParser.MAX_LENGTH) String markdown, @Size(max = 10) List<String> tags,
                                Boolean pinned, Boolean favorite, String conceptSlug, Boolean sync) {
    }

    /** folderId null = move to the top level. */
    public record MoveRequest(Long folderId) {
    }

    public record FolderCreate(@NotBlank @Size(max = 100) String name, Long parentId) {
    }

    public record FolderRename(@NotBlank @Size(max = 100) String name) {
    }

    public record FolderMove(Long parentId) {
    }
}
