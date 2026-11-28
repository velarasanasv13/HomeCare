package com.homecare.address;

import com.homecare.common.BaseEntity;
import com.homecare.user.User;
import jakarta.persistence.*;
import lombok.*;

@Entity
@Table(name = "addresses", indexes = {
    @Index(name = "idx_addresses_user", columnList = "user_id")
})
@Getter @Setter @NoArgsConstructor @AllArgsConstructor @Builder
public class Address extends BaseEntity {
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "user_id", nullable = false)
    private User user;

    @Column(nullable = false, length = 30)
    private String label; // HOME, OFFICE, OTHER

    @Column(name = "street_address", nullable = false, length = 255)
    private String streetAddress;

    @Column(length = 150)
    private String landmark;

    @Column(nullable = false, length = 80)
    private String city;

    @Column(nullable = false, length = 80)
    private String state;

    @Column(name = "postal_code", nullable = false, length = 20)
    private String postalCode;

    private Double latitude;
    private Double longitude;

    @Builder.Default
    @Column(name = "is_default", nullable = false)
    private boolean defaultAddress = false;
}
