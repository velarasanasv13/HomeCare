package com.homecare.booking;

import com.homecare.common.BookingStatus;
import jakarta.persistence.LockModeType;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Lock;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.time.LocalDate;
import java.util.Collection;
import java.util.List;
import java.util.Optional;

public interface BookingRepository extends JpaRepository<Booking, Long> {
    Page<Booking> findByCustomerIdOrderByCreatedAtDesc(Long customerId, Pageable pageable);
    Page<Booking> findByCustomerIdAndStatusOrderByCreatedAtDesc(Long customerId, BookingStatus status, Pageable pageable);
    Page<Booking> findByProviderIdOrderByCreatedAtDesc(Long providerId, Pageable pageable);
    Page<Booking> findByProviderIdAndStatusOrderByCreatedAtDesc(Long providerId, BookingStatus status, Pageable pageable);
    List<Booking> findByProviderIdAndAppointmentDate(Long providerId, LocalDate appointmentDate);
    long countByStatus(BookingStatus status);
    long countByProviderIdAndStatus(Long providerId, BookingStatus status);

    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("""
        SELECT b FROM Booking b
        WHERE b.provider.id = :providerId
        AND b.appointmentDate = :date
        AND b.timeSlot = :slot
        AND b.status NOT IN :inactiveStatuses
        """)
    List<Booking> findConflictingBookingsForUpdate(
            @Param("providerId") Long providerId,
            @Param("date") LocalDate date,
            @Param("slot") String slot,
            @Param("inactiveStatuses") Collection<BookingStatus> inactiveStatuses);

    Optional<Booking> findByBookingCode(String bookingCode);
}
