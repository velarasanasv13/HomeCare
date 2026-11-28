package com.homecare.booking;

import com.homecare.common.ApiResponse;
import com.homecare.common.BookingStatus;
import com.homecare.security.UserPrincipal;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.Page;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/v1")
@RequiredArgsConstructor
public class BookingController {

    private final BookingService bookingService;

    @PostMapping("/bookings/estimate")
    public ResponseEntity<ApiResponse<BookingDtos.PriceEstimateResponse>> estimate(
            @Valid @RequestBody BookingDtos.PriceEstimateRequest request) {
        return ResponseEntity.ok(ApiResponse.ok(bookingService.estimatePrice(request)));
    }

    @PostMapping("/bookings")
    @PreAuthorize("hasRole('CUSTOMER')")
    public ResponseEntity<ApiResponse<BookingDtos.BookingResponse>> create(
            @AuthenticationPrincipal UserPrincipal principal,
            @Valid @RequestBody BookingDtos.CreateBookingRequest request) {
        return ResponseEntity.status(HttpStatus.CREATED)
                .body(ApiResponse.ok("Booking created successfully", bookingService.createBooking(principal.getId(), request)));
    }

    @GetMapping("/bookings")
    public ResponseEntity<ApiResponse<Page<BookingDtos.BookingResponse>>> list(
            @AuthenticationPrincipal UserPrincipal principal,
            @RequestParam(required = false) BookingStatus status,
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "20") int size) {
        Page<BookingDtos.BookingResponse> result = "PROVIDER".equals(principal.getRoleName())
                ? bookingService.listProviderBookings(principal.getId(), status, page, size)
                : bookingService.listCustomerBookings(principal.getId(), status, page, size);
        return ResponseEntity.ok(ApiResponse.ok(result));
    }

    @GetMapping("/bookings/{id}")
    public ResponseEntity<ApiResponse<BookingDtos.BookingResponse>> getById(
            @AuthenticationPrincipal UserPrincipal principal,
            @PathVariable Long id) {
        return ResponseEntity.ok(ApiResponse.ok(bookingService.getBooking(principal.getId(), principal.getRoleName(), id)));
    }

    @PutMapping("/bookings/{id}/cancel")
    @PreAuthorize("hasRole('CUSTOMER')")
    public ResponseEntity<ApiResponse<BookingDtos.BookingResponse>> cancel(
            @AuthenticationPrincipal UserPrincipal principal,
            @PathVariable Long id,
            @RequestBody(required = false) BookingDtos.CancelBookingRequest req) {
        String reason = req != null && req.getReason() != null ? req.getReason() : "Cancelled by customer";
        return ResponseEntity.ok(ApiResponse.ok("Booking cancelled", bookingService.cancelBooking(principal.getId(), id, reason)));
    }

    @PutMapping("/bookings/{id}/reschedule")
    @PreAuthorize("hasRole('CUSTOMER')")
    public ResponseEntity<ApiResponse<BookingDtos.BookingResponse>> reschedule(
            @AuthenticationPrincipal UserPrincipal principal,
            @PathVariable Long id,
            @Valid @RequestBody BookingDtos.RescheduleBookingRequest req) {
        return ResponseEntity.ok(ApiResponse.ok("Booking rescheduled", bookingService.rescheduleBooking(principal.getId(), id, req)));
    }

    @PutMapping("/providers/bookings/{id}/accept")
    @PreAuthorize("hasRole('PROVIDER')")
    public ResponseEntity<ApiResponse<BookingDtos.BookingResponse>> accept(
            @AuthenticationPrincipal UserPrincipal principal,
            @PathVariable Long id) {
        return ResponseEntity.ok(ApiResponse.ok("Booking accepted", bookingService.acceptBooking(principal.getId(), id)));
    }

    @PutMapping("/providers/bookings/{id}/reject")
    @PreAuthorize("hasRole('PROVIDER')")
    public ResponseEntity<ApiResponse<BookingDtos.BookingResponse>> reject(
            @AuthenticationPrincipal UserPrincipal principal,
            @PathVariable Long id,
            @Valid @RequestBody BookingDtos.RejectBookingRequest req) {
        return ResponseEntity.ok(ApiResponse.ok("Booking rejected", bookingService.rejectBooking(principal.getId(), id, req.getReason())));
    }

    @PutMapping("/providers/bookings/{id}/status")
    @PreAuthorize("hasRole('PROVIDER')")
    public ResponseEntity<ApiResponse<BookingDtos.BookingResponse>> updateStatus(
            @AuthenticationPrincipal UserPrincipal principal,
            @PathVariable Long id,
            @Valid @RequestBody BookingDtos.UpdateStatusRequest req) {
        BookingStatus status = BookingStatus.valueOf(req.getStatus().toUpperCase());
        return ResponseEntity.ok(ApiResponse.ok("Status updated", bookingService.updateProviderStatus(principal.getId(), id, status, req.getRemarks())));
    }
}
