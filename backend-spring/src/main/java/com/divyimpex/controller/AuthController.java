package com.divyimpex.controller;

import com.divyimpex.dto.ApiResponse;
import com.divyimpex.service.AuthService;
import java.util.Map;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/auth")
public class AuthController {

    private final AuthService authService;

    public AuthController(AuthService authService) {
        this.authService = authService;
    }

    @PostMapping("/login")
    public ApiResponse<Map<String, Object>> login(@RequestBody Map<String, Object> body) {
        String username = body.get("username") != null ? String.valueOf(body.get("username")) : "";
        String password = body.get("password") != null ? String.valueOf(body.get("password")) : "";
        return ApiResponse.ok(authService.login(username, password));
    }

    @PostMapping("/verify-admin-access")
    public ApiResponse<Map<String, Object>> verifyAdminAccess(@RequestBody Map<String, Object> body) {
        String key = body.get("key") != null ? String.valueOf(body.get("key")) : "";
        return ApiResponse.ok(authService.verifyAdminAccess(key));
    }
}
