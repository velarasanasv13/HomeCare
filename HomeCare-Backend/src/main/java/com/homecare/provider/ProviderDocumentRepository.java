package com.homecare.provider;

import org.springframework.data.jpa.repository.JpaRepository;
import java.util.List;

public interface ProviderDocumentRepository extends JpaRepository<ProviderDocument, Long> {
    List<ProviderDocument> findByProviderId(Long providerId);
}
