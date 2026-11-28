package com.homecare.provider;

import com.homecare.common.BaseEntity;
import com.homecare.common.VerificationStatus;
import jakarta.persistence.*;
import lombok.*;

@Entity
@Table(name = "provider_documents")
@Getter @Setter @NoArgsConstructor @AllArgsConstructor @Builder
public class ProviderDocument extends BaseEntity {
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "provider_id", nullable = false)
    private ProviderProfile provider;

    @Column(name = "document_type", nullable = false, length = 60)
    private String documentType;

    @Column(name = "document_url", nullable = false)
    private String documentUrl;

    @Enumerated(EnumType.STRING)
    @Builder.Default
    @Column(name = "verification_status", nullable = false, length = 20)
    private VerificationStatus verificationStatus = VerificationStatus.PENDING;
}
