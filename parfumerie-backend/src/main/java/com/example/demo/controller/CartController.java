package com.example.demo.controller;

import com.example.demo.dto.CartDtos.AddItemRequest;
import com.example.demo.dto.CartDtos.CartResponse;
import com.example.demo.dto.CartDtos.UpdateItemRequest;
import com.example.demo.service.CartService;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/cart")
@RequiredArgsConstructor
public class CartController {

    private final CartService cartService;

    @GetMapping
    public CartResponse get() {
        return cartService.getCart();
    }

    @PostMapping("/items")
    public CartResponse add(@Valid @RequestBody AddItemRequest req) {
        return cartService.addItem(req);
    }

    @PutMapping("/items/{itemId}")
    public CartResponse update(@PathVariable Long itemId, @Valid @RequestBody UpdateItemRequest req) {
        return cartService.updateItem(itemId, req);
    }

    @DeleteMapping("/items/{itemId}")
    public CartResponse remove(@PathVariable Long itemId) {
        return cartService.removeItem(itemId);
    }

    @DeleteMapping
    public CartResponse clear() {
        return cartService.clear();
    }
}
