package com.academy.today;

import com.academy.auth.CurrentUser;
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

    public TodayController(TodayService today, CurrentUser currentUser) {
        this.today = today;
        this.currentUser = currentUser;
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
        return today.today(currentUser.require(auth));
    }
}
