package com.homecare;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.http.MediaType;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.MvcResult;

import java.time.LocalDate;
import java.util.Map;

import static org.assertj.core.api.Assertions.assertThat;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.*;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.*;

@SpringBootTest
@AutoConfigureMockMvc
@ActiveProfiles("dev")
class HomeCareEndToEndIntegrationTest {

    @Autowired
    private MockMvc mockMvc;

    @Autowired
    private ObjectMapper objectMapper;

    @Test
    void fullBookingWorkflow_CustomerToCompletionPaymentAndReview() throws Exception {
        // 1. Register Customer
        String custEmail = "e2e.customer." + System.currentTimeMillis() + "@homecare.in";
        MvcResult custReg = mockMvc.perform(post("/api/v1/auth/register/customer")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of(
                                "firstName", "Rohan",
                                "lastName", "Verma",
                                "email", custEmail,
                                "mobileNumber", "+919876500001",
                                "password", "Pass@123"
                        ))))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.success").value(true))
                .andReturn();
        String customerToken = extractToken(custReg);

        // 2. Login Seeded Provider & Admin
        String adminToken = login("admin@homecare.in", "Admin@123");
        String providerToken = login("rajesh.plumber@homecare.in", "Provider@123");

        // 3. Browse Categories & Services
        mockMvc.perform(get("/api/v1/categories"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.length()").value(8));

        MvcResult svcRes = mockMvc.perform(get("/api/v1/services"))
                .andExpect(status().isOk())
                .andReturn();
        Long serviceId = objectMapper.readTree(svcRes.getResponse().getContentAsString())
                .path("data").get(0).path("id").asLong();

        // 4. Create Address for Customer
        MvcResult addrRes = mockMvc.perform(post("/api/v1/addresses")
                        .header("Authorization", "Bearer " + customerToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of(
                                "label", "HOME",
                                "streetAddress", "12 MG Road",
                                "city", "Bengaluru",
                                "state", "Karnataka",
                                "postalCode", "560001",
                                "latitude", 12.9716,
                                "longitude", 77.5946,
                                "defaultAddress", true
                        ))))
                .andExpect(status().isCreated())
                .andReturn();
        Long addressId = objectMapper.readTree(addrRes.getResponse().getContentAsString())
                .path("data").path("id").asLong();

        // 5. Find Provider
        MvcResult provRes = mockMvc.perform(get("/api/v1/providers?serviceId=" + serviceId))
                .andExpect(status().isOk())
                .andReturn();
        Long providerId = objectMapper.readTree(provRes.getResponse().getContentAsString())
                .path("data").get(0).path("id").asLong();

        String dateStr = LocalDate.now().plusDays(2).toString();

        // 6. Create Booking
        MvcResult bookRes = mockMvc.perform(post("/api/v1/bookings")
                        .header("Authorization", "Bearer " + customerToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of(
                                "serviceId", serviceId,
                                "providerId", providerId,
                                "addressId", addressId,
                                "appointmentDate", dateStr,
                                "timeSlot", "10:00 AM",
                                "problemDescription", "Kitchen tap leaking continuously"
                        ))))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.data.status").value("PENDING"))
                .andReturn();
        Long bookingId = objectMapper.readTree(bookRes.getResponse().getContentAsString())
                .path("data").path("id").asLong();

        // 7. Double-Booking Prevention Check (Same provider, date, slot -> 409 Conflict)
        mockMvc.perform(post("/api/v1/bookings")
                        .header("Authorization", "Bearer " + customerToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of(
                                "serviceId", serviceId,
                                "providerId", providerId,
                                "addressId", addressId,
                                "appointmentDate", dateStr,
                                "timeSlot", "10:00 AM",
                                "problemDescription", "Duplicate booking attempt"
                        ))))
                .andExpect(status().isConflict());

        // 8. Provider Accepts & Progresses Job
        mockMvc.perform(put("/api/v1/providers/bookings/" + bookingId + "/accept")
                        .header("Authorization", "Bearer " + providerToken))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.status").value("ACCEPTED"));

        mockMvc.perform(put("/api/v1/providers/bookings/" + bookingId + "/status")
                        .header("Authorization", "Bearer " + providerToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of("status", "ON_THE_WAY"))))
                .andExpect(status().isOk());

        // 9. Live Location Update during ON_THE_WAY
        mockMvc.perform(put("/api/v1/providers/location")
                        .header("Authorization", "Bearer " + providerToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of(
                                "bookingId", bookingId,
                                "latitude", 12.974,
                                "longitude", 77.601,
                                "etaMinutes", 8
                        ))))
                .andExpect(status().isOk());

        mockMvc.perform(put("/api/v1/providers/bookings/" + bookingId + "/status")
                        .header("Authorization", "Bearer " + providerToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of("status", "ARRIVED"))))
                .andExpect(status().isOk());

        mockMvc.perform(put("/api/v1/providers/bookings/" + bookingId + "/status")
                        .header("Authorization", "Bearer " + providerToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of("status", "IN_PROGRESS"))))
                .andExpect(status().isOk());

        mockMvc.perform(put("/api/v1/providers/bookings/" + bookingId + "/status")
                        .header("Authorization", "Bearer " + providerToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of("status", "COMPLETED"))))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.status").value("COMPLETED"));

        // 10. Payment Create Order & Verify + PDF Invoice
        MvcResult orderRes = mockMvc.perform(post("/api/v1/payments/create-order")
                        .header("Authorization", "Bearer " + customerToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of(
                                "bookingId", bookingId,
                                "paymentMethod", "UPI"
                        ))))
                .andExpect(status().isOk())
                .andReturn();
        String orderId = objectMapper.readTree(orderRes.getResponse().getContentAsString())
                .path("data").path("razorpayOrderId").asText();

        MvcResult verifyRes = mockMvc.perform(post("/api/v1/payments/verify")
                        .header("Authorization", "Bearer " + customerToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of(
                                "razorpayOrderId", orderId,
                                "razorpayPaymentId", "pay_test_12345",
                                "razorpaySignature", "sig_dev_test",
                                "paymentMethod", "UPI"
                        ))))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.status").value("PAID"))
                .andReturn();
        Long paymentId = objectMapper.readTree(verifyRes.getResponse().getContentAsString())
                .path("data").path("id").asLong();

        MvcResult pdfRes = mockMvc.perform(get("/api/v1/payments/" + paymentId + "/invoice/pdf")
                        .header("Authorization", "Bearer " + customerToken))
                .andExpect(status().isOk())
                .andReturn();
        assertThat(pdfRes.getResponse().getContentAsByteArray().length).isGreaterThan(100);

        // 11. Submit Review
        mockMvc.perform(post("/api/v1/bookings/" + bookingId + "/reviews")
                        .header("Authorization", "Bearer " + customerToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of(
                                "rating", 5,
                                "comment", "Quick and spotless repair!"
                        ))))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.data.rating").value(5));

        // 12. Admin Dashboard Check
        mockMvc.perform(get("/api/v1/admin/dashboard")
                        .header("Authorization", "Bearer " + adminToken))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.completedBookings").value(1));
    }

    private String login(String email, String password) throws Exception {
        MvcResult res = mockMvc.perform(post("/api/v1/auth/login")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of("email", email, "password", password))))
                .andExpect(status().isOk())
                .andReturn();
        return extractToken(res);
    }

    private String extractToken(MvcResult res) throws Exception {
        JsonNode root = objectMapper.readTree(res.getResponse().getContentAsString());
        return root.path("data").path("accessToken").asText();
    }
}
