package com.ecommerce.app.service;

import com.ecommerce.app.dto.UserDto;
import com.ecommerce.app.enums.UserRole;
import com.ecommerce.app.enums.UserStatus;
import java.util.List;

public interface UserService {
    List<UserDto> getAllUsers(String search, UserRole role, UserStatus status);
    UserDto getUserById(Long id);
    UserDto createUser(UserDto userDto);
    UserDto updateUser(Long id, UserDto userDto);
    UserDto updateUserStatus(Long id, UserStatus status);
    void deleteUser(Long id);
}
