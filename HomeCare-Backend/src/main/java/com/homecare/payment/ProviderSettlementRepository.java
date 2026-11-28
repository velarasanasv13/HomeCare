package com.homecare.payment;

import org.springframework.data.jpa.repository.JpaRepository;
import java.util.List;

public interface ProviderSettlementRepository extends JpaRepository<ProviderSettlement, Long> {
    List<ProviderSettlement> findByProviderIdOrderByCreatedAtDesc(Long providerId);
}
