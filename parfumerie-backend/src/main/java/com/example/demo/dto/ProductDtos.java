package com.example.demo.dto;

import com.example.demo.entity.Brand;
import com.example.demo.entity.Category;
import com.example.demo.entity.Gender;
import com.example.demo.entity.Product;
import com.example.demo.entity.ProductImage;
import com.example.demo.entity.ProductStatus;
import jakarta.validation.constraints.DecimalMin;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;
import java.math.BigDecimal;
import java.util.List;

public final class ProductDtos {
    private ProductDtos() {}

    public record BrandResponse(Long id, String name, String slug, String logoUrl) {
        public static BrandResponse from(Brand b) {
            return new BrandResponse(b.getId(), b.getName(), b.getSlug(), b.getLogoUrl());
        }
    }

    public record CategoryResponse(Long id, String name, String slug) {
        public static CategoryResponse from(Category c) {
            return new CategoryResponse(c.getId(), c.getName(), c.getSlug());
        }
    }

    /** Một dung tích (một dòng sản phẩm) của cùng một mùi hương. */
    public record VariantInfo(Long id, String sku, String volume, BigDecimal price,
                              BigDecimal originalPrice, int stock) {
        public static VariantInfo from(Product p) {
            return new VariantInfo(p.getId(), p.getSku(), p.getVolume(), p.getPrice(),
                    p.getOriginalPrice(), p.getStock());
        }
    }

    public record ProductResponse(
            Long id, String sku, String name, String slug,
            BigDecimal price, BigDecimal originalPrice,
            Gender gender, String fragranceNotes, String volume, String concentration,
            String description, int stock, boolean featured, ProductStatus status,
            Long categoryId, String categoryName, Long brandId, String brandName,
            String primaryImage, List<String> images,
            List<VariantInfo> variants) {

        public static ProductResponse from(Product p) {
            return new ProductResponse(
                    p.getId(), p.getSku(), p.getName(), p.getSlug(),
                    p.getPrice(), p.getOriginalPrice(),
                    p.getGender(), p.getFragranceNotes(), p.getVolume(), p.getConcentration(),
                    p.getDescription(), p.getStock(), p.isFeatured(), p.getStatus(),
                    p.getCategory().getId(), p.getCategory().getName(),
                    p.getBrand().getId(), p.getBrand().getName(),
                    p.getPrimaryImageUrl(),
                    p.getImages().stream().map(ProductImage::getImageUrl).toList(),
                    List.of());
        }

        /** Gắn danh sách dung tích (cùng tên) vào response; dùng cho danh sách công khai và trang chi tiết. */
        public ProductResponse withVariants(List<VariantInfo> list) {
            return new ProductResponse(
                    id, sku, name, slug, price, originalPrice, gender, fragranceNotes, volume, concentration,
                    description, stock, featured, status, categoryId, categoryName, brandId, brandName,
                    primaryImage, images, list);
        }
    }

    /** Bộ lọc tìm kiếm. Các trường null = không lọc theo trường đó. */
    public record ProductFilter(String keyword, Long brandId, Long categoryId, Gender gender,
                                BigDecimal minPrice, BigDecimal maxPrice, Boolean featured,
                                ProductStatus status) {
    }

    /** Dùng cho thêm mới và cập nhật sản phẩm (admin). imageUrls[0] là ảnh chính. */
    public record ProductRequest(
            @NotNull(message = "Vui lòng chọn danh mục") Long categoryId,
            @NotNull(message = "Vui lòng chọn thương hiệu") Long brandId,
            @NotBlank(message = "SKU không được để trống") @Size(max = 50) String sku,
            @NotBlank(message = "Tên sản phẩm không được để trống") @Size(max = 200) String name,
            @NotNull(message = "Giá không được để trống")
            @DecimalMin(value = "0", message = "Giá phải >= 0") BigDecimal price,
            @DecimalMin(value = "0", message = "Giá gốc phải >= 0") BigDecimal originalPrice,
            @NotNull(message = "Vui lòng chọn giới tính (NAM/NU/UNISEX)") Gender gender,
            @Size(max = 255) String fragranceNotes,
            @Size(max = 20) String volume,
            @Size(max = 50) String concentration,
            String description,
            @NotNull(message = "Tồn kho không được để trống")
            @Min(value = 0, message = "Tồn kho phải >= 0") Integer stock,
            Boolean featured,
            ProductStatus status,
            List<String> imageUrls) {
    }
}
