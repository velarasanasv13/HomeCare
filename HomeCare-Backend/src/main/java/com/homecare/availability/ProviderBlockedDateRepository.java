package com.homecare.availability;

import org.springframework.data.jpa.repository.JpaRepository;
import java.time.LocalDate;
import java.util.List;

public interface ProviderBlockedDateRepository extends JpaRepository<ProviderBlockedDate, Long> {
    List<ProviderBlockedDate> findByProviderId(Long providerId);
    boolean existsByProviderIdAndBlockedDate(Long providerId, LocalDate blockedDate);
}
