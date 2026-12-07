package com.example.demo.service;

import com.example.demo.dto.StatsDtos.DailyStat;
import com.example.demo.dto.StatsDtos.LowStockProduct;
import com.example.demo.dto.StatsDtos.StatsResponse;
import com.example.demo.dto.StatsDtos.StatusCount;
import com.example.demo.dto.StatsDtos.TopProduct;
import com.example.demo.entity.CustomerOrder;
import com.example.demo.entity.OrderStatus;
import com.example.demo.entity.PaymentStatus;
import com.example.demo.entity.ProductStatus;
import com.example.demo.entity.Role;
import com.example.demo.repository.OrderRepository;
import com.example.demo.repository.ProductRepository;
import com.example.demo.repository.UserRepository;
import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.ArrayList;
import java.util.EnumMap;
import java.util.HashMap;
import java.util.List;
import java.util.Map;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.PageRequest;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

/**
 * Thống kê cho dashboard admin.
 * Quy ước: doanh thu chỉ tính đơn đã thanh toán (PAID) và không bị hủy;
 * "số đơn" trong biểu đồ theo ngày không tính đơn đã hủy.
 */
@Service
@RequiredArgsConstructor
@Transactional(readOnly = true)
public class StatsService {

    private static final int LOW_STOCK_THRESHOLD = 5;
    private static final int TOP_PRODUCTS = 5;

    private final OrderRepository orderRepository;
    private final UserRepository userRepository;
    private final ProductRepository productRepository;

    public StatsResponse get(int days) {
        int range = Math.min(Math.max(days, 1), 365);

        // --- số đơn theo trạng thái (luôn đủ 5 trạng thái, thiếu thì = 0)
        Map<OrderStatus, Long> byStatus = new EnumMap<>(OrderStatus.class);
        for (OrderStatus s : OrderStatus.values()) {
            byStatus.put(s, 0L);
        }
        for (Object[] row : orderRepository.countGroupedByStatus()) {
            byStatus.put((OrderStatus) row[0], ((Number) row[1]).longValue());
        }
        List<StatusCount> ordersByStatus = new ArrayList<>();
        long totalOrders = 0;
        for (OrderStatus s : OrderStatus.values()) {
            ordersByStatus.add(new StatusCount(s.name(), byStatus.get(s)));
            totalOrders += byStatus.get(s);
        }

        BigDecimal totalRevenue = orderRepository.sumRevenue(PaymentStatus.PAID, OrderStatus.CANCELLED);
        if (totalRevenue == null) {
            totalRevenue = BigDecimal.ZERO;
        }

        // --- doanh thu và số đơn theo từng ngày trong khoảng chọn (gộp bằng Java cho đơn giản)
        LocalDate today = LocalDate.now();
        LocalDate from = today.minusDays(range - 1L);
        Map<LocalDate, BigDecimal> revenueByDay = new HashMap<>();
        Map<LocalDate, Long> ordersByDay = new HashMap<>();
        for (CustomerOrder o : orderRepository.findByCreatedAtGreaterThanEqual(from.atStartOfDay())) {
            if (o.getCreatedAt() == null || o.getStatus() == OrderStatus.CANCELLED) {
                continue;
            }
            LocalDate d = o.getCreatedAt().toLocalDate();
            ordersByDay.merge(d, 1L, Long::sum);
            if (o.getPaymentStatus() == PaymentStatus.PAID) {
                revenueByDay.merge(d, o.getTotalAmount(), BigDecimal::add);
            }
        }
        List<DailyStat> daily = new ArrayList<>();
        BigDecimal periodRevenue = BigDecimal.ZERO;
        long periodOrders = 0;
        for (int i = 0; i < range; i++) {
            LocalDate d = from.plusDays(i);
            BigDecimal rev = revenueByDay.getOrDefault(d, BigDecimal.ZERO);
            long cnt = ordersByDay.getOrDefault(d, 0L);
            periodRevenue = periodRevenue.add(rev);
            periodOrders += cnt;
            daily.add(new DailyStat(d.toString(), cnt, rev));
        }

        // --- sản phẩm bán chạy
        List<TopProduct> topProducts = new ArrayList<>();
        for (Object[] row : orderRepository.topSelling(OrderStatus.CANCELLED, PageRequest.of(0, TOP_PRODUCTS))) {
            topProducts.add(new TopProduct(
                    (String) row[0], ((Number) row[1]).longValue(), (BigDecimal) row[2]));
        }

        // --- tồn kho thấp
        List<LowStockProduct> lowStock = productRepository
                .findTop5ByStatusAndStockLessThanEqualOrderByStockAsc(ProductStatus.ACTIVE, LOW_STOCK_THRESHOLD)
                .stream()
                .map(p -> new LowStockProduct(p.getId(), p.getName(), p.getVolume(), p.getStock()))
                .toList();

        return new StatsResponse(
                totalRevenue,
                totalOrders,
                byStatus.get(OrderStatus.PENDING),
                userRepository.countByRole(Role.CUSTOMER),
                productRepository.countByStatus(ProductStatus.ACTIVE),
                productRepository.countByStatusAndStockLessThanEqual(ProductStatus.ACTIVE, LOW_STOCK_THRESHOLD),
                range,
                periodRevenue,
                periodOrders,
                ordersByStatus,
                daily,
                topProducts,
                lowStock);
    }
}
