package com.example.demo.repository;

import com.example.demo.entity.CustomerOrder;
import com.example.demo.entity.OrderStatus;
import com.example.demo.entity.PaymentStatus;
import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.util.List;
import java.util.Optional;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

public interface OrderRepository extends JpaRepository<CustomerOrder, Long> {

    boolean existsByOrderCode(String orderCode);

    List<CustomerOrder> findByUserIdOrderByCreatedAtDesc(Long userId);

    Optional<CustomerOrder> findByIdAndUserId(Long id, Long userId);

    Page<CustomerOrder> findByStatus(OrderStatus status, Pageable pageable);

    // ===== Thống kê (dashboard admin) =====

    /** Mỗi dòng: [OrderStatus, Long số đơn]. */
    @Query("select o.status, count(o) from CustomerOrder o group by o.status")
    List<Object[]> countGroupedByStatus();

    /** Doanh thu = tổng tiền các đơn ĐÃ THANH TOÁN và không bị hủy. Trả null nếu chưa có đơn nào. */
    @Query("select sum(o.totalAmount) from CustomerOrder o where o.paymentStatus = :paid and o.status <> :cancelled")
    BigDecimal sumRevenue(@Param("paid") PaymentStatus paid, @Param("cancelled") OrderStatus cancelled);

    List<CustomerOrder> findByCreatedAtGreaterThanEqual(LocalDateTime from);

    /**
     * Sản phẩm bán chạy (bỏ qua đơn đã hủy), gộp theo tên nên các dung tích của cùng một mùi hương được cộng chung.
     * Mỗi dòng: [String tên, Long tổng số lượng, BigDecimal tổng tiền].
     */
    @Query("select i.productName, sum(i.quantity), sum(i.subtotal) from CustomerOrder o join o.items i "
            + "where o.status <> :cancelled group by i.productName order by sum(i.quantity) desc")
    List<Object[]> topSelling(@Param("cancelled") OrderStatus cancelled, Pageable pageable);
}
