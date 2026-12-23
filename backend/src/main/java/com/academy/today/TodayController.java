package com.academy.today;

import com.academy.auth.CurrentUser;
import com.academy.lesson.NewLessonImporter;
import org.springframework.security.core.Authentication;
import jakarta.validation.Valid;
import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/today")
public class TodayController {

    private final TodayService today;
    private final CurrentUser currentUser;
    private final NewLessonImporter newLessons;

    public TodayController(TodayService today, CurrentUser currentUser, NewLessonImporter newLessons) {
        this.today = today;
        this.currentUser = currentUser;
        this.newLessons = newLessons;
    }

    public record GoalRequest(@Min(1) @Max(7) int days) {
    }

    @PutMapping("/goal")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void setGoal(@Valid @RequestBody GoalRequest body, Authentication auth) {
        today.setWeeklyGoal(currentUser.require(auth).getId(), body.days());
    }

    @GetMapping
    public TodayService.TodayView get(Authentication auth) {
        TodayService.TodayView view = today.today(currentUser.require(auth));
        newLessons.checkSoon();
        return view;
    }
}
