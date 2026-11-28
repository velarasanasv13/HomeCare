package com.homecare.availability;

import com.homecare.provider.ProviderProfile;
import jakarta.persistence.*;
import lombok.*;

import java.time.LocalDate;

@Entity
@Table(name = "provider_blocked_dates", uniqueConstraints = {
    @UniqueConstraint(columnNames = {"provider_id", "blocked_date"})
})
@Getter @Setter @NoArgsConstructor @AllArgsConstructor @Builder
public class ProviderBlockedDate {
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "provider_id", nullable = false)
    private ProviderProfile provider;

    @Column(name = "blocked_date", nullable = false)
    private LocalDate blockedDate;

    @Column(length = 255)
    private String reason;
}
