package com.academy.notes;

import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.Optional;

public interface NoteFolderRepository extends JpaRepository<NoteFolder, Long> {

    List<NoteFolder> findByUserIdOrderBySortOrderAscNameAsc(Long userId);

    Optional<NoteFolder> findByIdAndUserId(Long id, Long userId);

    List<NoteFolder> findByUserIdAndParentId(Long userId, Long parentId);
}
