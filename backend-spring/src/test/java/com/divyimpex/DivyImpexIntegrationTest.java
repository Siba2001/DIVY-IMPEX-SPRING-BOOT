package com.divyimpex;

import static org.hamcrest.Matchers.containsString;
import static org.hamcrest.Matchers.hasSize;
import static org.hamcrest.Matchers.is;
import static org.junit.jupiter.api.Assertions.assertNotNull;
import static org.springframework.security.test.web.servlet.request.SecurityMockMvcRequestPostProcessors.csrf;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.delete;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.put;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.header;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import com.fasterxml.jackson.databind.ObjectMapper;
import jakarta.servlet.http.Cookie;
import java.util.List;
import java.util.Map;
import java.util.UUID;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.http.HttpHeaders;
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

    private Cookie loginAndGetCookie(String username, String password) throws Exception {
        MvcResult res = mockMvc.perform(post("/api/auth/login")
                        .with(csrf())
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of(
                                "username", username,
                                "password", password
                        ))))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.success", is(true)))
                .andExpect(jsonPath("$.data.success", is(true)))
                .andExpect(jsonPath("$.data.sessionToken").doesNotExist())
                .andExpect(header().string(HttpHeaders.SET_COOKIE, containsString("HttpOnly")))
                .andExpect(header().string(HttpHeaders.SET_COOKIE, containsString("SameSite=Lax")))
                .andReturn();

        Cookie cookie = res.getResponse().getCookie("divy_auth_token");
        assertNotNull(cookie, "divy_auth_token HttpOnly cookie must be set on login");
        return cookie;
    }

    @Test
    void healthAndSecurityAndFullWorkflow() throws Exception {
        // 1. Health endpoint and CSRF endpoint are public
        mockMvc.perform(get("/api/health"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.success", is(true)))
                .andExpect(jsonPath("$.data.status", is("UP")));

        mockMvc.perform(get("/api/auth/csrf"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.success", is(true)))
                .andExpect(jsonPath("$.data.token").isNotEmpty());

        // 2. Unauthenticated access to protected endpoints returns 401
        mockMvc.perform(get("/api/data/initial"))
                .andExpect(status().isUnauthorized())
                .andExpect(jsonPath("$.success", is(false)));

        mockMvc.perform(get("/api/auth/me"))
                .andExpect(status().isUnauthorized());

        // 3. Login with bootstrapped admin via HttpOnly cookie + CSRF
        Cookie adminCookie = loginAndGetCookie(TEST_ADMIN_USER, TEST_ADMIN_PASS);

        // Verify /api/auth/me returns user info from HttpOnly cookie
        mockMvc.perform(get("/api/auth/me").cookie(adminCookie))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.authenticated", is(true)))
                .andExpect(jsonPath("$.data.user.username", is(TEST_ADMIN_USER)));

        // Mutating request without CSRF token must be rejected with 403 Forbidden
        mockMvc.perform(post("/api/companies")
                        .cookie(adminCookie)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of("name", "NoCsrf", "code", "NC"))))
                .andExpect(status().isForbidden());

        // 4. Verify admin portal key sets HttpOnly portal cookie without exposing token in JSON
        mockMvc.perform(post("/api/auth/verify-admin-access")
                        .with(csrf())
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of("key", TEST_PORTAL_KEY))))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.success", is(true)))
                .andExpect(jsonPath("$.data.sessionToken").doesNotExist())
                .andExpect(header().string(HttpHeaders.SET_COOKIE, containsString("divy_portal_token=")));

        // 5. Create Company
        MvcResult compRes = mockMvc.perform(post("/api/companies")
                        .cookie(adminCookie)
                        .with(csrf())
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
                        .cookie(adminCookie)
                        .with(csrf())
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
                        .cookie(adminCookie)
                        .with(csrf())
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

        Cookie workerCookie = loginAndGetCookie("karan", "pass1234");

        // Worker cannot access /api/users or create companies
        mockMvc.perform(get("/api/users").cookie(workerCookie))
                .andExpect(status().isForbidden());
        mockMvc.perform(post("/api/companies")
                        .cookie(workerCookie)
                        .with(csrf())
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of("name", "X", "code", "X"))))
                .andExpect(status().isForbidden());

        // 8. Receive Diamond Batch
        MvcResult batchRes = mockMvc.perform(post("/api/diamonds/receive-batch")
                        .cookie(adminCookie)
                        .with(csrf())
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
                        .cookie(adminCookie)
                        .with(csrf())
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

        // Edit diamond updates in-place without creating duplicates
        mockMvc.perform(put("/api/diamonds")
                        .cookie(adminCookie)
                        .with(csrf())
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of(
                                "id", diamondId,
                                "originalBarcode", "00123",
                                "barcode", "00123",
                                "serialNo", "SR-01-EDITED"
                        ))))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.id", is(diamondId)))
                .andExpect(jsonPath("$.data.serialNo", is("SR-01-EDITED")));

        // 9. Assign Diamond to Worker
        mockMvc.perform(post("/api/diamonds/assign-batch")
                        .cookie(adminCookie)
                        .with(csrf())
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of(
                                "diamondIds", List.of(diamondId),
                                "workerId", workerId,
                                "assignedBy", "Admin Manager"
                        ))))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.assignedCount", is(1)))
                .andExpect(jsonPath("$.data.workerName", is("Karan Patel")));

        // Duplicate assignment of already-ASSIGNED diamond must be rejected with 409 Conflict
        mockMvc.perform(post("/api/diamonds/assign-batch")
                        .cookie(adminCookie)
                        .with(csrf())
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of(
                                "diamondIds", List.of(diamondId),
                                "workerId", workerId,
                                "assignedBy", "Admin Manager"
                        ))))
                .andExpect(status().isConflict());

        // 10. Worker Start Work -> Complete Work -> Deposit
        mockMvc.perform(post("/api/diamonds/start-work")
                        .cookie(workerCookie)
                        .with(csrf())
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of("barcode", "00123"))))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.status", is("IN PROGRESS")));

        mockMvc.perform(post("/api/diamonds/complete-work")
                        .cookie(workerCookie)
                        .with(csrf())
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of("barcode", "00123"))))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.status", is("WORK COMPLETED")));

        mockMvc.perform(post("/api/diamonds/deposit")
                        .cookie(workerCookie)
                        .with(csrf())
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of("barcode", "00123"))))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.status", is("DEPOSITED")));

        // 11. QC Verify Diamond -> COMPLETED
        mockMvc.perform(post("/api/diamonds/verify")
                        .cookie(adminCookie)
                        .with(csrf())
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
                        .cookie(adminCookie)
                        .with(csrf())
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

        // 13. Check Initial Data, Paged Endpoints, Statuses, statusId Filter & History
        mockMvc.perform(get("/api/statuses").cookie(adminCookie))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data", hasSize(10)));

        mockMvc.perform(get("/api/diamonds?statusId=9").cookie(adminCookie))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data", hasSize(1)))
                .andExpect(jsonPath("$.data[0].status", is("RETURNED")))
                .andExpect(jsonPath("$.data[0].statusId", is(9)));

        mockMvc.perform(get("/api/diamonds/paged?page=0&size=10").cookie(adminCookie))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.content", hasSize(1)))
                .andExpect(jsonPath("$.data.totalElements", is(1)));

        mockMvc.perform(get("/api/histories/paged?page=0&size=5").cookie(adminCookie))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.content", hasSize(5)));

        mockMvc.perform(get("/api/data/initial").cookie(adminCookie))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.diamonds", hasSize(1)))
                .andExpect(jsonPath("$.data.diamonds[0].status", is("RETURNED")))
                .andExpect(jsonPath("$.data.diamonds[0].statusId", is(9)))
                .andExpect(jsonPath("$.data.statuses", hasSize(10)))
                .andExpect(jsonPath("$.data.dispatches", hasSize(1)));

        mockMvc.perform(get("/api/histories/diamond?query=00123").cookie(adminCookie))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data", hasSize(9)));

        // 14. Clean up test user
        mockMvc.perform(delete("/api/users/karan").cookie(adminCookie).with(csrf()))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.success", is(true)));

        // 15. Logout clears cookie and revokes JWT immediately
        mockMvc.perform(post("/api/auth/logout").cookie(adminCookie).with(csrf()))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.success", is(true)))
                .andExpect(header().string(HttpHeaders.SET_COOKIE, containsString("Max-Age=0")));

        mockMvc.perform(get("/api/data/initial").cookie(adminCookie))
                .andExpect(status().isUnauthorized());
    }
}
