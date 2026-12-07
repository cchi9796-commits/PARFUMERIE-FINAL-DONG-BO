package com.example.demo.service;

import com.example.demo.config.AppProperties;
import com.example.demo.dto.CartDtos.AddItemRequest;
import com.example.demo.dto.CartDtos.CartItemResponse;
import com.example.demo.dto.CartDtos.CartResponse;
import com.example.demo.dto.CartDtos.UpdateItemRequest;
import com.example.demo.entity.Cart;
import com.example.demo.entity.CartItem;
import com.example.demo.entity.Product;
import com.example.demo.entity.ProductStatus;
import com.example.demo.entity.User;
import com.example.demo.exception.ApiException;
import com.example.demo.repository.CartRepository;
import com.example.demo.repository.ProductRepository;
import com.example.demo.security.CurrentUser;
import java.math.BigDecimal;
import java.util.List;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
@RequiredArgsConstructor
public class CartService {

    private final CartRepository cartRepository;
    private final ProductRepository productRepository;
    private final CurrentUser currentUser;
    private final AppProperties props;

    @Transactional
    public CartResponse getCart() {
        return toResponse(getOrCreateCart(currentUser.get()));
    }

    @Transactional
    public CartResponse addItem(AddItemRequest req) {
        User user = currentUser.get();
        Product product = productRepository.findById(req.productId())
                .filter(p -> p.getStatus() == ProductStatus.ACTIVE)
                .orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "Sản phẩm không tồn tại hoặc đã ngừng bán"));

        Cart cart = getOrCreateCart(user);
        CartItem item = cart.getItems().stream()
                .filter(i -> i.getProduct().getId().equals(product.getId()))
                .findFirst().orElse(null);

        int newQty = (item == null ? 0 : item.getQuantity()) + req.quantity();
        checkStock(product, newQty);

        if (item == null) {
            item = new CartItem();
            item.setCart(cart);
            item.setProduct(product);
            item.setQuantity(newQty);
            cart.getItems().add(item);
        } else {
            item.setQuantity(newQty);
        }
        cartRepository.saveAndFlush(cart);   // flush để các item mới có id trả về cho frontend
        return toResponse(cart);
    }

    @Transactional
    public CartResponse updateItem(Long itemId, UpdateItemRequest req) {
        Cart cart = getOrCreateCart(currentUser.get());
        CartItem item = cart.getItems().stream()
                .filter(i -> i.getId().equals(itemId))
                .findFirst()
                .orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "Không tìm thấy sản phẩm trong giỏ"));
        checkStock(item.getProduct(), req.quantity());
        item.setQuantity(req.quantity());
        cartRepository.saveAndFlush(cart);
        return toResponse(cart);
    }

    @Transactional
    public CartResponse removeItem(Long itemId) {
        Cart cart = getOrCreateCart(currentUser.get());
        boolean removed = cart.getItems().removeIf(i -> i.getId().equals(itemId));
        if (!removed) {
            throw new ApiException(HttpStatus.NOT_FOUND, "Không tìm thấy sản phẩm trong giỏ");
        }
        cartRepository.saveAndFlush(cart);
        return toResponse(cart);
    }

    @Transactional
    public CartResponse clear() {
        Cart cart = getOrCreateCart(currentUser.get());
        cart.getItems().clear();
        cartRepository.saveAndFlush(cart);
        return toResponse(cart);
    }

    // ---------------- hỗ trợ ----------------

    private Cart getOrCreateCart(User user) {
        return cartRepository.findByUserId(user.getId()).orElseGet(() -> {
            Cart c = new Cart();
            c.setUser(user);
            return cartRepository.save(c);
        });
    }

    private void checkStock(Product product, int quantity) {
        if (quantity > product.getStock()) {
            throw new ApiException(HttpStatus.BAD_REQUEST,
                    "Sản phẩm \"" + product.getName() + "\" chỉ còn " + product.getStock() + " trong kho");
        }
    }

    private CartResponse toResponse(Cart cart) {
        List<CartItemResponse> items = cart.getItems().stream().map(i -> {
            Product p = i.getProduct();
            BigDecimal line = p.getPrice().multiply(BigDecimal.valueOf(i.getQuantity()));
            return new CartItemResponse(i.getId(), p.getId(), p.getName(), p.getVolume(),
                    p.getPrimaryImageUrl(), p.getPrice(), i.getQuantity(), p.getStock(), line);
        }).toList();
        int totalQty = items.stream().mapToInt(CartItemResponse::quantity).sum();
        BigDecimal subtotal = items.stream().map(CartItemResponse::lineTotal).reduce(BigDecimal.ZERO, BigDecimal::add);
        // Giỏ trống thì chưa tính phí ship; trùng quy tắc với OrderService.create
        BigDecimal shipping = items.isEmpty() || subtotal.compareTo(props.shipping().freeThreshold()) >= 0
                ? BigDecimal.ZERO : props.shipping().fee();
        return new CartResponse(items, totalQty, subtotal, shipping, subtotal.add(shipping));
    }
}
