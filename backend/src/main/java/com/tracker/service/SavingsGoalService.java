package com.tracker.service;

import com.tracker.model.SavingsGoal;
import com.tracker.model.User;
import com.tracker.repository.SavingsGoalRepository;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Service;

import java.math.BigDecimal;
import java.util.List;

@Service
public class SavingsGoalService {

    @Autowired
    private SavingsGoalRepository savingsGoalRepository;

    @Autowired
    private NotificationService notificationService;

    public List<SavingsGoal> getGoalsForUser(User user) {
        return savingsGoalRepository.findByUser(user);
    }

    public SavingsGoal getGoalById(Long id, User user) {
        SavingsGoal goal = savingsGoalRepository.findById(id)
                .orElseThrow(() -> new IllegalArgumentException("Savings goal not found!"));
        if (!goal.getUser().getId().equals(user.getId())) {
            throw new SecurityException("Unauthorized access to savings goal.");
        }
        return goal;
    }

    public SavingsGoal addGoal(User user, SavingsGoal goal) {
        goal.setUser(user);
        if (goal.getCurrentAmount() == null) {
            goal.setCurrentAmount(BigDecimal.ZERO);
        }
        return savingsGoalRepository.save(goal);
    }

    public SavingsGoal updateGoal(Long id, User user, SavingsGoal goalDetails) {
        SavingsGoal goal = getGoalById(id, user);
        goal.setName(goalDetails.getName());
        goal.setTargetAmount(goalDetails.getTargetAmount());
        goal.setCurrentAmount(goalDetails.getCurrentAmount());
        goal.setDeadline(goalDetails.getDeadline());

        SavingsGoal saved = savingsGoalRepository.save(goal);

        // Check if goal completed
        if (saved.getCurrentAmount().compareTo(saved.getTargetAmount()) >= 0) {
            String message = String.format("Congratulations! You have achieved your savings goal: %s ($%s)",
                    saved.getName(), saved.getTargetAmount());
            notificationService.createNotification(user, message, "SAVINGS_GOAL");
        }

        return saved;
    }

    public SavingsGoal addFundsToGoal(Long id, User user, BigDecimal amount) {
        SavingsGoal goal = getGoalById(id, user);
        BigDecimal newAmount = goal.getCurrentAmount().add(amount);
        goal.setCurrentAmount(newAmount);

        SavingsGoal saved = savingsGoalRepository.save(goal);

        if (saved.getCurrentAmount().compareTo(saved.getTargetAmount()) >= 0) {
            String message = String.format("Congratulations! You have achieved your savings goal: %s ($%s)",
                    saved.getName(), saved.getTargetAmount());
            notificationService.createNotification(user, message, "SAVINGS_GOAL");
        }

        return saved;
    }

    public void deleteGoal(Long id, User user) {
        SavingsGoal goal = getGoalById(id, user);
        savingsGoalRepository.delete(goal);
    }
}
