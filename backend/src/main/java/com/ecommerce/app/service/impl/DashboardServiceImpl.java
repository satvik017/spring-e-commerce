package com.ecommerce.app.service.impl;

import com.ecommerce.app.dto.DashboardSummaryDto;
import com.ecommerce.app.dto.OrderDto;
import com.ecommerce.app.dto.ProductDto;
import com.ecommerce.app.enums.OrderStatus;
import com.ecommerce.app.repository.CategoryRepository;
import com.ecommerce.app.repository.OrderRepository;
import com.ecommerce.app.repository.ProductRepository;
import com.ecommerce.app.repository.UserRepository;
import com.ecommerce.app.service.DashboardService;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;

/**
 * Business Logic Layer implementation aggregating store KPIs, order pipeline
 * breakdowns, and low-stock inventory alerts for the Admin Dashboard.
 */
@Service
@Transactional(readOnly = true)
public class DashboardServiceImpl implements DashboardService {

    private static final int LOW_STOCK_THRESHOLD = 10;

    private final ProductRepository productRepository;
    private final CategoryRepository categoryRepository;
    private final OrderRepository orderRepository;
    private final UserRepository userRepository;

    public DashboardServiceImpl(ProductRepository productRepository,
                                CategoryRepository categoryRepository,
                                OrderRepository orderRepository,
                                UserRepository userRepository) {
        this.productRepository = productRepository;
        this.categoryRepository = categoryRepository;
        this.orderRepository = orderRepository;
        this.userRepository = userRepository;
    }

    @Override
    public DashboardSummaryDto getDashboardSummary() {
        DashboardSummaryDto summary = new DashboardSummaryDto();
        summary.setTotalProducts(productRepository.count());
        summary.setTotalCategories(categoryRepository.count());
        summary.setTotalOrders(orderRepository.count());
        summary.setTotalUsers(userRepository.count());
        summary.setTotalRevenue(orderRepository.sumTotalRevenueExcludingStatus(OrderStatus.CANCELLED));
        summary.setPendingOrders(orderRepository.countByStatus(OrderStatus.PENDING));
        summary.setLowStockProductsCount(productRepository.countByStockQuantityLessThanEqual(LOW_STOCK_THRESHOLD));

        Map<String, Long> byStatus = new LinkedHashMap<>();
        for (OrderStatus status : OrderStatus.values()) {
            byStatus.put(status.name(), orderRepository.countByStatus(status));
        }
        summary.setOrdersByStatus(byStatus);

        List<OrderDto> recentOrders = orderRepository.searchOrders(null, null, null).stream()
                .limit(6)
                .map(OrderServiceImpl::toDto)
                .toList();
        summary.setRecentOrders(recentOrders);

        List<ProductDto> lowStock = productRepository
                .findByStockQuantityLessThanEqualOrderByStockQuantityAsc(LOW_STOCK_THRESHOLD).stream()
                .limit(6)
                .map(ProductServiceImpl::toDto)
                .toList();
        summary.setLowStockProducts(lowStock);

        return summary;
    }
}
