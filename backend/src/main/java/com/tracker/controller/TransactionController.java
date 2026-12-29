package com.tracker.controller;

import com.tracker.dto.DashboardSummary;
import com.tracker.model.Transaction;
import com.tracker.model.User;
import com.tracker.repository.TransactionRepository;
import com.tracker.service.TransactionService;
import com.tracker.service.UserService;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.format.annotation.DateTimeFormat;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.web.bind.annotation.*;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.time.LocalDate;
import java.util.HashMap;
import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api/transactions")
public class TransactionController {

    @Autowired
    private TransactionService transactionService;

    @Autowired
    private TransactionRepository transactionRepository;

    @Autowired
    private UserService userService;

    private User getCurrentUser() {
        Authentication authentication = SecurityContextHolder.getContext().getAuthentication();
        return (User) userService.loadUserByUsername(authentication.getName());
    }

    @GetMapping
    public ResponseEntity<List<Transaction>> getTransactions(
            @RequestParam(required = false) String type,
            @RequestParam(required = false) String category,
            @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate startDate,
            @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate endDate,
            @RequestParam(required = false) String query) {
        
        List<Transaction> list = transactionService.getTransactionsByFilters(
                getCurrentUser(), type, category, startDate, endDate, query);
        return ResponseEntity.ok(list);
    }

    @GetMapping("/{id}")
    public ResponseEntity<Transaction> getTransactionById(@PathVariable Long id) {
        return ResponseEntity.ok(transactionService.getTransactionById(id, getCurrentUser()));
    }

    @PostMapping
    public ResponseEntity<Transaction> addTransaction(@RequestBody Transaction transaction) {
        return ResponseEntity.ok(transactionService.addTransaction(getCurrentUser(), transaction));
    }

    @PutMapping("/{id}")
    public ResponseEntity<Transaction> updateTransaction(@PathVariable Long id, @RequestBody Transaction transaction) {
        return ResponseEntity.ok(transactionService.updateTransaction(id, getCurrentUser(), transaction));
    }

    @DeleteMapping("/{id}")
    public ResponseEntity<?> deleteTransaction(@PathVariable Long id) {
        transactionService.deleteTransaction(id, getCurrentUser());
        return ResponseEntity.ok(Map.of("message", "Transaction deleted successfully"));
    }

    @GetMapping("/summary")
    public ResponseEntity<DashboardSummary> getSummary() {
        User user = getCurrentUser();
        BigDecimal totalIncome = transactionService.getTotalIncome(user);
        BigDecimal totalExpenses = transactionService.getTotalExpenses(user);
        BigDecimal remainingBalance = totalIncome.subtract(totalExpenses);

        // Monthly savings
        LocalDate startOfMonth = LocalDate.now().withDayOfMonth(1);
        LocalDate endOfMonth = LocalDate.now().withDayOfMonth(LocalDate.now().lengthOfMonth());
        
        BigDecimal monthlyIncome = transactionRepository.sumAmountByUserAndTypeAndDateBetween(
                user, "INCOME", startOfMonth, endOfMonth);
        BigDecimal monthlyExpenses = transactionRepository.sumAmountByUserAndTypeAndDateBetween(
                user, "EXPENSE", startOfMonth, endOfMonth);

        BigDecimal mIncome = monthlyIncome != null ? monthlyIncome : BigDecimal.ZERO;
        BigDecimal mExpenses = monthlyExpenses != null ? monthlyExpenses : BigDecimal.ZERO;
        BigDecimal monthlySavings = mIncome.subtract(mExpenses);

        BigDecimal savingsRate = BigDecimal.ZERO;
        if (mIncome.compareTo(BigDecimal.ZERO) > 0) {
            savingsRate = monthlySavings.multiply(new BigDecimal(100)).divide(mIncome, 2, RoundingMode.HALF_UP);
        }

        DashboardSummary summary = DashboardSummary.builder()
                .totalIncome(totalIncome)
                .totalExpenses(totalExpenses)
                .remainingBalance(remainingBalance)
                .monthlySavings(monthlySavings)
                .savingsRate(savingsRate)
                .build();

        return ResponseEntity.ok(summary);
    }

    @GetMapping("/categories")
    public ResponseEntity<?> getCategoryExpenses(
            @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate startDate,
            @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate endDate) {
        User user = getCurrentUser();
        List<Object[]> results;
        if (startDate != null && endDate != null) {
            results = transactionRepository.sumByCategoryForExpensesAndDateBetween(user, startDate, endDate);
        } else {
            results = transactionRepository.sumByCategoryForExpenses(user);
        }

        Map<String, BigDecimal> summary = new HashMap<>();
        for (Object[] r : results) {
            summary.put((String) r[0], (BigDecimal) r[1]);
        }
        return ResponseEntity.ok(summary);
    }
}
