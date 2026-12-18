package com.divyimpex.security;

import com.divyimpex.entity.User;
import com.divyimpex.repository.UserRepository;
import io.jsonwebtoken.Claims;
import jakarta.servlet.FilterChain;
import jakarta.servlet.ServletException;
import jakarta.servlet.http.Cookie;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import java.io.IOException;
import java.util.List;
import java.util.Locale;
import java.util.Optional;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.authority.SimpleGrantedAuthority;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.stereotype.Component;
import org.springframework.web.filter.OncePerRequestFilter;

@Component
public class JwtAuthenticationFilter extends OncePerRequestFilter {

    private final JwtTokenProvider jwtTokenProvider;
    private final UserRepository userRepository;
    private final TokenRevocationService tokenRevocationService;
    private final String authCookieName;
    private final String portalCookieName;

    public JwtAuthenticationFilter(JwtTokenProvider jwtTokenProvider,
                                   UserRepository userRepository,
                                   TokenRevocationService tokenRevocationService,
                                   @Value("${app.auth.cookie.name:divy_auth_token}") String authCookieName,
                                   @Value("${app.auth.cookie.portal-name:divy_portal_token}") String portalCookieName) {
        this.jwtTokenProvider = jwtTokenProvider;
        this.userRepository = userRepository;
        this.tokenRevocationService = tokenRevocationService;
        this.authCookieName = authCookieName;
        this.portalCookieName = portalCookieName;
    }

    private String extractCookieValue(HttpServletRequest request, String name) {
        Cookie[] cookies = request.getCookies();
        if (cookies == null) {
            return null;
        }
        for (Cookie cookie : cookies) {
            if (name.equals(cookie.getName()) && cookie.getValue() != null && !cookie.getValue().isBlank()) {
                return cookie.getValue().trim();
            }
        }
        return null;
    }

    private String resolveToken(HttpServletRequest request) {
        String uri = request.getRequestURI();
        boolean isUserManagementPath = uri != null && uri.startsWith("/api/users");

        String authCookie = extractCookieValue(request, authCookieName);
        String portalCookie = extractCookieValue(request, portalCookieName);

        if (isUserManagementPath && portalCookie != null) {
            return portalCookie;
        }
        if (authCookie != null) {
            return authCookie;
        }
        if (portalCookie != null) {
            return portalCookie;
        }

        String header = request.getHeader("Authorization");
        if (header != null && header.startsWith("Bearer ")) {
            String bearer = header.substring(7).trim();
            if (!bearer.isEmpty()) {
                return bearer;
            }
        }
        return null;
    }

    @Override
    protected void doFilterInternal(HttpServletRequest request,
                                    HttpServletResponse response,
                                    FilterChain filterChain) throws ServletException, IOException {
        String token = resolveToken(request);
        if (token != null && !token.isEmpty()) {
            if (tokenRevocationService.isRevoked(token)) {
                SecurityContextHolder.clearContext();
                filterChain.doFilter(request, response);
                return;
            }
            try {
                Claims claims = jwtTokenProvider.parseClaims(token);
                Long iatMs = claims.get("iatMs", Long.class);
                long issuedAtMillis = iatMs != null
                        ? iatMs
                        : (claims.getIssuedAt() != null ? claims.getIssuedAt().getTime() : 0L);
                String tokenUsername = claims.get("username", String.class);
                if (tokenRevocationService.isUserTokenRevoked(tokenUsername, issuedAtMillis)) {
                    SecurityContextHolder.clearContext();
                    filterChain.doFilter(request, response);
                    return;
                }
                boolean isPortalSession = Boolean.TRUE.equals(claims.get("isPortalSession", Boolean.class));

                UserPrincipal principal;
                if (isPortalSession) {
                    principal = new UserPrincipal(
                            claims.get("id", String.class),
                            claims.get("username", String.class),
                            "admin",
                            claims.get("name", String.class),
                            "",
                            true
                    );
                } else {
                    String username = claims.get("username", String.class);
                    Optional<User> userOpt = userRepository.findByUsernameIgnoreCase(username != null ? username.trim() : "");
                    if (userOpt.isEmpty() || (userOpt.get().getStatus() != null && !"ACTIVE".equalsIgnoreCase(userOpt.get().getStatus()))) {
                        SecurityContextHolder.clearContext();
                        filterChain.doFilter(request, response);
                        return;
                    }
                    User u = userOpt.get();
                    String role = (u.getRole() != null ? u.getRole().trim().toLowerCase(Locale.ROOT) : "worker");
                    String workerId = u.getWorkerId() != null ? u.getWorkerId() : claims.get("workerId", String.class);
                    principal = new UserPrincipal(u.getId(), u.getUsername(), role, u.getName(), workerId != null ? workerId : "", false);
                }

                List<SimpleGrantedAuthority> authorities = List.of(
                        new SimpleGrantedAuthority("ROLE_" + principal.getRole().toUpperCase(Locale.ROOT))
                );
                UsernamePasswordAuthenticationToken auth =
                        new UsernamePasswordAuthenticationToken(principal, null, authorities);
                SecurityContextHolder.getContext().setAuthentication(auth);
            } catch (Exception ex) {
                SecurityContextHolder.clearContext();
            }
        }
        filterChain.doFilter(request, response);
    }
}
