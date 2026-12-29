package com.tracker.controller;

import com.tracker.dto.GoalFundsRequest;
import com.tracker.model.SavingsGoal;
import com.tracker.model.User;
import com.tracker.service.SavingsGoalService;
import com.tracker.service.UserService;
import jakarta.validation.Valid;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api/goals")
public class SavingsGoalController {

    @Autowired
    private SavingsGoalService savingsGoalService;

    @Autowired
    private UserService userService;

    private User getCurrentUser() {
        Authentication authentication = SecurityContextHolder.getContext().getAuthentication();
        return (User) userService.loadUserByUsername(authentication.getName());
    }

    @GetMapping
    public ResponseEntity<List<SavingsGoal>> getGoals() {
        return ResponseEntity.ok(savingsGoalService.getGoalsForUser(getCurrentUser()));
    }

    @GetMapping("/{id}")
    public ResponseEntity<SavingsGoal> getGoalById(@PathVariable Long id) {
        return ResponseEntity.ok(savingsGoalService.getGoalById(id, getCurrentUser()));
    }

    @PostMapping
    public ResponseEntity<SavingsGoal> addGoal(@RequestBody SavingsGoal goal) {
        return ResponseEntity.ok(savingsGoalService.addGoal(getCurrentUser(), goal));
    }

    @PutMapping("/{id}")
    public ResponseEntity<SavingsGoal> updateGoal(@PathVariable Long id, @RequestBody SavingsGoal goal) {
        return ResponseEntity.ok(savingsGoalService.updateGoal(id, getCurrentUser(), goal));
    }

    @DeleteMapping("/{id}")
    public ResponseEntity<?> deleteGoal(@PathVariable Long id) {
        savingsGoalService.deleteGoal(id, getCurrentUser());
        return ResponseEntity.ok(Map.of("message", "Savings goal deleted successfully"));
    }

    @PostMapping("/{id}/funds")
    public ResponseEntity<SavingsGoal> addFunds(@PathVariable Long id, @Valid @RequestBody GoalFundsRequest request) {
        return ResponseEntity.ok(savingsGoalService.addFundsToGoal(id, getCurrentUser(), request.getAmount()));
    }
}
