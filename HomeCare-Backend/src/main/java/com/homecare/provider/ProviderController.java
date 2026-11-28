package com.homecare.provider;

import com.homecare.availability.ProviderAvailability;
import com.homecare.availability.ProviderAvailabilityRepository;
import com.homecare.availability.ProviderBlockedDate;
import com.homecare.availability.ProviderBlockedDateRepository;
import com.homecare.booking.Booking;
import com.homecare.booking.BookingRepository;
import com.homecare.common.ApiResponse;
import com.homecare.common.BookingStatus;
import com.homecare.common.VerificationStatus;
import com.homecare.exception.ApiException;
import com.homecare.payment.ProviderSettlement;
import com.homecare.payment.ProviderSettlementRepository;
import com.homecare.security.UserPrincipal;
import com.homecare.servicecatalog.HomeService;
import com.homecare.servicecatalog.HomeServiceRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.LocalTime;
import java.util.*;

@RestController
@RequestMapping("/api/v1/providers")
@RequiredArgsConstructor
public class ProviderController {

    private final ProviderProfileRepository providerRepository;
    private final ProviderServiceRepository providerServiceRepository;
    private final ProviderAvailabilityRepository availabilityRepository;
    private final ProviderBlockedDateRepository blockedDateRepository;
    private final BookingRepository bookingRepository;
    private final ProviderSettlementRepository settlementRepository;
    private final HomeServiceRepository homeServiceRepository;

    private static final List<String> DEFAULT_SLOTS = List.of(
            "08:00 AM", "10:00 AM", "12:00 PM", "02:00 PM", "04:00 PM", "06:00 PM"
    );

    @GetMapping
    public ResponseEntity<ApiResponse<List<ProviderDtos.ProviderCardDto>>> listApproved(
            @RequestParam(required = false) Long serviceId,
            @RequestParam(defaultValue = "false") boolean emergencyOnly) {

        List<ProviderProfile> providers = emergencyOnly
                ? providerRepository.findByVerificationStatusAndAvailableForEmergencyTrueAndOnlineTrue(VerificationStatus.APPROVED)
                : providerRepository.findByVerificationStatusAndOnlineTrue(VerificationStatus.APPROVED);

        if (serviceId != null) {
            Set<Long> eligibleIds = new HashSet<>();
            providerServiceRepository.findByServiceIdAndActiveTrue(serviceId)
                    .forEach(ps -> eligibleIds.add(ps.getProvider().getId()));
            providers = providers.stream().filter(p -> eligibleIds.contains(p.getId())).toList();
        }

        return ResponseEntity.ok(ApiResponse.ok(providers.stream().map(p -> toDto(p, null)).toList()));
    }

    @GetMapping("/nearby")
    public ResponseEntity<ApiResponse<List<ProviderDtos.ProviderCardDto>>> nearby(
            @RequestParam(defaultValue = "12.9716") double lat,
            @RequestParam(defaultValue = "77.5946") double lng,
            @RequestParam(required = false) Long serviceId) {

        List<ProviderProfile> providers = providerRepository.findByVerificationStatusAndOnlineTrue(VerificationStatus.APPROVED);
        if (serviceId != null) {
            Set<Long> eligibleIds = new HashSet<>();
            providerServiceRepository.findByServiceIdAndActiveTrue(serviceId)
                    .forEach(ps -> eligibleIds.add(ps.getProvider().getId()));
            providers = providers.stream().filter(p -> eligibleIds.contains(p.getId())).toList();
        }

        List<ProviderDtos.ProviderCardDto> sorted = providers.stream()
                .map(p -> {
                    double dist = calculateDistanceKm(lat, lng,
                            p.getBaseLatitude() != null ? p.getBaseLatitude() : lat,
                            p.getBaseLongitude() != null ? p.getBaseLongitude() : lng);
                    return toDto(p, Math.round(dist * 10.0) / 10.0);
                })
                .sorted(Comparator.comparingDouble((ProviderDtos.ProviderCardDto d) ->
                        (d.getDistanceKm() != null ? d.getDistanceKm() : 0.0) - d.getAverageRating().doubleValue() * 2.0))
                .toList();

        return ResponseEntity.ok(ApiResponse.ok(sorted));
    }

    @GetMapping("/{id}")
    public ResponseEntity<ApiResponse<ProviderDtos.ProviderCardDto>> getById(@PathVariable Long id) {
        ProviderProfile profile = providerRepository.findById(id)
                .orElseThrow(() -> new ApiException("Provider not found", HttpStatus.NOT_FOUND));
        return ResponseEntity.ok(ApiResponse.ok(toDto(profile, null)));
    }

    @GetMapping("/availability")
    public ResponseEntity<ApiResponse<List<Map<String, Object>>>> getAvailability(
            @RequestParam Long providerId,
            @RequestParam LocalDate date) {
        boolean blocked = blockedDateRepository.existsByProviderIdAndBlockedDate(providerId, date);
        if (blocked) {
            return ResponseEntity.ok(ApiResponse.ok(List.of()));
        }
        Set<String> bookedSlots = new HashSet<>();
        for (Booking b : bookingRepository.findByProviderIdAndAppointmentDate(providerId, date)) {
            if (b.getStatus() != BookingStatus.CANCELLED && b.getStatus() != BookingStatus.REJECTED) {
                bookedSlots.add(b.getTimeSlot());
            }
        }
        List<Map<String, Object>> slots = DEFAULT_SLOTS.stream().map(slot -> {
            Map<String, Object> m = new LinkedHashMap<>();
            m.put("slot", slot);
            m.put("available", !bookedSlots.contains(slot));
            return m;
        }).toList();
        return ResponseEntity.ok(ApiResponse.ok(slots));
    }

    @GetMapping("/me/dashboard")
    @PreAuthorize("hasRole('PROVIDER')")
    public ResponseEntity<ApiResponse<ProviderDtos.ProviderDashboardDto>> dashboard(
            @AuthenticationPrincipal UserPrincipal principal) {
        ProviderProfile p = getMyProfile(principal.getId());
        long pending = bookingRepository.countByProviderIdAndStatus(p.getId(), BookingStatus.PENDING);
        long accepted = bookingRepository.countByProviderIdAndStatus(p.getId(), BookingStatus.ACCEPTED)
                + bookingRepository.countByProviderIdAndStatus(p.getId(), BookingStatus.CONFIRMED)
                + bookingRepository.countByProviderIdAndStatus(p.getId(), BookingStatus.ON_THE_WAY)
                + bookingRepository.countByProviderIdAndStatus(p.getId(), BookingStatus.IN_PROGRESS);
        long completed = bookingRepository.countByProviderIdAndStatus(p.getId(), BookingStatus.COMPLETED);

        List<ProviderSettlement> settlements = settlementRepository.findByProviderIdOrderByCreatedAtDesc(p.getId());
        BigDecimal totalEarnings = settlements.stream().map(ProviderSettlement::getNetAmount).reduce(BigDecimal.ZERO, BigDecimal::add);
        BigDecimal pendingSettlements = settlements.stream()
                .filter(s -> "PENDING".equals(s.getStatus()))
                .map(ProviderSettlement::getNetAmount).reduce(BigDecimal.ZERO, BigDecimal::add);
        LocalDate today = LocalDate.now();
        BigDecimal daily = settlements.stream()
                .filter(s -> s.getCreatedAt().toLocalDate().equals(today))
                .map(ProviderSettlement::getNetAmount).reduce(BigDecimal.ZERO, BigDecimal::add);

        return ResponseEntity.ok(ApiResponse.ok(ProviderDtos.ProviderDashboardDto.builder()
                .totalJobs(pending + accepted + completed)
                .pendingRequests(pending)
                .acceptedBookings(accepted)
                .completedJobs(completed)
                .dailyEarnings(daily)
                .monthlyEarnings(totalEarnings)
                .totalEarnings(totalEarnings)
                .pendingSettlements(pendingSettlements)
                .averageRating(p.getAverageRating())
                .verificationStatus(p.getVerificationStatus().name())
                .build()));
    }

    @GetMapping("/me/earnings")
    @PreAuthorize("hasRole('PROVIDER')")
    public ResponseEntity<ApiResponse<List<ProviderSettlement>>> earnings(@AuthenticationPrincipal UserPrincipal principal) {
        ProviderProfile p = getMyProfile(principal.getId());
        return ResponseEntity.ok(ApiResponse.ok(settlementRepository.findByProviderIdOrderByCreatedAtDesc(p.getId())));
    }

    @PutMapping("/me/profile")
    @PreAuthorize("hasRole('PROVIDER')")
    public ResponseEntity<ApiResponse<ProviderDtos.ProviderCardDto>> updateProfile(
            @AuthenticationPrincipal UserPrincipal principal,
            @RequestBody ProviderDtos.UpdateProviderProfileRequest req) {
        ProviderProfile p = getMyProfile(principal.getId());
        if (req.getSpecialization() != null) p.setSpecialization(req.getSpecialization());
        if (req.getBio() != null) p.setBio(req.getBio());
        if (req.getExperienceYears() > 0) p.setExperienceYears(req.getExperienceYears());
        if (req.getServiceArea() != null) p.setServiceArea(req.getServiceArea());
        p.setAvailableForEmergency(req.isAvailableForEmergency());
        p.setOnline(req.isOnline());
        return ResponseEntity.ok(ApiResponse.ok("Provider profile updated", toDto(providerRepository.save(p), null)));
    }

    @PutMapping("/me/services")
    @PreAuthorize("hasRole('PROVIDER')")
    public ResponseEntity<ApiResponse<ProviderService>> upsertServiceCharge(
            @AuthenticationPrincipal UserPrincipal principal,
            @RequestBody ProviderDtos.ServiceChargeRequest req) {
        ProviderProfile p = getMyProfile(principal.getId());
        HomeService svc = homeServiceRepository.findById(req.getServiceId())
                .orElseThrow(() -> new ApiException("Service not found", HttpStatus.NOT_FOUND));
        if (req.getCustomPrice().compareTo(svc.getMinPrice()) < 0 || req.getCustomPrice().compareTo(svc.getMaxPrice()) > 0) {
            throw new ApiException("Price must be within admin-defined limits: ₹" + svc.getMinPrice() + " - ₹" + svc.getMaxPrice(), HttpStatus.BAD_REQUEST);
        }
        ProviderService ps = providerServiceRepository.findByProviderIdAndServiceId(p.getId(), svc.getId())
                .orElseGet(() -> ProviderService.builder().provider(p).service(svc).active(true).build());
        ps.setCustomPrice(req.getCustomPrice());
        return ResponseEntity.ok(ApiResponse.ok("Service charge saved", providerServiceRepository.save(ps)));
    }

    @PutMapping("/me/availability")
    @PreAuthorize("hasRole('PROVIDER')")
    public ResponseEntity<ApiResponse<ProviderAvailability>> setAvailability(
            @AuthenticationPrincipal UserPrincipal principal,
            @RequestBody ProviderDtos.AvailabilityRequest req) {
        ProviderProfile p = getMyProfile(principal.getId());
        ProviderAvailability av = availabilityRepository.findByProviderIdAndDayOfWeek(p.getId(), req.getDayOfWeek())
                .orElseGet(() -> ProviderAvailability.builder().provider(p).dayOfWeek(req.getDayOfWeek()).build());
        av.setStartTime(LocalTime.parse(req.getStartTime()));
        av.setEndTime(LocalTime.parse(req.getEndTime()));
        av.setAvailable(req.isAvailable());
        return ResponseEntity.ok(ApiResponse.ok("Availability updated", availabilityRepository.save(av)));
    }

    @PostMapping("/me/blocked-dates")
    @PreAuthorize("hasRole('PROVIDER')")
    public ResponseEntity<ApiResponse<ProviderBlockedDate>> blockDate(
            @AuthenticationPrincipal UserPrincipal principal,
            @RequestBody ProviderDtos.BlockDateRequest req) {
        ProviderProfile p = getMyProfile(principal.getId());
        ProviderBlockedDate bd = blockedDateRepository.save(ProviderBlockedDate.builder()
                .provider(p).blockedDate(req.getDate()).reason(req.getReason()).build());
        return ResponseEntity.ok(ApiResponse.ok("Date blocked", bd));
    }

    private ProviderProfile getMyProfile(Long userId) {
        return providerRepository.findByUserId(userId)
                .orElseThrow(() -> new ApiException("Provider profile not found", HttpStatus.NOT_FOUND));
    }

    private ProviderDtos.ProviderCardDto toDto(ProviderProfile p, Double distanceKm) {
        List<ProviderDtos.ProviderServiceDto> svcs = providerServiceRepository.findByProviderIdAndActiveTrue(p.getId())
                .stream().map(ps -> ProviderDtos.ProviderServiceDto.builder()
                        .serviceId(ps.getService().getId())
                        .serviceName(ps.getService().getName())
                        .price(ps.getCustomPrice())
                        .build()).toList();
        return ProviderDtos.ProviderCardDto.builder()
                .id(p.getId())
                .userId(p.getUser().getId())
                .fullName(p.getUser().getFullName())
                .email(p.getUser().getEmail())
                .mobileNumber(p.getUser().getMobileNumber())
                .profileImageUrl(p.getUser().getProfileImageUrl())
                .specialization(p.getSpecialization())
                .bio(p.getBio())
                .experienceYears(p.getExperienceYears())
                .serviceArea(p.getServiceArea())
                .verificationStatus(p.getVerificationStatus().name())
                .averageRating(p.getAverageRating())
                .totalReviews(p.getTotalReviews())
                .completedJobs(p.getCompletedJobs())
                .availableForEmergency(p.isAvailableForEmergency())
                .online(p.isOnline())
                .baseLatitude(p.getBaseLatitude())
                .baseLongitude(p.getBaseLongitude())
                .distanceKm(distanceKm)
                .services(svcs)
                .build();
    }

    private double calculateDistanceKm(double lat1, double lon1, double lat2, double lon2) {
        double r = 6371.0;
        double dLat = Math.toRadians(lat2 - lat1);
        double dLon = Math.toRadians(lon2 - lon1);
        double a = Math.sin(dLat / 2) * Math.sin(dLat / 2)
                + Math.cos(Math.toRadians(lat1)) * Math.cos(Math.toRadians(lat2))
                * Math.sin(dLon / 2) * Math.sin(dLon / 2);
        return r * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
    }
}
