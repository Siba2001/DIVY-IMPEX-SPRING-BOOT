package com.divyimpex.service;

import com.divyimpex.entity.User;
import com.divyimpex.repository.UserRepository;
import com.divyimpex.security.TokenRevocationService;
import com.divyimpex.util.DateTimeUtil;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import java.util.Optional;
import java.util.Set;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
public class UserService {

    private static final Set<String> VALID_ROLES = Set.of("admin", "supervisor", "worker");

    private final UserRepository userRepository;
    private final PasswordEncoder passwordEncoder;
    private final DateTimeUtil dateTimeUtil;
    private final TokenRevocationService tokenRevocationService;

    public UserService(UserRepository userRepository,
                       PasswordEncoder passwordEncoder,
                       DateTimeUtil dateTimeUtil,
                       TokenRevocationService tokenRevocationService) {
        this.userRepository = userRepository;
        this.passwordEncoder = passwordEncoder;
        this.dateTimeUtil = dateTimeUtil;
        this.tokenRevocationService = tokenRevocationService;
    }

    public List<Map<String, Object>> getUsers() {
        return userRepository.findAll().stream().map(this::toSafeUserMap).toList();
    }

    @Transactional
    public Map<String, Object> createUser(Map<String, Object> data) {
        String username = str(data.get("username")).trim();
        String password = str(data.get("password")).trim();
        String name = str(data.get("name")).trim();
        String role = str(data.get("role")).trim().toLowerCase(Locale.ROOT);
        if (role.isEmpty()) role = "worker";
        String email = str(data.get("email")).trim();
        String workerId = str(data.get("workerId")).trim();

        if (username.isEmpty()) return Map.of("success", false, "message", "User ID is required.");
        if (password.length() < 4) return Map.of("success", false, "message", "Password must be at least 4 characters.");
        if (name.isEmpty()) return Map.of("success", false, "message", "Full Name is required.");
        if (!VALID_ROLES.contains(role)) return Map.of("success", false, "message", "Invalid role specified.");

        if (userRepository.findByUsernameIgnoreCase(username).isPresent()) {
            return Map.of("success", false, "message", "User ID \"" + username + "\" already exists in database!");
        }

        DateTimeUtil.FormattedTime timeInfo = dateTimeUtil.now();
        User user = new User();
        user.setId("usr-" + System.currentTimeMillis());
        user.setUsername(username);
        user.setPasswordHash(passwordEncoder.encode(password));
        user.setRole(role);
        user.setName(name);
        user.setEmail(email);
        user.setWorkerId(workerId.isEmpty() ? null : workerId);
        user.setStatus("ACTIVE");
        user.setCreatedAt(timeInfo.dateStr());

        userRepository.save(user);

        Map<String, Object> userOut = new LinkedHashMap<>();
        userOut.put("id", user.getId());
        userOut.put("username", user.getUsername());
        userOut.put("role", user.getRole());
        userOut.put("name", user.getName());
        userOut.put("email", user.getEmail());
        userOut.put("createdAt", user.getCreatedAt());

        return Map.of(
                "success", true,
                "message", "User account \"" + username + "\" created securely in database!",
                "user", userOut
        );
    }

    @Transactional
    public Map<String, Object> changeUserPassword(String rawUsername, String rawNewPassword) {
        String username = str(rawUsername).trim().toLowerCase(Locale.ROOT);
        String newPassword = str(rawNewPassword).trim();

        if (username.isEmpty()) return Map.of("success", false, "message", "User ID is required.");
        if (newPassword.length() < 4) {
            return Map.of("success", false, "message", "New password must be at least 4 characters.");
        }

        Optional<User> targetOpt = userRepository.findByUsernameIgnoreCase(username);
        if (targetOpt.isEmpty()) {
            return Map.of("success", false, "message", "User \"" + username + "\" not found in database.");
        }

        User target = targetOpt.get();
        target.setPasswordHash(passwordEncoder.encode(newPassword));
        userRepository.save(target);
        tokenRevocationService.revokeAllForUser(target.getUsername());

        return Map.of(
                "success", true,
                "username", target.getUsername(),
                "role", target.getRole() != null ? target.getRole().toLowerCase(Locale.ROOT) : "worker",
                "message", "Password for \"" + target.getUsername() + "\" successfully updated in database!"
        );
    }

    @Transactional
    public Map<String, Object> changeUserId(String rawOldUsername, String rawNewUsername) {
        String oldUsername = str(rawOldUsername).trim().toLowerCase(Locale.ROOT);
        String newUsername = str(rawNewUsername).trim();

        if (newUsername.isEmpty()) return Map.of("success", false, "message", "New User ID cannot be empty.");

        Optional<User> targetOpt = userRepository.findByUsernameIgnoreCase(oldUsername);
        if (targetOpt.isEmpty()) {
            return Map.of("success", false, "message", "Original User ID not found in database.");
        }

        if (userRepository.findByUsernameIgnoreCase(newUsername).isPresent()) {
            return Map.of("success", false, "message", "User ID \"" + newUsername + "\" is already taken in database!");
        }

        User target = targetOpt.get();
        target.setUsername(newUsername);
        userRepository.save(target);

        return Map.of(
                "success", true,
                "message", "User ID changed to \"" + newUsername + "\" in database!"
        );
    }

    @Transactional
    public Map<String, Object> deleteUser(String rawUsername) {
        String username = str(rawUsername).trim().toLowerCase(Locale.ROOT);
        Optional<User> targetOpt = userRepository.findByUsernameIgnoreCase(username);
        if (targetOpt.isEmpty()) {
            return Map.of("success", false, "message", "User not found in database.");
        }

        User target = targetOpt.get();
        if ("admin".equalsIgnoreCase(str(target.getRole()).trim()) && userRepository.countByRoleIgnoreCase("admin") <= 1) {
            return Map.of("success", false, "message", "Cannot delete the only remaining Admin account in database!");
        }

        userRepository.delete(target);
        return Map.of(
                "success", true,
                "message", "User \"" + target.getUsername() + "\" deleted from database."
        );
    }

    private Map<String, Object> toSafeUserMap(User u) {
        Map<String, Object> map = new LinkedHashMap<>();
        map.put("id", u.getId());
        map.put("username", u.getUsername());
        map.put("name", u.getName());
        map.put("role", u.getRole() != null ? u.getRole() : "worker");
        map.put("email", u.getEmail() != null ? u.getEmail() : "");
        map.put("workerId", u.getWorkerId() != null ? u.getWorkerId() : "");
        map.put("status", u.getStatus() != null ? u.getStatus() : "ACTIVE");
        map.put("createdAt", u.getCreatedAt() != null ? u.getCreatedAt() : "");
        return map;
    }

    private String str(Object obj) {
        return obj != null ? String.valueOf(obj) : "";
    }
}
