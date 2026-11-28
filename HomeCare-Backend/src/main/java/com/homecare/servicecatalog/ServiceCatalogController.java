package com.homecare.servicecatalog;

import com.homecare.category.ServiceCategory;
import com.homecare.category.ServiceCategoryRepository;
import com.homecare.common.ApiResponse;
import com.homecare.exception.ApiException;
import jakarta.validation.Valid;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import lombok.Data;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Sort;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;

import java.math.BigDecimal;
import java.util.List;

@RestController
@RequestMapping("/api/v1/services")
@RequiredArgsConstructor
public class ServiceCatalogController {

    private final HomeServiceRepository serviceRepository;
    private final ServiceCategoryRepository categoryRepository;

    @GetMapping
    public ResponseEntity<ApiResponse<List<HomeService>>> listAll(@RequestParam(required = false) Long categoryId) {
        List<HomeService> items = categoryId != null
                ? serviceRepository.findByCategoryIdAndActiveTrue(categoryId)
                : serviceRepository.findByActiveTrue();
        return ResponseEntity.ok(ApiResponse.ok(items));
    }

    @GetMapping("/{id}")
    public ResponseEntity<ApiResponse<HomeService>> getById(@PathVariable Long id) {
        HomeService service = serviceRepository.findById(id)
                .orElseThrow(() -> new ApiException("Service not found", HttpStatus.NOT_FOUND));
        return ResponseEntity.ok(ApiResponse.ok(service));
    }

    @GetMapping("/search")
    public ResponseEntity<ApiResponse<Page<HomeService>>> search(
            @RequestParam(required = false) Long categoryId,
            @RequestParam(required = false) String query,
            @RequestParam(required = false) BigDecimal minPrice,
            @RequestParam(required = false) BigDecimal maxPrice,
            @RequestParam(required = false) BigDecimal minRating,
            @RequestParam(defaultValue = "false") boolean emergencyOnly,
            @RequestParam(defaultValue = "rating") String sortBy,
            @RequestParam(defaultValue = "desc") String sortDir,
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "20") int size) {

        String sortField = switch (sortBy) {
            case "price" -> "basePrice";
            case "name" -> "name";
            default -> "averageRating";
        };
        Sort sort = sortDir.equalsIgnoreCase("asc") ? Sort.by(sortField).ascending() : Sort.by(sortField).descending();
        Page<HomeService> result = serviceRepository.searchServices(
                categoryId, query, minPrice, maxPrice, minRating, emergencyOnly, PageRequest.of(page, size, sort));
        return ResponseEntity.ok(ApiResponse.ok(result));
    }

    @PostMapping
    @PreAuthorize("hasRole('ADMIN')")
    public ResponseEntity<ApiResponse<HomeService>> create(@Valid @RequestBody ServiceRequest req) {
        ServiceCategory cat = categoryRepository.findById(req.getCategoryId())
                .orElseThrow(() -> new ApiException("Category not found", HttpStatus.NOT_FOUND));
        HomeService saved = serviceRepository.save(HomeService.builder()
                .category(cat)
                .name(req.getName())
                .description(req.getDescription())
                .imageUrl(req.getImageUrl())
                .basePrice(req.getBasePrice())
                .minPrice(req.getMinPrice() != null ? req.getMinPrice() : req.getBasePrice())
                .maxPrice(req.getMaxPrice() != null ? req.getMaxPrice() : req.getBasePrice().multiply(BigDecimal.valueOf(2)))
                .estimatedDurationMinutes(req.getEstimatedDurationMinutes())
                .inclusions(req.getInclusions())
                .additionalChargesInfo(req.getAdditionalChargesInfo())
                .emergencyEligible(req.isEmergencyEligible())
                .active(true)
                .build());
        return ResponseEntity.status(HttpStatus.CREATED).body(ApiResponse.ok("Service created", saved));
    }

    @PutMapping("/{id}")
    @PreAuthorize("hasRole('ADMIN')")
    public ResponseEntity<ApiResponse<HomeService>> update(@PathVariable Long id, @Valid @RequestBody ServiceRequest req) {
        HomeService svc = serviceRepository.findById(id)
                .orElseThrow(() -> new ApiException("Service not found", HttpStatus.NOT_FOUND));
        ServiceCategory cat = categoryRepository.findById(req.getCategoryId())
                .orElseThrow(() -> new ApiException("Category not found", HttpStatus.NOT_FOUND));
        svc.setCategory(cat);
        svc.setName(req.getName());
        svc.setDescription(req.getDescription());
        svc.setImageUrl(req.getImageUrl());
        svc.setBasePrice(req.getBasePrice());
        svc.setMinPrice(req.getMinPrice() != null ? req.getMinPrice() : req.getBasePrice());
        svc.setMaxPrice(req.getMaxPrice() != null ? req.getMaxPrice() : req.getBasePrice());
        svc.setEstimatedDurationMinutes(req.getEstimatedDurationMinutes());
        svc.setInclusions(req.getInclusions());
        svc.setAdditionalChargesInfo(req.getAdditionalChargesInfo());
        svc.setEmergencyEligible(req.isEmergencyEligible());
        svc.setActive(req.isActive());
        return ResponseEntity.ok(ApiResponse.ok("Service updated", serviceRepository.save(svc)));
    }

    @Data
    public static class ServiceRequest {
        @NotNull private Long categoryId;
        @NotBlank private String name;
        private String description;
        private String imageUrl;
        @NotNull private BigDecimal basePrice;
        private BigDecimal minPrice;
        private BigDecimal maxPrice;
        private int estimatedDurationMinutes = 60;
        private String inclusions;
        private String additionalChargesInfo;
        private boolean emergencyEligible = false;
        private boolean active = true;
    }
}
