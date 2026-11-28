package com.homecare.provider;

import org.springframework.data.jpa.repository.JpaRepository;
import java.util.List;
import java.util.Optional;

public interface ProviderServiceRepository extends JpaRepository<ProviderService, Long> {
    List<ProviderService> findByProviderIdAndActiveTrue(Long providerId);
    List<ProviderService> findByServiceIdAndActiveTrue(Long serviceId);
    Optional<ProviderService> findByProviderIdAndServiceId(Long providerId, Long serviceId);
}
