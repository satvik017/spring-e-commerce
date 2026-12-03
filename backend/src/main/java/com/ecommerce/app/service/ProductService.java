package com.ecommerce.app.service;

import com.ecommerce.app.dto.ProductDto;
import java.util.List;

public interface ProductService {
    List<ProductDto> getAllProducts(String search, Long categoryId, Boolean active);
    ProductDto getProductById(Long id);
    ProductDto createProduct(ProductDto productDto);
    ProductDto updateProduct(Long id, ProductDto productDto);
    ProductDto toggleProductStatus(Long id);
    void deleteProduct(Long id);
}
