package com.tracker.server;

import com.sun.net.httpserver.HttpExchange;
import com.sun.net.httpserver.HttpHandler;
import com.tracker.config.DataSeeder;
import com.tracker.dao.*;
import com.tracker.model.*;
import com.tracker.service.AIService;
import com.tracker.util.JsonUtil;
import com.tracker.util.SecurityUtil;
import com.tracker.util.SimplePdfExporter;

import java.io.IOException;
import java.math.BigDecimal;
import java.math.RoundingMode;
import java.nio.charset.StandardCharsets;
import java.sql.SQLException;
import java.time.LocalDate;
import java.time.format.DateTimeFormatter;
import java.util.*;

/**
 * Pure Java REST API handler backed by JDBC DAOs and MySQL.
 */
public class ApiRouter implements HttpHandler {

    private final UserDao userDao = new UserDao();
    private final TransactionDao transactionDao = new TransactionDao();
    private final BudgetDao budgetDao = new BudgetDao();
    private final SavingsGoalDao savingsGoalDao = new SavingsGoalDao();
    private final NotificationDao notificationDao = new NotificationDao();
    private final AIService aiService = new AIService(transactionDao);

    @Override
    public void handle(HttpExchange exchange) throws IOException {
        String method = exchange.getRequestMethod().toUpperCase();
        if ("OPTIONS".equals(method)) {
            HttpHelper.addCorsHeaders(exchange);
            exchange.sendResponseHeaders(204, -1);
            return;
        }

        String path = exchange.getRequestURI().getPath();
        Map<String, String> query = HttpHelper.parseQueryParams(exchange.getRequestURI().getRawQuery());

        try {
            // Public Auth Endpoints
            if ("/api/auth/register".equals(path) && "POST".equals(method)) {
                handleRegister(exchange);
                return;
            }
            if ("/api/auth/login".equals(path) && "POST".equals(method)) {
                handleLogin(exchange);
                return;
            }
            if ("/api/auth/forgot-password".equals(path) && "POST".equals(method)) {
                handleForgotPassword(exchange);
                return;
            }
            if ("/api/auth/reset-password".equals(path) && "POST".equals(method)) {
                handleResetPassword(exchange);
                return;
            }

            // Protected Endpoints: Authenticate Token
            User currentUser = authenticate(exchange);
            if (currentUser == null) {
                HttpHelper.sendError(exchange, 401, "Unauthorized. Please sign in again.");
                return;
            }

            // Profile
            if ("/api/auth/profile".equals(path)) {
                if ("GET".equals(method)) {
                    HttpHelper.sendJson(exchange, 200, currentUser);
                    return;
                }
                if ("PUT".equals(method)) {
                    handleUpdateProfile(exchange, currentUser);
                    return;
                }
            }

            // Transactions
            if ("/api/transactions/seed".equals(path) && "POST".equals(method)) {
                int inserted = DataSeeder.seedForUser(currentUser.getId(), 1000);
                HttpHelper.sendJson(exchange, 200, Map.of(
                        "message", "Seeded " + inserted + " sample records into MySQL.",
                        "count", inserted
                ));
                return;
            }
            if ("/api/transactions/summary".equals(path) && "GET".equals(method)) {
                handleTransactionSummary(exchange, currentUser);
                return;
            }
            if ("/api/transactions/categories".equals(path) && "GET".equals(method)) {
                handleCategoryExpenses(exchange, currentUser, query);
                return;
            }
            if ("/api/transactions".equals(path)) {
                if ("GET".equals(method)) {
                    handleGetTransactions(exchange, currentUser, query);
                    return;
                }
                if ("POST".equals(method)) {
                    handleAddTransaction(exchange, currentUser);
                    return;
                }
            }
            if (path.startsWith("/api/transactions/")) {
                Long id = parseTrailingId(path, "/api/transactions/");
                if (id != null) {
                    if ("GET".equals(method)) {
                        Optional<Transaction> tx = transactionDao.findByIdAndUser(id, currentUser.getId());
                        if (tx.isPresent()) {
                            HttpHelper.sendJson(exchange, 200, tx.get());
                        } else {
                            HttpHelper.sendError(exchange, 404, "Transaction not found");
                        }
                        return;
                    }
                    if ("PUT".equals(method)) {
                        handleUpdateTransaction(exchange, currentUser, id);
                        return;
                    }
                    if ("DELETE".equals(method)) {
                        boolean deleted = transactionDao.delete(id, currentUser.getId());
                        if (deleted) {
                            HttpHelper.sendJson(exchange, 200, Map.of("message", "Transaction deleted successfully"));
                        } else {
                            HttpHelper.sendError(exchange, 404, "Transaction not found");
                        }
                        return;
                    }
                }
            }

            // Budgets
            if ("/api/budgets".equals(path)) {
                if ("GET".equals(method)) {
                    String month = query.get("month");
                    List<Budget> budgets = month != null
                            ? budgetDao.findByUserAndMonth(currentUser.getId(), month)
                            : budgetDao.findByUser(currentUser.getId());
                    HttpHelper.sendJson(exchange, 200, budgets);
                    return;
                }
                if ("POST".equals(method)) {
                    handleUpsertBudget(exchange, currentUser);
                    return;
                }
            }
            if (path.startsWith("/api/budgets/")) {
                Long id = parseTrailingId(path, "/api/budgets/");
                if (id != null && "DELETE".equals(method)) {
                    boolean deleted = budgetDao.delete(id, currentUser.getId());
                    if (deleted) {
                        HttpHelper.sendJson(exchange, 200, Map.of("message", "Budget limit deleted successfully"));
                    } else {
                        HttpHelper.sendError(exchange, 404, "Budget not found");
                    }
                    return;
                }
            }

            // Savings Goals
            if ("/api/goals".equals(path)) {
                if ("GET".equals(method)) {
                    HttpHelper.sendJson(exchange, 200, savingsGoalDao.findByUser(currentUser.getId()));
                    return;
                }
                if ("POST".equals(method)) {
                    handleAddGoal(exchange, currentUser);
                    return;
                }
            }
            if (path.startsWith("/api/goals/") && path.endsWith("/funds") && "POST".equals(method)) {
                String middle = path.substring("/api/goals/".length(), path.length() - "/funds".length());
                Long id = parseLongSafe(middle);
                if (id != null) {
                    handleAddGoalFunds(exchange, currentUser, id);
                    return;
                }
            }
            if (path.startsWith("/api/goals/")) {
                Long id = parseTrailingId(path, "/api/goals/");
                if (id != null) {
                    if ("GET".equals(method)) {
                        Optional<SavingsGoal> g = savingsGoalDao.findByIdAndUser(id, currentUser.getId());
                        if (g.isPresent()) {
                            HttpHelper.sendJson(exchange, 200, g.get());
                        } else {
                            HttpHelper.sendError(exchange, 404, "Savings goal not found");
                        }
                        return;
                    }
                    if ("PUT".equals(method)) {
                        handleUpdateGoal(exchange, currentUser, id);
                        return;
                    }
                    if ("DELETE".equals(method)) {
                        boolean deleted = savingsGoalDao.delete(id, currentUser.getId());
                        if (deleted) {
                            HttpHelper.sendJson(exchange, 200, Map.of("message", "Savings goal deleted successfully"));
                        } else {
                            HttpHelper.sendError(exchange, 404, "Savings goal not found");
                        }
                        return;
                    }
                }
            }

            // Notifications
            if ("/api/notifications".equals(path) && "GET".equals(method)) {
                boolean unreadOnly = "true".equalsIgnoreCase(query.get("unreadOnly"));
                HttpHelper.sendJson(exchange, 200, notificationDao.findByUser(currentUser.getId(), unreadOnly));
                return;
            }
            if ("/api/notifications/unread-count".equals(path) && "GET".equals(method)) {
                long count = notificationDao.countUnread(currentUser.getId());
                HttpHelper.sendJson(exchange, 200, Map.of("count", count));
                return;
            }
            if ("/api/notifications/read-all".equals(path) && "PUT".equals(method)) {
                notificationDao.markAllAsRead(currentUser.getId());
                HttpHelper.sendJson(exchange, 200, Map.of("message", "All notifications marked as read"));
                return;
            }
            if (path.startsWith("/api/notifications/") && path.endsWith("/read") && "PUT".equals(method)) {
                String middle = path.substring("/api/notifications/".length(), path.length() - "/read".length());
                Long id = parseLongSafe(middle);
                if (id != null) {
                    notificationDao.markAsRead(id, currentUser.getId());
                    HttpHelper.sendJson(exchange, 200, Map.of("message", "Notification marked as read"));
                    return;
                }
            }

            // Reports
            if ("/api/reports/csv".equals(path) && "GET".equals(method)) {
                handleExportCsv(exchange, currentUser, query);
                return;
            }
            if ("/api/reports/pdf".equals(path) && "GET".equals(method)) {
                handleExportPdf(exchange, currentUser, query);
                return;
            }

            // AI Insights
            if ("/api/ai/insights".equals(path) && "GET".equals(method)) {
                HttpHelper.sendJson(exchange, 200, aiService.getSpendingInsights(currentUser.getId()));
                return;
            }

            HttpHelper.sendError(exchange, 404, "Endpoint not found: " + path);
        } catch (IllegalArgumentException ex) {
            HttpHelper.sendError(exchange, 400, ex.getMessage());
        } catch (SQLException ex) {
            ex.printStackTrace();
            HttpHelper.sendError(exchange, 500, "Database error: " + ex.getMessage());
        } catch (Exception ex) {
            ex.printStackTrace();
            HttpHelper.sendError(exchange, 500, "Server error: " + ex.getMessage());
        }
    }

    private User authenticate(HttpExchange exchange) throws SQLException {
        String token = HttpHelper.getBearerToken(exchange);
        String username = SecurityUtil.validateAndGetUsername(token);
        if (username == null) return null;
        return userDao.findByUsername(username).orElse(null);
    }

    private void handleRegister(HttpExchange exchange) throws IOException, SQLException {
        Map<String, Object> body = JsonUtil.parseObject(HttpHelper.readBody(exchange));
        String username = trimOrNull(JsonUtil.getString(body, "username"));
        String email = trimOrNull(JsonUtil.getString(body, "email"));
        String password = JsonUtil.getString(body, "password");

        if (username == null || username.length() < 3) {
            HttpHelper.sendError(exchange, 400, "Username must be at least 3 characters.");
            return;
        }
        if (email == null || !email.contains("@")) {
            HttpHelper.sendError(exchange, 400, "Please enter a valid email address.");
            return;
        }
        if (password == null || password.length() < 6) {
            HttpHelper.sendError(exchange, 400, "Password must be at least 6 characters.");
            return;
        }
        if (userDao.existsByUsername(username)) {
            HttpHelper.sendError(exchange, 400, "Username is already taken!");
            return;
        }
        if (userDao.existsByEmail(email)) {
            HttpHelper.sendError(exchange, 400, "Email is already registered!");
            return;
        }

        String hashed = SecurityUtil.hashPassword(password);
        User created = userDao.createUser(username, email, hashed);
        String token = SecurityUtil.generateToken(created.getId(), created.getUsername());

        Map<String, Object> resp = new LinkedHashMap<>();
        resp.put("token", token);
        resp.put("id", created.getId());
        resp.put("username", created.getUsername());
        resp.put("email", created.getEmail());
        resp.put("avatar", created.getAvatar());
        HttpHelper.sendJson(exchange, 200, resp);
    }

    private void handleLogin(HttpExchange exchange) throws IOException, SQLException {
        Map<String, Object> body = JsonUtil.parseObject(HttpHelper.readBody(exchange));
        String username = trimOrNull(JsonUtil.getString(body, "username"));
        String password = JsonUtil.getString(body, "password");

        if (username == null || password == null) {
            HttpHelper.sendError(exchange, 400, "Username and password are required.");
            return;
        }

        Optional<User> userOpt = userDao.findByUsername(username);
        if (userOpt.isEmpty()) {
            HttpHelper.sendError(exchange, 401, "Invalid username or password.");
            return;
        }

        User user = userOpt.get();
        if (SecurityUtil.isLegacyBcryptHash(user.getPassword())) {
            HttpHelper.sendError(exchange, 401, "Account created before JDBC migration. Use Forgot Password to reset your password.");
            return;
        }
        if (!SecurityUtil.verifyPassword(password, user.getPassword())) {
            HttpHelper.sendError(exchange, 401, "Invalid username or password.");
            return;
        }

        String token = SecurityUtil.generateToken(user.getId(), user.getUsername());
        Map<String, Object> resp = new LinkedHashMap<>();
        resp.put("token", token);
        resp.put("id", user.getId());
        resp.put("username", user.getUsername());
        resp.put("email", user.getEmail());
        resp.put("avatar", user.getAvatar());
        HttpHelper.sendJson(exchange, 200, resp);
    }

    private void handleForgotPassword(HttpExchange exchange) throws IOException, SQLException {
        Map<String, Object> body = JsonUtil.parseObject(HttpHelper.readBody(exchange));
        String email = trimOrNull(JsonUtil.getString(body, "email"));
        if (email == null || userDao.findByEmail(email).isEmpty()) {
            HttpHelper.sendError(exchange, 400, "No account associated with this email address!");
            return;
        }
        String resetLink = "http://localhost:8080/#forgot-password?email=" + email + "&token=jdbc-reset-2026";
        HttpHelper.sendJson(exchange, 200, Map.of(
                "message", "Password reset verified. You can set a new password below.",
                "resetLink", resetLink
        ));
    }

    private void handleResetPassword(HttpExchange exchange) throws IOException, SQLException {
        Map<String, Object> body = JsonUtil.parseObject(HttpHelper.readBody(exchange));
        String email = trimOrNull(JsonUtil.getString(body, "email"));
        String password = JsonUtil.getString(body, "password");
        if (email == null || userDao.findByEmail(email).isEmpty()) {
            HttpHelper.sendError(exchange, 400, "Email not found!");
            return;
        }
        if (password == null || password.length() < 6) {
            HttpHelper.sendError(exchange, 400, "Password must be at least 6 characters.");
            return;
        }
        userDao.updatePasswordByEmail(email, SecurityUtil.hashPassword(password));
        HttpHelper.sendJson(exchange, 200, Map.of("message", "Password has been successfully updated."));
    }

    private void handleUpdateProfile(HttpExchange exchange, User currentUser) throws IOException, SQLException {
        Map<String, Object> body = JsonUtil.parseObject(HttpHelper.readBody(exchange));
        String newEmail = trimOrNull(JsonUtil.getString(body, "email"));
        String newPassword = JsonUtil.getString(body, "password");
        String avatar = JsonUtil.getString(body, "avatar");

        if (newEmail == null || !newEmail.contains("@")) {
            HttpHelper.sendError(exchange, 400, "Valid email is required.");
            return;
        }
        if (!newEmail.equalsIgnoreCase(currentUser.getEmail()) && userDao.existsByEmail(newEmail)) {
            HttpHelper.sendError(exchange, 400, "Email is already registered!");
            return;
        }
        String hashedPassword = null;
        if (newPassword != null && !newPassword.trim().isEmpty()) {
            if (newPassword.length() < 6) {
                HttpHelper.sendError(exchange, 400, "New password must be at least 6 characters.");
                return;
            }
            hashedPassword = SecurityUtil.hashPassword(newPassword);
        }

        User updated = userDao.updateProfile(currentUser.getId(), newEmail, hashedPassword, avatar);
        HttpHelper.sendJson(exchange, 200, updated);
    }

    private void handleGetTransactions(HttpExchange exchange, User user, Map<String, String> query) throws IOException, SQLException {
        LocalDate start = parseDateOrNull(query.get("startDate"));
        LocalDate end = parseDateOrNull(query.get("endDate"));
        List<Transaction> list = transactionDao.findByFilters(
                user.getId(), query.get("type"), query.get("category"), start, end, query.get("query")
        );
        HttpHelper.sendJson(exchange, 200, list);
    }

    private void handleAddTransaction(HttpExchange exchange, User user) throws IOException, SQLException {
        Map<String, Object> body = JsonUtil.parseObject(HttpHelper.readBody(exchange));
        Transaction tx = parseTransactionBody(body, user.getId());
        Transaction saved = transactionDao.create(tx);

        if ("EXPENSE".equalsIgnoreCase(saved.getType())) {
            checkAndAlertBudget(user.getId(), saved.getCategory(), saved.getDate());
        }
        HttpHelper.sendJson(exchange, 200, saved);
    }

    private void handleUpdateTransaction(HttpExchange exchange, User user, Long id) throws IOException, SQLException {
        Map<String, Object> body = JsonUtil.parseObject(HttpHelper.readBody(exchange));
        Transaction tx = parseTransactionBody(body, user.getId());
        Transaction saved = transactionDao.update(id, user.getId(), tx);

        if ("EXPENSE".equalsIgnoreCase(saved.getType())) {
            checkAndAlertBudget(user.getId(), saved.getCategory(), saved.getDate());
        }
        HttpHelper.sendJson(exchange, 200, saved);
    }

    private Transaction parseTransactionBody(Map<String, Object> body, Long userId) {
        BigDecimal amount = JsonUtil.getBigDecimal(body, "amount");
        String type = trimOrNull(JsonUtil.getString(body, "type"));
        String category = trimOrNull(JsonUtil.getString(body, "category"));
        String description = JsonUtil.getString(body, "description");
        LocalDate date = JsonUtil.getLocalDate(body, "date");

        if (amount == null || amount.compareTo(BigDecimal.ZERO) <= 0) {
            throw new IllegalArgumentException("Amount must be greater than zero.");
        }
        if (type == null || (!"INCOME".equalsIgnoreCase(type) && !"EXPENSE".equalsIgnoreCase(type))) {
            throw new IllegalArgumentException("Type must be INCOME or EXPENSE.");
        }
        if (category == null) {
            throw new IllegalArgumentException("Category is required.");
        }
        if (date == null) {
            date = LocalDate.now();
        }
        return new Transaction(null, userId, amount, type.toUpperCase(), category, description, date, null);
    }

    private void checkAndAlertBudget(Long userId, String category, LocalDate date) throws SQLException {
        String monthStr = date.format(DateTimeFormatter.ofPattern("yyyy-MM"));
        Optional<Budget> budgetOpt = budgetDao.findByUserCategoryAndMonth(userId, category, monthStr);
        if (budgetOpt.isPresent()) {
            Budget budget = budgetOpt.get();
            LocalDate startOfMonth = date.withDayOfMonth(1);
            LocalDate endOfMonth = date.withDayOfMonth(date.lengthOfMonth());
            BigDecimal spent = transactionDao.sumExpenseByCategoryAndDateBetween(userId, category, startOfMonth, endOfMonth);
            if (spent.compareTo(budget.getLimitAmount()) > 0) {
                String msg = String.format("Alert! You exceeded your %s monthly budget of $%s for %s. Total spent: $%s",
                        monthStr, budget.getLimitAmount().toPlainString(), category, spent.toPlainString());
                notificationDao.create(userId, msg, "BUDGET_EXCEEDED");
            }
        }
    }

    private void handleTransactionSummary(HttpExchange exchange, User user) throws IOException, SQLException {
        BigDecimal totalIncome = transactionDao.sumByUserAndType(user.getId(), "INCOME");
        BigDecimal totalExpenses = transactionDao.sumByUserAndType(user.getId(), "EXPENSE");
        BigDecimal remainingBalance = totalIncome.subtract(totalExpenses);

        LocalDate now = LocalDate.now();
        LocalDate startOfMonth = now.withDayOfMonth(1);
        LocalDate endOfMonth = now.withDayOfMonth(now.lengthOfMonth());

        BigDecimal mIncome = transactionDao.sumByUserTypeAndDateBetween(user.getId(), "INCOME", startOfMonth, endOfMonth);
        BigDecimal mExpenses = transactionDao.sumByUserTypeAndDateBetween(user.getId(), "EXPENSE", startOfMonth, endOfMonth);
        BigDecimal monthlySavings = mIncome.subtract(mExpenses);

        BigDecimal savingsRate = BigDecimal.ZERO;
        if (mIncome.compareTo(BigDecimal.ZERO) > 0) {
            savingsRate = monthlySavings.multiply(new BigDecimal(100)).divide(mIncome, 2, RoundingMode.HALF_UP);
        }

        List<Map<String, Object>> monthlyTrend = transactionDao.getMonthlyTrend(user.getId(), 6);

        Map<String, Object> summary = new LinkedHashMap<>();
        summary.put("totalIncome", totalIncome);
        summary.put("totalExpenses", totalExpenses);
        summary.put("remainingBalance", remainingBalance);
        summary.put("monthlySavings", monthlySavings);
        summary.put("savingsRate", savingsRate);
        summary.put("monthlyTrend", monthlyTrend);
        HttpHelper.sendJson(exchange, 200, summary);
    }

    private void handleCategoryExpenses(HttpExchange exchange, User user, Map<String, String> query) throws IOException, SQLException {
        LocalDate start = parseDateOrNull(query.get("startDate"));
        LocalDate end = parseDateOrNull(query.get("endDate"));
        Map<String, BigDecimal> summary = transactionDao.sumByCategoryForExpenses(user.getId(), start, end);
        HttpHelper.sendJson(exchange, 200, summary);
    }

    private void handleUpsertBudget(HttpExchange exchange, User user) throws IOException, SQLException {
        Map<String, Object> body = JsonUtil.parseObject(HttpHelper.readBody(exchange));
        String category = trimOrNull(JsonUtil.getString(body, "category"));
        BigDecimal limitAmount = JsonUtil.getBigDecimal(body, "limitAmount");
        String month = trimOrNull(JsonUtil.getString(body, "month"));

        if (category == null || limitAmount == null || limitAmount.compareTo(BigDecimal.ZERO) <= 0 || month == null) {
            HttpHelper.sendError(exchange, 400, "Category, positive limitAmount, and month (YYYY-MM) are required.");
            return;
        }
        Budget saved = budgetDao.upsert(user.getId(), category, limitAmount, month);
        HttpHelper.sendJson(exchange, 200, saved);
    }

    private void handleAddGoal(HttpExchange exchange, User user) throws IOException, SQLException {
        Map<String, Object> body = JsonUtil.parseObject(HttpHelper.readBody(exchange));
        String name = trimOrNull(JsonUtil.getString(body, "name"));
        BigDecimal target = JsonUtil.getBigDecimal(body, "targetAmount");
        BigDecimal current = JsonUtil.getBigDecimal(body, "currentAmount");
        LocalDate deadline = JsonUtil.getLocalDate(body, "deadline");

        if (name == null || target == null || target.compareTo(BigDecimal.ZERO) <= 0) {
            HttpHelper.sendError(exchange, 400, "Valid goal name and positive targetAmount are required.");
            return;
        }
        SavingsGoal goal = new SavingsGoal(null, user.getId(), name, target,
                current != null ? current : BigDecimal.ZERO, deadline, null);
        SavingsGoal saved = savingsGoalDao.create(goal);
        HttpHelper.sendJson(exchange, 200, saved);
    }

    private void handleUpdateGoal(HttpExchange exchange, User user, Long id) throws IOException, SQLException {
        Map<String, Object> body = JsonUtil.parseObject(HttpHelper.readBody(exchange));
        String name = trimOrNull(JsonUtil.getString(body, "name"));
        BigDecimal target = JsonUtil.getBigDecimal(body, "targetAmount");
        BigDecimal current = JsonUtil.getBigDecimal(body, "currentAmount");
        LocalDate deadline = JsonUtil.getLocalDate(body, "deadline");

        SavingsGoal details = new SavingsGoal(id, user.getId(), name, target, current, deadline, null);
        SavingsGoal saved = savingsGoalDao.update(id, user.getId(), details);
        if (saved.getCurrentAmount().compareTo(saved.getTargetAmount()) >= 0) {
            String msg = String.format("Congratulations! You achieved your savings goal: %s ($%s)",
                    saved.getName(), saved.getTargetAmount().toPlainString());
            notificationDao.create(user.getId(), msg, "SAVINGS_GOAL");
        }
        HttpHelper.sendJson(exchange, 200, saved);
    }

    private void handleAddGoalFunds(HttpExchange exchange, User user, Long id) throws IOException, SQLException {
        Map<String, Object> body = JsonUtil.parseObject(HttpHelper.readBody(exchange));
        BigDecimal amount = JsonUtil.getBigDecimal(body, "amount");
        if (amount == null || amount.compareTo(BigDecimal.ZERO) <= 0) {
            HttpHelper.sendError(exchange, 400, "Deposit amount must be positive.");
            return;
        }
        SavingsGoal saved = savingsGoalDao.addFunds(id, user.getId(), amount);
        if (saved.getCurrentAmount().compareTo(saved.getTargetAmount()) >= 0) {
            String msg = String.format("Congratulations! You achieved your savings goal: %s ($%s)",
                    saved.getName(), saved.getTargetAmount().toPlainString());
            notificationDao.create(user.getId(), msg, "SAVINGS_GOAL");
        }
        HttpHelper.sendJson(exchange, 200, saved);
    }

    private void handleExportCsv(HttpExchange exchange, User user, Map<String, String> query) throws IOException, SQLException {
        LocalDate start = parseDateOrNull(query.get("startDate"));
        LocalDate end = parseDateOrNull(query.get("endDate"));
        List<Transaction> list = transactionDao.findByFilters(
                user.getId(), query.get("type"), query.get("category"), start, end, query.get("query")
        );
        StringBuilder csv = new StringBuilder("Date,Type,Category,Description,Amount\n");
        for (Transaction t : list) {
            csv.append(t.getDate()).append(',');
            csv.append(t.getType()).append(',');
            csv.append(t.getCategory()).append(',');
            String desc = t.getDescription() != null ? t.getDescription().replace("\"", "\"\"") : "";
            csv.append('"').append(desc).append("\",");
            csv.append(t.getAmount().toPlainString()).append('\n');
        }
        HttpHelper.sendBytes(
                exchange, 200, "text/csv; charset=utf-8",
                "attachment; filename=transactions_report.csv",
                csv.toString().getBytes(StandardCharsets.UTF_8)
        );
    }

    private void handleExportPdf(HttpExchange exchange, User user, Map<String, String> query) throws IOException, SQLException {
        LocalDate start = parseDateOrNull(query.get("startDate"));
        LocalDate end = parseDateOrNull(query.get("endDate"));
        List<Transaction> list = transactionDao.findByFilters(
                user.getId(), query.get("type"), query.get("category"), start, end, query.get("query")
        );
        String title = (start != null && end != null)
                ? String.format("Transactions Report (%s to %s)", start, end)
                : "Filtered Transactions Report";
        byte[] pdfBytes = SimplePdfExporter.generateTransactionsPdf(user, list, title);
        HttpHelper.sendBytes(
                exchange, 200, "application/pdf",
                "attachment; filename=transactions_report.pdf",
                pdfBytes
        );
    }

    private static LocalDate parseDateOrNull(String s) {
        if (s == null || s.isBlank()) return null;
        String trimmed = s.trim();
        try {
            return LocalDate.parse(trimmed);
        } catch (java.time.format.DateTimeParseException ex) {
            // Clamp day-of-month if a client sends e.g. YYYY-MM-31 for a shorter month
            String[] parts = trimmed.split("-");
            if (parts.length == 3) {
                int y = Integer.parseInt(parts[0]);
                int m = Integer.parseInt(parts[1]);
                java.time.YearMonth ym = java.time.YearMonth.of(y, m);
                int d = Math.min(Integer.parseInt(parts[2]), ym.lengthOfMonth());
                return ym.atDay(d);
            }
            throw ex;
        }
    }

    private static Long parseTrailingId(String path, String prefix) {
        String sub = path.substring(prefix.length());
        if (sub.contains("/")) return null;
        return parseLongSafe(sub);
    }

    private static Long parseLongSafe(String s) {
        try {
            return Long.parseLong(s);
        } catch (NumberFormatException e) {
            return null;
        }
    }

    private static String trimOrNull(String s) {
        if (s == null) return null;
        String t = s.trim();
        return t.isEmpty() ? null : t;
    }
}
