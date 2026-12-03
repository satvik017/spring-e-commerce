package com.ecommerce.app.service.impl;

import com.ecommerce.app.dto.ProductDto;
import com.ecommerce.app.entity.Category;
import com.ecommerce.app.entity.Product;
import com.ecommerce.app.exception.BadRequestException;
import com.ecommerce.app.exception.DuplicateResourceException;
import com.ecommerce.app.exception.ResourceNotFoundException;
import com.ecommerce.app.repository.CategoryRepository;
import com.ecommerce.app.repository.OrderItemRepository;
import com.ecommerce.app.repository.ProductRepository;
import com.ecommerce.app.service.ProductService;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;

/**
 * Business Logic Layer implementation for product catalog CRUD, SKU uniqueness,
 * and active status management.
 */
@Service
@Transactional
public class ProductServiceImpl implements ProductService {

    private final ProductRepository productRepository;
    private final CategoryRepository categoryRepository;
    private final OrderItemRepository orderItemRepository;

    public ProductServiceImpl(ProductRepository productRepository,
                              CategoryRepository categoryRepository,
                              OrderItemRepository orderItemRepository) {
        this.productRepository = productRepository;
        this.categoryRepository = categoryRepository;
        this.orderItemRepository = orderItemRepository;
    }

    @Override
    @Transactional(readOnly = true)
    public List<ProductDto> getAllProducts(String search, Long categoryId, Boolean active) {
        String query = (search == null || search.isBlank()) ? null : search.trim();
        return productRepository.searchProducts(query, categoryId, active).stream()
                .map(ProductServiceImpl::toDto)
                .toList();
    }

    @Override
    @Transactional(readOnly = true)
    public ProductDto getProductById(Long id) {
        Product product = findProductOrThrow(id);
        return toDto(product);
    }

    @Override
    public ProductDto createProduct(ProductDto dto) {
        String sku = dto.getSku().trim().toUpperCase();
        if (productRepository.existsBySkuIgnoreCase(sku)) {
            throw new DuplicateResourceException("Product with SKU '" + sku + "' already exists");
        }

        Category category = findCategoryOrThrow(dto.getCategoryId());
        Product product = new Product();
        applyDtoToEntity(dto, sku, category, product);

        return toDto(productRepository.save(product));
    }

    @Override
    public ProductDto updateProduct(Long id, ProductDto dto) {
        Product product = findProductOrThrow(id);
        String sku = dto.getSku().trim().toUpperCase();

        if (productRepository.existsBySkuIgnoreCaseAndIdNot(sku, id)) {
            throw new DuplicateResourceException("Product with SKU '" + sku + "' already exists");
        }

        Category category = findCategoryOrThrow(dto.getCategoryId());
        applyDtoToEntity(dto, sku, category, product);

        return toDto(productRepository.save(product));
    }

    @Override
    public ProductDto toggleProductStatus(Long id) {
        Product product = findProductOrThrow(id);
        product.setActive(!Boolean.TRUE.equals(product.getActive()));
        return toDto(productRepository.save(product));
    }

    @Override
    public void deleteProduct(Long id) {
        Product product = findProductOrThrow(id);
        if (orderItemRepository.existsByProductId(id)) {
            throw new BadRequestException("Cannot delete product '" + product.getName()
                    + "' because it is part of existing orders. Deactivate it instead.");
        }
        productRepository.delete(product);
    }

    private void applyDtoToEntity(ProductDto dto, String sku, Category category, Product product) {
        product.setSku(sku);
        product.setName(dto.getName().trim());
        product.setDescription(dto.getDescription());
        product.setPrice(dto.getPrice());
        product.setStockQuantity(dto.getStockQuantity());
        product.setImageUrl(dto.getImageUrl());
        product.setActive(dto.getActive() != null ? dto.getActive() : true);
        product.setCategory(category);
    }

    private Product findProductOrThrow(Long id) {
        return productRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Product not found with id: " + id));
    }

    private Category findCategoryOrThrow(Long categoryId) {
        return categoryRepository.findById(categoryId)
                .orElseThrow(() -> new ResourceNotFoundException("Category not found with id: " + categoryId));
    }

    public static ProductDto toDto(Product product) {
        ProductDto dto = new ProductDto();
        dto.setId(product.getId());
        dto.setSku(product.getSku());
        dto.setName(product.getName());
        dto.setDescription(product.getDescription());
        dto.setPrice(product.getPrice());
        dto.setStockQuantity(product.getStockQuantity());
        dto.setImageUrl(product.getImageUrl());
        dto.setActive(product.getActive());
        if (product.getCategory() != null) {
            dto.setCategoryId(product.getCategory().getId());
            dto.setCategoryName(product.getCategory().getName());
        }
        dto.setCreatedAt(product.getCreatedAt());
        dto.setUpdatedAt(product.getUpdatedAt());
        return dto;
    }
}
