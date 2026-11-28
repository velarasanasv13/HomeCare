package com.homecare.admin;

import com.homecare.booking.BookingDtos;
import com.homecare.booking.BookingRepository;
import com.homecare.booking.BookingService;
import com.homecare.common.*;
import com.homecare.complaint.Complaint;
import com.homecare.complaint.ComplaintRepository;
import com.homecare.exception.ApiException;
import com.homecare.notification.NotificationService;
import com.homecare.payment.*;
import com.homecare.provider.ProviderDtos;
import com.homecare.provider.ProviderProfile;
import com.homecare.provider.ProviderProfileRepository;
import com.homecare.security.UserPrincipal;
import com.homecare.user.User;
import com.homecare.user.UserRepository;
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
import java.time.LocalDateTime;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api/v1/admin")
@PreAuthorize("hasRole('ADMIN')")
@RequiredArgsConstructor
public class AdminController {

    private final UserRepository userRepository;
    private final ProviderProfileRepository providerRepository;
    private final BookingRepository bookingRepository;
    private final BookingService bookingService;
    private final PaymentRepository paymentRepository;
    private final RefundRepository refundRepository;
    private final ComplaintRepository complaintRepository;
    private final CouponRepository couponRepository;
    private final PlatformSettingRepository settingRepository;
    private final AuditLogRepository auditLogRepository;
    private final NotificationService notificationService;

    @GetMapping("/dashboard")
    public ResponseEntity<ApiResponse<Map<String, Object>>> dashboard() {
        Map<String, Object> stats = new LinkedHashMap<>();
        stats.put("totalCustomers", userRepository.countByRoleName(RoleName.CUSTOMER));
        stats.put("totalProviders", userRepository.countByRoleName(RoleName.PROVIDER));
        stats.put("pendingProviderApprovals", providerRepository.countByVerificationStatus(VerificationStatus.PENDING));
        stats.put("totalBookings", bookingRepository.count());
        stats.put("completedBookings", bookingRepository.countByStatus(BookingStatus.COMPLETED));
        stats.put("cancelledBookings", bookingRepository.countByStatus(BookingStatus.CANCELLED));
        BigDecimal totalRevenue = paymentRepository.sumAmountByStatus(PaymentStatus.PAID);
        stats.put("totalRevenue", totalRevenue);
        stats.put("monthlyRevenue", totalRevenue);
        return ResponseEntity.ok(ApiResponse.ok(stats));
    }

    @GetMapping("/customers")
    public ResponseEntity<ApiResponse<Page<User>>> customers(
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "20") int size) {
        return ResponseEntity.ok(ApiResponse.ok(userRepository.findByRoleName(RoleName.CUSTOMER, PageRequest.of(page, size))));
    }

    @PutMapping("/users/{userId}/block")
    @Transactional
    public ResponseEntity<ApiResponse<Void>> setUserBlocked(
            @AuthenticationPrincipal UserPrincipal admin,
            @PathVariable Long userId,
            @RequestParam boolean blocked) {
        User user = userRepository.findById(userId)
                .orElseThrow(() -> new ApiException("User not found", HttpStatus.NOT_FOUND));
        user.setBlocked(blocked);
        userRepository.save(user);
        audit(admin.getId(), blocked ? "USER_BLOCKED" : "USER_UNBLOCKED", "USER", userId, "Blocked=" + blocked);
        return ResponseEntity.ok(ApiResponse.ok(blocked ? "User blocked" : "User unblocked", null));
    }

    @GetMapping("/providers")
    public ResponseEntity<ApiResponse<Page<ProviderDtos.ProviderCardDto>>> providers(
            @RequestParam(required = false) VerificationStatus status,
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "20") int size) {
        Page<ProviderProfile> data = status != null
                ? providerRepository.findByVerificationStatus(status, PageRequest.of(page, size))
                : providerRepository.findAll(PageRequest.of(page, size));
        Page<ProviderDtos.ProviderCardDto> mapped = data.map(p -> ProviderDtos.ProviderCardDto.builder()
                .id(p.getId()).userId(p.getUser().getId()).fullName(p.getUser().getFullName())
                .email(p.getUser().getEmail()).mobileNumber(p.getUser().getMobileNumber())
                .specialization(p.getSpecialization()).experienceYears(p.getExperienceYears())
                .serviceArea(p.getServiceArea()).verificationStatus(p.getVerificationStatus().name())
                .averageRating(p.getAverageRating()).completedJobs(p.getCompletedJobs()).online(p.isOnline())
                .build());
        return ResponseEntity.ok(ApiResponse.ok(mapped));
    }

    @PutMapping("/providers/{providerId}/verify")
    @Transactional
    public ResponseEntity<ApiResponse<Void>> verifyProvider(
            @AuthenticationPrincipal UserPrincipal admin,
            @PathVariable Long providerId,
            @RequestBody VerifyProviderRequest req) {
        ProviderProfile p = providerRepository.findById(providerId)
                .orElseThrow(() -> new ApiException("Provider not found", HttpStatus.NOT_FOUND));
        VerificationStatus next = VerificationStatus.valueOf(req.getStatus().toUpperCase());
        p.setVerificationStatus(next);
        p.setRejectionReason(req.getReason());
        providerRepository.save(p);

        notificationService.notifyUser(p.getUser(), "Account Verification Update",
                "Your provider account status is now: " + next.name(), "BOOKING", p.getId());
        audit(admin.getId(), "PROVIDER_" + next.name(), "PROVIDER", providerId, req.getReason());
        return ResponseEntity.ok(ApiResponse.ok("Provider status updated to " + next.name(), null));
    }

    @GetMapping("/bookings")
    public ResponseEntity<ApiResponse<Page<BookingDtos.BookingResponse>>> bookings(
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "20") int size) {
        return ResponseEntity.ok(ApiResponse.ok(bookingRepository.findAll(PageRequest.of(page, size)).map(bookingService::toResponse)));
    }

    @GetMapping("/payments")
    public ResponseEntity<ApiResponse<Page<PaymentController.PaymentSummaryDto>>> payments(
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "20") int size) {
        return ResponseEntity.ok(ApiResponse.ok(paymentRepository.findAll(PageRequest.of(page, size)).map(PaymentController.PaymentSummaryDto::from)));
    }

    @PostMapping("/payments/{paymentId}/refund")
    @Transactional
    public ResponseEntity<ApiResponse<Refund>> refund(
            @AuthenticationPrincipal UserPrincipal admin,
            @PathVariable Long paymentId,
            @RequestBody Map<String, String> body) {
        Payment p = paymentRepository.findById(paymentId)
                .orElseThrow(() -> new ApiException("Payment not found", HttpStatus.NOT_FOUND));
        p.setStatus(PaymentStatus.REFUNDED);
        paymentRepository.save(p);
        Refund r = refundRepository.save(Refund.builder()
                .payment(p).booking(p.getBooking()).amount(p.getAmount())
                .reason(body.getOrDefault("reason", "Admin refund"))
                .processedBy(admin.getId()).processedAt(LocalDateTime.now()).build());
        audit(admin.getId(), "PAYMENT_REFUNDED", "PAYMENT", paymentId, r.getReason());
        return ResponseEntity.ok(ApiResponse.ok("Refund processed", r));
    }

    @GetMapping("/complaints")
    public ResponseEntity<ApiResponse<Page<Complaint>>> complaints(
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "20") int size) {
        return ResponseEntity.ok(ApiResponse.ok(complaintRepository.findAllByOrderByCreatedAtDesc(PageRequest.of(page, size))));
    }

    @PutMapping("/complaints/{id}/resolve")
    @Transactional
    public ResponseEntity<ApiResponse<Complaint>> resolveComplaint(
            @AuthenticationPrincipal UserPrincipal admin,
            @PathVariable Long id,
            @RequestBody Map<String, String> body) {
        Complaint c = complaintRepository.findById(id)
                .orElseThrow(() -> new ApiException("Complaint not found", HttpStatus.NOT_FOUND));
        c.setStatus("RESOLVED");
        c.setAdminResponse(body.getOrDefault("response", "Resolved by admin"));
        c.setResolvedAt(LocalDateTime.now());
        audit(admin.getId(), "COMPLAINT_RESOLVED", "COMPLAINT", id, c.getAdminResponse());
        return ResponseEntity.ok(ApiResponse.ok("Complaint resolved", complaintRepository.save(c)));
    }

    @PostMapping("/coupons")
    public ResponseEntity<ApiResponse<Coupon>> createCoupon(@RequestBody Coupon coupon) {
        return ResponseEntity.status(HttpStatus.CREATED).body(ApiResponse.ok("Coupon created", couponRepository.save(coupon)));
    }

    @PutMapping("/settings/commission")
    public ResponseEntity<ApiResponse<PlatformSetting>> updateCommission(
            @AuthenticationPrincipal UserPrincipal admin,
            @RequestParam String percent) {
        PlatformSetting s = settingRepository.findBySettingKey("COMMISSION_PERCENT")
                .orElse(PlatformSetting.builder().settingKey("COMMISSION_PERCENT").build());
        s.setSettingValue(percent);
        s.setUpdatedAt(LocalDateTime.now());
        audit(admin.getId(), "COMMISSION_UPDATED", "SETTING", s.getId(), "Commission=" + percent + "%");
        return ResponseEntity.ok(ApiResponse.ok("Commission updated", settingRepository.save(s)));
    }

    @GetMapping("/reports")
    public ResponseEntity<ApiResponse<Map<String, Object>>> reports() {
        return ResponseEntity.ok(ApiResponse.ok(Map.of(
                "totalRevenue", paymentRepository.sumAmountByStatus(PaymentStatus.PAID),
                "completedBookings", bookingRepository.countByStatus(BookingStatus.COMPLETED),
                "pendingBookings", bookingRepository.countByStatus(BookingStatus.PENDING),
                "cancelledBookings", bookingRepository.countByStatus(BookingStatus.CANCELLED),
                "approvedProviders", providerRepository.countByVerificationStatus(VerificationStatus.APPROVED),
                "recentAuditLogs", auditLogRepository.findAllByOrderByCreatedAtDesc(PageRequest.of(0, 15)).getContent()
        )));
    }

    private void audit(Long actorId, String action, String entityType, Long entityId, String details) {
        auditLogRepository.save(AuditLog.builder()
                .actorUserId(actorId).action(action).entityType(entityType).entityId(entityId).details(details).build());
    }

    @Data
    public static class VerifyProviderRequest {
        private String status;
        private String reason;
    }
}
