package com.homecare.tracking;

import com.homecare.booking.Booking;
import com.homecare.booking.BookingRepository;
import com.homecare.common.ApiResponse;
import com.homecare.common.BookingStatus;
import com.homecare.exception.ApiException;
import com.homecare.security.UserPrincipal;
import jakarta.validation.Valid;
import jakarta.validation.constraints.NotNull;
import lombok.Data;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.messaging.simp.SimpMessagingTemplate;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;

import java.time.Instant;
import java.util.Map;
import java.util.concurrent.ConcurrentHashMap;

@RestController
@RequestMapping("/api/v1")
@RequiredArgsConstructor
public class TrackingController {

    private final BookingRepository bookingRepository;
    private final SimpMessagingTemplate messagingTemplate;
    private final Map<Long, LocationSnapshot> liveLocations = new ConcurrentHashMap<>();

    @PutMapping("/providers/location")
    @PreAuthorize("hasRole('PROVIDER')")
    public ResponseEntity<ApiResponse<LocationSnapshot>> updateLocation(
            @AuthenticationPrincipal UserPrincipal principal,
            @Valid @RequestBody UpdateLocationRequest req) {
        Booking booking = bookingRepository.findById(req.getBookingId())
                .orElseThrow(() -> new ApiException("Booking not found", HttpStatus.NOT_FOUND));
        if (booking.getProvider() == null || !booking.getProvider().getUser().getId().equals(principal.getId())) {
            throw new ApiException("Unauthorized", HttpStatus.FORBIDDEN);
        }
        if (booking.getStatus() != BookingStatus.ON_THE_WAY && booking.getStatus() != BookingStatus.ARRIVED) {
            throw new ApiException("Location tracking is only permitted during active travel (ON_THE_WAY / ARRIVED)", HttpStatus.BAD_REQUEST);
        }

        LocationSnapshot snapshot = new LocationSnapshot(
                booking.getId(), req.getLatitude(), req.getLongitude(), req.getEtaMinutes(), Instant.now().toString());
        liveLocations.put(booking.getId(), snapshot);
        messagingTemplate.convertAndSend("/topic/tracking/" + booking.getId(), snapshot);
        return ResponseEntity.ok(ApiResponse.ok("Location updated", snapshot));
    }

    @GetMapping("/bookings/{bookingId}/tracking")
    public ResponseEntity<ApiResponse<Map<String, Object>>> getTracking(
            @AuthenticationPrincipal UserPrincipal principal,
            @PathVariable Long bookingId) {
        Booking booking = bookingRepository.findById(bookingId)
                .orElseThrow(() -> new ApiException("Booking not found", HttpStatus.NOT_FOUND));
        if ("CUSTOMER".equals(principal.getRoleName()) && !booking.getCustomer().getId().equals(principal.getId())) {
            throw new ApiException("Unauthorized", HttpStatus.FORBIDDEN);
        }
        boolean activeTrip = booking.getStatus() == BookingStatus.ON_THE_WAY || booking.getStatus() == BookingStatus.ARRIVED;
        LocationSnapshot snap = activeTrip ? liveLocations.get(bookingId) : null;
        return ResponseEntity.ok(ApiResponse.ok(Map.of(
                "bookingId", bookingId,
                "status", booking.getStatus().name(),
                "trackingEnabled", activeTrip,
                "customerLat", booking.getAddress().getLatitude() != null ? booking.getAddress().getLatitude() : 12.9716,
                "customerLng", booking.getAddress().getLongitude() != null ? booking.getAddress().getLongitude() : 77.5946,
                "providerLocation", snap != null ? snap : Map.of()
        )));
    }

    @Data
    public static class UpdateLocationRequest {
        @NotNull private Long bookingId;
        @NotNull private Double latitude;
        @NotNull private Double longitude;
        private Integer etaMinutes = 12;
    }

    public record LocationSnapshot(Long bookingId, Double latitude, Double longitude, Integer etaMinutes, String updatedAt) {}
}
