package com.divyimpex.controller;

import com.divyimpex.dto.ApiResponse;
import com.divyimpex.service.UserService;
import java.util.List;
import java.util.Map;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/users")
@PreAuthorize("hasRole('ADMIN')")
public class UserController {

    private final UserService userService;

    public UserController(UserService userService) {
        this.userService = userService;
    }

    @GetMapping
    public ApiResponse<List<Map<String, Object>>> getUsers() {
        return ApiResponse.ok(userService.getUsers());
    }

    @PostMapping
    public ApiResponse<Map<String, Object>> createUser(@RequestBody Map<String, Object> body) {
        return ApiResponse.ok(userService.createUser(body));
    }

    @PutMapping("/password")
    public ApiResponse<Map<String, Object>> changeUserPassword(@RequestBody Map<String, Object> body) {
        String username = body.get("username") != null ? String.valueOf(body.get("username")) : "";
        String newPassword = body.get("newPassword") != null ? String.valueOf(body.get("newPassword")) : "";
        return ApiResponse.ok(userService.changeUserPassword(username, newPassword));
    }

    @PutMapping("/username")
    public ApiResponse<Map<String, Object>> changeUserId(@RequestBody Map<String, Object> body) {
        String oldUsername = body.get("oldUsername") != null ? String.valueOf(body.get("oldUsername")) : "";
        String newUsername = body.get("newUsername") != null ? String.valueOf(body.get("newUsername")) : "";
        return ApiResponse.ok(userService.changeUserId(oldUsername, newUsername));
    }

    @DeleteMapping("/{username}")
    public ApiResponse<Map<String, Object>> deleteUser(@PathVariable String username) {
        return ApiResponse.ok(userService.deleteUser(username));
    }
}
