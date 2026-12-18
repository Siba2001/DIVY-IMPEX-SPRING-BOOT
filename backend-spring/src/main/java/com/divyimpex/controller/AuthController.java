package com.divyimpex.controller;

import com.divyimpex.dto.ApiResponse;
import com.divyimpex.security.JwtTokenProvider;
import com.divyimpex.security.TokenRevocationService;
import com.divyimpex.security.UserPrincipal;
import com.divyimpex.service.AuthService;
import io.jsonwebtoken.Claims;
import jakarta.servlet.http.Cookie;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import java.time.Duration;
import java.util.LinkedHashMap;
import java.util.Map;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.HttpHeaders;
import org.springframework.http.ResponseCookie;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.web.csrf.CsrfToken;
import org.springframework.web.bind.annotation.GetMapping;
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
    private final String authCookieName;
    private final String portalCookieName;
    private final boolean cookieSecure;
    private final String cookieSameSite;
    private final long maxAgeSeconds;

    public AuthController(AuthService authService,
                          JwtTokenProvider jwtTokenProvider,
                          TokenRevocationService tokenRevocationService,
                          @Value("${app.auth.cookie.name:divy_auth_token}") String authCookieName,
                          @Value("${app.auth.cookie.portal-name:divy_portal_token}") String portalCookieName,
                          @Value("${app.auth.cookie.secure:true}") boolean cookieSecure,
                          @Value("${app.auth.cookie.same-site:Lax}") String cookieSameSite,
                          @Value("${app.auth.cookie.max-age-seconds:43200}") long maxAgeSeconds) {
        this.authService = authService;
        this.jwtTokenProvider = jwtTokenProvider;
        this.tokenRevocationService = tokenRevocationService;
        this.authCookieName = authCookieName;
        this.portalCookieName = portalCookieName;
        this.cookieSecure = cookieSecure;
        this.cookieSameSite = cookieSameSite;
        this.maxAgeSeconds = maxAgeSeconds;
    }

    private void addAuthCookie(HttpServletRequest request, HttpServletResponse response, String name, String value, long maxAge) {
        boolean isHttps = request.isSecure()
                || "https".equalsIgnoreCase(request.getHeader("X-Forwarded-Proto"));
        ResponseCookie cookie = ResponseCookie.from(name, value)
                .httpOnly(true)
                .secure(cookieSecure && isHttps)
                .sameSite(cookieSameSite)
                .path("/")
                .maxAge(Duration.ofSeconds(maxAge))
                .build();
        response.addHeader(HttpHeaders.SET_COOKIE, cookie.toString());
    }

    private void revokeToken(String token) {
        if (token == null || token.isBlank()) {
            return;
        }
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

    @GetMapping("/csrf")
    public ApiResponse<Map<String, Object>> csrf(CsrfToken csrfToken) {
        return ApiResponse.ok(Map.of(
                "token", csrfToken.getToken(),
                "headerName", csrfToken.getHeaderName()
        ));
    }

    @GetMapping("/me")
    public ApiResponse<Map<String, Object>> me(@AuthenticationPrincipal UserPrincipal principal) {
        Map<String, Object> user = new LinkedHashMap<>();
        user.put("id", principal.getId());
        user.put("username", principal.getUsername());
        user.put("name", principal.getName());
        user.put("role", principal.getRole());
        user.put("workerId", principal.getWorkerId() != null ? principal.getWorkerId() : "");
        user.put("isPortalSession", principal.isPortalSession());
        return ApiResponse.ok(Map.of(
                "authenticated", true,
                "user", user
        ));
    }

    @PostMapping("/login")
    public ApiResponse<Map<String, Object>> login(@RequestBody Map<String, Object> body,
                                                  HttpServletRequest request,
                                                  HttpServletResponse response) {
        String username = body.get("username") != null ? String.valueOf(body.get("username")) : "";
        String password = body.get("password") != null ? String.valueOf(body.get("password")) : "";
        Map<String, Object> result = new LinkedHashMap<>(authService.login(username, password));

        if (Boolean.TRUE.equals(result.get("success"))) {
            Object rawToken = result.remove("sessionToken");
            if (rawToken != null) {
                addAuthCookie(request, response, authCookieName, String.valueOf(rawToken), maxAgeSeconds);
            }
            result.put("expiresInSeconds", maxAgeSeconds);
        }
        return ApiResponse.ok(result);
    }

    @PostMapping("/verify-admin-access")
    public ApiResponse<Map<String, Object>> verifyAdminAccess(@RequestBody Map<String, Object> body,
                                                              HttpServletRequest request,
                                                              HttpServletResponse response) {
        String key = body.get("key") != null ? String.valueOf(body.get("key")) : "";
        Map<String, Object> result = new LinkedHashMap<>(authService.verifyAdminAccess(key));

        if (Boolean.TRUE.equals(result.get("success"))) {
            Object rawToken = result.remove("sessionToken");
            if (rawToken != null) {
                addAuthCookie(request, response, portalCookieName, String.valueOf(rawToken), Math.min(maxAgeSeconds, 3600L));
            }
        }
        return ApiResponse.ok(result);
    }

    @PostMapping("/logout")
    public ApiResponse<Map<String, Object>> logout(HttpServletRequest request,
                                                   HttpServletResponse response) {
        Cookie[] cookies = request.getCookies();
        if (cookies != null) {
            for (Cookie cookie : cookies) {
                if (authCookieName.equals(cookie.getName()) || portalCookieName.equals(cookie.getName())) {
                    revokeToken(cookie.getValue());
                }
            }
        }
        String header = request.getHeader("Authorization");
        if (header != null && header.startsWith("Bearer ")) {
            revokeToken(header.substring(7).trim());
        }

        addAuthCookie(request, response, authCookieName, "", 0);
        addAuthCookie(request, response, portalCookieName, "", 0);
        return ApiResponse.ok(Map.of("success", true, "message", "Session cleared and logged out."));
    }
}
