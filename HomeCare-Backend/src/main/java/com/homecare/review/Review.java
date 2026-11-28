package com.homecare.review;

import com.homecare.booking.Booking;
import com.homecare.common.BaseEntity;
import com.homecare.provider.ProviderProfile;
import com.homecare.servicecatalog.HomeService;
import com.homecare.user.User;
import jakarta.persistence.*;
import lombok.*;

@Entity
@Table(name = "reviews", indexes = {
    @Index(name = "idx_reviews_provider", columnList = "provider_id"),
    @Index(name = "idx_reviews_service", columnList = "service_id")
})
@Getter @Setter @NoArgsConstructor @AllArgsConstructor @Builder
public class Review extends BaseEntity {
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @OneToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "booking_id", nullable = false, unique = true)
    private Booking booking;

    @ManyToOne(fetch = FetchType.EAGER)
    @JoinColumn(name = "customer_id", nullable = false)
    private User customer;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "provider_id", nullable = false)
    private ProviderProfile provider;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "service_id", nullable = false)
    private HomeService service;

    @Column(nullable = false)
    private int rating;

    @Column(length = 1000)
    private String comment;

    @Column(name = "image_url")
    private String imageUrl;

    @Builder.Default
    @Column(name = "is_flagged", nullable = false)
    private boolean flagged = false;

    @Builder.Default
    @Column(name = "is_hidden", nullable = false)
    private boolean hidden = false;
}
