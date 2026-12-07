package com.example.demo.config;

import java.math.BigDecimal;
import java.util.List;
import org.springframework.boot.context.properties.ConfigurationProperties;

@ConfigurationProperties(prefix = "app")
public record AppProperties(Jwt jwt, Shipping shipping, Bank bank, Cors cors, Admin admin) {
    public record Jwt(String secret, long expirationMs) {}
    public record Shipping(BigDecimal freeThreshold, BigDecimal fee) {}
    public record Bank(String bin, String name, String accountNo, String accountName) {}
    public record Cors(List<String> allowedOriginPatterns) {}
    public record Admin(String email, String password, String fullName) {}
}
