package com.divyimpex.security;

import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import javax.crypto.Mac;
import javax.crypto.spec.SecretKeySpec;
import org.springframework.stereotype.Component;

/**
 * Supports verifying migrated Google Sheets password hashes
 * (pbkdf2_sha256$iters$salt$hex or legacy 64-char SHA-256)
 * so AuthService can transparently upgrade them to BCrypt on login.
 */
@Component
public class LegacyPasswordVerifier {

    public boolean matchesLegacy(String rawPassword, String storedHash) {
        if (rawPassword == null || storedHash == null) return false;
        String raw = rawPassword.trim();
        String stored = storedHash.trim();
        if (raw.isEmpty() || stored.isEmpty()) return false;

        if (stored.startsWith("pbkdf2_sha256$")) {
            String[] parts = stored.split("\\$");
            if (parts.length != 4) return false;
            try {
                int iterations = Integer.parseInt(parts[1]);
                String salt = parts[2];
                String expectedHex = parts[3];
                if (iterations < 1000 || salt.isEmpty() || expectedHex.isEmpty()) return false;
                String actualHex = pbkdf2HmacSha256Hex(raw, salt, iterations);
                return MessageDigest.isEqual(
                        actualHex.getBytes(StandardCharsets.UTF_8),
                        expectedHex.toLowerCase().getBytes(StandardCharsets.UTF_8)
                );
            } catch (Exception e) {
                return false;
            }
        }

        if (stored.matches("^[a-fA-F0-9]{64}$")) {
            try {
                MessageDigest md = MessageDigest.getInstance("SHA-256");
                byte[] digest = md.digest(raw.getBytes(StandardCharsets.UTF_8));
                String hex = toHex(digest);
                return MessageDigest.isEqual(
                        hex.getBytes(StandardCharsets.UTF_8),
                        stored.toLowerCase().getBytes(StandardCharsets.UTF_8)
                );
            } catch (Exception e) {
                return false;
            }
        }

        return false;
    }

    private String pbkdf2HmacSha256Hex(String password, String saltUtf8, int iterations) throws Exception {
        Mac mac = Mac.getInstance("HmacSHA256");
        mac.init(new SecretKeySpec(password.getBytes(StandardCharsets.UTF_8), "HmacSHA256"));

        byte[] saltBytes = saltUtf8.getBytes(StandardCharsets.UTF_8);
        byte[] block = new byte[saltBytes.length + 4];
        System.arraycopy(saltBytes, 0, block, 0, saltBytes.length);
        block[saltBytes.length] = 0;
        block[saltBytes.length + 1] = 0;
        block[saltBytes.length + 2] = 0;
        block[saltBytes.length + 3] = 1;

        byte[] u = mac.doFinal(block);
        byte[] t = u.clone();

        for (int i = 2; i <= iterations; i++) {
            u = mac.doFinal(u);
            for (int j = 0; j < t.length; j++) {
                t[j] ^= u[j];
            }
        }
        return toHex(t);
    }

    private String toHex(byte[] bytes) {
        StringBuilder sb = new StringBuilder(bytes.length * 2);
        for (byte b : bytes) {
            sb.append(String.format("%02x", b & 0xff));
        }
        return sb.toString();
    }
}
