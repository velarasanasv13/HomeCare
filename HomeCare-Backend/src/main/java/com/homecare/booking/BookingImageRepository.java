package com.homecare.booking;

import org.springframework.data.jpa.repository.JpaRepository;
import java.util.List;

public interface BookingImageRepository extends JpaRepository<BookingImage, Long> {
    List<BookingImage> findByBookingId(Long bookingId);
}
