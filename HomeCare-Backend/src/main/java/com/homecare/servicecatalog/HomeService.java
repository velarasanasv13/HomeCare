package com.homecare.servicecatalog;

import com.homecare.category.ServiceCategory;
import com.homecare.common.BaseEntity;
import jakarta.persistence.*;
import lombok.*;

import java.math.BigDecimal;

@Entity
@Table(name = "services", indexes = {
    @Index(name = "idx_services_category", columnList = "category_id"),
    @Index(name = "idx_services_active", columnList = "is_active")
})
@Getter @Setter @NoArgsConstructor @AllArgsConstructor @Builder
public class HomeService extends BaseEntity {
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne(fetch = FetchType.EAGER)
    @JoinColumn(name = "category_id", nullable = false)
    private ServiceCategory category;

    @Column(nullable = false, length = 150)
    private String name;

    @Column(length = 1200)
    private String description;

    @Column(name = "image_url")
    private String imageUrl;

    @Column(name = "base_price", precision = 10, scale = 2, nullable = false)
    private BigDecimal basePrice;

    @Column(name = "min_price", precision = 10, scale = 2, nullable = false)
    private BigDecimal minPrice;

    @Column(name = "max_price", precision = 10, scale = 2, nullable = false)
    private BigDecimal maxPrice;

    @Column(name = "estimated_duration_minutes", nullable = false)
    private int estimatedDurationMinutes;

    @Column(length = 1000)
    private String inclusions;

    @Column(name = "additional_charges_info", length = 500)
    private String additionalChargesInfo;

    @Builder.Default
    @Column(name = "is_emergency_eligible", nullable = false)
    private boolean emergencyEligible = false;

    @Builder.Default
    @Column(name = "is_active", nullable = false)
    private boolean active = true;

    @Builder.Default
    @Column(name = "average_rating", precision = 3, scale = 2, nullable = false)
    private BigDecimal averageRating = new BigDecimal("4.80");

    @Builder.Default
    @Column(name = "total_reviews", nullable = false)
    private int totalReviews = 0;
}
