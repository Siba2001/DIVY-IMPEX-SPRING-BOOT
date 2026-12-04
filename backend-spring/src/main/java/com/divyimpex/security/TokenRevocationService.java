package com.divyimpex.security;

import java.util.Map;
import java.util.concurrent.ConcurrentHashMap;
import org.springframework.stereotype.Service;

@Service
public class TokenRevocationService {

    private final Map<String, Long> revokedTokens = new ConcurrentHashMap<>();

    public void revoke(String token, long expiresAtMillis) {
        if (token == null || token.isBlank()) {
            return;
        }
        cleanupExpired();
        revokedTokens.put(token.trim(), expiresAtMillis);
    }

    public boolean isRevoked(String token) {
        if (token == null || token.isBlank()) {
            return false;
        }
        Long exp = revokedTokens.get(token.trim());
        if (exp == null) {
            return false;
        }
        if (System.currentTimeMillis() > exp) {
            revokedTokens.remove(token.trim());
            return false;
        }
        return true;
    }

    private void cleanupExpired() {
        long now = System.currentTimeMillis();
        revokedTokens.entrySet().removeIf(entry -> entry.getValue() < now);
    }
}
