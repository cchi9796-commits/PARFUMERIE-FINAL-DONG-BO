package com.example.demo.controller;

import com.example.demo.dto.StatsDtos.StatsResponse;
import com.example.demo.service.StatsService;
import lombok.RequiredArgsConstructor;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

/** Thống kê cho dashboard - chỉ ADMIN (đã chặn bởi /api/admin/** trong SecurityConfig). */
@RestController
@RequestMapping("/api/admin/stats")
@RequiredArgsConstructor
public class AdminStatsController {

    private final StatsService statsService;

    @GetMapping
    public StatsResponse stats(@RequestParam(defaultValue = "30") int days) {
        return statsService.get(days);
    }
}
