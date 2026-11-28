package com.homecare.complaint;

import com.homecare.booking.Booking;
import com.homecare.booking.BookingRepository;
import com.homecare.common.ApiResponse;
import com.homecare.exception.ApiException;
import com.homecare.security.UserPrincipal;
import com.homecare.user.User;
import com.homecare.user.UserRepository;
import jakarta.validation.Valid;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import lombok.Data;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/v1/complaints")
@RequiredArgsConstructor
public class ComplaintController {

    private final ComplaintRepository complaintRepository;
    private final BookingRepository bookingRepository;
    private final UserRepository userRepository;

    @PostMapping
    public ResponseEntity<ApiResponse<Complaint>> create(
            @AuthenticationPrincipal UserPrincipal principal,
            @Valid @RequestBody CreateComplaintRequest req) {
        Booking booking = bookingRepository.findById(req.getBookingId())
                .orElseThrow(() -> new ApiException("Booking not found", HttpStatus.NOT_FOUND));
        User user = userRepository.findById(principal.getId())
                .orElseThrow(() -> new ApiException("User not found", HttpStatus.NOT_FOUND));

        Complaint saved = complaintRepository.save(Complaint.builder()
                .booking(booking).user(user).subject(req.getSubject()).description(req.getDescription()).build());
        return ResponseEntity.status(HttpStatus.CREATED).body(ApiResponse.ok("Complaint submitted", saved));
    }

    @GetMapping("/me")
    public ResponseEntity<ApiResponse<List<Complaint>>> myComplaints(@AuthenticationPrincipal UserPrincipal principal) {
        return ResponseEntity.ok(ApiResponse.ok(complaintRepository.findByUserIdOrderByCreatedAtDesc(principal.getId())));
    }

    @Data
    public static class CreateComplaintRequest {
        @NotNull private Long bookingId;
        @NotBlank private String subject;
        @NotBlank private String description;
    }
}
