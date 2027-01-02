package com.academy.quiz;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;

import java.util.Collection;
import java.util.List;

public interface QuizQuestionRepository extends JpaRepository<QuizQuestion, Long> {

    List<QuizQuestion> findByConceptId(Long conceptId);

    List<QuizQuestion> findByConceptIdAndActiveTrueOrderBySortOrder(Long conceptId);

    List<QuizQuestion> findByActiveTrueAndTypeIn(Collection<QuizQuestion.Type> types);

    /** A question without its texts: enough to choose one, and far cheaper than loading every question. */
    record Key(Long id, Long conceptId) {
    }

    /** Questions you pick an option for. */
    @Query("select new com.academy.quiz.QuizQuestionRepository$Key(q.id, q.conceptId) from QuizQuestion q "
            + "where q.active = true and q.optionsJson is not null and q.type in :types order by q.id")
    List<Key> findOptionKeys(Collection<QuizQuestion.Type> types);

    /** Questions you answer in your own words. */
    @Query("select new com.academy.quiz.QuizQuestionRepository$Key(q.id, q.conceptId) from QuizQuestion q "
            + "where q.active = true and q.correctAnswer is null and q.type in :types")
    List<Key> findOpenKeys(Collection<QuizQuestion.Type> types);

    long countByConceptIdAndActiveTrue(Long conceptId);

    /** [conceptId, count] for every concept that has active questions. */
    @Query("select q.conceptId, count(q) from QuizQuestion q where q.active = true group by q.conceptId")
    List<Object[]> countActiveByConcept();
}
