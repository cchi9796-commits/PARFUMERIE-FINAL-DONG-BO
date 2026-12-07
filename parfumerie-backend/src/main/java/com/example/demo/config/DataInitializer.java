package com.example.demo.config;

import com.example.demo.entity.Role;
import com.example.demo.entity.User;
import com.example.demo.entity.UserStatus;
import com.example.demo.repository.UserRepository;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.boot.CommandLineRunner;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Component;

/** Khởi tạo tài khoản ADMIN theo cấu hình khi ứng dụng khởi động. */
@Slf4j
@Component
@RequiredArgsConstructor
public class DataInitializer implements CommandLineRunner {

    private final UserRepository userRepository;
    private final PasswordEncoder passwordEncoder;
    private final AppProperties props;

    @Override
    public void run(String... args) {
        String email = props.admin().email().trim().toLowerCase();
        String password = props.admin().password();
        if (email.isBlank() || password == null || password.isBlank()) {
            throw new IllegalStateException(
                    "Thiếu cấu hình ADMIN: hãy kiểm tra app.admin.email và app.admin.password.");
        }

        User admin = userRepository.findByEmail(email).orElseGet(() -> {
            User created = new User();
            created.setEmail(email);
            log.info("Đã tạo tài khoản ADMIN mới: {}", email);
            return created;
        });

        boolean changed = false;
        // Đồng bộ mật khẩu theo cấu hình để quản trị viên đăng nhập được bằng ADMIN_PASSWORD.
        // Việc này cũng cho phép đặt lại mật khẩu ADMIN khi thay đổi biến môi trường.
        if (!passwordEncoder.matches(password, admin.getPassword() == null ? "" : admin.getPassword())) {
            admin.setPassword(passwordEncoder.encode(password));
            changed = true;
        }
        if (!props.admin().fullName().equals(admin.getFullName())) {
            admin.setFullName(props.admin().fullName());
            changed = true;
        }
        if (admin.getRole() != Role.ADMIN) {
            admin.setRole(Role.ADMIN);
            changed = true;
            log.warn("Đã cập nhật vai trò tài khoản cấu hình {} thành ADMIN.", email);
        }
        if (admin.getStatus() != UserStatus.ACTIVE) {
            admin.setStatus(UserStatus.ACTIVE);
            changed = true;
        }
        if (changed || admin.getId() == null) {
            userRepository.save(admin);
        }
        log.info("Tài khoản ADMIN sẵn sàng: {}", email);
    }
}
