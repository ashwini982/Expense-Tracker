package com.tracker.dao;

import com.tracker.config.DatabaseConfig;
import com.tracker.model.SavingsGoal;

import java.math.BigDecimal;
import java.sql.*;
import java.util.ArrayList;
import java.util.List;
import java.util.Optional;

public class SavingsGoalDao {

    public List<SavingsGoal> findByUser(Long userId) throws SQLException {
        String sql = "SELECT id, user_id, name, target_amount, current_amount, deadline, created_at " +
                     "FROM savings_goals WHERE user_id = ? ORDER BY created_at DESC";
        List<SavingsGoal> list = new ArrayList<>();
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

    public Optional<SavingsGoal> findByIdAndUser(Long id, Long userId) throws SQLException {
        String sql = "SELECT id, user_id, name, target_amount, current_amount, deadline, created_at " +
                     "FROM savings_goals WHERE id = ? AND user_id = ?";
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

    public SavingsGoal create(SavingsGoal goal) throws SQLException {
        String sql = "INSERT INTO savings_goals (user_id, name, target_amount, current_amount, deadline) VALUES (?, ?, ?, ?, ?)";
        try (Connection conn = DatabaseConfig.getConnection();
             PreparedStatement ps = conn.prepareStatement(sql, Statement.RETURN_GENERATED_KEYS)) {
            ps.setLong(1, goal.getUserId());
            ps.setString(2, goal.getName());
            ps.setBigDecimal(3, goal.getTargetAmount());
            ps.setBigDecimal(4, goal.getCurrentAmount() != null ? goal.getCurrentAmount() : BigDecimal.ZERO);
            if (goal.getDeadline() != null) {
                ps.setDate(5, java.sql.Date.valueOf(goal.getDeadline()));
            } else {
                ps.setNull(5, Types.DATE);
            }
            ps.executeUpdate();
            try (ResultSet keys = ps.getGeneratedKeys()) {
                if (keys.next()) {
                    return findByIdAndUser(keys.getLong(1), goal.getUserId()).orElseThrow();
                }
            }
        }
        throw new SQLException("Failed to create savings goal");
    }

    public SavingsGoal update(Long id, Long userId, SavingsGoal details) throws SQLException {
        String sql = "UPDATE savings_goals SET name = ?, target_amount = ?, current_amount = ?, deadline = ? WHERE id = ? AND user_id = ?";
        try (Connection conn = DatabaseConfig.getConnection();
             PreparedStatement ps = conn.prepareStatement(sql)) {
            ps.setString(1, details.getName());
            ps.setBigDecimal(2, details.getTargetAmount());
            ps.setBigDecimal(3, details.getCurrentAmount());
            if (details.getDeadline() != null) {
                ps.setDate(4, java.sql.Date.valueOf(details.getDeadline()));
            } else {
                ps.setNull(4, Types.DATE);
            }
            ps.setLong(5, id);
            ps.setLong(6, userId);
            int affected = ps.executeUpdate();
            if (affected == 0) {
                throw new IllegalArgumentException("Savings goal not found");
            }
        }
        return findByIdAndUser(id, userId).orElseThrow();
    }

    public SavingsGoal addFunds(Long id, Long userId, BigDecimal amount) throws SQLException {
        String sql = "UPDATE savings_goals SET current_amount = COALESCE(current_amount, 0) + ? WHERE id = ? AND user_id = ?";
        try (Connection conn = DatabaseConfig.getConnection();
             PreparedStatement ps = conn.prepareStatement(sql)) {
            ps.setBigDecimal(1, amount);
            ps.setLong(2, id);
            ps.setLong(3, userId);
            int affected = ps.executeUpdate();
            if (affected == 0) {
                throw new IllegalArgumentException("Savings goal not found");
            }
        }
        return findByIdAndUser(id, userId).orElseThrow();
    }

    public boolean delete(Long id, Long userId) throws SQLException {
        String sql = "DELETE FROM savings_goals WHERE id = ? AND user_id = ?";
        try (Connection conn = DatabaseConfig.getConnection();
             PreparedStatement ps = conn.prepareStatement(sql)) {
            ps.setLong(1, id);
            ps.setLong(2, userId);
            return ps.executeUpdate() > 0;
        }
    }

    private SavingsGoal mapRow(ResultSet rs) throws SQLException {
        java.sql.Date d = rs.getDate("deadline");
        Timestamp ts = rs.getTimestamp("created_at");
        return new SavingsGoal(
                rs.getLong("id"),
                rs.getLong("user_id"),
                rs.getString("name"),
                rs.getBigDecimal("target_amount"),
                rs.getBigDecimal("current_amount"),
                d != null ? d.toLocalDate() : null,
                ts != null ? ts.toLocalDateTime() : null
        );
    }
}
