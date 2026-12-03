package com.ecommerce.app.service;

import com.ecommerce.app.dto.CreateOrderRequest;
import com.ecommerce.app.dto.OrderDto;
import com.ecommerce.app.dto.OrderStatusUpdateRequest;
import com.ecommerce.app.enums.OrderStatus;
import java.util.List;

public interface OrderService {
    List<OrderDto> getAllOrders(String search, OrderStatus status, Long userId);
    OrderDto getOrderById(Long id);
    OrderDto createOrder(CreateOrderRequest request);
    OrderDto updateOrderStatus(Long id, OrderStatusUpdateRequest request);
    void deleteOrder(Long id);
}
