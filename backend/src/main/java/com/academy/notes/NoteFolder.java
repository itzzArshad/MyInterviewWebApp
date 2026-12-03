package com.academy.notes;

import jakarta.persistence.*;

import java.time.OffsetDateTime;

@Entity
@Table(name = "note_folder")
public class NoteFolder {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(name = "user_id", nullable = false)
    private Long userId;

    @Column(name = "parent_id")
    private Long parentId;

    @Column(nullable = false, length = 100)
    private String name;

    @Column(name = "sort_order", nullable = false)
    private int sortOrder;

    @Column(name = "created_at", nullable = false)
    private OffsetDateTime createdAt;

    protected NoteFolder() {
    }

    public NoteFolder(Long userId, Long parentId, String name) {
        this.userId = userId;
        this.parentId = parentId;
        this.name = name;
        this.createdAt = OffsetDateTime.now();
    }

    public Long getId() { return id; }
    public Long getUserId() { return userId; }
    public Long getParentId() { return parentId; }
    public String getName() { return name; }
    public int getSortOrder() { return sortOrder; }

    public void setParentId(Long parentId) { this.parentId = parentId; }
    public void setName(String name) { this.name = name; }
    public void setSortOrder(int sortOrder) { this.sortOrder = sortOrder; }
}
