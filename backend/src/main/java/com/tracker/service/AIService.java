package com.tracker.service;

import com.tracker.model.Transaction;
import com.tracker.model.User;
import com.tracker.repository.TransactionRepository;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Service;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.util.*;

@Service
public class AIService {

    @Autowired
    private TransactionRepository transactionRepository;

    public List<String> getSpendingInsights(User user) {
        List<Transaction> transactions = transactionRepository.findByUserOrderByDateDesc(user);
        List<String> insights = new ArrayList<>();

        if (transactions.isEmpty()) {
            insights.add("Welcome! Start recording your income and expenses to receive AI-powered financial insights and saving tips.");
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
                categoryExpenses.put(t.getCategory(), categoryExpenses.getOrDefault(t.getCategory(), BigDecimal.ZERO).add(t.getAmount()));
            }
        }

        // Rule 1: Expense to Income Ratio
        if (income.compareTo(BigDecimal.ZERO) > 0) {
            BigDecimal ratio = expenses.multiply(new BigDecimal(100)).divide(income, 2, RoundingMode.HALF_UP);
            if (ratio.compareTo(new BigDecimal(90)) > 0) {
                insights.add("⚠️ High Alert: You are spending " + ratio + "% of your total income. It is highly recommended to pause non-essential shopping and subscriptions immediately.");
            } else if (ratio.compareTo(new BigDecimal(70)) > 0) {
                insights.add("📈 Critical Trend: Your expenses consume " + ratio + "% of your income. Standard guidelines suggest aiming for a 50/30/20 rule (50% needs, 30% wants, 20% savings).");
            } else {
                BigDecimal savingsRate = new BigDecimal(100).subtract(ratio);
                insights.add("🎉 Health Check: Excellent job! Your monthly savings rate is at " + savingsRate + "%. Keep investing these savings to accelerate your wealth building.");
            }
        } else if (expenses.compareTo(BigDecimal.ZERO) > 0) {
            insights.add("⚠️ cash Flow Warning: You have logged expenses totaling $" + expenses + " but haven't recorded any income yet. Try logging your salary or freelance payouts.");
        }

        // Rule 2: Top Expense Category Analysis
        if (!categoryExpenses.isEmpty()) {
            Map.Entry<String, BigDecimal> maxEntry = null;
            for (Map.Entry<String, BigDecimal> entry : categoryExpenses.entrySet()) {
                if (maxEntry == null || entry.getValue().compareTo(maxEntry.getValue()) > 0) {
                    maxEntry = entry;
                }
            }
            if (maxEntry != null) {
                String topCat = maxEntry.getKey();
                BigDecimal topCatAmt = maxEntry.getValue();
                insights.add(String.format("🛍️ Category Spotlight: Your biggest spending category is **%s** with a total of $%s. Reducing this by just 15%% would add $%s to your monthly savings.",
                        topCat, topCatAmt, topCatAmt.multiply(new BigDecimal("0.15")).setScale(2, RoundingMode.HALF_UP)));
            }
        }

        // Rule 3: General suggestions based on categories
        if (categoryExpenses.containsKey("Food") && categoryExpenses.get("Food").compareTo(new BigDecimal("200")) > 0) {
            insights.add("🍽️ Dining Tip: Food expenses represent a notable portion of your budget. Meal prepping on weekends could reduce your restaurant orders by 30%.");
        }
        if (categoryExpenses.containsKey("Shopping") && categoryExpenses.get("Shopping").compareTo(new BigDecimal("150")) > 0) {
            insights.add("💳 Purchase Control: To avoid impulsive purchases in Shopping, try waiting 48 hours before executing non-essential checkouts.");
        }
        if (categoryExpenses.containsKey("Bills") && categoryExpenses.get("Bills").compareTo(new BigDecimal("300")) > 0) {
            insights.add("🔌 Utility Saver: Your utility bills are higher than average. Unplugging inactive electronic devices and optimizing AC temperatures can shave off 5-10% from electricity costs.");
        }

        if (insights.size() < 3) {
            insights.add("💡 Finance rule: Set aside 10% of your earnings into an automated emergency fund before allocating funds for shopping or hobbies.");
        }

        return insights;
    }
}
