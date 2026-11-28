package com.homecare.category;

import com.homecare.common.ApiResponse;
import com.homecare.exception.ApiException;
import jakarta.validation.Valid;
import jakarta.validation.constraints.NotBlank;
import lombok.Data;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/v1/categories")
@RequiredArgsConstructor
public class CategoryController {

    private final ServiceCategoryRepository categoryRepository;

    @GetMapping
    public ResponseEntity<ApiResponse<List<ServiceCategory>>> listActive() {
        return ResponseEntity.ok(ApiResponse.ok(categoryRepository.findByActiveTrueOrderByDisplayOrderAsc()));
    }

    @PostMapping
    @PreAuthorize("hasRole('ADMIN')")
    public ResponseEntity<ApiResponse<ServiceCategory>> create(@Valid @RequestBody CategoryRequest req) {
        String slug = req.getName().toLowerCase().replaceAll("[^a-z0-9]+", "-");
        ServiceCategory saved = categoryRepository.save(ServiceCategory.builder()
                .name(req.getName())
                .slug(slug)
                .description(req.getDescription())
                .iconName(req.getIconName())
                .imageUrl(req.getImageUrl())
                .displayOrder(req.getDisplayOrder())
                .active(true)
                .build());
        return ResponseEntity.status(HttpStatus.CREATED).body(ApiResponse.ok("Category created", saved));
    }

    @PutMapping("/{id}")
    @PreAuthorize("hasRole('ADMIN')")
    public ResponseEntity<ApiResponse<ServiceCategory>> update(@PathVariable Long id, @Valid @RequestBody CategoryRequest req) {
        ServiceCategory cat = categoryRepository.findById(id)
                .orElseThrow(() -> new ApiException("Category not found", HttpStatus.NOT_FOUND));
        cat.setName(req.getName());
        cat.setDescription(req.getDescription());
        cat.setIconName(req.getIconName());
        cat.setImageUrl(req.getImageUrl());
        cat.setDisplayOrder(req.getDisplayOrder());
        cat.setActive(req.isActive());
        return ResponseEntity.ok(ApiResponse.ok("Category updated", categoryRepository.save(cat)));
    }

    @DeleteMapping("/{id}")
    @PreAuthorize("hasRole('ADMIN')")
    public ResponseEntity<ApiResponse<Void>> delete(@PathVariable Long id) {
        ServiceCategory cat = categoryRepository.findById(id)
                .orElseThrow(() -> new ApiException("Category not found", HttpStatus.NOT_FOUND));
        cat.setActive(false);
        categoryRepository.save(cat);
        return ResponseEntity.ok(ApiResponse.ok("Category deactivated", null));
    }

    @Data
    public static class CategoryRequest {
        @NotBlank private String name;
        private String description;
        private String iconName;
        private String imageUrl;
        private int displayOrder = 0;
        private boolean active = true;
    }
}
