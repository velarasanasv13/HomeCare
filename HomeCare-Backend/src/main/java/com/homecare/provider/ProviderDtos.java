package com.homecare.provider;

import lombok.Builder;
import lombok.Data;

import java.math.BigDecimal;
import java.time.DayOfWeek;
import java.time.LocalDate;
import java.util.List;

public class ProviderDtos {

    @Data
    @Builder
    public static class ProviderCardDto {
        private Long id;
        private Long userId;
        private String fullName;
        private String email;
        private String mobileNumber;
        private String profileImageUrl;
        private String specialization;
        private String bio;
        private int experienceYears;
        private String serviceArea;
        private String verificationStatus;
        private BigDecimal averageRating;
        private int totalReviews;
        private int completedJobs;
        private boolean availableForEmergency;
        private boolean online;
        private Double baseLatitude;
        private Double baseLongitude;
        private Double distanceKm;
        private List<ProviderServiceDto> services;
    }

    @Data
    @Builder
    public static class ProviderServiceDto {
        private Long serviceId;
        private String serviceName;
        private BigDecimal price;
    }

    @Data
    @Builder
    public static class ProviderDashboardDto {
        private long totalJobs;
        private long pendingRequests;
        private long acceptedBookings;
        private long completedJobs;
        private BigDecimal dailyEarnings;
        private BigDecimal monthlyEarnings;
        private BigDecimal totalEarnings;
        private BigDecimal pendingSettlements;
        private BigDecimal averageRating;
        private String verificationStatus;
    }

    @Data
    public static class UpdateProviderProfileRequest {
        private String specialization;
        private String bio;
        private int experienceYears;
        private String serviceArea;
        private boolean availableForEmergency;
        private boolean online;
    }

    @Data
    public static class AvailabilityRequest {
        private DayOfWeek dayOfWeek;
        private String startTime; // "08:00"
        private String endTime;   // "20:00"
        private boolean available;
    }

    @Data
    public static class BlockDateRequest {
        private LocalDate date;
        private String reason;
    }

    @Data
    public static class ServiceChargeRequest {
        private Long serviceId;
        private BigDecimal customPrice;
    }
}
