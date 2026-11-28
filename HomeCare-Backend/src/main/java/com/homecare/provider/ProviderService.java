package com.homecare.provider;

import com.homecare.servicecatalog.HomeService;
import jakarta.persistence.*;
import lombok.*;

import java.math.BigDecimal;

@Entity
@Table(name = "provider_services", uniqueConstraints = {
    @UniqueConstraint(columnNames = {"provider_id", "service_id"})
})
@Getter @Setter @NoArgsConstructor @AllArgsConstructor @Builder
public class ProviderService {
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "provider_id", nullable = false)
    private ProviderProfile provider;

    @ManyToOne(fetch = FetchType.EAGER)
    @JoinColumn(name = "service_id", nullable = false)
    private HomeService service;

    @Column(name = "custom_price", precision = 10, scale = 2, nullable = false)
    private BigDecimal customPrice;

    @Builder.Default
    @Column(name = "is_active", nullable = false)
    private boolean active = true;
}
