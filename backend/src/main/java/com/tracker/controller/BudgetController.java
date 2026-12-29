package com.tracker.controller;

import com.tracker.model.Budget;
import com.tracker.model.User;
import com.tracker.service.BudgetService;
import com.tracker.service.UserService;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api/budgets")
public class BudgetController {

    @Autowired
    private BudgetService budgetService;

    @Autowired
    private UserService userService;

    private User getCurrentUser() {
        Authentication authentication = SecurityContextHolder.getContext().getAuthentication();
        return (User) userService.loadUserByUsername(authentication.getName());
    }

    @GetMapping
    public ResponseEntity<List<Budget>> getBudgets(@RequestParam(required = false) String month) {
        User user = getCurrentUser();
        List<Budget> budgets;
        if (month != null) {
            budgets = budgetService.getBudgetsForUserAndMonth(user, month);
        } else {
            budgets = budgetService.getBudgetsForUser(user);
        }
        return ResponseEntity.ok(budgets);
    }

    @PostMapping
    public ResponseEntity<Budget> addOrUpdateBudget(@RequestBody Budget budget) {
        Budget saved = budgetService.createOrUpdateBudget(
                getCurrentUser(), budget.getCategory(), budget.getLimitAmount(), budget.getMonth());
        return ResponseEntity.ok(saved);
    }

    @DeleteMapping("/{id}")
    public ResponseEntity<?> deleteBudget(@PathVariable Long id) {
        budgetService.deleteBudget(id, getCurrentUser());
        return ResponseEntity.ok(Map.of("message", "Budget limit deleted successfully"));
    }
}
