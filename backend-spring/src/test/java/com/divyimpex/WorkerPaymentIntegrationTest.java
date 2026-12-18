package com.divyimpex;

import static org.hamcrest.Matchers.hasSize;
import static org.hamcrest.Matchers.is;
import static org.junit.jupiter.api.Assertions.assertNotNull;
import static org.springframework.security.test.web.servlet.request.SecurityMockMvcRequestPostProcessors.csrf;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.put;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import jakarta.servlet.http.Cookie;
import java.util.List;
import java.util.Map;
import java.util.UUID;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.http.MediaType;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.test.context.DynamicPropertyRegistry;
import org.springframework.test.context.DynamicPropertySource;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.MvcResult;

@SpringBootTest
@AutoConfigureMockMvc
@ActiveProfiles("test")
class WorkerPaymentIntegrationTest {

    private static final String TEST_ADMIN_USER = "payadmin";
    private static final String TEST_ADMIN_PASS = "PayTest-" + UUID.randomUUID();
    private static final String TEST_JWT_SECRET = UUID.randomUUID().toString() + UUID.randomUUID();

    @DynamicPropertySource
    static void registerTestProperties(DynamicPropertyRegistry registry) {
        registry.add("app.jwt.secret", () -> TEST_JWT_SECRET);
        registry.add("app.security.initial-admin-username", () -> TEST_ADMIN_USER);
        registry.add("app.security.initial-admin-password", () -> TEST_ADMIN_PASS);
    }

    @Autowired
    private MockMvc mockMvc;

    @Autowired
    private ObjectMapper objectMapper;

    @Test
    void workerPaymentLifecycleExcludesReworkAndReturnAndPreventsDuplicatePayment() throws Exception {
        // 1. Login as Admin via HttpOnly cookie + CSRF
        MvcResult loginRes = mockMvc.perform(post("/api/auth/login")
                        .with(csrf())
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of(
                                "username", TEST_ADMIN_USER,
                                "password", TEST_ADMIN_PASS
                        ))))
                .andExpect(status().isOk())
                .andReturn();
        Cookie adminCookie = loginRes.getResponse().getCookie("divy_auth_token");
        assertNotNull(adminCookie);

        // 2. Create Company & Worker with initial rate 500.00/ct
        MvcResult compRes = mockMvc.perform(post("/api/companies")
                        .cookie(adminCookie)
                        .with(csrf())
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of(
                                "name", "Pay Gems",
                                "code", "PGEM"
                        ))))
                .andExpect(status().isOk())
                .andReturn();
        String companyId = objectMapper.readTree(compRes.getResponse().getContentAsString()).path("data").path("id").asText();

        MvcResult workerRes = mockMvc.perform(post("/api/workers")
                        .cookie(adminCookie)
                        .with(csrf())
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of(
                                "employeeId", "EMP-PAY1",
                                "name", "Raju Artisan",
                                "department", "Polishing",
                                "phone", "9876500001",
                                "paymentRate", 500.00
                        ))))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.paymentRate", is(500.0)))
                .andReturn();
        String workerId = objectMapper.readTree(workerRes.getResponse().getContentAsString()).path("data").path("id").asText();

        // 3. Receive 4 diamonds (weights: 2.0, 1.5, 3.0, 4.0)
        MvcResult batchRes = mockMvc.perform(post("/api/diamonds/receive-batch")
                        .cookie(adminCookie)
                        .with(csrf())
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of(
                                "companyId", companyId,
                                "diamondsList", List.of(
                                        Map.of("barcode", "PAY-1", "weight", 2.0),
                                        Map.of("barcode", "PAY-2", "weight", 1.5),
                                        Map.of("barcode", "PAY-3", "weight", 3.0),
                                        Map.of("barcode", "PAY-4", "weight", 4.0)
                                )
                        ))))
                .andExpect(status().isOk())
                .andReturn();
        JsonNode created = objectMapper.readTree(batchRes.getResponse().getContentAsString()).path("data");
        String d1 = created.get(0).path("id").asText();
        String d2 = created.get(1).path("id").asText();
        String d3 = created.get(2).path("id").asText();
        String d4 = created.get(3).path("id").asText();

        // Assign all 4 to worker
        mockMvc.perform(post("/api/diamonds/assign-batch")
                        .cookie(adminCookie)
                        .with(csrf())
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of(
                                "diamondIds", List.of(d1, d2, d3, d4),
                                "workerId", workerId
                        ))))
                .andExpect(status().isOk());

        // Deposit PAY-1 at rate 500.00 -> 2.0 * 500 = 1000.00
        mockMvc.perform(post("/api/diamonds/deposit")
                        .cookie(adminCookie)
                        .with(csrf())
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of("diamondId", d1, "barcode", "PAY-1"))))
                .andExpect(status().isOk());

        // Update worker rate to 600.00 (previous deposit PAY-1 stays at 500.00)
        mockMvc.perform(put("/api/workers/" + workerId)
                        .cookie(adminCookie)
                        .with(csrf())
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of("paymentRate", 600.00))))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.paymentRate", is(600.0)));

        // Deposit PAY-2 at rate 600.00 -> 1.5 * 600 = 900.00
        mockMvc.perform(post("/api/diamonds/deposit")
                        .cookie(adminCookie)
                        .with(csrf())
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of("diamondId", d2, "barcode", "PAY-2"))))
                .andExpect(status().isOk());

        // Deposit PAY-3 then mark REWORK -> must be excluded
        mockMvc.perform(post("/api/diamonds/deposit")
                        .cookie(adminCookie)
                        .with(csrf())
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of("diamondId", d3, "barcode", "PAY-3"))))
                .andExpect(status().isOk());
        mockMvc.perform(post("/api/diamonds/verify")
                        .cookie(adminCookie)
                        .with(csrf())
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of(
                                "diamondId", d3, "barcode", "PAY-3", "actualWeight", 2.9, "isApproved", false
                        ))))
                .andExpect(status().isOk());

        // Deposit PAY-4 then mark WORKER RETURN -> must be excluded
        mockMvc.perform(post("/api/diamonds/deposit")
                        .cookie(adminCookie)
                        .with(csrf())
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of("diamondId", d4, "barcode", "PAY-4"))))
                .andExpect(status().isOk());
        mockMvc.perform(post("/api/diamonds/return-unworkable")
                        .cookie(adminCookie)
                        .with(csrf())
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of(
                                "diamondId", d4, "barcode", "PAY-4", "remarks", "Crack"
                        ))))
                .andExpect(status().isOk());

        // Verify pending summary: 2.0 + 1.5 = 3.5000 ct, 1000 + 900 = 1900.00
        mockMvc.perform(get("/api/worker-payments/worker/" + workerId + "/pending")
                        .cookie(adminCookie))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.pendingDepositsCount", is(2)))
                .andExpect(jsonPath("$.data.totalPendingWeight", is(3.5)))
                .andExpect(jsonPath("$.data.totalPayableAmount", is(1900.0)));

        // Settle payment (Cycle #1)
        mockMvc.perform(post("/api/worker-payments/pay")
                        .cookie(adminCookie)
                        .with(csrf())
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of(
                                "workerId", workerId,
                                "paymentDate", "2026-12-04",
                                "paymentMethod", "Bank Transfer",
                                "transactionReference", "UTR-9988",
                                "remarks", "Cycle 1 settled"
                        ))))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.payment.paymentCycle", is(1)))
                .andExpect(jsonPath("$.data.payment.totalSettledWeight", is(3.5)))
                .andExpect(jsonPath("$.data.payment.totalPaidAmount", is(1900.0)))
                .andExpect(jsonPath("$.data.payment.paymentStatus", is("PAID")));

        // Duplicate payment attempt must fail (409 Conflict)
        mockMvc.perform(post("/api/worker-payments/pay")
                        .cookie(adminCookie)
                        .with(csrf())
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of(
                                "workerId", workerId,
                                "paymentDate", "2026-12-04",
                                "paymentMethod", "Cash"
                        ))))
                .andExpect(status().isConflict());

        // Pending balance is now 0
        mockMvc.perform(get("/api/worker-payments/worker/" + workerId + "/pending")
                        .cookie(adminCookie))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.totalPendingWeight", is(0.0)))
                .andExpect(jsonPath("$.data.totalPayableAmount", is(0.0)));

        // Rate history has 2 records (500.00 -> 600.00)
        mockMvc.perform(get("/api/worker-payments/worker/" + workerId + "/rates")
                        .cookie(adminCookie))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data", hasSize(2)));
    }
}
