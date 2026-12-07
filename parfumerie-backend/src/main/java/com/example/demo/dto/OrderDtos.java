package com.example.demo.dto;

import com.example.demo.entity.OrderStatus;
import com.example.demo.entity.PaymentMethod;
import com.example.demo.entity.PaymentStatus;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;
import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.util.List;

public final class OrderDtos {
    private OrderDtos() {}

    public record CreateOrderRequest(
            @NotBlank(message = "Vui lòng nhập tên người nhận") @Size(max = 100) String recipientName,
            @NotBlank(message = "Vui lòng nhập số điện thoại")
            @Pattern(regexp = "^(0|\\+84)\\d{9,10}$", message = "Số điện thoại không hợp lệ") String recipientPhone,
            @NotBlank(message = "Vui lòng nhập địa chỉ giao hàng") String shippingAddress,
            @NotNull(message = "Vui lòng chọn phương thức thanh toán (COD/BANK_TRANSFER)") PaymentMethod paymentMethod,
            String note) {
    }

    public record UpdateStatusRequest(
            @NotNull(message = "Vui lòng chọn trạng thái mới") OrderStatus status,
            String note) {
    }

    public record UpdatePaymentStatusRequest(
            @NotNull(message = "Vui lòng chọn trạng thái thanh toán") PaymentStatus paymentStatus) {
    }

    public record OrderItemResponse(Long id, Long productId, String productName, String productImage,
                                    int quantity, BigDecimal unitPrice, BigDecimal subtotal) {
    }

    public record StatusHistoryResponse(String oldStatus, String newStatus, String note, LocalDateTime changedAt) {
    }

    /** Thông tin chuyển khoản + link ảnh VietQR, chỉ có khi paymentMethod = BANK_TRANSFER. */
    public record BankTransferInfo(String bankName, String accountNo, String accountName,
                                   String transferContent, BigDecimal amount, String qrUrl) {
    }

    public record OrderResponse(
            Long id, String orderCode,
            String customerName, String customerEmail,
            String recipientName, String recipientPhone, String shippingAddress,
            BigDecimal subtotal, BigDecimal shippingFee, BigDecimal discountAmount, BigDecimal totalAmount,
            PaymentMethod paymentMethod, PaymentStatus paymentStatus, OrderStatus status,
            String note, LocalDateTime createdAt, LocalDateTime updatedAt,
            List<OrderItemResponse> items, List<StatusHistoryResponse> history,
            BankTransferInfo bankTransfer) {
    }
}
