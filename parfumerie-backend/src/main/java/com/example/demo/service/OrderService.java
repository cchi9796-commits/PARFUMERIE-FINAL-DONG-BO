package com.example.demo.service;

import com.example.demo.config.AppProperties;
import com.example.demo.dto.OrderDtos.BankTransferInfo;
import com.example.demo.dto.OrderDtos.CreateOrderRequest;
import com.example.demo.dto.OrderDtos.OrderItemResponse;
import com.example.demo.dto.OrderDtos.OrderResponse;
import com.example.demo.dto.OrderDtos.StatusHistoryResponse;
import com.example.demo.dto.OrderDtos.UpdatePaymentStatusRequest;
import com.example.demo.dto.OrderDtos.UpdateStatusRequest;
import com.example.demo.dto.PageResponse;
import com.example.demo.entity.Cart;
import com.example.demo.entity.CartItem;
import com.example.demo.entity.CustomerOrder;
import com.example.demo.entity.OrderItem;
import com.example.demo.entity.OrderStatus;
import com.example.demo.entity.OrderStatusHistory;
import com.example.demo.entity.PaymentMethod;
import com.example.demo.entity.PaymentStatus;
import com.example.demo.entity.Product;
import com.example.demo.entity.ProductStatus;
import com.example.demo.entity.User;
import com.example.demo.exception.ApiException;
import com.example.demo.repository.CartRepository;
import com.example.demo.repository.OrderRepository;
import com.example.demo.repository.ProductRepository;
import com.example.demo.security.CurrentUser;
import java.math.BigDecimal;
import java.math.RoundingMode;
import java.time.LocalDateTime;
import java.time.format.DateTimeFormatter;
import java.util.EnumSet;
import java.util.List;
import java.util.Map;
import java.util.Set;
import java.util.concurrent.ThreadLocalRandom;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Pageable;
import org.springframework.data.domain.Sort;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.util.UriComponentsBuilder;

@Service
@RequiredArgsConstructor
public class OrderService {

    /** Luồng trạng thái hợp lệ của đơn hàng. */
    private static final Map<OrderStatus, Set<OrderStatus>> TRANSITIONS = Map.of(
            OrderStatus.PENDING, EnumSet.of(OrderStatus.CONFIRMED, OrderStatus.CANCELLED),
            OrderStatus.CONFIRMED, EnumSet.of(OrderStatus.SHIPPING, OrderStatus.CANCELLED),
            OrderStatus.SHIPPING, EnumSet.of(OrderStatus.DELIVERED),
            OrderStatus.DELIVERED, EnumSet.noneOf(OrderStatus.class),
            OrderStatus.CANCELLED, EnumSet.noneOf(OrderStatus.class));

    private final OrderRepository orderRepository;
    private final CartRepository cartRepository;
    private final ProductRepository productRepository;
    private final CurrentUser currentUser;
    private final AppProperties props;

    // ===================== KHÁCH HÀNG =====================

    /** Đặt hàng từ giỏ hàng: kiểm tra + trừ kho, tính phí ship, lưu snapshot sản phẩm, rồi làm rỗng giỏ. */
    @Transactional
    public OrderResponse create(CreateOrderRequest req) {
        if (req.paymentMethod() == PaymentMethod.ONLINE) {
            throw new ApiException(HttpStatus.BAD_REQUEST, "Thanh toán online chưa được hỗ trợ, vui lòng chọn COD hoặc chuyển khoản");
        }
        User user = currentUser.get();
        Cart cart = cartRepository.findByUserId(user.getId())
                .orElseThrow(() -> new ApiException(HttpStatus.BAD_REQUEST, "Giỏ hàng đang trống"));
        if (cart.getItems().isEmpty()) {
            throw new ApiException(HttpStatus.BAD_REQUEST, "Giỏ hàng đang trống");
        }

        CustomerOrder order = new CustomerOrder();
        order.setOrderCode(generateOrderCode());
        order.setUser(user);
        order.setRecipientName(req.recipientName().trim());
        order.setRecipientPhone(req.recipientPhone());
        order.setShippingAddress(req.shippingAddress().trim());
        order.setPaymentMethod(req.paymentMethod());
        order.setPaymentStatus(PaymentStatus.UNPAID);
        order.setStatus(OrderStatus.PENDING);
        order.setNote(req.note());

        BigDecimal subtotal = BigDecimal.ZERO;
        for (CartItem ci : cart.getItems()) {
            Product p = productRepository.findByIdForUpdate(ci.getProduct().getId())
                    .orElseThrow(() -> new ApiException(HttpStatus.BAD_REQUEST, "Sản phẩm không còn tồn tại"));
            if (p.getStatus() != ProductStatus.ACTIVE) {
                throw new ApiException(HttpStatus.BAD_REQUEST, "Sản phẩm \"" + p.getName() + "\" đã ngừng bán, vui lòng xóa khỏi giỏ");
            }
            if (p.getStock() < ci.getQuantity()) {
                throw new ApiException(HttpStatus.BAD_REQUEST,
                        "Sản phẩm \"" + p.getName() + "\" chỉ còn " + p.getStock() + " trong kho");
            }
            p.setStock(p.getStock() - ci.getQuantity());

            BigDecimal line = p.getPrice().multiply(BigDecimal.valueOf(ci.getQuantity()));
            OrderItem oi = new OrderItem();
            oi.setOrder(order);
            oi.setProduct(p);
            oi.setProductName(p.getName());
            oi.setProductImage(p.getPrimaryImageUrl());
            oi.setQuantity(ci.getQuantity());
            oi.setUnitPrice(p.getPrice());
            oi.setSubtotal(line);
            order.getItems().add(oi);
            subtotal = subtotal.add(line);
        }

        BigDecimal shipping = subtotal.compareTo(props.shipping().freeThreshold()) >= 0
                ? BigDecimal.ZERO : props.shipping().fee();
        order.setSubtotal(subtotal);
        order.setShippingFee(shipping);
        order.setDiscountAmount(BigDecimal.ZERO);
        order.setTotalAmount(subtotal.add(shipping));
        addHistory(order, null, OrderStatus.PENDING.name(), "Khách hàng đặt hàng");

        orderRepository.save(order);
        cart.getItems().clear();
        cartRepository.save(cart);
        return toResponse(order);
    }

    @Transactional(readOnly = true)
    public List<OrderResponse> myOrders() {
        User user = currentUser.get();
        return orderRepository.findByUserIdOrderByCreatedAtDesc(user.getId()).stream().map(this::toResponse).toList();
    }

    @Transactional(readOnly = true)
    public OrderResponse myOrder(Long id) {
        User user = currentUser.get();
        CustomerOrder o = orderRepository.findByIdAndUserId(id, user.getId())
                .orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "Không tìm thấy đơn hàng"));
        return toResponse(o);
    }

    @Transactional
    public OrderResponse cancelMyOrder(Long id) {
        User user = currentUser.get();
        CustomerOrder o = orderRepository.findByIdAndUserId(id, user.getId())
                .orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "Không tìm thấy đơn hàng"));
        if (o.getStatus() != OrderStatus.PENDING) {
            throw new ApiException(HttpStatus.BAD_REQUEST, "Chỉ có thể hủy đơn đang chờ xác nhận");
        }
        changeStatus(o, OrderStatus.CANCELLED, "Khách hàng hủy đơn");
        return toResponse(orderRepository.save(o));
    }

    // ===================== QUẢN TRỊ =====================

    @Transactional(readOnly = true)
    public PageResponse<OrderResponse> adminList(OrderStatus status, int page, int size) {
        Pageable pageable = PageRequest.of(Math.max(page, 0), Math.min(Math.max(size, 1), 50),
                Sort.by(Sort.Direction.DESC, "createdAt"));
        Page<CustomerOrder> result = status == null
                ? orderRepository.findAll(pageable)
                : orderRepository.findByStatus(status, pageable);
        return PageResponse.of(result, this::toResponse);
    }

    @Transactional(readOnly = true)
    public OrderResponse adminGet(Long id) {
        return toResponse(findOrThrow(id));
    }

    @Transactional
    public OrderResponse adminUpdateStatus(Long id, UpdateStatusRequest req) {
        CustomerOrder o = findOrThrow(id);
        changeStatus(o, req.status(), req.note());
        return toResponse(orderRepository.save(o));
    }

    @Transactional
    public OrderResponse adminUpdatePaymentStatus(Long id, UpdatePaymentStatusRequest req) {
        CustomerOrder o = findOrThrow(id);
        if (o.getStatus() == OrderStatus.CANCELLED) {
            throw new ApiException(HttpStatus.BAD_REQUEST, "Đơn đã hủy, không thể đổi trạng thái thanh toán");
        }
        o.setPaymentStatus(req.paymentStatus());
        return toResponse(orderRepository.save(o));
    }

    // ===================== HỖ TRỢ =====================

    private CustomerOrder findOrThrow(Long id) {
        return orderRepository.findById(id)
                .orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "Không tìm thấy đơn hàng"));
    }

    private void changeStatus(CustomerOrder o, OrderStatus next, String note) {
        OrderStatus current = o.getStatus();
        if (!TRANSITIONS.getOrDefault(current, Set.of()).contains(next)) {
            throw new ApiException(HttpStatus.BAD_REQUEST,
                    "Không thể chuyển trạng thái từ " + current + " sang " + next);
        }
        if (next == OrderStatus.CANCELLED) {
            restoreStock(o);
            if (o.getPaymentStatus() == PaymentStatus.PAID) {
                o.setPaymentStatus(PaymentStatus.REFUNDED);
            }
        }
        if (next == OrderStatus.DELIVERED && o.getPaymentMethod() == PaymentMethod.COD) {
            o.setPaymentStatus(PaymentStatus.PAID);   // COD: thu tiền khi giao thành công
        }
        o.setStatus(next);
        addHistory(o, current.name(), next.name(), note);
    }

    private void restoreStock(CustomerOrder o) {
        for (OrderItem item : o.getItems()) {
            if (item.getProduct() == null) {
                continue;
            }
            productRepository.findByIdForUpdate(item.getProduct().getId())
                    .ifPresent(p -> p.setStock(p.getStock() + item.getQuantity()));
        }
    }

    private void addHistory(CustomerOrder o, String oldStatus, String newStatus, String note) {
        OrderStatusHistory h = new OrderStatusHistory();
        h.setOrder(o);
        h.setOldStatus(oldStatus);
        h.setNewStatus(newStatus);
        h.setNote(note);
        o.getHistory().add(h);
    }

    /** Ví dụ: PF26120214302587 (chỉ gồm chữ+số để dùng làm nội dung chuyển khoản). */
    private String generateOrderCode() {
        String code;
        do {
            code = "PF" + LocalDateTime.now().format(DateTimeFormatter.ofPattern("yyMMddHHmmss"))
                    + String.format("%02d", ThreadLocalRandom.current().nextInt(100));
        } while (orderRepository.existsByOrderCode(code));
        return code;
    }

    private OrderResponse toResponse(CustomerOrder o) {
        List<OrderItemResponse> items = o.getItems().stream()
                .map(i -> new OrderItemResponse(i.getId(),
                        i.getProduct() != null ? i.getProduct().getId() : null,
                        i.getProductName(), i.getProductImage(), i.getQuantity(), i.getUnitPrice(), i.getSubtotal()))
                .toList();
        List<StatusHistoryResponse> history = o.getHistory().stream()
                .map(h -> new StatusHistoryResponse(h.getOldStatus(), h.getNewStatus(), h.getNote(), h.getChangedAt()))
                .toList();
        return new OrderResponse(
                o.getId(), o.getOrderCode(),
                o.getUser().getFullName(), o.getUser().getEmail(),
                o.getRecipientName(), o.getRecipientPhone(), o.getShippingAddress(),
                o.getSubtotal(), o.getShippingFee(), o.getDiscountAmount(), o.getTotalAmount(),
                o.getPaymentMethod(), o.getPaymentStatus(), o.getStatus(),
                o.getNote(), o.getCreatedAt(), o.getUpdatedAt(),
                items, history, buildBankInfo(o));
    }

    private BankTransferInfo buildBankInfo(CustomerOrder o) {
        if (o.getPaymentMethod() != PaymentMethod.BANK_TRANSFER) {
            return null;
        }
        AppProperties.Bank bank = props.bank();
        BigDecimal amount = o.getTotalAmount().setScale(0, RoundingMode.HALF_UP);
        String qrUrl = UriComponentsBuilder
                .fromUriString("https://img.vietqr.io/image/" + bank.bin() + "-" + bank.accountNo() + "-compact2.png")
                .queryParam("amount", amount.toPlainString())
                .queryParam("addInfo", o.getOrderCode())
                .queryParam("accountName", bank.accountName())
                .build()
                .encode()
                .toUriString();
        return new BankTransferInfo(bank.name(), bank.accountNo(), bank.accountName(),
                o.getOrderCode(), amount, qrUrl);
    }
}
