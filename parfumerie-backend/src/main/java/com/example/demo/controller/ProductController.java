package com.example.demo.controller;

import com.example.demo.dto.PageResponse;
import com.example.demo.dto.ProductDtos.BrandResponse;
import com.example.demo.dto.ProductDtos.CategoryResponse;
import com.example.demo.dto.ProductDtos.ProductFilter;
import com.example.demo.dto.ProductDtos.ProductResponse;
import com.example.demo.entity.Gender;
import com.example.demo.entity.ProductStatus;
import com.example.demo.service.ProductService;
import java.math.BigDecimal;
import java.util.List;
import lombok.RequiredArgsConstructor;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

/** API công khai: xem, tìm kiếm, lọc sản phẩm (không cần đăng nhập). */
@RestController
@RequiredArgsConstructor
public class ProductController {

    private final ProductService productService;

    @GetMapping("/api/products")
    public PageResponse<ProductResponse> list(
            @RequestParam(required = false) String keyword,
            @RequestParam(required = false) Long brandId,
            @RequestParam(required = false) Long categoryId,
            @RequestParam(required = false) Gender gender,
            @RequestParam(required = false) BigDecimal minPrice,
            @RequestParam(required = false) BigDecimal maxPrice,
            @RequestParam(required = false) Boolean featured,
            @RequestParam(required = false) String sort,
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "12") int size) {
        // khách hàng chỉ thấy sản phẩm ACTIVE
        ProductFilter filter = new ProductFilter(keyword, brandId, categoryId, gender,
                minPrice, maxPrice, featured, ProductStatus.ACTIVE);
        return productService.searchGrouped(filter, sort, page, size);
    }

    @GetMapping("/api/products/{id}")
    public ProductResponse detail(@PathVariable Long id) {
        return productService.getPublicById(id);
    }

    @GetMapping("/api/brands")
    public List<BrandResponse> brands() {
        return productService.getBrands();
    }

    @GetMapping("/api/categories")
    public List<CategoryResponse> categories() {
        return productService.getCategories();
    }
}
