package com.divyimpex.service;

import com.divyimpex.entity.User;
import com.divyimpex.repository.UserRepository;
import com.divyimpex.security.JwtTokenProvider;
import com.divyimpex.security.LegacyPasswordVerifier;
import com.divyimpex.security.UserPrincipal;
import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import java.util.Optional;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
public class AuthService {

    private final UserRepository userRepository;
    private final PasswordEncoder passwordEncoder;
    private final LegacyPasswordVerifier legacyPasswordVerifier;
    private final JwtTokenProvider jwtTokenProvider;
    private final String adminPortalKey;

    public AuthService(UserRepository userRepository,
                       PasswordEncoder passwordEncoder,
                       LegacyPasswordVerifier legacyPasswordVerifier,
                       JwtTokenProvider jwtTokenProvider,
                       @Value("${app.security.admin-portal-key:}") String adminPortalKey) {
        this.userRepository = userRepository;
        this.passwordEncoder = passwordEncoder;
        this.legacyPasswordVerifier = legacyPasswordVerifier;
        this.jwtTokenProvider = jwtTokenProvider;
        this.adminPortalKey = adminPortalKey != null ? adminPortalKey.trim() : "";
    }

    @Transactional
    public Map<String, Object> login(String rawUsername, String rawPassword) {
        String username = rawUsername != null ? rawUsername.trim().toLowerCase(Locale.ROOT) : "";
        String password = rawPassword != null ? rawPassword.trim() : "";

        if (username.isEmpty() || password.isEmpty()) {
            return Map.of("success", false, "message", "Username and password are required.");
        }

        Optional<User> foundOpt = userRepository.findByUsernameIgnoreCase(username);
        if (foundOpt.isEmpty()) {
            return Map.of("success", false, "message", "Invalid username or password!");
        }

        User found = foundOpt.get();
        if (found.getStatus() != null && !"ACTIVE".equalsIgnoreCase(found.getStatus().trim())) {
            return Map.of("success", false, "message", "This account has been deactivated. Contact Admin.");
        }

        if (!verifyAndUpgradePassword(found, password)) {
            return Map.of("success", false, "message", "Invalid username or password!");
        }

        String role = found.getRole() != null ? found.getRole().trim().toLowerCase(Locale.ROOT) : "worker";
        String workerId = found.getWorkerId() != null ? found.getWorkerId() : "";

        Map<String, Object> userPayload = new LinkedHashMap<>();
        userPayload.put("id", found.getId());
        userPayload.put("username", found.getUsername());
        userPayload.put("name", found.getName());
        userPayload.put("role", role);
        userPayload.put("email", found.getEmail() != null ? found.getEmail() : "");
        userPayload.put("workerId", workerId);
        userPayload.put("status", found.getStatus() != null ? found.getStatus() : "ACTIVE");

        UserPrincipal principal = new UserPrincipal(
                found.getId(), found.getUsername(), role, found.getName(), workerId, false
        );
        String token = jwtTokenProvider.generateToken(principal);

        Map<String, Object> res = new LinkedHashMap<>();
        res.put("success", true);
        res.put("user", userPayload);
        res.put("sessionToken", token);
        return res;
    }

    @Transactional
    public Map<String, Object> verifyAdminAccess(String rawKey) {
        String inputKey = rawKey != null ? rawKey.trim() : "";
        if (inputKey.isEmpty()) {
            return Map.of("success", false, "message", "Security key or admin password is required.");
        }

        if (!adminPortalKey.isEmpty() && MessageDigest.isEqual(
                inputKey.getBytes(StandardCharsets.UTF_8),
                adminPortalKey.getBytes(StandardCharsets.UTF_8))) {
            UserPrincipal portalPrincipal = new UserPrincipal(
                    "usr-admin-portal", "admin-portal", "admin", "Admin Portal", "", true
            );
            return Map.of(
                    "success", true,
                    "sessionToken", jwtTokenProvider.generateToken(portalPrincipal)
            );
        }

        List<User> allUsers = userRepository.findAll();
        for (User u : allUsers) {
            boolean isAdmin = u.getRole() != null && "admin".equalsIgnoreCase(u.getRole().trim());
            boolean isActive = u.getStatus() == null || "ACTIVE".equalsIgnoreCase(u.getStatus().trim());
            if (isAdmin && isActive && verifyAndUpgradePassword(u, inputKey)) {
                UserPrincipal principal = new UserPrincipal(
                        u.getId(), u.getUsername(), "admin", u.getName(),
                        u.getWorkerId() != null ? u.getWorkerId() : "", false
                );
                return Map.of(
                        "success", true,
                        "sessionToken", jwtTokenProvider.generateToken(principal)
                );
            }
        }

        return Map.of("success", false, "message", "Invalid security key or admin password!");
    }

    private boolean verifyAndUpgradePassword(User user, String rawPassword) {
        String stored = user.getPasswordHash();
        if (stored == null || stored.isBlank()) return false;

        if (stored.startsWith("$2a$") || stored.startsWith("$2b$") || stored.startsWith("$2y$")) {
            return passwordEncoder.matches(rawPassword, stored);
        }

        if (legacyPasswordVerifier.matchesLegacy(rawPassword, stored)) {
            user.setPasswordHash(passwordEncoder.encode(rawPassword));
            userRepository.save(user);
            return true;
        }
        return false;
    }
}
