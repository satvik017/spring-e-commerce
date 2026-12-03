package com.ecommerce.app.security;

import com.ecommerce.app.dto.ApiResponse;
import com.ecommerce.app.enums.UserRole;
import com.ecommerce.app.exception.ForbiddenException;
import com.ecommerce.app.exception.UnauthorizedException;
import com.fasterxml.jackson.databind.ObjectMapper;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import org.springframework.http.HttpMethod;
import org.springframework.http.MediaType;
import org.springframework.stereotype.Component;
import org.springframework.web.servlet.HandlerInterceptor;

/**
 * Enforces bearer JWT validation and role-based access control across /api/** endpoints.
 * Public access is limited to auth endpoints and read-only catalog queries; Admin/Manager
 * privileges are required for catalog writes, user management, and dashboard metrics.
 */
@Component
public class AuthInterceptor implements HandlerInterceptor {

    public static final String ATTR_USER_ID = "AUTH_USER_ID";
    public static final String ATTR_USER_ROLE = "AUTH_USER_ROLE";

    private final JwtTokenProvider jwtTokenProvider;
    private final ObjectMapper objectMapper;

    public AuthInterceptor(JwtTokenProvider jwtTokenProvider, ObjectMapper objectMapper) {
        this.jwtTokenProvider = jwtTokenProvider;
        this.objectMapper = objectMapper;
    }

    @Override
    public boolean preHandle(HttpServletRequest request, HttpServletResponse response, Object handler) throws Exception {
        String method = request.getMethod();
        String path = request.getRequestURI();

        if (HttpMethod.OPTIONS.matches(method)) {
            return true;
        }

        // Public endpoints (Auth + Storefront read-only catalog)
        if (path.startsWith("/api/auth/login")
                || path.startsWith("/api/auth/signup")
                || path.startsWith("/api/auth/refresh")) {
            return true;
        }
        if (HttpMethod.GET.matches(method)
                && (path.startsWith("/api/products") || path.startsWith("/api/categories"))) {
            return true;
        }

        // Protected API endpoints require a valid ACCESS JWT
        try {
            String authHeader = request.getHeader("Authorization");
            if (authHeader == null || !authHeader.startsWith("Bearer ")) {
                throw new UnauthorizedException("Authentication token is missing");
            }

            String token = authHeader.substring(7).trim();
            JwtTokenProvider.TokenClaims claims = jwtTokenProvider.parseAndValidate(token, "ACCESS");
            request.setAttribute(ATTR_USER_ID, claims.userId());
            request.setAttribute(ATTR_USER_ROLE, claims.role());

            boolean isAdminOrManager = claims.role() == UserRole.ADMIN || claims.role() == UserRole.MANAGER;

            // Endpoints accessible by any authenticated user (Customer, Manager, Admin)
            if (path.equals("/api/auth/me")
                    || path.equals("/api/orders/my-orders")
                    || (HttpMethod.POST.matches(method) && path.equals("/api/orders"))) {
                return true;
            }

            // Customer can also inspect their own order by ID; OrderController verifies ownership
            if (HttpMethod.GET.matches(method) && path.matches("^/api/orders/\\d+$")) {
                return true;
            }

            // Everything else under /api/** (dashboard, users, products/categories writes, all orders) requires Admin/Manager
            if (!isAdminOrManager) {
                throw new ForbiddenException("Admin or Manager privileges are required for this action");
            }

            return true;
        } catch (UnauthorizedException ex) {
            writeError(response, HttpServletResponse.SC_UNAUTHORIZED, ex.getMessage());
            return false;
        } catch (ForbiddenException ex) {
            writeError(response, HttpServletResponse.SC_FORBIDDEN, ex.getMessage());
            return false;
        }
    }

    private void writeError(HttpServletResponse response, int status, String message) throws Exception {
        response.setStatus(status);
        response.setContentType(MediaType.APPLICATION_JSON_VALUE);
        response.getWriter().write(objectMapper.writeValueAsString(ApiResponse.error(message)));
    }
}
