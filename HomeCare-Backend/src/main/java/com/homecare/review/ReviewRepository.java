package com.homecare.review;

import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;

public interface ReviewRepository extends JpaRepository<Review, Long> {
    Page<Review> findByProviderIdAndHiddenFalseOrderByCreatedAtDesc(Long providerId, Pageable pageable);
    List<Review> findByServiceIdAndHiddenFalseOrderByCreatedAtDesc(Long serviceId);
    List<Review> findByCustomerIdOrderByCreatedAtDesc(Long customerId);
    boolean existsByBookingId(Long bookingId);
}
