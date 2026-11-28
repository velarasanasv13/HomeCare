package com.homecare.customer;

import com.homecare.common.BaseEntity;
import com.homecare.user.User;
import jakarta.persistence.*;
import lombok.*;

@Entity
@Table(name = "customer_profiles")
@Getter @Setter @NoArgsConstructor @AllArgsConstructor @Builder
public class CustomerProfile extends BaseEntity {
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @OneToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "user_id", nullable = false, unique = true)
    private User user;

    @Builder.Default
    @Column(name = "preferred_language", length = 20)
    private String preferredLanguage = "en";

    @Builder.Default
    @Column(name = "total_bookings", nullable = false)
    private int totalBookings = 0;
}
