package com.homecare.invoice;

import com.homecare.common.ApiResponse;
import com.homecare.exception.ApiException;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpHeaders;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import java.util.Map;

@RestController
@RequestMapping("/api/v1/payments")
@RequiredArgsConstructor
public class InvoiceController {

    private final InvoiceRepository invoiceRepository;
    private final InvoiceService invoiceService;

    @GetMapping("/{paymentId}/invoice")
    public ResponseEntity<ApiResponse<Map<String, Object>>> getInvoice(@PathVariable Long paymentId) {
        Invoice inv = invoiceRepository.findByPaymentId(paymentId)
                .orElseThrow(() -> new ApiException("Invoice not found", HttpStatus.NOT_FOUND));
        java.util.Map<String, Object> data = new java.util.LinkedHashMap<>();
        data.put("invoiceNumber", inv.getInvoiceNumber());
        data.put("bookingCode", inv.getBooking().getBookingCode());
        data.put("serviceName", inv.getBooking().getService().getName());
        data.put("customerName", inv.getBooking().getCustomer().getFullName());
        data.put("subtotal", inv.getSubtotal());
        data.put("additionalCharges", inv.getAdditionalCharges());
        data.put("discountAmount", inv.getDiscountAmount());
        data.put("taxAmount", inv.getTaxAmount());
        data.put("totalAmount", inv.getTotalAmount());
        data.put("paymentStatus", inv.getPayment().getStatus().name());
        data.put("issuedAt", inv.getIssuedAt());
        return ResponseEntity.ok(ApiResponse.ok(data));
    }

    @GetMapping("/{paymentId}/invoice/pdf")
    public ResponseEntity<byte[]> downloadPdf(@PathVariable Long paymentId) {
        byte[] pdf = invoiceService.generatePdf(paymentId);
        return ResponseEntity.ok()
                .header(HttpHeaders.CONTENT_DISPOSITION, "attachment; filename=HomeCare-Invoice-" + paymentId + ".pdf")
                .contentType(MediaType.APPLICATION_PDF)
                .body(pdf);
    }
}
