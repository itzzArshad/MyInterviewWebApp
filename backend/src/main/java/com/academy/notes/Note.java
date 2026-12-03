package com.academy.notes;

import jakarta.persistence.*;

import java.time.OffsetDateTime;
import java.util.Arrays;
import java.util.List;

@Entity
@Table(name = "note")
public class Note {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(name = "user_id", nullable = false)
    private Long userId;

    @Column(name = "folder_id")
    private Long folderId;

    @Column(name = "concept_id")
    private Long conceptId;

    @Column(nullable = false, length = 120)
    private String slug;

    @Column(nullable = false, length = 200)
    private String title;

    @Column(length = 1000)
    private String summary;

    @Column(length = 1000)
    private String tags;

    @Column(name = "body_md", nullable = false, length = 1_000_000)
    private String bodyMd;

    @Column(name = "source_md", nullable = false, length = 1_000_000)
    private String sourceMd;

    @Column(nullable = false)
    private boolean pinned;

    @Column(nullable = false)
    private boolean favorite;

    @Column(name = "created_at", nullable = false)
    private OffsetDateTime createdAt;

    @Column(name = "updated_at", nullable = false)
    private OffsetDateTime updatedAt;

    @Column(name = "github_path", length = 500)
    private String githubPath;

    @Column(name = "github_sha", length = 64)
    private String githubSha;

    @Column(name = "github_synced_at")
    private OffsetDateTime githubSyncedAt;

    @Column(name = "github_error", length = 2000)
    private String githubError;

    protected Note() {
    }

    public Note(Long userId, String slug) {
        this.userId = userId;
        this.slug = slug;
        this.createdAt = OffsetDateTime.now();
        this.updatedAt = createdAt;
    }

    public List<String> tagList() {
        if (tags == null || tags.isBlank()) return List.of();
        return Arrays.stream(tags.split(",")).map(String::strip).filter(s -> !s.isEmpty()).toList();
    }

    public void touch() {
        this.updatedAt = OffsetDateTime.now();
    }

    public void markSynced(String path, String sha) {
        this.githubPath = path;
        this.githubSha = sha;
        this.githubSyncedAt = OffsetDateTime.now();
        this.githubError = null;
    }

    public void markSyncFailed(String error) {
        this.githubError = error == null ? "Unknown error" : error.substring(0, Math.min(error.length(), 1900));
    }

    public void clearGithub() {
        githubPath = null;
        githubSha = null;
        githubSyncedAt = null;
        githubError = null;
    }

    public Long getId() { return id; }
    public Long getUserId() { return userId; }
    public Long getFolderId() { return folderId; }
    public Long getConceptId() { return conceptId; }
    public String getSlug() { return slug; }
    public String getTitle() { return title; }
    public String getSummary() { return summary; }
    public String getTags() { return tags; }
    public String getBodyMd() { return bodyMd; }
    public String getSourceMd() { return sourceMd; }
    public boolean isPinned() { return pinned; }
    public boolean isFavorite() { return favorite; }
    public OffsetDateTime getCreatedAt() { return createdAt; }
    public OffsetDateTime getUpdatedAt() { return updatedAt; }
    public String getGithubPath() { return githubPath; }
    public String getGithubSha() { return githubSha; }
    public OffsetDateTime getGithubSyncedAt() { return githubSyncedAt; }
    public String getGithubError() { return githubError; }

    public void setFolderId(Long folderId) { this.folderId = folderId; }
    public void setConceptId(Long conceptId) { this.conceptId = conceptId; }
    public void setTitle(String title) { this.title = title; }
    public void setSummary(String summary) { this.summary = summary; }
    public void setTags(List<String> tags) { this.tags = tags == null || tags.isEmpty() ? null : String.join(",", tags); }
    public void setBodyMd(String bodyMd) { this.bodyMd = bodyMd; }
    public void setSourceMd(String sourceMd) { this.sourceMd = sourceMd; }
    public void setPinned(boolean pinned) { this.pinned = pinned; }
    public void setFavorite(boolean favorite) { this.favorite = favorite; }
}
