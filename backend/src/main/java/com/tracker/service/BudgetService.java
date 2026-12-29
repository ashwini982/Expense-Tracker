package com.tracker.service;

import com.tracker.model.Budget;
import com.tracker.model.User;
import com.tracker.repository.BudgetRepository;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Service;

import java.math.BigDecimal;
import java.util.List;
import java.util.Optional;

@Service
public class BudgetService {

    @Autowired
    private BudgetRepository budgetRepository;

    public List<Budget> getBudgetsForUser(User user) {
        return budgetRepository.findByUser(user);
    }

    public List<Budget> getBudgetsForUserAndMonth(User user, String month) {
        return budgetRepository.findByUserAndMonth(user, month);
    }

    public Budget createOrUpdateBudget(User user, String category, BigDecimal limitAmount, String month) {
        Optional<Budget> existingOpt = budgetRepository.findByUserAndCategoryAndMonth(user, category, month);
        Budget budget;
        if (existingOpt.isPresent()) {
            budget = existingOpt.get();
            budget.setLimitAmount(limitAmount);
        } else {
            budget = Budget.builder()
                    .user(user)
                    .category(category)
                    .limitAmount(limitAmount)
                    .month(month)
                    .build();
        }
        return budgetRepository.save(budget);
    }

    public void deleteBudget(Long id, User user) {
        Budget budget = budgetRepository.findById(id)
                .orElseThrow(() -> new IllegalArgumentException("Budget not found!"));
        if (!budget.getUser().getId().equals(user.getId())) {
            throw new SecurityException("Unauthorized access to budget.");
        }
        budgetRepository.delete(budget);
    }

    public Optional<Budget> getBudgetByCategoryAndMonth(User user, String category, String month) {
        return budgetRepository.findByUserAndCategoryAndMonth(user, category, month);
    }
}
