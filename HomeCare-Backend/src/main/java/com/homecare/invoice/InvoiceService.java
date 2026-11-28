package com.homecare.invoice;

import com.homecare.exception.ApiException;
import com.lowagie.text.Document;
import com.lowagie.text.Font;
import com.lowagie.text.FontFactory;
import com.lowagie.text.Paragraph;
import com.lowagie.text.pdf.PdfPTable;
import com.lowagie.text.pdf.PdfWriter;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;

import java.io.ByteArrayOutputStream;

@Service
@RequiredArgsConstructor
public class InvoiceService {

    private final InvoiceRepository invoiceRepository;

    public byte[] generatePdf(Long paymentId) {
        Invoice inv = invoiceRepository.findByPaymentId(paymentId)
                .orElseThrow(() -> new ApiException("Invoice not found for payment", HttpStatus.NOT_FOUND));

        try (ByteArrayOutputStream out = new ByteArrayOutputStream()) {
            Document doc = new Document();
            PdfWriter.getInstance(doc, out);
            doc.open();

            Font titleFont = FontFactory.getFont(FontFactory.HELVETICA_BOLD, 20);
            Font boldFont = FontFactory.getFont(FontFactory.HELVETICA_BOLD, 12);
            Font normalFont = FontFactory.getFont(FontFactory.HELVETICA, 11);

            doc.add(new Paragraph("HOMECARE SERVICES INVOICE", titleFont));
            doc.add(new Paragraph("Invoice Number: " + inv.getInvoiceNumber(), boldFont));
            doc.add(new Paragraph("Booking Code: " + inv.getBooking().getBookingCode(), normalFont));
            doc.add(new Paragraph("Issued At: " + inv.getIssuedAt(), normalFont));
            doc.add(new Paragraph(" "));
            doc.add(new Paragraph("Customer: " + inv.getBooking().getCustomer().getFullName(), normalFont));
            doc.add(new Paragraph("Service: " + inv.getBooking().getService().getName(), normalFont));
            doc.add(new Paragraph("Technician: " + (inv.getBooking().getProvider() != null
                    ? inv.getBooking().getProvider().getUser().getFullName() : "Assigned Technician"), normalFont));
            doc.add(new Paragraph(" "));

            PdfPTable table = new PdfPTable(2);
            table.setWidthPercentage(100);
            table.addCell("Description");
            table.addCell("Amount (INR)");
            table.addCell("Base Service Charges");
            table.addCell("Rs. " + inv.getSubtotal());
            table.addCell("Additional Charges");
            table.addCell("Rs. " + inv.getAdditionalCharges());
            table.addCell("Discount");
            table.addCell("- Rs. " + inv.getDiscountAmount());
            table.addCell("GST / Taxes");
            table.addCell("Rs. " + inv.getTaxAmount());
            table.addCell("Total Paid (" + inv.getPayment().getStatus().name() + ")");
            table.addCell("Rs. " + inv.getTotalAmount());
            doc.add(table);

            doc.add(new Paragraph(" "));
            doc.add(new Paragraph("Thank you for choosing HomeCare!", normalFont));
            doc.close();
            return out.toByteArray();
        } catch (Exception e) {
            throw new ApiException("Failed to generate invoice PDF", HttpStatus.INTERNAL_SERVER_ERROR);
        }
    }
}
