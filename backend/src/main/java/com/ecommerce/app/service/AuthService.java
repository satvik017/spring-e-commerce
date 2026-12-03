package com.ecommerce.app.service;

import com.ecommerce.app.dto.AuthResponse;
import com.ecommerce.app.dto.CustomerSignupRequest;
import com.ecommerce.app.dto.LoginRequest;
import com.ecommerce.app.dto.RefreshTokenRequest;
import com.ecommerce.app.dto.UserDto;

public interface AuthService {
    AuthResponse login(LoginRequest request);
    AuthResponse signupCustomer(CustomerSignupRequest request);
    AuthResponse refreshToken(RefreshTokenRequest request);
    UserDto getCurrentUser(Long userId);
}
