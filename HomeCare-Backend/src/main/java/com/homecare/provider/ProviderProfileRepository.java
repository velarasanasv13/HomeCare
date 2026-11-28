package com.homecare.provider;

import com.homecare.common.VerificationStatus;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.Optional;

public interface ProviderProfileRepository extends JpaRepository<ProviderProfile, Long> {
    Optional<ProviderProfile> findByUserId(Long userId);
    Page<ProviderProfile> findByVerificationStatus(VerificationStatus status, Pageable pageable);
    List<ProviderProfile> findByVerificationStatusAndOnlineTrue(VerificationStatus status);
    List<ProviderProfile> findByVerificationStatusAndAvailableForEmergencyTrueAndOnlineTrue(VerificationStatus status);
    long countByVerificationStatus(VerificationStatus status);
}
