package com.ecommerce.app.service.impl;

import com.ecommerce.app.dto.UserDto;
import com.ecommerce.app.entity.User;
import com.ecommerce.app.enums.OrderStatus;
import com.ecommerce.app.enums.UserRole;
import com.ecommerce.app.enums.UserStatus;
import com.ecommerce.app.exception.BadRequestException;
import com.ecommerce.app.exception.DuplicateResourceException;
import com.ecommerce.app.exception.ResourceNotFoundException;
import com.ecommerce.app.repository.OrderRepository;
import com.ecommerce.app.repository.UserRepository;
import com.ecommerce.app.service.UserService;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.security.NoSuchAlgorithmException;
import java.util.HexFormat;
import java.util.List;

/**
 * Business Logic Layer implementation for user account administration,
 * identifier normalization, and password hashing.
 */
@Service
@Transactional
public class UserServiceImpl implements UserService {

    private final UserRepository userRepository;
    private final OrderRepository orderRepository;

    public UserServiceImpl(UserRepository userRepository, OrderRepository orderRepository) {
        this.userRepository = userRepository;
        this.orderRepository = orderRepository;
    }

    @Override
    @Transactional(readOnly = true)
    public List<UserDto> getAllUsers(String search, UserRole role, UserStatus status) {
        String query = (search == null || search.isBlank()) ? null : search.trim();
        return userRepository.searchUsers(query, role, status).stream()
                .map(this::toDto)
                .toList();
    }

    @Override
    @Transactional(readOnly = true)
    public UserDto getUserById(Long id) {
        return toDto(findUserOrThrow(id));
    }

    @Override
    public UserDto createUser(UserDto dto) {
        String email = normalizeEmail(dto.getEmail());
        String phone = normalizePhone(dto.getPhone());

        if (email == null && phone == null) {
            throw new BadRequestException("Either email or mobile number is required");
        }
        if (email != null && userRepository.existsByEmailIgnoreCase(email)) {
            throw new DuplicateResourceException("User with email '" + email + "' already exists");
        }
        if (phone != null && userRepository.existsByPhone(phone)) {
            throw new DuplicateResourceException("User with mobile number '" + phone + "' already exists");
        }
        if (dto.getPassword() == null || dto.getPassword().isBlank()) {
            throw new BadRequestException("Password is required when creating a user");
        }

        User user = new User();
        user.setFullName(dto.getFullName().trim());
        user.setEmail(email);
        user.setPhone(phone);
        user.setPasswordHash(hashPassword(dto.getPassword()));
        user.setRole(dto.getRole() != null ? dto.getRole() : UserRole.CUSTOMER);
        user.setStatus(dto.getStatus() != null ? dto.getStatus() : UserStatus.ACTIVE);
        user.setAddress(dto.getAddress());
        user.setCity(dto.getCity());
        user.setCountry(dto.getCountry());

        return toDto(userRepository.save(user));
    }

    @Override
    public UserDto updateUser(Long id, UserDto dto) {
        User user = findUserOrThrow(id);
        String email = normalizeEmail(dto.getEmail());
        String phone = normalizePhone(dto.getPhone());

        if (email == null && phone == null) {
            throw new BadRequestException("Either email or mobile number is required");
        }
        if (email != null && userRepository.existsByEmailIgnoreCaseAndIdNot(email, id)) {
            throw new DuplicateResourceException("User with email '" + email + "' already exists");
        }
        if (phone != null && userRepository.existsByPhoneAndIdNot(phone, id)) {
            throw new DuplicateResourceException("User with mobile number '" + phone + "' already exists");
        }

        user.setFullName(dto.getFullName().trim());
        user.setEmail(email);
        user.setPhone(phone);
        if (dto.getPassword() != null && !dto.getPassword().isBlank()) {
            user.setPasswordHash(hashPassword(dto.getPassword()));
        }
        if (dto.getRole() != null) {
            user.setRole(dto.getRole());
        }
        if (dto.getStatus() != null) {
            user.setStatus(dto.getStatus());
        }
        user.setAddress(dto.getAddress());
        user.setCity(dto.getCity());
        user.setCountry(dto.getCountry());

        return toDto(userRepository.save(user));
    }

    @Override
    public UserDto updateUserStatus(Long id, UserStatus status) {
        User user = findUserOrThrow(id);
        user.setStatus(status);
        return toDto(userRepository.save(user));
    }

    @Override
    public void deleteUser(Long id) {
        User user = findUserOrThrow(id);
        if (orderRepository.existsByUserId(id)) {
            throw new BadRequestException("Cannot delete user '" + user.getFullName()
                    + "' because they have existing orders. Suspend or deactivate the account instead.");
        }
        userRepository.delete(user);
    }

    private User findUserOrThrow(Long id) {
        return userRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("User not found with id: " + id));
    }

    public UserDto toDto(User user) {
        UserDto dto = new UserDto();
        dto.setId(user.getId());
        dto.setFullName(user.getFullName());
        dto.setEmail(user.getEmail());
        dto.setPhone(user.getPhone());
        dto.setRole(user.getRole());
        dto.setStatus(user.getStatus());
        dto.setAddress(user.getAddress());
        dto.setCity(user.getCity());
        dto.setCountry(user.getCountry());
        dto.setTotalOrders(orderRepository.countByUserId(user.getId()));
        dto.setTotalSpent(orderRepository.sumUserTotalSpent(user.getId(), OrderStatus.CANCELLED));
        dto.setCreatedAt(user.getCreatedAt());
        dto.setUpdatedAt(user.getUpdatedAt());
        return dto;
    }

    public static String normalizeEmail(String rawEmail) {
        if (rawEmail == null || rawEmail.isBlank()) {
            return null;
        }
        return rawEmail.trim().toLowerCase();
    }

    public static String normalizePhone(String rawPhone) {
        if (rawPhone == null || rawPhone.isBlank()) {
            return null;
        }
        String cleaned = rawPhone.replaceAll("[\\s\\-()]", "").trim();
        return cleaned.isEmpty() ? null : cleaned;
    }

    public static String hashPassword(String rawPassword) {
        try {
            MessageDigest digest = MessageDigest.getInstance("SHA-256");
            byte[] hash = digest.digest(rawPassword.getBytes(StandardCharsets.UTF_8));
            return HexFormat.of().formatHex(hash);
        } catch (NoSuchAlgorithmException e) {
            throw new IllegalStateException("SHA-256 algorithm unavailable", e);
        }
    }
}
