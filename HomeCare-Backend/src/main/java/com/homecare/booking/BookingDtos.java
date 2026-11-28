package com.homecare.booking;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import lombok.Builder;
import lombok.Data;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.List;

public class BookingDtos {

    @Data
    public static class CreateBookingRequest {
        @NotNull(message = "Service ID is required")
        private Long serviceId;
        private Long providerId; // Optional: null means smart auto-assignment
        @NotNull(message = "Address ID is required")
        private Long addressId;
        @NotNull(message = "Appointment date is required")
        private LocalDate appointmentDate;
        @NotBlank(message = "Time slot is required")
        private String timeSlot;
        private String problemDescription;
        private boolean emergency = false;
        private String couponCode;
        private List<String> imageUrls;
    }

    @Data
    public static class PriceEstimateRequest {
        @NotNull private Long serviceId;
        private Long providerId;
        private boolean emergency = false;
        private String couponCode;
    }

    @Data
    @Builder
    public static class PriceEstimateResponse {
        private BigDecimal basePrice;
        private BigDecimal emergencyFee;
        private BigDecimal discountAmount;
        private BigDecimal taxAmount;
        private BigDecimal totalAmount;
        private String currency;
    }

    @Data
    public static class CancelBookingRequest {
        private String reason;
    }

    @Data
    public static class RescheduleBookingRequest {
        @NotNull private LocalDate appointmentDate;
        @NotBlank private String timeSlot;
    }

    @Data
    public static class RejectBookingRequest {
        @NotBlank(message = "Rejection reason is required")
        private String reason;
    }

    @Data
    public static class UpdateStatusRequest {
        @NotBlank(message = "Status is required")
        private String status;
        private String remarks;
    }

    @Data
    @Builder
    public static class BookingResponse {
        private Long id;
        private String bookingCode;
        private String status;
        private LocalDate appointmentDate;
        private String timeSlot;
        private String problemDescription;
        private boolean emergency;
        private BigDecimal estimatedPrice;
        private BigDecimal additionalCharges;
        private BigDecimal discountAmount;
        private BigDecimal taxAmount;
        private BigDecimal totalAmount;
        private String couponCode;
        private String cancellationReason;
        private String rejectionReason;
        private Long serviceId;
        private String serviceName;
        private String categoryName;
        private Long customerId;
        private String customerName;
        private String customerMobile;
        private Long providerId;
        private String providerName;
        private String providerMobile;
        private String addressSummary;
        private Double addressLat;
        private Double addressLng;
        private List<String> images;
        private LocalDateTime createdAt;
    }
}
