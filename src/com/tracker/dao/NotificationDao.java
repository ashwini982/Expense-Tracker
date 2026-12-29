package com.tracker.dao;

import com.tracker.config.DatabaseConfig;
import com.tracker.model.Notification;

import java.sql.*;
import java.util.ArrayList;
import java.util.List;

public class NotificationDao {

    public Notification create(Long userId, String message, String type) throws SQLException {
        String sql = "INSERT INTO notifications (user_id, message, type, read_status) VALUES (?, ?, ?, FALSE)";
        try (Connection conn = DatabaseConfig.getConnection();
             PreparedStatement ps = conn.prepareStatement(sql, Statement.RETURN_GENERATED_KEYS)) {
            ps.setLong(1, userId);
            ps.setString(2, message);
            ps.setString(3, type);
            ps.executeUpdate();
            try (ResultSet keys = ps.getGeneratedKeys()) {
                if (keys.next()) {
                    return new Notification(keys.getLong(1), userId, message, type, false, null);
                }
            }
        }
        throw new SQLException("Failed to create notification");
    }

    public List<Notification> findByUser(Long userId, boolean unreadOnly) throws SQLException {
        String sql = unreadOnly
                ? "SELECT id, user_id, message, type, read_status, created_at FROM notifications WHERE user_id = ? AND read_status = FALSE ORDER BY created_at DESC"
                : "SELECT id, user_id, message, type, read_status, created_at FROM notifications WHERE user_id = ? ORDER BY created_at DESC";
        List<Notification> list = new ArrayList<>();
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

    public long countUnread(Long userId) throws SQLException {
        String sql = "SELECT COUNT(*) FROM notifications WHERE user_id = ? AND read_status = FALSE";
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

    public void markAsRead(Long id, Long userId) throws SQLException {
        String sql = "UPDATE notifications SET read_status = TRUE WHERE id = ? AND user_id = ?";
        try (Connection conn = DatabaseConfig.getConnection();
             PreparedStatement ps = conn.prepareStatement(sql)) {
            ps.setLong(1, id);
            ps.setLong(2, userId);
            ps.executeUpdate();
        }
    }

    public void markAllAsRead(Long userId) throws SQLException {
        String sql = "UPDATE notifications SET read_status = TRUE WHERE user_id = ? AND read_status = FALSE";
        try (Connection conn = DatabaseConfig.getConnection();
             PreparedStatement ps = conn.prepareStatement(sql)) {
            ps.setLong(1, userId);
            ps.executeUpdate();
        }
    }

    private Notification mapRow(ResultSet rs) throws SQLException {
        Timestamp ts = rs.getTimestamp("created_at");
        return new Notification(
                rs.getLong("id"),
                rs.getLong("user_id"),
                rs.getString("message"),
                rs.getString("type"),
                rs.getBoolean("read_status"),
                ts != null ? ts.toLocalDateTime() : null
        );
    }
}
