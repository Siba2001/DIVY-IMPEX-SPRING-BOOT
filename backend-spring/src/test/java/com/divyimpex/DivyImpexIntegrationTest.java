package com.divyimpex;

import static org.hamcrest.Matchers.hasSize;
import static org.hamcrest.Matchers.is;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.delete;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.put;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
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
class DivyImpexIntegrationTest {

    private static final String TEST_ADMIN_USER = "testadmin";
    private static final String TEST_ADMIN_PASS = "Test-" + UUID.randomUUID();
    private static final String TEST_PORTAL_KEY = "portal-" + UUID.randomUUID();
    private static final String TEST_JWT_SECRET = UUID.randomUUID().toString() + UUID.randomUUID();

    @DynamicPropertySource
    static void registerTestProperties(DynamicPropertyRegistry registry) {
        registry.add("app.jwt.secret", () -> TEST_JWT_SECRET);
        registry.add("app.security.admin-portal-key", () -> TEST_PORTAL_KEY);
        registry.add("app.security.initial-admin-username", () -> TEST_ADMIN_USER);
        registry.add("app.security.initial-admin-password", () -> TEST_ADMIN_PASS);
    }

    @Autowired
    private MockMvc mockMvc;

    @Autowired
    private ObjectMapper objectMapper;

    private String loginAndGetToken(String username, String password) throws Exception {
        MvcResult res = mockMvc.perform(post("/api/auth/login")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of(
                                "username", username,
                                "password", password
                        ))))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.success", is(true)))
                .andExpect(jsonPath("$.data.success", is(true)))
                .andReturn();

        JsonNode root = objectMapper.readTree(res.getResponse().getContentAsString());
        return root.path("data").path("sessionToken").asText();
    }

    @Test
    void healthAndSecurityAndFullWorkflow() throws Exception {
        // 1. Health endpoint is public
        mockMvc.perform(get("/api/health"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.success", is(true)))
                .andExpect(jsonPath("$.data.status", is("UP")));

        // 2. Unauthenticated access to protected endpoint returns 401
        mockMvc.perform(get("/api/data/initial"))
                .andExpect(status().isUnauthorized())
                .andExpect(jsonPath("$.success", is(false)));

        // 3. Login with bootstrapped admin
        String adminToken = loginAndGetToken(TEST_ADMIN_USER, TEST_ADMIN_PASS);

        // 4. Verify admin portal key
        mockMvc.perform(post("/api/auth/verify-admin-access")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of("key", TEST_PORTAL_KEY))))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.success", is(true)));

        // 5. Create Company
        MvcResult compRes = mockMvc.perform(post("/api/companies")
                        .header("Authorization", "Bearer " + adminToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of(
                                "name", "Sparkle Gems Pvt Ltd",
                                "code", "SGPL",
                                "contactPerson", "Ramesh Bhai",
                                "phone", "9876543210"
                        ))))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.code", is("SGPL")))
                .andReturn();
        String companyId = objectMapper.readTree(compRes.getResponse().getContentAsString())
                .path("data").path("id").asText();

        // 6. Create Worker
        MvcResult workerRes = mockMvc.perform(post("/api/workers")
                        .header("Authorization", "Bearer " + adminToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of(
                                "employeeId", "EMP-101",
                                "name", "Karan Patel",
                                "department", "Polishing",
                                "phone", "9123456789"
                        ))))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.employeeId", is("EMP-101")))
                .andReturn();
        String workerId = objectMapper.readTree(workerRes.getResponse().getContentAsString())
                .path("data").path("id").asText();

        // 7. Create Worker User Account & verify Role Enforcement
        mockMvc.perform(post("/api/users")
                        .header("Authorization", "Bearer " + adminToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of(
                                "username", "karan",
                                "password", "pass1234",
                                "name", "Karan Patel",
                                "role", "worker",
                                "workerId", workerId
                        ))))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.success", is(true)));

        String workerToken = loginAndGetToken("karan", "pass1234");

        // Worker cannot access /api/users or create companies
        mockMvc.perform(get("/api/users").header("Authorization", "Bearer " + workerToken))
                .andExpect(status().isForbidden());
        mockMvc.perform(post("/api/companies")
                        .header("Authorization", "Bearer " + workerToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of("name", "X", "code", "X"))))
                .andExpect(status().isForbidden());

        // 8. Receive Diamond Batch
        MvcResult batchRes = mockMvc.perform(post("/api/diamonds/receive-batch")
                        .header("Authorization", "Bearer " + adminToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of(
                                "companyId", companyId,
                                "receivedBy", "Admin Manager",
                                "serialNo", "SR-01",
                                "batchTotalWeight", 2.500,
                                "diamondsList", List.of(Map.of(
                                        "barcode", "00123",
                                        "roughCutNo", "RC-9",
                                        "shape", "Emeral",
                                        "weight", 2.500,
                                        "targetWeight", 1.250,
                                        "perotick", "P1",
                                        "color", "D"
                                ))
                        ))))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data", hasSize(1)))
                .andExpect(jsonPath("$.data[0].barcode", is("00123")))
                .andExpect(jsonPath("$.data[0].status", is("RECEIVED")))
                .andReturn();
        String diamondId = objectMapper.readTree(batchRes.getResponse().getContentAsString())
                .path("data").get(0).path("id").asText();

        // Duplicate barcode + roughCutNo is rejected with 409 Conflict
        mockMvc.perform(post("/api/diamonds/receive-batch")
                        .header("Authorization", "Bearer " + adminToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of(
                                "companyId", companyId,
                                "diamondsList", List.of(Map.of(
                                        "barcode", "00123",
                                        "roughCutNo", "RC-9",
                                        "weight", 1.0
                                ))
                        ))))
                .andExpect(status().isConflict());

        // 9. Assign Diamond to Worker
        mockMvc.perform(post("/api/diamonds/assign-batch")
                        .header("Authorization", "Bearer " + adminToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of(
                                "diamondIds", List.of(diamondId),
                                "workerId", workerId,
                                "assignedBy", "Admin Manager"
                        ))))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.assignedCount", is(1)))
                .andExpect(jsonPath("$.data.workerName", is("Karan Patel")));

        // 10. Worker Start Work -> Complete Work -> Deposit
        mockMvc.perform(post("/api/diamonds/start-work")
                        .header("Authorization", "Bearer " + workerToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of("barcode", "00123"))))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.status", is("IN PROGRESS")));

        mockMvc.perform(post("/api/diamonds/complete-work")
                        .header("Authorization", "Bearer " + workerToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of("barcode", "00123"))))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.status", is("WORK COMPLETED")));

        mockMvc.perform(post("/api/diamonds/deposit")
                        .header("Authorization", "Bearer " + workerToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of("barcode", "00123"))))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.status", is("DEPOSITED")));

        // 11. QC Verify Diamond -> COMPLETED
        mockMvc.perform(post("/api/diamonds/verify")
                        .header("Authorization", "Bearer " + adminToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of(
                                "diamondId", diamondId,
                                "barcode", "00123",
                                "actualWeight", 1.245,
                                "isApproved", true,
                                "verifiedBy", "QC Supervisor",
                                "remarks", "Perfect finish"
                        ))))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.status", is("COMPLETED")));

        // 12. Dispatch / Submit to Company -> RETURNED
        mockMvc.perform(post("/api/dispatches/submit")
                        .header("Authorization", "Bearer " + adminToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of(
                                "companyId", companyId,
                                "diamondIds", List.of(diamondId),
                                "challanNo", "DC-SGPL-001",
                                "receiverName", "Ramesh Bhai",
                                "dispatchedBy", "Admin Manager"
                        ))))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.challanNo", is("DC-SGPL-001")))
                .andExpect(jsonPath("$.data.diamondsCount", is(1)));

        // 13. Check Initial Data, Statuses, statusId Filter & History
        mockMvc.perform(get("/api/statuses").header("Authorization", "Bearer " + adminToken))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data", hasSize(10)));

        mockMvc.perform(get("/api/diamonds?statusId=9").header("Authorization", "Bearer " + adminToken))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data", hasSize(1)))
                .andExpect(jsonPath("$.data[0].status", is("RETURNED")))
                .andExpect(jsonPath("$.data[0].statusId", is(9)));

        mockMvc.perform(get("/api/data/initial").header("Authorization", "Bearer " + adminToken))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.diamonds", hasSize(1)))
                .andExpect(jsonPath("$.data.diamonds[0].status", is("RETURNED")))
                .andExpect(jsonPath("$.data.diamonds[0].statusId", is(9)))
                .andExpect(jsonPath("$.data.statuses", hasSize(10)))
                .andExpect(jsonPath("$.data.dispatches", hasSize(1)));

        mockMvc.perform(get("/api/histories/diamond?query=00123").header("Authorization", "Bearer " + adminToken))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data", hasSize(8)));

        // 14. Clean up test user
        mockMvc.perform(delete("/api/users/karan").header("Authorization", "Bearer " + adminToken))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.success", is(true)));

        // 15. Logout revokes JWT immediately
        mockMvc.perform(post("/api/auth/logout").header("Authorization", "Bearer " + adminToken))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.success", is(true)));

        mockMvc.perform(get("/api/data/initial").header("Authorization", "Bearer " + adminToken))
                .andExpect(status().isUnauthorized());
    }
}
