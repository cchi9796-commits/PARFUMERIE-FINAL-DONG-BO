package com.example.demo.dto;

import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotNull;
import java.math.BigDecimal;
import java.util.List;

public final class CartDtos {
    private CartDtos() {}

    public record AddItemRequest(
            @NotNull(message = "Thiếu productId") Long productId,
            @NotNull(message = "Thiếu số lượng") @Min(value = 1, message = "Số lượng phải >= 1") Integer quantity) {
    }

    public record UpdateItemRequest(
            @NotNull(message = "Thiếu số lượng") @Min(value = 1, message = "Số lượng phải >= 1") Integer quantity) {
    }

    public record CartItemResponse(Long itemId, Long productId, String name, String volume, String image,
                                   BigDecimal unitPrice, int quantity, int stock, BigDecimal lineTotal) {
    }

    public record CartResponse(List<CartItemResponse> items, int totalQuantity, BigDecimal subtotal,
                               BigDecimal shippingFee, BigDecimal total) {
    }
}
