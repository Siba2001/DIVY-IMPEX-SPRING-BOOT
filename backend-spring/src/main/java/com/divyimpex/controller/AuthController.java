package com.divyimpex.controller;

import com.divyimpex.dto.ApiResponse;
import com.divyimpex.security.JwtTokenProvider;
import com.divyimpex.security.TokenRevocationService;
import com.divyimpex.service.AuthService;
import io.jsonwebtoken.Claims;
import jakarta.servlet.http.HttpServletRequest;
import java.util.Map;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/auth")
public class AuthController {

    private final AuthService authService;
    private final JwtTokenProvider jwtTokenProvider;
    private final TokenRevocationService tokenRevocationService;

    public AuthController(AuthService authService,
                          JwtTokenProvider jwtTokenProvider,
                          TokenRevocationService tokenRevocationService) {
        this.authService = authService;
        this.jwtTokenProvider = jwtTokenProvider;
        this.tokenRevocationService = tokenRevocationService;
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

    @PostMapping("/logout")
    public ApiResponse<Map<String, Object>> logout(HttpServletRequest request) {
        String header = request.getHeader("Authorization");
        if (header != null && header.startsWith("Bearer ")) {
            String token = header.substring(7).trim();
            if (!token.isEmpty()) {
                try {
                    Claims claims = jwtTokenProvider.parseClaims(token);
                    long exp = claims.getExpiration() != null
                            ? claims.getExpiration().getTime()
                            : System.currentTimeMillis() + 43200000L;
                    tokenRevocationService.revoke(token, exp);
                } catch (Exception ignored) {
                    tokenRevocationService.revoke(token, System.currentTimeMillis() + 3600000L);
                }
            }
        }
        return ApiResponse.ok(Map.of("success", true, "message", "Session cleared and logged out."));
    }
}
