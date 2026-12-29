package com.tracker.service;

import com.tracker.model.Budget;
import com.tracker.model.Transaction;
import com.tracker.model.User;
import com.tracker.repository.TransactionRepository;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Service;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.format.DateTimeFormatter;
import java.util.List;
import java.util.Optional;

@Service
public class TransactionService {

    @Autowired
    private TransactionRepository transactionRepository;

    @Autowired
    private BudgetService budgetService;

    @Autowired
    private NotificationService notificationService;

    public List<Transaction> getAllTransactions(User user) {
        return transactionRepository.findByUserOrderByDateDesc(user);
    }

    public List<Transaction> getTransactionsByFilters(User user, String type, String category, LocalDate startDate, LocalDate endDate, String query) {
        return transactionRepository.searchTransactions(user, type, category, startDate, endDate, query);
    }

    public Transaction getTransactionById(Long id, User user) {
        Transaction transaction = transactionRepository.findById(id)
                .orElseThrow(() -> new IllegalArgumentException("Transaction not found!"));
        if (!transaction.getUser().getId().equals(user.getId())) {
            throw new SecurityException("Unauthorized access to transaction.");
        }
        return transaction;
    }

    public Transaction addTransaction(User user, Transaction transaction) {
        transaction.setUser(user);
        Transaction saved = transactionRepository.save(transaction);

        // Check budget limits for expenses
        if ("EXPENSE".equalsIgnoreCase(saved.getType())) {
            checkAndAlertBudget(user, saved.getCategory(), saved.getDate());
        }

        return saved;
    }

    public Transaction updateTransaction(Long id, User user, Transaction transactionDetails) {
        Transaction transaction = getTransactionById(id, user);
        transaction.setAmount(transactionDetails.getAmount());
        transaction.setType(transactionDetails.getType());
        transaction.setCategory(transactionDetails.getCategory());
        transaction.setDescription(transactionDetails.getDescription());
        transaction.setDate(transactionDetails.getDate());

        Transaction saved = transactionRepository.save(transaction);

        if ("EXPENSE".equalsIgnoreCase(saved.getType())) {
            checkAndAlertBudget(user, saved.getCategory(), saved.getDate());
        }

        return saved;
    }

    public void deleteTransaction(Long id, User user) {
        Transaction transaction = getTransactionById(id, user);
        transactionRepository.delete(transaction);
    }

    public BigDecimal getTotalIncome(User user) {
        BigDecimal sum = transactionRepository.sumAmountByUserAndType(user, "INCOME");
        return sum != null ? sum : BigDecimal.ZERO;
    }

    public BigDecimal getTotalExpenses(User user) {
        BigDecimal sum = transactionRepository.sumAmountByUserAndType(user, "EXPENSE");
        return sum != null ? sum : BigDecimal.ZERO;
    }

    private void checkAndAlertBudget(User user, String category, LocalDate date) {
        String monthStr = date.format(DateTimeFormatter.ofPattern("yyyy-MM"));
        Optional<Budget> budgetOpt = budgetService.getBudgetByCategoryAndMonth(user, category, monthStr);
        
        if (budgetOpt.isPresent()) {
            Budget budget = budgetOpt.get();
            LocalDate startOfMonth = date.withDayOfMonth(1);
            LocalDate endOfMonth = date.withDayOfMonth(date.lengthOfMonth());
            
            BigDecimal currentExpenses = transactionRepository.sumAmountByUserAndTypeAndDateBetween(
                    user, "EXPENSE", startOfMonth, endOfMonth);
            
            if (currentExpenses != null && currentExpenses.compareTo(budget.getLimitAmount()) > 0) {
                String message = String.format("Alert! You have exceeded your monthly budget of $%s for %s. Total spent: $%s",
                        budget.getLimitAmount(), category, currentExpenses);
                notificationService.createNotification(user, message, "BUDGET_EXCEEDED");
            }
        }
    }
}
