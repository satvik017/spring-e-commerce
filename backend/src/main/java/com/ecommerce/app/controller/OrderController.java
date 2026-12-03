package com.ecommerce.app.controller;

import com.ecommerce.app.dto.ApiResponse;
import com.ecommerce.app.dto.CreateOrderRequest;
import com.ecommerce.app.dto.OrderDto;
import com.ecommerce.app.dto.OrderStatusUpdateRequest;
import com.ecommerce.app.enums.OrderStatus;
import com.ecommerce.app.enums.UserRole;
import com.ecommerce.app.exception.ForbiddenException;
import com.ecommerce.app.security.AuthInterceptor;
import com.ecommerce.app.service.OrderService;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;

/**
 * Presentation Layer (REST Controller) managing order placement, customer order history,
 * and admin fulfillment status updates.
 */
@RestController
@RequestMapping("/api/orders")
public class OrderController {

    private final OrderService orderService;

    public OrderController(OrderService orderService) {
        this.orderService = orderService;
    }

    @GetMapping
    public ResponseEntity<ApiResponse<List<OrderDto>>> getAllOrders(
            @RequestParam(required = false) String search,
            @RequestParam(required = false) OrderStatus status,
            @RequestParam(required = false) Long userId) {
        List<OrderDto> orders = orderService.getAllOrders(search, status, userId);
        return ResponseEntity.ok(ApiResponse.ok("Orders fetched successfully", orders));
    }

    @GetMapping("/my-orders")
    public ResponseEntity<ApiResponse<List<OrderDto>>> getMyOrders(HttpServletRequest httpRequest) {
        Long authUserId = (Long) httpRequest.getAttribute(AuthInterceptor.ATTR_USER_ID);
        List<OrderDto> orders = orderService.getAllOrders(null, null, authUserId);
        return ResponseEntity.ok(ApiResponse.ok("Customer orders fetched successfully", orders));
    }

    @GetMapping("/{id}")
    public ResponseEntity<ApiResponse<OrderDto>> getOrderById(
            @PathVariable Long id,
            HttpServletRequest httpRequest) {
        OrderDto order = orderService.getOrderById(id);
        Long authUserId = (Long) httpRequest.getAttribute(AuthInterceptor.ATTR_USER_ID);
        UserRole authRole = (UserRole) httpRequest.getAttribute(AuthInterceptor.ATTR_USER_ROLE);
        if (authRole == UserRole.CUSTOMER && !order.getUserId().equals(authUserId)) {
            throw new ForbiddenException("You do not have permission to view this order");
        }
        return ResponseEntity.ok(ApiResponse.ok(order));
    }

    @PostMapping
    public ResponseEntity<ApiResponse<OrderDto>> createOrder(
            @Valid @RequestBody CreateOrderRequest request,
            HttpServletRequest httpRequest) {
        Long authUserId = (Long) httpRequest.getAttribute(AuthInterceptor.ATTR_USER_ID);
        UserRole authRole = (UserRole) httpRequest.getAttribute(AuthInterceptor.ATTR_USER_ROLE);
        if (authRole == UserRole.CUSTOMER && authUserId != null) {
            request.setUserId(authUserId);
        }
        OrderDto created = orderService.createOrder(request);
        return ResponseEntity.status(HttpStatus.CREATED)
                .body(ApiResponse.ok("Order placed successfully", created));
    }

    @PatchMapping("/{id}/status")
    public ResponseEntity<ApiResponse<OrderDto>> updateOrderStatus(
            @PathVariable Long id,
            @Valid @RequestBody OrderStatusUpdateRequest request) {
        OrderDto updated = orderService.updateOrderStatus(id, request);
        return ResponseEntity.ok(ApiResponse.ok("Order status updated", updated));
    }

    @DeleteMapping("/{id}")
    public ResponseEntity<ApiResponse<Void>> deleteOrder(@PathVariable Long id) {
        orderService.deleteOrder(id);
        return ResponseEntity.ok(ApiResponse.ok("Order deleted successfully", null));
    }
}
