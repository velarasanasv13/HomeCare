package com.homecare.payment;

import com.homecare.admin.PlatformSetting;
import com.homecare.admin.PlatformSettingRepository;
import com.homecare.booking.Booking;
import com.homecare.booking.BookingRepository;
import com.homecare.common.BookingStatus;
import com.homecare.common.PaymentStatus;
import com.homecare.exception.ApiException;
import com.homecare.invoice.Invoice;
import com.homecare.invoice.InvoiceRepository;
import com.homecare.notification.NotificationService;
import lombok.RequiredArgsConstructor;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import javax.crypto.Mac;
import javax.crypto.spec.SecretKeySpec;
import java.math.BigDecimal;
import java.math.RoundingMode;
import java.nio.charset.StandardCharsets;
import java.time.LocalDateTime;
import java.util.HexFormat;
import java.util.Map;
import java.util.UUID;

@Service
@RequiredArgsConstructor
public class PaymentService {

    private final PaymentRepository paymentRepository;
    private final BookingRepository bookingRepository;
    private final InvoiceRepository invoiceRepository;
    private final ProviderSettlementRepository settlementRepository;
    private final PlatformSettingRepository settingRepository;
    private final NotificationService notificationService;

    @Value("${app.razorpay.key-id:rzp_test_placeholder}")
    private String razorpayKeyId;

    @Value("${app.razorpay.key-secret:rzp_secret_placeholder}")
    private String razorpayKeySecret;

    @Transactional
    public Map<String, Object> createOrder(Long customerId, Long bookingId, String paymentMethod) {
        Booking booking = bookingRepository.findById(bookingId)
                .orElseThrow(() -> new ApiException("Booking not found", HttpStatus.NOT_FOUND));
        if (!booking.getCustomer().getId().equals(customerId)) {
            throw new ApiException("Unauthorized", HttpStatus.FORBIDDEN);
        }

        String orderId = "order_" + UUID.randomUUID().toString().replace("-", "").substring(0, 14);
        Payment payment = paymentRepository.save(Payment.builder()
                .booking(booking)
                .customer(booking.getCustomer())
                .razorpayOrderId(orderId)
                .amount(booking.getTotalAmount())
                .currency("INR")
                .paymentMethod(paymentMethod != null ? paymentMethod : "UPI")
                .status(PaymentStatus.PENDING)
                .build());

        return Map.of(
                "paymentId", payment.getId(),
                "razorpayOrderId", orderId,
                "razorpayKeyId", razorpayKeyId,
                "amount", booking.getTotalAmount(),
                "amountPaise", booking.getTotalAmount().multiply(new BigDecimal("100")).longValue(),
                "currency", "INR",
                "bookingCode", booking.getBookingCode()
        );
    }

    @Transactional
    public Payment verifyPayment(Long customerId, String orderId, String paymentId, String signature, String method) {
        Payment payment = paymentRepository.findByRazorpayOrderId(orderId)
                .orElseThrow(() -> new ApiException("Payment order not found", HttpStatus.NOT_FOUND));
        if (!payment.getCustomer().getId().equals(customerId)) {
            throw new ApiException("Unauthorized", HttpStatus.FORBIDDEN);
        }

        boolean isDevPlaceholder = razorpayKeySecret.contains("placeholder");
        if (!isDevPlaceholder) {
            String expected = hmacSha256(orderId + "|" + paymentId, razorpayKeySecret);
            if (!expected.equalsIgnoreCase(signature)) {
                payment.setStatus(PaymentStatus.FAILED);
                paymentRepository.save(payment);
                throw new ApiException("Invalid Razorpay payment signature", HttpStatus.BAD_REQUEST);
            }
        }

        payment.setRazorpayPaymentId(paymentId);
        payment.setRazorpaySignature(signature);
        if (method != null) payment.setPaymentMethod(method);
        payment.setStatus(PaymentStatus.PAID);
        payment.setPaidAt(LocalDateTime.now());
        paymentRepository.save(payment);

        Booking booking = payment.getBooking();
        if (booking.getStatus() == BookingStatus.PENDING || booking.getStatus() == BookingStatus.ACCEPTED) {
            booking.setStatus(BookingStatus.CONFIRMED);
            bookingRepository.save(booking);
        }

        if (invoiceRepository.findByBookingId(booking.getId()).isEmpty()) {
            invoiceRepository.save(Invoice.builder()
                    .invoiceNumber("INV-" + booking.getBookingCode())
                    .booking(booking)
                    .payment(payment)
                    .subtotal(booking.getEstimatedPrice())
                    .additionalCharges(booking.getAdditionalCharges())
                    .taxAmount(booking.getTaxAmount())
                    .discountAmount(booking.getDiscountAmount())
                    .totalAmount(payment.getAmount())
                    .build());
        }

        if (booking.getProvider() != null) {
            BigDecimal commissionPct = settingRepository.findBySettingKey("COMMISSION_PERCENT")
                    .map(PlatformSetting::getSettingValue).map(BigDecimal::new).orElse(new BigDecimal("15.0"));
            BigDecimal commission = payment.getAmount().multiply(commissionPct).divide(new BigDecimal("100"), 2, RoundingMode.HALF_UP);
            settlementRepository.save(ProviderSettlement.builder()
                    .provider(booking.getProvider())
                    .booking(booking)
                    .grossAmount(payment.getAmount())
                    .commissionPercentage(commissionPct)
                    .commissionAmount(commission)
                    .netAmount(payment.getAmount().subtract(commission))
                    .status("PENDING")
                    .build());
        }

        notificationService.notifyUser(booking.getCustomer(), "Payment Successful",
                "Payment of ₹" + payment.getAmount() + " confirmed for " + booking.getBookingCode(), "PAYMENT", payment.getId());

        return payment;
    }

    private String hmacSha256(String data, String secret) {
        try {
            Mac sha256 = Mac.getInstance("HmacSHA256");
            sha256.init(new SecretKeySpec(secret.getBytes(StandardCharsets.UTF_8), "HmacSHA256"));
            byte[] hash = sha256.doFinal(data.getBytes(StandardCharsets.UTF_8));
            return HexFormat.of().formatHex(hash);
        } catch (Exception e) {
            throw new ApiException("Signature verification error", HttpStatus.INTERNAL_SERVER_ERROR);
        }
    }
}
