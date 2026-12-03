package com.ecommerce.app.service;

import com.ecommerce.app.dto.CategoryDto;
import java.util.List;

public interface CategoryService {
    List<CategoryDto> getAllCategories(String search);
    List<CategoryDto> getActiveCategories();
    CategoryDto getCategoryById(Long id);
    CategoryDto createCategory(CategoryDto categoryDto);
    CategoryDto updateCategory(Long id, CategoryDto categoryDto);
    CategoryDto toggleCategoryStatus(Long id);
    void deleteCategory(Long id);
}
