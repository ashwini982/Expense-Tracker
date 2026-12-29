package com.tracker.dao;

import com.tracker.config.DatabaseConfig;
import com.tracker.model.Budget;

import java.math.BigDecimal;
import java.sql.*;
import java.util.ArrayList;
import java.util.List;
import java.util.Optional;

public class BudgetDao {

    public List<Budget> findByUser(Long userId) throws SQLException {
        String sql = "SELECT id, user_id, category, limit_amount, month, created_at FROM budgets WHERE user_id = ? ORDER BY month DESC, category ASC";
        List<Budget> list = new ArrayList<>();
        try (Connection conn = DatabaseConfig.getConnection();
             PreparedStatement ps = conn.prepareStatement(sql)) {
            ps.setLong(1, userId);
            try (ResultSet rs = ps.executeQuery()) {
                while (rs.next()) {
                    list.add(mapRow(rs));
                }
            }
        }
        return list;
    }

    public List<Budget> findByUserAndMonth(Long userId, String month) throws SQLException {
        String sql = "SELECT id, user_id, category, limit_amount, month, created_at FROM budgets WHERE user_id = ? AND month = ? ORDER BY category ASC";
        List<Budget> list = new ArrayList<>();
        try (Connection conn = DatabaseConfig.getConnection();
             PreparedStatement ps = conn.prepareStatement(sql)) {
            ps.setLong(1, userId);
            ps.setString(2, month);
            try (ResultSet rs = ps.executeQuery()) {
                while (rs.next()) {
                    list.add(mapRow(rs));
                }
            }
        }
        return list;
    }

    public Optional<Budget> findByUserCategoryAndMonth(Long userId, String category, String month) throws SQLException {
        String sql = "SELECT id, user_id, category, limit_amount, month, created_at FROM budgets WHERE user_id = ? AND category = ? AND month = ?";
        try (Connection conn = DatabaseConfig.getConnection();
             PreparedStatement ps = conn.prepareStatement(sql)) {
            ps.setLong(1, userId);
            ps.setString(2, category);
            ps.setString(3, month);
            try (ResultSet rs = ps.executeQuery()) {
                if (rs.next()) {
                    return Optional.of(mapRow(rs));
                }
            }
        }
        return Optional.empty();
    }

    public Budget upsert(Long userId, String category, BigDecimal limitAmount, String month) throws SQLException {
        Optional<Budget> existing = findByUserCategoryAndMonth(userId, category, month);
        if (existing.isPresent()) {
            String updateSql = "UPDATE budgets SET limit_amount = ? WHERE id = ? AND user_id = ?";
            try (Connection conn = DatabaseConfig.getConnection();
                 PreparedStatement ps = conn.prepareStatement(updateSql)) {
                ps.setBigDecimal(1, limitAmount);
                ps.setLong(2, existing.get().getId());
                ps.setLong(3, userId);
                ps.executeUpdate();
            }
            return findByUserCategoryAndMonth(userId, category, month).orElseThrow();
        } else {
            String insertSql = "INSERT INTO budgets (user_id, category, limit_amount, month) VALUES (?, ?, ?, ?)";
            try (Connection conn = DatabaseConfig.getConnection();
                 PreparedStatement ps = conn.prepareStatement(insertSql, Statement.RETURN_GENERATED_KEYS)) {
                ps.setLong(1, userId);
                ps.setString(2, category);
                ps.setBigDecimal(3, limitAmount);
                ps.setString(4, month);
                ps.executeUpdate();
            }
            return findByUserCategoryAndMonth(userId, category, month).orElseThrow();
        }
    }

    public boolean delete(Long id, Long userId) throws SQLException {
        String sql = "DELETE FROM budgets WHERE id = ? AND user_id = ?";
        try (Connection conn = DatabaseConfig.getConnection();
             PreparedStatement ps = conn.prepareStatement(sql)) {
            ps.setLong(1, id);
            ps.setLong(2, userId);
            return ps.executeUpdate() > 0;
        }
    }

    private Budget mapRow(ResultSet rs) throws SQLException {
        Timestamp ts = rs.getTimestamp("created_at");
        return new Budget(
                rs.getLong("id"),
                rs.getLong("user_id"),
                rs.getString("category"),
                rs.getBigDecimal("limit_amount"),
                rs.getString("month"),
                ts != null ? ts.toLocalDateTime() : null
        );
    }
}
