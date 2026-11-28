package com.homecare.provider;

import com.homecare.common.BaseEntity;
import com.homecare.common.VerificationStatus;
import com.homecare.user.User;
import jakarta.persistence.*;
import lombok.*;

import java.math.BigDecimal;

@Entity
@Table(name = "provider_profiles", indexes = {
    @Index(name = "idx_provider_status", columnList = "verification_status"),
    @Index(name = "idx_provider_rating", columnList = "average_rating")
})
@Getter @Setter @NoArgsConstructor @AllArgsConstructor @Builder
public class ProviderProfile extends BaseEntity {
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @OneToOne(fetch = FetchType.EAGER)
    @JoinColumn(name = "user_id", nullable = false, unique = true)
    private User user;

    @Column(length = 120)
    private String specialization;

    @Column(length = 1000)
    private String bio;

    @Column(name = "experience_years", nullable = false)
    private int experienceYears;

    @Column(name = "service_area", length = 200)
    private String serviceArea;

    @Enumerated(EnumType.STRING)
    @Builder.Default
    @Column(name = "verification_status", nullable = false, length = 20)
    private VerificationStatus verificationStatus = VerificationStatus.PENDING;

    @Column(name = "rejection_reason", length = 500)
    private String rejectionReason;

    @Builder.Default
    @Column(name = "average_rating", precision = 3, scale = 2, nullable = false)
    private BigDecimal averageRating = BigDecimal.ZERO;

    @Builder.Default
    @Column(name = "total_reviews", nullable = false)
    private int totalReviews = 0;

    @Builder.Default
    @Column(name = "completed_jobs", nullable = false)
    private int completedJobs = 0;

    @Builder.Default
    @Column(name = "service_radius_km", nullable = false)
    private int serviceRadiusKm = 15;

    @Column(name = "base_latitude")
    private Double baseLatitude;

    @Column(name = "base_longitude")
    private Double baseLongitude;

    @Builder.Default
    @Column(name = "is_available_for_emergency", nullable = false)
    private boolean availableForEmergency = false;

    @Builder.Default
    @Column(name = "is_online", nullable = false)
    private boolean online = true;
}
