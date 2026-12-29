package com.tracker.config;

import com.tracker.dao.UserDao;
import com.tracker.model.User;
import com.tracker.util.SecurityUtil;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.sql.*;
import java.time.LocalDate;
import java.time.YearMonth;
import java.time.format.DateTimeFormatter;
import java.util.Optional;
import java.util.Random;

/**
 * Pure JDBC batch data seeder that populates 1,000 realistic transactions,
 * plus budgets, savings goals, and notifications for the demo workspace.
 */
public class DataSeeder {

    private static final String[] EXPENSE_CATS = {
            "Food", "Travel", "Shopping", "Bills", "Medical", "Education", "Entertainment", "Others"
    };
    private static final String[] INCOME_CATS = {
            "Salary", "Freelance", "Investments", "Gifts", "Others"
    };

    private static final String[][] EXPENSE_NOTES = {
            {"Supermarket grocery run", "Lunch cafe order", "Weekend dinner", "Coffee & bakery", "Fresh produce market"},
            {"Metro transit pass", "Airport cab ride", "Fuel station refill", "Highway toll & parking", "Train ticket booking"},
            {"Online electronics order", "Clothing store purchase", "Home essentials haul", "Bookstore pickup", "Weekend retail spend"},
            {"Monthly electricity bill", "Fiber internet invoice", "Mobile phone plan", "Water utility charge", "Cloud storage subscription"},
            {"Pharmacy prescription", "Dental checkup visit", "Health lab test", "Optical lens care", "Wellness clinic fee"},
            {"Online course renewal", "Technical textbook", "Workshop registration", "Certification fee", "Study materials"},
            {"Cinema tickets", "Music streaming plan", "Concert pass", "Weekend bowling", "Gaming store credit"},
            {"Household repair", "Courier shipping fee", "Pet supplies", "Charity donation", "Miscellaneous expense"}
    };

    private static final String[][] INCOME_NOTES = {
            {"Monthly base salary", "Bi-weekly payroll deposit", "Performance bonus payout"},
            {"Client UI project payout", "Consulting retainer fee", "Backend JDBC milestone"},
            {"Quarterly stock dividend", "Index fund distribution", "Fixed deposit interest"},
            {"Birthday gift transfer", "Family reimbursement", "Cashback reward"},
            {"Refund credit", "Side project payout", "Asset resale"}
    };

    /**
     * Automatically ensures the demo account exists and has 1,000 transactions on startup.
     */
    public static void seedDemoDataIfNeeded() {
        try {
            UserDao userDao = new UserDao();
            Optional<User> existingDemo = userDao.findByUsername("demo");
            User demoUser;
            if (existingDemo.isPresent()) {
                demoUser = existingDemo.get();
            } else {
                String hashed = SecurityUtil.hashPassword("demo123");
                demoUser = userDao.createUser("demo", "demo@copperflow.app", hashed);
                System.out.println("      Created demo user: demo / demo123");
            }

            long count = countUserTransactions(demoUser.getId());
            if (count == 0) {
                int inserted = seedForUser(demoUser.getId(), 1000);
                System.out.println("      Seeded " + inserted + " sample transactions (+ budgets & goals) for 'demo'.");
            } else {
                System.out.println("      Demo data already present (" + count + " transactions).");
            }
        } catch (Exception e) {
            System.err.println("      Warning: Demo data seeding skipped: " + e.getMessage());
        }
    }

    /**
     * Inserts targetCount transactions, budgets, savings goals, and notifications for a user via JDBC batch.
     */
    public static int seedForUser(Long userId, int targetCount) throws SQLException {
        Random rng = new Random(2026L + userId);
        LocalDate today = LocalDate.now();
        String currentMonth = YearMonth.now().format(DateTimeFormatter.ofPattern("yyyy-MM"));

        String txSql = "INSERT INTO transactions (user_id, amount, type, category, description, date) VALUES (?, ?, ?, ?, ?, ?)";
        String budgetSql = "INSERT IGNORE INTO budgets (user_id, category, limit_amount, month) VALUES (?, ?, ?, ?)";
        String goalSql = "INSERT INTO savings_goals (user_id, name, target_amount, current_amount, deadline) VALUES (?, ?, ?, ?, ?)";
        String notifSql = "INSERT INTO notifications (user_id, message, type, read_status) VALUES (?, ?, ?, ?)";

        try (Connection conn = DatabaseConfig.getConnection()) {
            boolean prevAuto = conn.getAutoCommit();
            conn.setAutoCommit(false);
            try {
                try (PreparedStatement ps = conn.prepareStatement(txSql)) {
                    for (int i = 0; i < targetCount; i++) {
                        // ~18% income, ~82% expense so net savings stay positive & realistic
                        boolean isIncome = (i % 6 == 0) || (rng.nextInt(100) < 6);
                        String type = isIncome ? "INCOME" : "EXPENSE";
                        String category;
                        String description;
                        BigDecimal amount;

                        if (isIncome) {
                            int catIdx = rng.nextInt(INCOME_CATS.length);
                            category = INCOME_CATS[catIdx];
                            String[] notes = INCOME_NOTES[catIdx];
                            description = notes[rng.nextInt(notes.length)];
                            double base = switch (category) {
                                case "Salary" -> 1200 + rng.nextDouble() * 2400;
                                case "Freelance" -> 250 + rng.nextDouble() * 950;
                                case "Investments" -> 80 + rng.nextDouble() * 450;
                                default -> 40 + rng.nextDouble() * 220;
                            };
                            amount = BigDecimal.valueOf(base).setScale(2, RoundingMode.HALF_UP);
                        } else {
                            int catIdx = rng.nextInt(EXPENSE_CATS.length);
                            category = EXPENSE_CATS[catIdx];
                            String[] notes = EXPENSE_NOTES[catIdx];
                            description = notes[rng.nextInt(notes.length)];
                            double base = switch (category) {
                                case "Bills" -> 35 + rng.nextDouble() * 190;
                                case "Shopping" -> 18 + rng.nextDouble() * 165;
                                case "Travel" -> 12 + rng.nextDouble() * 180;
                                case "Medical" -> 15 + rng.nextDouble() * 140;
                                case "Education" -> 20 + rng.nextDouble() * 150;
                                default -> 8 + rng.nextDouble() * 85;
                            };
                            amount = BigDecimal.valueOf(base).setScale(2, RoundingMode.HALF_UP);
                        }

                        // Spread across the last 180 days (~6 months)
                        int daysAgo = rng.nextInt(180);
                        LocalDate txDate = today.minusDays(daysAgo);

                        ps.setLong(1, userId);
                        ps.setBigDecimal(2, amount);
                        ps.setString(3, type);
                        ps.setString(4, category);
                        ps.setString(5, description);
                        ps.setDate(6, java.sql.Date.valueOf(txDate));
                        ps.addBatch();

                        if ((i + 1) % 250 == 0) {
                            ps.executeBatch();
                        }
                    }
                    ps.executeBatch();
                }

                // Budgets for current month
                String[][] sampleBudgets = {
                        {"Food", "900.00"},
                        {"Shopping", "800.00"},
                        {"Bills", "1100.00"},
                        {"Travel", "750.00"},
                        {"Entertainment", "450.00"},
                        {"Medical", "500.00"}
                };
                try (PreparedStatement ps = conn.prepareStatement(budgetSql)) {
                    for (String[] b : sampleBudgets) {
                        ps.setLong(1, userId);
                        ps.setString(2, b[0]);
                        ps.setBigDecimal(3, new BigDecimal(b[1]));
                        ps.setString(4, currentMonth);
                        ps.addBatch();
                    }
                    ps.executeBatch();
                }

                // Savings Goals
                try (PreparedStatement ps = conn.prepareStatement(goalSql)) {
                    addGoalBatch(ps, userId, "Emergency Fund", "10000.00", "6850.00", today.plusMonths(8));
                    addGoalBatch(ps, userId, "Workstation Upgrade", "2800.00", "1950.00", today.plusMonths(4));
                    addGoalBatch(ps, userId, "Annual Vacation", "4500.00", "2400.00", today.plusMonths(6));
                    addGoalBatch(ps, userId, "Starter Investment Pool", "5000.00", "5000.00", today.minusDays(5));
                    ps.executeBatch();
                }

                // Notifications
                try (PreparedStatement ps = conn.prepareStatement(notifSql)) {
                    addNotifBatch(ps, userId, "Loaded 1,000 sample ledger transactions into MySQL via JDBC.", "SYSTEM", false);
                    addNotifBatch(ps, userId, "Congratulations! You achieved your savings goal: Starter Investment Pool ($5000.00)", "SAVINGS_GOAL", false);
                    addNotifBatch(ps, userId, "Monthly category budgets are active for " + currentMonth + ".", "SYSTEM", true);
                    ps.executeBatch();
                }

                conn.commit();
                return targetCount;
            } catch (SQLException ex) {
                conn.rollback();
                throw ex;
            } finally {
                conn.setAutoCommit(prevAuto);
            }
        }
    }

    private static void addGoalBatch(PreparedStatement ps, Long userId, String name, String target,
                                     String current, LocalDate deadline) throws SQLException {
        ps.setLong(1, userId);
        ps.setString(2, name);
        ps.setBigDecimal(3, new BigDecimal(target));
        ps.setBigDecimal(4, new BigDecimal(current));
        ps.setDate(5, java.sql.Date.valueOf(deadline));
        ps.addBatch();
    }

    private static void addNotifBatch(PreparedStatement ps, Long userId, String msg, String type, boolean read) throws SQLException {
        ps.setLong(1, userId);
        ps.setString(2, msg);
        ps.setString(3, type);
        ps.setBoolean(4, read);
        ps.addBatch();
    }

    private static long countUserTransactions(Long userId) throws SQLException {
        String sql = "SELECT COUNT(*) FROM transactions WHERE user_id = ?";
        try (Connection conn = DatabaseConfig.getConnection();
             PreparedStatement ps = conn.prepareStatement(sql)) {
            ps.setLong(1, userId);
            try (ResultSet rs = ps.executeQuery()) {
                if (rs.next()) {
                    return rs.getLong(1);
                }
            }
        }
        return 0;
    }
}
