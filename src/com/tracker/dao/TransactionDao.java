package com.tracker.dao;

import com.tracker.config.DatabaseConfig;
import com.tracker.model.Transaction;

import java.math.BigDecimal;
import java.sql.*;
import java.time.LocalDate;
import java.time.YearMonth;
import java.time.format.DateTimeFormatter;
import java.util.*;

public class TransactionDao {

    public List<Transaction> findByFilters(Long userId, String type, String category,
                                           LocalDate startDate, LocalDate endDate, String query) throws SQLException {
        StringBuilder sql = new StringBuilder(
                "SELECT id, user_id, amount, type, category, description, date, created_at " +
                "FROM transactions WHERE user_id = ?"
        );
        List<Object> params = new ArrayList<>();
        params.add(userId);

        if (type != null && !type.isBlank()) {
            sql.append(" AND type = ?");
            params.add(type.trim().toUpperCase());
        }
        if (category != null && !category.isBlank()) {
            sql.append(" AND category = ?");
            params.add(category.trim());
        }
        if (startDate != null) {
            sql.append(" AND date >= ?");
            params.add(java.sql.Date.valueOf(startDate));
        }
        if (endDate != null) {
            sql.append(" AND date <= ?");
            params.add(java.sql.Date.valueOf(endDate));
        }
        if (query != null && !query.isBlank()) {
            sql.append(" AND (LOWER(COALESCE(description, '')) LIKE ? OR LOWER(category) LIKE ?)");
            String pattern = "%" + query.trim().toLowerCase() + "%";
            params.add(pattern);
            params.add(pattern);
        }
        sql.append(" ORDER BY date DESC, id DESC");

        List<Transaction> list = new ArrayList<>();
        try (Connection conn = DatabaseConfig.getConnection();
             PreparedStatement ps = conn.prepareStatement(sql.toString())) {
            for (int i = 0; i < params.size(); i++) {
                ps.setObject(i + 1, params.get(i));
            }
            try (ResultSet rs = ps.executeQuery()) {
                while (rs.next()) {
                    list.add(mapRow(rs));
                }
            }
        }
        return list;
    }

    public Optional<Transaction> findByIdAndUser(Long id, Long userId) throws SQLException {
        String sql = "SELECT id, user_id, amount, type, category, description, date, created_at " +
                     "FROM transactions WHERE id = ? AND user_id = ?";
        try (Connection conn = DatabaseConfig.getConnection();
             PreparedStatement ps = conn.prepareStatement(sql)) {
            ps.setLong(1, id);
            ps.setLong(2, userId);
            try (ResultSet rs = ps.executeQuery()) {
                if (rs.next()) {
                    return Optional.of(mapRow(rs));
                }
            }
        }
        return Optional.empty();
    }

    public Transaction create(Transaction tx) throws SQLException {
        String sql = "INSERT INTO transactions (user_id, amount, type, category, description, date) VALUES (?, ?, ?, ?, ?, ?)";
        try (Connection conn = DatabaseConfig.getConnection();
             PreparedStatement ps = conn.prepareStatement(sql, Statement.RETURN_GENERATED_KEYS)) {
            ps.setLong(1, tx.getUserId());
            ps.setBigDecimal(2, tx.getAmount());
            ps.setString(3, tx.getType().toUpperCase());
            ps.setString(4, tx.getCategory());
            ps.setString(5, tx.getDescription());
            ps.setDate(6, java.sql.Date.valueOf(tx.getDate()));
            ps.executeUpdate();
            try (ResultSet keys = ps.getGeneratedKeys()) {
                if (keys.next()) {
                    return findByIdAndUser(keys.getLong(1), tx.getUserId()).orElseThrow();
                }
            }
        }
        throw new SQLException("Failed to insert transaction");
    }

    public Transaction update(Long id, Long userId, Transaction details) throws SQLException {
        String sql = "UPDATE transactions SET amount = ?, type = ?, category = ?, description = ?, date = ? " +
                     "WHERE id = ? AND user_id = ?";
        try (Connection conn = DatabaseConfig.getConnection();
             PreparedStatement ps = conn.prepareStatement(sql)) {
            ps.setBigDecimal(1, details.getAmount());
            ps.setString(2, details.getType().toUpperCase());
            ps.setString(3, details.getCategory());
            ps.setString(4, details.getDescription());
            ps.setDate(5, java.sql.Date.valueOf(details.getDate()));
            ps.setLong(6, id);
            ps.setLong(7, userId);
            int affected = ps.executeUpdate();
            if (affected == 0) {
                throw new IllegalArgumentException("Transaction not found or unauthorized");
            }
        }
        return findByIdAndUser(id, userId).orElseThrow();
    }

    public boolean delete(Long id, Long userId) throws SQLException {
        String sql = "DELETE FROM transactions WHERE id = ? AND user_id = ?";
        try (Connection conn = DatabaseConfig.getConnection();
             PreparedStatement ps = conn.prepareStatement(sql)) {
            ps.setLong(1, id);
            ps.setLong(2, userId);
            return ps.executeUpdate() > 0;
        }
    }

    public BigDecimal sumByUserAndType(Long userId, String type) throws SQLException {
        String sql = "SELECT COALESCE(SUM(amount), 0) FROM transactions WHERE user_id = ? AND type = ?";
        try (Connection conn = DatabaseConfig.getConnection();
             PreparedStatement ps = conn.prepareStatement(sql)) {
            ps.setLong(1, userId);
            ps.setString(2, type);
            try (ResultSet rs = ps.executeQuery()) {
                if (rs.next()) {
                    BigDecimal val = rs.getBigDecimal(1);
                    return val != null ? val : BigDecimal.ZERO;
                }
            }
        }
        return BigDecimal.ZERO;
    }

    public BigDecimal sumByUserTypeAndDateBetween(Long userId, String type, LocalDate start, LocalDate end) throws SQLException {
        String sql = "SELECT COALESCE(SUM(amount), 0) FROM transactions WHERE user_id = ? AND type = ? AND date >= ? AND date <= ?";
        try (Connection conn = DatabaseConfig.getConnection();
             PreparedStatement ps = conn.prepareStatement(sql)) {
            ps.setLong(1, userId);
            ps.setString(2, type);
            ps.setDate(3, java.sql.Date.valueOf(start));
            ps.setDate(4, java.sql.Date.valueOf(end));
            try (ResultSet rs = ps.executeQuery()) {
                if (rs.next()) {
                    BigDecimal val = rs.getBigDecimal(1);
                    return val != null ? val : BigDecimal.ZERO;
                }
            }
        }
        return BigDecimal.ZERO;
    }

    public BigDecimal sumExpenseByCategoryAndDateBetween(Long userId, String category, LocalDate start, LocalDate end) throws SQLException {
        String sql = "SELECT COALESCE(SUM(amount), 0) FROM transactions " +
                     "WHERE user_id = ? AND type = 'EXPENSE' AND category = ? AND date >= ? AND date <= ?";
        try (Connection conn = DatabaseConfig.getConnection();
             PreparedStatement ps = conn.prepareStatement(sql)) {
            ps.setLong(1, userId);
            ps.setString(2, category);
            ps.setDate(3, java.sql.Date.valueOf(start));
            ps.setDate(4, java.sql.Date.valueOf(end));
            try (ResultSet rs = ps.executeQuery()) {
                if (rs.next()) {
                    BigDecimal val = rs.getBigDecimal(1);
                    return val != null ? val : BigDecimal.ZERO;
                }
            }
        }
        return BigDecimal.ZERO;
    }

    public Map<String, BigDecimal> sumByCategoryForExpenses(Long userId, LocalDate startDate, LocalDate endDate) throws SQLException {
        StringBuilder sql = new StringBuilder(
                "SELECT category, COALESCE(SUM(amount), 0) AS total FROM transactions WHERE user_id = ? AND type = 'EXPENSE'"
        );
        if (startDate != null && endDate != null) {
            sql.append(" AND date >= ? AND date <= ?");
        }
        sql.append(" GROUP BY category");

        Map<String, BigDecimal> result = new LinkedHashMap<>();
        try (Connection conn = DatabaseConfig.getConnection();
             PreparedStatement ps = conn.prepareStatement(sql.toString())) {
            ps.setLong(1, userId);
            if (startDate != null && endDate != null) {
                ps.setDate(2, java.sql.Date.valueOf(startDate));
                ps.setDate(3, java.sql.Date.valueOf(endDate));
            }
            try (ResultSet rs = ps.executeQuery()) {
                while (rs.next()) {
                    result.put(rs.getString("category"), rs.getBigDecimal("total"));
                }
            }
        }
        return result;
    }

    public List<Map<String, Object>> getMonthlyTrend(Long userId, int monthCount) throws SQLException {
        YearMonth current = YearMonth.now();
        YearMonth startYm = current.minusMonths(monthCount - 1L);
        LocalDate startDate = startYm.atDay(1);

        String sql = "SELECT DATE_FORMAT(date, '%Y-%m') AS ym, type, COALESCE(SUM(amount), 0) AS total " +
                     "FROM transactions WHERE user_id = ? AND date >= ? GROUP BY ym, type";

        Map<String, BigDecimal> incomeMap = new HashMap<>();
        Map<String, BigDecimal> expenseMap = new HashMap<>();

        try (Connection conn = DatabaseConfig.getConnection();
             PreparedStatement ps = conn.prepareStatement(sql)) {
            ps.setLong(1, userId);
            ps.setDate(2, java.sql.Date.valueOf(startDate));
            try (ResultSet rs = ps.executeQuery()) {
                while (rs.next()) {
                    String ym = rs.getString("ym");
                    String type = rs.getString("type");
                    BigDecimal total = rs.getBigDecimal("total");
                    if ("INCOME".equalsIgnoreCase(type)) {
                        incomeMap.put(ym, total);
                    } else {
                        expenseMap.put(ym, total);
                    }
                }
            }
        }

        List<Map<String, Object>> series = new ArrayList<>();
        DateTimeFormatter ymFmt = DateTimeFormatter.ofPattern("yyyy-MM");
        DateTimeFormatter labelFmt = DateTimeFormatter.ofPattern("MMM");
        for (int i = 0; i < monthCount; i++) {
            YearMonth ym = startYm.plusMonths(i);
            String key = ym.format(ymFmt);
            BigDecimal inc = incomeMap.getOrDefault(key, BigDecimal.ZERO);
            BigDecimal exp = expenseMap.getOrDefault(key, BigDecimal.ZERO);
            Map<String, Object> point = new LinkedHashMap<>();
            point.put("month", key);
            point.put("name", ym.format(labelFmt));
            point.put("income", inc);
            point.put("expense", exp);
            point.put("savings", inc.subtract(exp));
            series.add(point);
        }
        return series;
    }

    private Transaction mapRow(ResultSet rs) throws SQLException {
        java.sql.Date d = rs.getDate("date");
        Timestamp ts = rs.getTimestamp("created_at");
        return new Transaction(
                rs.getLong("id"),
                rs.getLong("user_id"),
                rs.getBigDecimal("amount"),
                rs.getString("type"),
                rs.getString("category"),
                rs.getString("description"),
                d != null ? d.toLocalDate() : null,
                ts != null ? ts.toLocalDateTime() : null
        );
    }
}
