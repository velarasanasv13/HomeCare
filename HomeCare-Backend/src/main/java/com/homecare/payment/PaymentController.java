package com.homecare.payment;

import com.homecare.common.ApiResponse;
import com.homecare.security.UserPrincipal;
import jakarta.validation.Valid;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import lombok.Data;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;

import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api/v1")
@RequiredArgsConstructor
public class PaymentController {

    private final PaymentService paymentService;
    private final PaymentRepository paymentRepository;
    private final CouponRepository couponRepository;

    @PostMapping("/payments/create-order")
    @PreAuthorize("hasRole('CUSTOMER')")
    public ResponseEntity<ApiResponse<Map<String, Object>>> createOrder(
            @AuthenticationPrincipal UserPrincipal principal,
            @Valid @RequestBody CreateOrderRequest req) {
        return ResponseEntity.ok(ApiResponse.ok("Payment order created",
                paymentService.createOrder(principal.getId(), req.getBookingId(), req.getPaymentMethod())));
    }

    @PostMapping("/payments/verify")
    @PreAuthorize("hasRole('CUSTOMER')")
    public ResponseEntity<ApiResponse<PaymentSummaryDto>> verify(
            @AuthenticationPrincipal UserPrincipal principal,
            @Valid @RequestBody VerifyPaymentRequest req) {
        Payment p = paymentService.verifyPayment(
                principal.getId(), req.getRazorpayOrderId(), req.getRazorpayPaymentId(), req.getRazorpaySignature(), req.getPaymentMethod());
        return ResponseEntity.ok(ApiResponse.ok("Payment verified", PaymentSummaryDto.from(p)));
    }

    @PostMapping("/payments/webhook")
    public ResponseEntity<ApiResponse<String>> webhook(@RequestBody Map<String, Object> payload) {
        return ResponseEntity.ok(ApiResponse.ok("Webhook acknowledged", "OK"));
    }

    @GetMapping("/payments/history")
    public ResponseEntity<ApiResponse<Page<PaymentSummaryDto>>> history(
            @AuthenticationPrincipal UserPrincipal principal,
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "20") int size) {
        Page<PaymentSummaryDto> data = paymentRepository
                .findByCustomerIdOrderByCreatedAtDesc(principal.getId(), PageRequest.of(page, size))
                .map(PaymentSummaryDto::from);
        return ResponseEntity.ok(ApiResponse.ok(data));
    }

    @GetMapping("/coupons/active")
    public ResponseEntity<ApiResponse<List<Coupon>>> activeCoupons() {
        return ResponseEntity.ok(ApiResponse.ok(couponRepository.findAll().stream().filter(Coupon::isActive).toList()));
    }

    @Data
    public static class CreateOrderRequest {
        @NotNull private Long bookingId;
        private String paymentMethod = "UPI";
    }

    @Data
    public static class VerifyPaymentRequest {
        @NotBlank private String razorpayOrderId;
        @NotBlank private String razorpayPaymentId;
        @NotBlank private String razorpaySignature;
        private String paymentMethod;
    }

    @Data
    public static class PaymentSummaryDto {
        private Long id;
        private Long bookingId;
        private String bookingCode;
        private String serviceName;
        private String razorpayOrderId;
        private String razorpayPaymentId;
        private BigDecimal amount;
        private String currency;
        private String paymentMethod;
        private String status;
        private LocalDateTime paidAt;

        public static PaymentSummaryDto from(Payment p) {
            PaymentSummaryDto dto = new PaymentSummaryDto();
            dto.setId(p.getId());
            dto.setBookingId(p.getBooking().getId());
            dto.setBookingCode(p.getBooking().getBookingCode());
            dto.setServiceName(p.getBooking().getService().getName());
            dto.setRazorpayOrderId(p.getRazorpayOrderId());
            dto.setRazorpayPaymentId(p.getRazorpayPaymentId());
            dto.setAmount(p.getAmount());
            dto.setCurrency(p.getCurrency());
            dto.setPaymentMethod(p.getPaymentMethod());
            dto.setStatus(p.getStatus().name());
            dto.setPaidAt(p.getPaidAt());
            return dto;
        }
    }
}
