package com.homecare.review;

import com.homecare.booking.Booking;
import com.homecare.booking.BookingRepository;
import com.homecare.common.ApiResponse;
import com.homecare.common.BookingStatus;
import com.homecare.exception.ApiException;
import com.homecare.provider.ProviderProfile;
import com.homecare.provider.ProviderProfileRepository;
import com.homecare.security.UserPrincipal;
import com.homecare.servicecatalog.HomeService;
import com.homecare.servicecatalog.HomeServiceRepository;
import jakarta.validation.Valid;
import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import lombok.Data;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.bind.annotation.*;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.time.LocalDateTime;

@RestController
@RequestMapping("/api/v1")
@RequiredArgsConstructor
public class ReviewController {

    private final ReviewRepository reviewRepository;
    private final BookingRepository bookingRepository;
    private final ProviderProfileRepository providerRepository;
    private final HomeServiceRepository serviceRepository;

    @PostMapping("/bookings/{bookingId}/reviews")
    @PreAuthorize("hasRole('CUSTOMER')")
    @Transactional
    public ResponseEntity<ApiResponse<ReviewDto>> submitReview(
            @AuthenticationPrincipal UserPrincipal principal,
            @PathVariable Long bookingId,
            @Valid @RequestBody CreateReviewRequest req) {
        Booking booking = bookingRepository.findById(bookingId)
                .orElseThrow(() -> new ApiException("Booking not found", HttpStatus.NOT_FOUND));
        if (!booking.getCustomer().getId().equals(principal.getId())) {
            throw new ApiException("Unauthorized", HttpStatus.FORBIDDEN);
        }
        if (booking.getStatus() != BookingStatus.COMPLETED) {
            throw new ApiException("Only completed bookings can be reviewed", HttpStatus.BAD_REQUEST);
        }
        if (reviewRepository.existsByBookingId(bookingId)) {
            throw new ApiException("Review already submitted for this booking", HttpStatus.CONFLICT);
        }
        if (booking.getProvider() == null) {
            throw new ApiException("No provider assigned to this booking", HttpStatus.BAD_REQUEST);
        }

        Review saved = reviewRepository.save(Review.builder()
                .booking(booking)
                .customer(booking.getCustomer())
                .provider(booking.getProvider())
                .service(booking.getService())
                .rating(req.getRating())
                .comment(req.getComment())
                .imageUrl(req.getImageUrl())
                .build());

        ProviderProfile p = booking.getProvider();
        int total = p.getTotalReviews() + 1;
        BigDecimal newAvg = p.getAverageRating().multiply(BigDecimal.valueOf(p.getTotalReviews()))
                .add(BigDecimal.valueOf(req.getRating()))
                .divide(BigDecimal.valueOf(total), 2, RoundingMode.HALF_UP);
        p.setTotalReviews(total);
        p.setAverageRating(newAvg);
        providerRepository.save(p);

        HomeService svc = booking.getService();
        int svcTotal = svc.getTotalReviews() + 1;
        BigDecimal svcAvg = svc.getAverageRating().multiply(BigDecimal.valueOf(svc.getTotalReviews()))
                .add(BigDecimal.valueOf(req.getRating()))
                .divide(BigDecimal.valueOf(svcTotal), 2, RoundingMode.HALF_UP);
        svc.setTotalReviews(svcTotal);
        svc.setAverageRating(svcAvg);
        serviceRepository.save(svc);

        return ResponseEntity.status(HttpStatus.CREATED).body(ApiResponse.ok("Review submitted", ReviewDto.from(saved)));
    }

    @GetMapping("/providers/{providerId}/reviews")
    public ResponseEntity<ApiResponse<Page<ReviewDto>>> listProviderReviews(
            @PathVariable Long providerId,
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "20") int size) {
        Page<ReviewDto> data = reviewRepository
                .findByProviderIdAndHiddenFalseOrderByCreatedAtDesc(providerId, PageRequest.of(page, size))
                .map(ReviewDto::from);
        return ResponseEntity.ok(ApiResponse.ok(data));
    }

    @Data
    public static class CreateReviewRequest {
        @Min(1) @Max(5)
        private int rating;
        private String comment;
        private String imageUrl;
    }

    @Data
    public static class ReviewDto {
        private Long id;
        private Long bookingId;
        private String customerName;
        private int rating;
        private String comment;
        private String imageUrl;
        private LocalDateTime createdAt;

        public static ReviewDto from(Review r) {
            ReviewDto dto = new ReviewDto();
            dto.setId(r.getId());
            dto.setBookingId(r.getBooking().getId());
            dto.setCustomerName(r.getCustomer().getFullName());
            dto.setRating(r.getRating());
            dto.setComment(r.getComment());
            dto.setImageUrl(r.getImageUrl());
            dto.setCreatedAt(r.getCreatedAt());
            return dto;
        }
    }
}
