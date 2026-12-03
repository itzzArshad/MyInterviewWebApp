package com.academy.notes;

import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.Optional;

public interface NoteRepository extends JpaRepository<Note, Long> {

    List<Note> findByUserId(Long userId);

    Optional<Note> findByIdAndUserId(Long id, Long userId);

    Optional<Note> findByUserIdAndSlug(Long userId, String slug);

    boolean existsByUserIdAndSlug(Long userId, String slug);

    List<Note> findByUserIdAndFolderId(Long userId, Long folderId);

    List<Note> findByUserIdAndConceptId(Long userId, Long conceptId);
}
