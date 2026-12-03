package com.ecommerce.app.service.impl;

import com.ecommerce.app.dto.AuthResponse;
import com.ecommerce.app.dto.CustomerSignupRequest;
import com.ecommerce.app.dto.LoginRequest;
import com.ecommerce.app.dto.RefreshTokenRequest;
import com.ecommerce.app.dto.UserDto;
import com.ecommerce.app.entity.User;
import com.ecommerce.app.enums.UserRole;
import com.ecommerce.app.enums.UserStatus;
import com.ecommerce.app.exception.BadRequestException;
import com.ecommerce.app.exception.DuplicateResourceException;
import com.ecommerce.app.exception.ForbiddenException;
import com.ecommerce.app.exception.ResourceNotFoundException;
import com.ecommerce.app.exception.UnauthorizedException;
import com.ecommerce.app.repository.UserRepository;
import com.ecommerce.app.security.JwtTokenProvider;
import com.ecommerce.app.service.AuthService;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

/**
 * Business Logic Layer implementation for customer/admin login, customer-only
 * mobile number registration, and JWT refresh token rotation.
 */
@Service
@Transactional
public class AuthServiceImpl implements AuthService {

    private final UserRepository userRepository;
    private final UserServiceImpl userService;
    private final JwtTokenProvider jwtTokenProvider;

    public AuthServiceImpl(UserRepository userRepository,
                           UserServiceImpl userService,
                           JwtTokenProvider jwtTokenProvider) {
        this.userRepository = userRepository;
        this.userService = userService;
        this.jwtTokenProvider = jwtTokenProvider;
    }

    @Override
    @Transactional(readOnly = true)
    public AuthResponse login(LoginRequest request) {
        String rawIdentifier = request.getIdentifier().trim();
        User user = findUserByIdentifier(rawIdentifier)
                .orElseThrow(() -> new UnauthorizedException("Invalid credentials"));

        String incomingHash = UserServiceImpl.hashPassword(request.getPassword());
        if (!incomingHash.equals(user.getPasswordHash())) {
            throw new UnauthorizedException("Invalid credentials");
        }

        if (user.getStatus() != UserStatus.ACTIVE) {
            throw new ForbiddenException("Your account is currently " + user.getStatus() + ". Please contact support.");
        }

        String portal = request.getPortal() != null ? request.getPortal().trim().toUpperCase() : "";
        if ("ADMIN".equals(portal) && user.getRole() != UserRole.ADMIN && user.getRole() != UserRole.MANAGER) {
            throw new ForbiddenException("Admin portal access is restricted to Admin or Manager accounts.");
        }
        if ("CUSTOMER".equals(portal) && user.getRole() != UserRole.CUSTOMER) {
            throw new ForbiddenException("Please use the Admin Login tab for Admin/Manager accounts.");
        }

        return issueTokens(user);
    }

    @Override
    public AuthResponse signupCustomer(CustomerSignupRequest request) {
        String normalizedPhone = UserServiceImpl.normalizePhone(request.getMobileNumber());
        if (normalizedPhone == null) {
            throw new BadRequestException("Valid mobile number is required");
        }

        String digitsOnly = normalizedPhone.replaceAll("[^0-9]", "");
        if (digitsOnly.length() < 7 || digitsOnly.length() > 15) {
            throw new BadRequestException("Mobile number must contain between 7 and 15 digits");
        }

        if (userRepository.existsByPhone(normalizedPhone)) {
            throw new DuplicateResourceException("An account with mobile number '" + normalizedPhone + "' already exists. Please log in.");
        }

        String suffix = digitsOnly.length() >= 4 ? digitsOnly.substring(digitsOnly.length() - 4) : digitsOnly;

        User customer = new User();
        customer.setFullName("Customer " + suffix);
        customer.setEmail(null);
        customer.setPhone(normalizedPhone);
        customer.setPasswordHash(UserServiceImpl.hashPassword(request.getPassword()));
        customer.setRole(UserRole.CUSTOMER);
        customer.setStatus(UserStatus.ACTIVE);

        User saved = userRepository.save(customer);
        return issueTokens(saved);
    }

    @Override
    @Transactional(readOnly = true)
    public AuthResponse refreshToken(RefreshTokenRequest request) {
        JwtTokenProvider.TokenClaims claims = jwtTokenProvider.parseAndValidate(request.getRefreshToken(), "REFRESH");
        User user = userRepository.findById(claims.userId())
                .orElseThrow(() -> new UnauthorizedException("User account no longer exists"));

        if (user.getStatus() != UserStatus.ACTIVE) {
            throw new ForbiddenException("Account is not active");
        }

        return issueTokens(user);
    }

    @Override
    @Transactional(readOnly = true)
    public UserDto getCurrentUser(Long userId) {
        User user = userRepository.findById(userId)
                .orElseThrow(() -> new ResourceNotFoundException("User not found with id: " + userId));
        return userService.toDto(user);
    }

    private java.util.Optional<User> findUserByIdentifier(String rawIdentifier) {
        if (rawIdentifier.contains("@")) {
            return userRepository.findByEmailIgnoreCase(rawIdentifier.toLowerCase());
        }
        String normalizedPhone = UserServiceImpl.normalizePhone(rawIdentifier);
        if (normalizedPhone != null) {
            return userRepository.findByPhone(normalizedPhone);
        }
        return java.util.Optional.empty();
    }

    private AuthResponse issueTokens(User user) {
        String accessToken = jwtTokenProvider.generateAccessToken(user.getId(), user.getRole());
        String refreshToken = jwtTokenProvider.generateRefreshToken(user.getId(), user.getRole());
        return new AuthResponse(
                accessToken,
                refreshToken,
                jwtTokenProvider.getAccessExpirationSeconds(),
                userService.toDto(user)
        );
    }
}
