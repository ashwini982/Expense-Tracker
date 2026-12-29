package com.tracker.util;

import javax.crypto.Mac;
import javax.crypto.SecretKeyFactory;
import javax.crypto.spec.PBEKeySpec;
import javax.crypto.spec.SecretKeySpec;
import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.security.SecureRandom;
import java.util.Base64;
import java.util.LinkedHashMap;
import java.util.Map;

/**
 * Pure JDK cryptographic utilities: PBKDF2 password hashing and HMAC-SHA256 JWT tokens.
 */
public class SecurityUtil {

    private static final String TOKEN_SECRET = "CopperFlowPureJavaJdbcSecretKeyForTracker2026AuthSecurity";
    private static final long TOKEN_EXPIRY_MS = 24L * 60 * 60 * 1000; // 24 hours
    private static final int PBKDF2_ITERATIONS = 65536;
    private static final int PBKDF2_KEY_LENGTH = 256;
    private static final SecureRandom RANDOM = new SecureRandom();

    public static String hashPassword(String rawPassword) {
        byte[] salt = new byte[16];
        RANDOM.nextBytes(salt);
        byte[] hash = pbkdf2(rawPassword.toCharArray(), salt);
        return "pbkdf2$" + Base64.getEncoder().encodeToString(salt) + "$" + Base64.getEncoder().encodeToString(hash);
    }

    public static boolean verifyPassword(String rawPassword, String storedHash) {
        if (storedHash == null || rawPassword == null) return false;
        if (!storedHash.startsWith("pbkdf2$")) {
            return false;
        }
        String[] parts = storedHash.split("\\$");
        if (parts.length != 3) return false;
        byte[] salt = Base64.getDecoder().decode(parts[1]);
        byte[] expectedHash = Base64.getDecoder().decode(parts[2]);
        byte[] actualHash = pbkdf2(rawPassword.toCharArray(), salt);
        return MessageDigest.isEqual(expectedHash, actualHash);
    }

    public static boolean isLegacyBcryptHash(String storedHash) {
        return storedHash != null && (storedHash.startsWith("$2a$") || storedHash.startsWith("$2b$") || storedHash.startsWith("$2y$"));
    }

    private static byte[] pbkdf2(char[] password, byte[] salt) {
        try {
            PBEKeySpec spec = new PBEKeySpec(password, salt, PBKDF2_ITERATIONS, PBKDF2_KEY_LENGTH);
            SecretKeyFactory skf = SecretKeyFactory.getInstance("PBKDF2WithHmacSHA256");
            return skf.generateSecret(spec).getEncoded();
        } catch (Exception e) {
            throw new RuntimeException("Failed to hash password", e);
        }
    }

    public static String generateToken(Long userId, String username) {
        try {
            String headerJson = "{\"alg\":\"HS256\",\"typ\":\"JWT\"}";
            Map<String, Object> payload = new LinkedHashMap<>();
            payload.put("sub", username);
            payload.put("userId", userId);
            payload.put("exp", System.currentTimeMillis() + TOKEN_EXPIRY_MS);
            String payloadJson = JsonUtil.toJson(payload);

            Base64.Encoder encoder = Base64.getUrlEncoder().withoutPadding();
            String headerB64 = encoder.encodeToString(headerJson.getBytes(StandardCharsets.UTF_8));
            String payloadB64 = encoder.encodeToString(payloadJson.getBytes(StandardCharsets.UTF_8));
            String signingInput = headerB64 + "." + payloadB64;
            String signature = signHmac(signingInput);

            return signingInput + "." + signature;
        } catch (Exception e) {
            throw new RuntimeException("Failed to generate auth token", e);
        }
    }

    public static String validateAndGetUsername(String token) {
        if (token == null || token.isBlank()) return null;
        try {
            String[] parts = token.split("\\.");
            if (parts.length != 3) return null;
            String signingInput = parts[0] + "." + parts[1];
            String expectedSig = signHmac(signingInput);
            if (!MessageDigest.isEqual(
                    expectedSig.getBytes(StandardCharsets.UTF_8),
                    parts[2].getBytes(StandardCharsets.UTF_8))) {
                return null;
            }
            String payloadJson = new String(Base64.getUrlDecoder().decode(parts[1]), StandardCharsets.UTF_8);
            Map<String, Object> payload = JsonUtil.parseObject(payloadJson);
            Object expObj = payload.get("exp");
            if (expObj instanceof Number num) {
                if (System.currentTimeMillis() > num.longValue()) {
                    return null;
                }
            } else {
                return null;
            }
            return JsonUtil.getString(payload, "sub");
        } catch (Exception e) {
            return null;
        }
    }

    private static String signHmac(String data) throws Exception {
        Mac mac = Mac.getInstance("HmacSHA256");
        SecretKeySpec keySpec = new SecretKeySpec(TOKEN_SECRET.getBytes(StandardCharsets.UTF_8), "HmacSHA256");
        mac.init(keySpec);
        byte[] raw = mac.doFinal(data.getBytes(StandardCharsets.UTF_8));
        return Base64.getUrlEncoder().withoutPadding().encodeToString(raw);
    }
}
