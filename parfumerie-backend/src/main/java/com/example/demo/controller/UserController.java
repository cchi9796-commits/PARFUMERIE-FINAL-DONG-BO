package com.example.demo.controller;

import com.example.demo.dto.UserDtos.ChangePasswordRequest;
import com.example.demo.dto.UserDtos.UpdateProfileRequest;
import com.example.demo.dto.UserDtos.UserResponse;
import com.example.demo.service.UserService;
import jakarta.validation.Valid;
import java.util.Map;
import lombok.RequiredArgsConstructor;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/users/me")
@RequiredArgsConstructor
public class UserController {

    private final UserService userService;

    @GetMapping
    public UserResponse me() {
        return userService.getMe();
    }

    @PutMapping
    public UserResponse update(@Valid @RequestBody UpdateProfileRequest req) {
        return userService.updateMe(req);
    }

    @PutMapping("/password")
    public Map<String, String> changePassword(@Valid @RequestBody ChangePasswordRequest req) {
        userService.changePassword(req);
        return Map.of("message", "Đổi mật khẩu thành công");
    }
}
