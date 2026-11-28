package com.homecare.booking;

import com.homecare.address.Address;
import com.homecare.common.BaseEntity;
import com.homecare.common.BookingStatus;
import com.homecare.provider.ProviderProfile;
import com.homecare.servicecatalog.HomeService;
import com.homecare.user.User;
import jakarta.persistence.*;
import lombok.*;

import java.math.BigDecimal;
import java.time.LocalDate;

@Entity
@Table(name = "bookings", indexes = {
    @Index(name = "idx_bookings_customer", columnList = "customer_id"),
    @Index(name = "idx_bookings_provider_slot", columnList = "provider_id, appointment_date, time_slot"),
    @Index(name = "idx_bookings_status", columnList = "status")
})
@Getter @Setter @NoArgsConstructor @AllArgsConstructor @Builder
public class Booking extends BaseEntity {
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(name = "booking_code", nullable = false, unique = true, length = 30)
    private String bookingCode;

    @ManyToOne(fetch = FetchType.EAGER)
    @JoinColumn(name = "customer_id", nullable = false)
    private User customer;

    @ManyToOne(fetch = FetchType.EAGER)
    @JoinColumn(name = "provider_id")
    private ProviderProfile provider;

    @ManyToOne(fetch = FetchType.EAGER)
    @JoinColumn(name = "service_id", nullable = false)
    private HomeService service;

    @ManyToOne(fetch = FetchType.EAGER)
    @JoinColumn(name = "address_id", nullable = false)
    private Address address;

    @Enumerated(EnumType.STRING)
    @Builder.Default
    @Column(nullable = false, length = 25)
    private BookingStatus status = BookingStatus.PENDING;

    @Column(name = "appointment_date", nullable = false)
    private LocalDate appointmentDate;

    @Column(name = "time_slot", nullable = false, length = 25)
    private String timeSlot; // e.g., "10:00 AM"

    @Column(name = "problem_description", length = 1500)
    private String problemDescription;

    @Builder.Default
    @Column(name = "is_emergency", nullable = false)
    private boolean emergency = false;

    @Column(name = "estimated_price", precision = 10, scale = 2, nullable = false)
    private BigDecimal estimatedPrice;

    @Builder.Default
    @Column(name = "additional_charges", precision = 10, scale = 2, nullable = false)
    private BigDecimal additionalCharges = BigDecimal.ZERO;

    @Builder.Default
    @Column(name = "discount_amount", precision = 10, scale = 2, nullable = false)
    private BigDecimal discountAmount = BigDecimal.ZERO;

    @Builder.Default
    @Column(name = "tax_amount", precision = 10, scale = 2, nullable = false)
    private BigDecimal taxAmount = BigDecimal.ZERO;

    @Column(name = "total_amount", precision = 10, scale = 2, nullable = false)
    private BigDecimal totalAmount;

    @Column(name = "coupon_code", length = 40)
    private String couponCode;

    @Column(name = "cancellation_reason", length = 500)
    private String cancellationReason;

    @Column(name = "cancelled_by", length = 20)
    private String cancelledBy;

    @Column(name = "rejection_reason", length = 500)
    private String rejectionReason;
}
