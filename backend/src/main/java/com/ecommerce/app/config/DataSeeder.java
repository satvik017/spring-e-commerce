package com.ecommerce.app.config;

import com.ecommerce.app.entity.*;
import com.ecommerce.app.enums.OrderStatus;
import com.ecommerce.app.enums.UserRole;
import com.ecommerce.app.enums.UserStatus;
import com.ecommerce.app.repository.*;
import com.ecommerce.app.service.impl.UserServiceImpl;
import org.springframework.boot.CommandLineRunner;
import org.springframework.stereotype.Component;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.util.List;

@Component
public class DataSeeder implements CommandLineRunner {

    private final CategoryRepository categoryRepository;
    private final ProductRepository productRepository;
    private final UserRepository userRepository;
    private final OrderRepository orderRepository;

    public DataSeeder(CategoryRepository categoryRepository,
                      ProductRepository productRepository,
                      UserRepository userRepository,
                      OrderRepository orderRepository) {
        this.categoryRepository = categoryRepository;
        this.productRepository = productRepository;
        this.userRepository = userRepository;
        this.orderRepository = orderRepository;
    }

    @Override
    @Transactional
    public void run(String... args) {
        if (categoryRepository.count() > 0 || userRepository.count() > 0) {
            return;
        }

        // 1. Seed Categories
        Category electronics = categoryRepository.save(new Category(
                "Electronics",
                "Smartphones, laptops, audio gear, and everyday tech essentials.",
                "https://images.unsplash.com/photo-1498049794561-7780e7231661?auto=format&fit=crop&w=600&q=80",
                true
        ));
        Category fashion = categoryRepository.save(new Category(
                "Fashion & Apparel",
                "Modern everyday apparel, outerwear, and accessories.",
                "https://images.unsplash.com/photo-1445205170230-053b83016050?auto=format&fit=crop&w=600&q=80",
                true
        ));
        Category home = categoryRepository.save(new Category(
                "Home & Living",
                "Minimalist home decor, lighting, and ergonomic workspace gear.",
                "https://images.unsplash.com/photo-1513694203232-719a280e022f?auto=format&fit=crop&w=600&q=80",
                true
        ));
        Category fitness = categoryRepository.save(new Category(
                "Sports & Fitness",
                "Training equipment, smart wearables, and hydration gear.",
                "https://images.unsplash.com/photo-1517836357463-d25dfeac3438?auto=format&fit=crop&w=600&q=80",
                true
        ));

        // 2. Seed Products
        Product headphones = createProduct(
                "ELEC-1001",
                "Studio ANC Wireless Headphones",
                "Over-ear active noise cancelling Bluetooth headphones with 40h battery life.",
                new BigDecimal("199.99"),
                28,
                "https://images.unsplash.com/photo-1505740420928-5e560c06d30e?auto=format&fit=crop&w=600&q=80",
                electronics
        );
        Product keyboard = createProduct(
                "ELEC-1002",
                "Tactile Mechanical Keyboard 75%",
                "Hot-swappable aluminum mechanical keyboard with wireless multi-device pairing.",
                new BigDecimal("149.00"),
                8,
                "https://images.unsplash.com/photo-1587829741301-dc798b83add3?auto=format&fit=crop&w=600&q=80",
                electronics
        );
        Product jacket = createProduct(
                "FASH-2001",
                "All-Weather Utility Jacket",
                "Breathable water-resistant shell jacket tailored for urban commuting.",
                new BigDecimal("129.50"),
                42,
                "https://images.unsplash.com/photo-1551028719-00167b16eac5?auto=format&fit=crop&w=600&q=80",
                fashion
        );
        Product watch = createProduct(
                "FASH-2002",
                "Minimalist Chronograph Watch",
                "Sapphire glass stainless steel timepiece with Italian leather strap.",
                new BigDecimal("249.00"),
                5,
                "https://images.unsplash.com/photo-1523275335684-37898b6baf30?auto=format&fit=crop&w=600&q=80",
                fashion
        );
        Product lamp = createProduct(
                "HOME-3001",
                "Architect LED Desk Lamp",
                "Stepless dimming aluminum desk lamp with warm-to-daylight color control.",
                new BigDecimal("79.00"),
                35,
                "https://images.unsplash.com/photo-1507473885765-e6ed057f782c?auto=format&fit=crop&w=600&q=80",
                home
        );
        Product bottle = createProduct(
                "FIT-4001",
                "Insulated Titanium Bottle 750ml",
                "Double-wall vacuum insulated bottle keeping drinks cold for 24 hours.",
                new BigDecimal("39.99"),
                64,
                "https://images.unsplash.com/photo-1602143407151-7111542de6e8?auto=format&fit=crop&w=600&q=80",
                fitness
        );
        productRepository.saveAll(List.of(headphones, keyboard, jacket, watch, lamp, bottle));

        // 3. Seed Users
        User admin = createUser(
                "Aarav Sharma",
                "admin@shopease.com",
                "+15550100",
                UserRole.ADMIN,
                UserStatus.ACTIVE,
                "100 Market Street, Suite 400",
                "San Francisco",
                "USA"
        );
        User customer1 = createUser(
                "Priya Patel",
                "priya.patel@example.com",
                "+15550142",
                UserRole.CUSTOMER,
                UserStatus.ACTIVE,
                "742 Evergreen Terrace",
                "Austin",
                "USA"
        );
        User customer2 = createUser(
                "Liam O'Connor",
                "liam.oconnor@example.com",
                "+15550188",
                UserRole.CUSTOMER,
                UserStatus.ACTIVE,
                "221B Baker Street",
                "Chicago",
                "USA"
        );
        User manager = createUser(
                "Maya Lin",
                "maya.lin@shopease.com",
                "+15550195",
                UserRole.MANAGER,
                UserStatus.ACTIVE,
                "500 Pine Avenue",
                "Seattle",
                "USA"
        );
        userRepository.saveAll(List.of(admin, customer1, customer2, manager));

        // 4. Seed Sample Orders
        Order order1 = buildSampleOrder(
                "ORD-20261201-A1B2C3",
                customer1,
                OrderStatus.DELIVERED,
                "742 Evergreen Terrace, Austin, USA",
                "CARD",
                "Leave package at front porch",
                List.of(
                        new ItemPair(headphones, 1),
                        new ItemPair(lamp, 2)
                )
        );
        Order order2 = buildSampleOrder(
                "ORD-20261202-D4E5F6",
                customer2,
                OrderStatus.PROCESSING,
                "221B Baker Street, Chicago, USA",
                "UPI",
                "Call upon arrival",
                List.of(
                        new ItemPair(keyboard, 1),
                        new ItemPair(bottle, 2)
                )
        );
        Order order3 = buildSampleOrder(
                "ORD-20261203-G7H8I9",
                customer1,
                OrderStatus.PENDING,
                "742 Evergreen Terrace, Austin, USA",
                "CARD",
                "Gift wrap requested",
                List.of(
                        new ItemPair(watch, 1)
                )
        );
        orderRepository.saveAll(List.of(order1, order2, order3));
    }

    private Product createProduct(String sku, String name, String desc, BigDecimal price,
                                  int stock, String imageUrl, Category category) {
        Product p = new Product();
        p.setSku(sku);
        p.setName(name);
        p.setDescription(desc);
        p.setPrice(price);
        p.setStockQuantity(stock);
        p.setImageUrl(imageUrl);
        p.setActive(true);
        p.setCategory(category);
        return p;
    }

    private User createUser(String fullName, String email, String phone, UserRole role,
                            UserStatus status, String address, String city, String country) {
        User u = new User();
        u.setFullName(fullName);
        u.setEmail(email);
        u.setPhone(phone);
        u.setPasswordHash(UserServiceImpl.hashPassword("Password@123"));
        u.setRole(role);
        u.setStatus(status);
        u.setAddress(address);
        u.setCity(city);
        u.setCountry(country);
        return u;
    }

    private Order buildSampleOrder(String orderNumber, User user, OrderStatus status,
                                   String shippingAddress, String paymentMethod,
                                   String notes, List<ItemPair> pairs) {
        Order order = new Order();
        order.setOrderNumber(orderNumber);
        order.setUser(user);
        order.setStatus(status);
        order.setShippingAddress(shippingAddress);
        order.setPaymentMethod(paymentMethod);
        order.setNotes(notes);

        BigDecimal total = BigDecimal.ZERO;
        for (ItemPair pair : pairs) {
            OrderItem item = new OrderItem();
            item.setProduct(pair.product);
            item.setQuantity(pair.qty);
            item.setUnitPrice(pair.product.getPrice());
            BigDecimal sub = pair.product.getPrice().multiply(BigDecimal.valueOf(pair.qty));
            item.setSubtotal(sub);
            order.addItem(item);
            total = total.add(sub);
        }
        order.setTotalAmount(total);
        return order;
    }

    private record ItemPair(Product product, int qty) {
    }
}
