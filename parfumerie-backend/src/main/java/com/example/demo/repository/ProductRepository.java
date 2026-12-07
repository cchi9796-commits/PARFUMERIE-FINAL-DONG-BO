package com.example.demo.repository;

import com.example.demo.entity.Product;
import jakarta.persistence.LockModeType;
import com.example.demo.entity.ProductStatus;
import java.util.Collection;
import java.util.List;
import java.util.Optional;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.JpaSpecificationExecutor;
import org.springframework.data.jpa.repository.Lock;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

public interface ProductRepository extends JpaRepository<Product, Long>, JpaSpecificationExecutor<Product> {

    boolean existsBySku(String sku);

    boolean existsBySkuAndIdNot(String sku, Long id);

    /** Tất cả dung tích (các dòng cùng tên) đang bán của một nhóm mùi hương. */
    List<Product> findByNameInAndStatus(Collection<String> names, ProductStatus status);

    long countByStatus(ProductStatus status);

    long countByStatusAndStockLessThanEqual(ProductStatus status, int stock);

    List<Product> findTop5ByStatusAndStockLessThanEqualOrderByStockAsc(ProductStatus status, int stock);

    /** Khóa dòng sản phẩm khi trừ/hoàn kho để tránh 2 người đặt cùng lúc làm tồn kho âm. */
    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("select p from Product p where p.id = :id")
    Optional<Product> findByIdForUpdate(@Param("id") Long id);
}
