package com.example.demo.controller;

import com.example.demo.dto.OrderDtos.OrderResponse;
import com.example.demo.dto.OrderDtos.UpdatePaymentStatusRequest;
import com.example.demo.dto.OrderDtos.UpdateStatusRequest;
import com.example.demo.dto.PageResponse;
import com.example.demo.entity.OrderStatus;
import com.example.demo.service.OrderService;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

/** Quản lý đơn hàng - chỉ ADMIN. */
@RestController
@RequestMapping("/api/admin/orders")
@RequiredArgsConstructor
public class AdminOrderController {

    private final OrderService orderService;

    @GetMapping
    public PageResponse<OrderResponse> list(
            @RequestParam(required = false) OrderStatus status,
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "20") int size) {
        return orderService.adminList(status, page, size);
    }

    @GetMapping("/{id}")
    public OrderResponse detail(@PathVariable Long id) {
        return orderService.adminGet(id);
    }

    @PutMapping("/{id}/status")
    public OrderResponse updateStatus(@PathVariable Long id, @Valid @RequestBody UpdateStatusRequest req) {
        return orderService.adminUpdateStatus(id, req);
    }

    /** Admin xác nhận đã nhận tiền chuyển khoản (UNPAID -> PAID). */
    @PutMapping("/{id}/payment-status")
    public OrderResponse updatePaymentStatus(@PathVariable Long id, @Valid @RequestBody UpdatePaymentStatusRequest req) {
        return orderService.adminUpdatePaymentStatus(id, req);
    }
}
