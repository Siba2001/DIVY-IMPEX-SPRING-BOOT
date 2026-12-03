package com.divyimpex.repository;

import com.divyimpex.entity.User;
import java.util.Optional;
import org.springframework.data.jpa.repository.JpaRepository;

public interface UserRepository extends JpaRepository<User, String> {
    Optional<User> findByUsernameIgnoreCase(String username);
    long countByRoleIgnoreCase(String role);
}
