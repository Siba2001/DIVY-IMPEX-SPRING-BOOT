package com.divyimpex.config;

import com.divyimpex.entity.User;
import com.divyimpex.repository.UserRepository;
import com.divyimpex.util.DateTimeUtil;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.boot.ApplicationArguments;
import org.springframework.boot.ApplicationRunner;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Component;

@Component
public class AdminBootstrapRunner implements ApplicationRunner {

    private static final Logger log = LoggerFactory.getLogger(AdminBootstrapRunner.class);

    private final UserRepository userRepository;
    private final PasswordEncoder passwordEncoder;
    private final DateTimeUtil dateTimeUtil;

    @Value("${app.security.initial-admin-username:}")
    private String initialAdminUsername;

    @Value("${app.security.initial-admin-password:}")
    private String initialAdminPassword;

    @Value("${app.security.initial-admin-name:Admin Manager}")
    private String initialAdminName;

    @Value("${app.security.initial-admin-email:}")
    private String initialAdminEmail;

    public AdminBootstrapRunner(UserRepository userRepository,
                                PasswordEncoder passwordEncoder,
                                DateTimeUtil dateTimeUtil) {
        this.userRepository = userRepository;
        this.passwordEncoder = passwordEncoder;
        this.dateTimeUtil = dateTimeUtil;
    }

    @Override
    public void run(ApplicationArguments args) {
        if (userRepository.countByRoleIgnoreCase("admin") > 0) {
            return;
        }
        String username = initialAdminUsername != null ? initialAdminUsername.trim() : "";
        String password = initialAdminPassword != null ? initialAdminPassword.trim() : "";
        if (username.isEmpty() || password.isEmpty()) {
            log.info("No admin user found and INITIAL_ADMIN_USERNAME / INITIAL_ADMIN_PASSWORD not set.");
            return;
        }
        if (password.length() < 8) {
            log.warn("INITIAL_ADMIN_PASSWORD must be at least 8 characters long. Skipping admin bootstrap.");
            return;
        }

        User admin = new User();
        admin.setId("usr-admin-" + System.currentTimeMillis());
        admin.setUsername(username);
        admin.setPasswordHash(passwordEncoder.encode(password));
        admin.setRole("admin");
        admin.setName(initialAdminName != null && !initialAdminName.isBlank() ? initialAdminName.trim() : "Admin Manager");
        admin.setEmail(initialAdminEmail != null ? initialAdminEmail.trim() : "");
        admin.setStatus("ACTIVE");
        admin.setCreatedAt(dateTimeUtil.now().dateStr());

        userRepository.save(admin);
        log.info("Initial admin \"{}\" created securely.", username);
    }
}
