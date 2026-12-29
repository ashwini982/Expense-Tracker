package com.tracker.service;

import com.tracker.dao.TransactionDao;
import com.tracker.model.Transaction;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.sql.SQLException;
import java.util.*;

/**
 * Rule-based spending insights analyzer backed by JDBC TransactionDao.
 */
public class AIService {

    private final TransactionDao transactionDao;

    public AIService(TransactionDao transactionDao) {
        this.transactionDao = transactionDao;
    }

    public List<String> getSpendingInsights(Long userId) throws SQLException {
        List<Transaction> transactions = transactionDao.findByFilters(userId, null, null, null, null, null);
        List<String> insights = new ArrayList<>();

        if (transactions.isEmpty()) {
            insights.add("Welcome! Start recording your income and expenses to receive financial insights and saving tips.");
            return insights;
        }

        BigDecimal income = BigDecimal.ZERO;
        BigDecimal expenses = BigDecimal.ZERO;
        Map<String, BigDecimal> categoryExpenses = new HashMap<>();

        for (Transaction t : transactions) {
            if ("INCOME".equalsIgnoreCase(t.getType())) {
                income = income.add(t.getAmount());
            } else {
                expenses = expenses.add(t.getAmount());
                categoryExpenses.put(
                        t.getCategory(),
                        categoryExpenses.getOrDefault(t.getCategory(), BigDecimal.ZERO).add(t.getAmount())
                );
            }
        }

        if (income.compareTo(BigDecimal.ZERO) > 0) {
            BigDecimal ratio = expenses.multiply(new BigDecimal(100)).divide(income, 2, RoundingMode.HALF_UP);
            if (ratio.compareTo(new BigDecimal(90)) > 0) {
                insights.add("High Alert: You are spending " + ratio + "% of your total income. Consider pausing non-essential shopping and subscriptions.");
            } else if (ratio.compareTo(new BigDecimal(70)) > 0) {
                insights.add("Spending Trend: Expenses consume " + ratio + "% of your income. Aim for a 50/30/20 split (50% needs, 30% wants, 20% savings).");
            } else {
                BigDecimal savingsRate = new BigDecimal(100).subtract(ratio);
                insights.add("Healthy Cash Flow: Your savings rate is " + savingsRate + "%. Keep allocating surplus into savings goals.");
            }
        } else if (expenses.compareTo(BigDecimal.ZERO) > 0) {
            insights.add("Cash Flow Notice: You have logged $" + expenses + " in expenses with no recorded income yet.");
        }

        if (!categoryExpenses.isEmpty()) {
            Map.Entry<String, BigDecimal> maxEntry = null;
            for (Map.Entry<String, BigDecimal> entry : categoryExpenses.entrySet()) {
                if (maxEntry == null || entry.getValue().compareTo(maxEntry.getValue()) > 0) {
                    maxEntry = entry;
                }
            }
            if (maxEntry != null) {
                BigDecimal save15 = maxEntry.getValue().multiply(new BigDecimal("0.15")).setScale(2, RoundingMode.HALF_UP);
                insights.add(String.format("Category Spotlight: Top spending category is %s ($%s). Cutting this by 15%% saves $%s.",
                        maxEntry.getKey(), maxEntry.getValue().toPlainString(), save15.toPlainString()));
            }
        }

        if (categoryExpenses.containsKey("Food") && categoryExpenses.get("Food").compareTo(new BigDecimal("200")) > 0) {
            insights.add("Dining Tip: Food spending exceeds $200. Meal prepping can cut dining-out expenses significantly.");
        }
        if (categoryExpenses.containsKey("Shopping") && categoryExpenses.get("Shopping").compareTo(new BigDecimal("150")) > 0) {
            insights.add("Purchase Control: Try a 48-hour cooling-off rule before non-essential Shopping checkouts.");
        }
        if (categoryExpenses.containsKey("Bills") && categoryExpenses.get("Bills").compareTo(new BigDecimal("300")) > 0) {
            insights.add("Utility Saver: Review recurring subscriptions and energy usage to trim monthly Bills by 5-10%.");
        }

        if (insights.size() < 3) {
            insights.add("Finance Rule: Automate transferring 10% of every income entry into an emergency savings goal.");
        }

        return insights;
    }
}
