package com.example.demo.dto;

import java.math.BigDecimal;
import java.util.List;

public final class StatsDtos {
    private StatsDtos() {}

    /** Số đơn theo từng trạng thái. */
    public record StatusCount(String status, long count) {}

    /** Một ngày trong biểu đồ; date dạng yyyy-MM-dd. */
    public record DailyStat(String date, long orders, BigDecimal revenue) {}

    public record TopProduct(String name, long quantity, BigDecimal revenue) {}

    public record LowStockProduct(Long id, String name, String volume, int stock) {}

    public record StatsResponse(
            BigDecimal totalRevenue,
            long totalOrders,
            long pendingOrders,
            long totalCustomers,
            long activeProducts,
            long lowStockProducts,
            int days,
            BigDecimal periodRevenue,
            long periodOrders,
            List<StatusCount> ordersByStatus,
            List<DailyStat> daily,
            List<TopProduct> topProducts,
            List<LowStockProduct> lowStock) {}
}
