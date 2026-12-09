package edu.cit.mayuela.relieflink_backend;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import edu.cit.mayuela.relieflink_backend.service.GeocodingService;
import jakarta.mail.Session;
import jakarta.mail.internet.MimeMessage;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.webmvc.test.autoconfigure.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.http.MediaType;
import org.springframework.mail.MailSendException;
import org.springframework.mail.javamail.JavaMailSender;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.test.context.bean.override.mockito.MockitoBean;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.MvcResult;

import java.util.Optional;
import java.util.UUID;

import static org.hamcrest.Matchers.*;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.anyString;
import static org.mockito.Mockito.doThrow;
import static org.mockito.Mockito.when;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.*;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.*;

@SpringBootTest
@AutoConfigureMockMvc
@ActiveProfiles("test")
class CoreFeatureHardeningTests {

    @Autowired
    private MockMvc mockMvc;

    private final ObjectMapper objectMapper = new ObjectMapper().findAndRegisterModules();

    @MockitoBean
    private JavaMailSender javaMailSender;

    @MockitoBean
    private GeocodingService geocodingService;

    private String uniqueEmail(String prefix) {
        return prefix + "-" + UUID.randomUUID() + "@example.com";
    }

    private void register(String fullName, String email, String password, String role) throws Exception {
        mockMvc.perform(post("/api/auth/register")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {
                                  "fullName": "%s",
                                  "email": "%s",
                                  "password": "%s",
                                  "role": "%s",
                                  "contactNumber": "09171234567"
                                }
                                """.formatted(fullName, email, password, role)))
                .andExpect(status().isCreated());
    }

    private String loginAndGetToken(String email, String password) throws Exception {
        MvcResult result = mockMvc.perform(post("/api/auth/login")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {
                                  "email": "%s",
                                  "password": "%s"
                                }
                                """.formatted(email, password)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.token").isNotEmpty())
                .andReturn();
        JsonNode body = objectMapper.readTree(result.getResponse().getContentAsString());
        return body.get("token").asText();
    }

    private String registerAndLogin(String prefix, String role) throws Exception {
        String email = uniqueEmail(prefix);
        String password = "Password123!";
        register(prefix + " User", email, password, role);
        return loginAndGetToken(email, password);
    }

    private long createAidRequest(String token, String title, String lat, String lng) throws Exception {
        String latField = lat == null ? "null" : lat;
        String lngField = lng == null ? "null" : lng;
        MvcResult result = mockMvc.perform(post("/api/requests")
                        .header("Authorization", "Bearer " + token)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {
                                  "title": "%s",
                                  "description": "Family needs urgent assistance after flooding.",
                                  "location": "Barangay Test, Cebu City",
                                  "latitude": %s,
                                  "longitude": %s,
                                  "urgencyLevel": "HIGH",
                                  "attachmentUrl": null,
                                  "resources": [
                                    {"resourceName": "Bottled water", "quantityNeeded": 10, "unit": "boxes"}
                                  ]
                                }
                                """.formatted(title, latField, lngField)))
                .andExpect(status().isCreated())
                .andReturn();
        return objectMapper.readTree(result.getResponse().getContentAsString()).get("id").asLong();
    }

    private void approveRequestAsAdmin(long requestId) throws Exception {
        String adminToken = loginAndGetToken("admin@relieflink.com", "Admin@12345");
        mockMvc.perform(patch("/api/admin/requests/{id}/verify", requestId)
                        .header("Authorization", "Bearer " + adminToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {"status":"APPROVED","remarks":"Verified"}
                                """))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.status").value("APPROVED"));
    }

    @Test
    void createAidRequest_validRequest_returns201() throws Exception {
        String token = registerAndLogin("requester", "REQUESTER");

        mockMvc.perform(post("/api/requests")
                        .header("Authorization", "Bearer " + token)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {
                                  "title": "Flood relief needed",
                                  "description": "We need clean water and food packs.",
                                  "location": "Barangay Lahug, Cebu City",
                                  "latitude": 10.3157,
                                  "longitude": 123.8854,
                                  "urgencyLevel": "HIGH",
                                  "attachmentUrl": null,
                                  "resources": [
                                    {"resourceName": "Water", "quantityNeeded": 20, "unit": "bottles"}
                                  ]
                                }
                                """))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.id").isNumber())
                .andExpect(jsonPath("$.status").value("PENDING_VERIFICATION"))
                .andExpect(jsonPath("$.referenceNumber", not(emptyOrNullString())))
                .andExpect(jsonPath("$.title").value("Flood relief needed"));
    }

    @Test
    void createAidRequest_missingRequiredFields_returns400() throws Exception {
        String token = registerAndLogin("requester-missing", "REQUESTER");

        mockMvc.perform(post("/api/requests")
                        .header("Authorization", "Bearer " + token)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {
                                  "title": "",
                                  "description": "",
                                  "location": "Barangay Test",
                                  "latitude": null,
                                  "longitude": null,
                                  "urgencyLevel": "HIGH",
                                  "attachmentUrl": null,
                                  "resources": []
                                }
                                """))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.status").value(400))
                .andExpect(jsonPath("$.errors").isMap())
                .andExpect(jsonPath("$.errors.title").exists())
                .andExpect(jsonPath("$.errors.description").exists())
                .andExpect(jsonPath("$.errors.resources").exists());
    }

    @Test
    void createAidRequest_unpairedCoordinates_returns400() throws Exception {
        String token = registerAndLogin("requester-coords", "REQUESTER");

        mockMvc.perform(post("/api/requests")
                        .header("Authorization", "Bearer " + token)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {
                                  "title": "Needs help",
                                  "description": "Need supplies.",
                                  "location": "Barangay Test",
                                  "latitude": 10.3157,
                                  "longitude": null,
                                  "urgencyLevel": "MEDIUM",
                                  "attachmentUrl": null,
                                  "resources": [
                                    {"resourceName": "Rice", "quantityNeeded": 5, "unit": "sacks"}
                                  ]
                                }
                                """))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.status").value(400))
                .andExpect(jsonPath("$.message").value("Both latitude and longitude must be provided together, or both omitted"));
    }

    @Test
    void getMyRequests_unauthenticated_returns401() throws Exception {
        mockMvc.perform(get("/api/requests/my"))
                .andExpect(status().isUnauthorized())
                .andExpect(jsonPath("$.status").value(401))
                .andExpect(jsonPath("$.message").value("Authentication required"));
    }

    @Test
    void getMyRequestById_otherRequesterRecord_returns403() throws Exception {
        String requesterA = registerAndLogin("requester-a", "REQUESTER");
        String requesterB = registerAndLogin("requester-b", "REQUESTER");
        long requestId = createAidRequest(requesterA, "Requester A request", "10.3", "123.9");

        mockMvc.perform(get("/api/requests/my/{id}", requestId)
                        .header("Authorization", "Bearer " + requesterB))
                .andExpect(status().isForbidden())
                .andExpect(jsonPath("$.status").value(403))
                .andExpect(jsonPath("$.message").value("You do not have access to this aid request"));
    }

    @Test
    void getRequestDetail_unverifiedRequestAsDonor_returns403() throws Exception {
        String requester = registerAndLogin("requester-pending", "REQUESTER");
        String donor = registerAndLogin("donor-pending", "DONOR");
        long requestId = createAidRequest(requester, "Pending request", "10.3", "123.9");

        mockMvc.perform(get("/api/requests/{id}", requestId)
                        .header("Authorization", "Bearer " + donor))
                .andExpect(status().isForbidden())
                .andExpect(jsonPath("$.status").value(403))
                .andExpect(jsonPath("$.message").value("This request is not available for browsing"));
    }

    @Test
    void getRequestDetail_nonExistentId_returns404() throws Exception {
        String donor = registerAndLogin("donor-404", "DONOR");

        mockMvc.perform(get("/api/requests/{id}", 999999)
                        .header("Authorization", "Bearer " + donor))
                .andExpect(status().isNotFound())
                .andExpect(jsonPath("$.status").value(404))
                .andExpect(jsonPath("$.message").value("Aid request not found"));
    }

    @Test
    void verifyAidRequest_donorRoleForbidden_returns403() throws Exception {
        String requester = registerAndLogin("requester-verify", "REQUESTER");
        String donor = registerAndLogin("donor-forbidden", "DONOR");
        long requestId = createAidRequest(requester, "Needs verification", "10.3", "123.9");

        mockMvc.perform(patch("/api/admin/requests/{id}/verify", requestId)
                        .header("Authorization", "Bearer " + donor)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {"status":"APPROVED","remarks":"ok"}
                                """))
                .andExpect(status().isForbidden())
                .andExpect(jsonPath("$.status").value(403))
                .andExpect(jsonPath("$.message").value("Access denied"));
    }

    @Test
    void verifyAidRequest_rejectWithoutRemarks_returns400() throws Exception {
        String requester = registerAndLogin("requester-reject", "REQUESTER");
        long requestId = createAidRequest(requester, "Reject me", "10.3", "123.9");
        String adminToken = loginAndGetToken("admin@relieflink.com", "Admin@12345");

        mockMvc.perform(patch("/api/admin/requests/{id}/verify", requestId)
                        .header("Authorization", "Bearer " + adminToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {"status":"REJECTED","remarks":"   "}
                                """))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.status").value(400))
                .andExpect(jsonPath("$.message").value("Remarks are required when rejecting a request"));
    }

    @Test
    void recordInKindDonation_approvedRequest_returns201() throws Exception {
        String requester = registerAndLogin("requester-donate", "REQUESTER");
        String donor = registerAndLogin("donor-ok", "DONOR");
        long requestId = createAidRequest(requester, "Approved request", "10.3", "123.9");
        approveRequestAsAdmin(requestId);

        mockMvc.perform(post("/api/donations/in-kind")
                        .header("Authorization", "Bearer " + donor)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {
                                  "requestId": %d,
                                  "items": [
                                    {"itemName": "Bottled water", "quantity": 5, "unit": "boxes"}
                                  ],
                                  "deliveryNotes": "Drop off at barangay hall"
                                }
                                """.formatted(requestId)))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.id").isNumber())
                .andExpect(jsonPath("$.status").value("RECORDED"))
                .andExpect(jsonPath("$.donationType").value("IN_KIND"))
                .andExpect(jsonPath("$.requestId").value(requestId));
    }

    @Test
    void recordInKindDonation_unapprovedRequest_returns400() throws Exception {
        String requester = registerAndLogin("requester-unapproved", "REQUESTER");
        String donor = registerAndLogin("donor-bad", "DONOR");
        long requestId = createAidRequest(requester, "Still pending request", "10.3", "123.9");

        mockMvc.perform(post("/api/donations/in-kind")
                        .header("Authorization", "Bearer " + donor)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {
                                  "requestId": %d,
                                  "items": [
                                    {"itemName": "Rice", "quantity": 2, "unit": "sacks"}
                                  ],
                                  "deliveryNotes": "Will deliver"
                                }
                                """.formatted(requestId)))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.status").value(400))
                .andExpect(jsonPath("$.message").value("Only approved or in-progress aid requests can receive in-kind donations"));
    }

    @Test
    void forgotPassword_smtpFailure_handledGracefullyWithout500() throws Exception {
        String email = uniqueEmail("smtp-fail");
        register("SMTP User", email, "Password123!", "DONOR");

        when(javaMailSender.createMimeMessage()).thenReturn(new MimeMessage((Session) null));
        doThrow(new MailSendException("SMTP unavailable")).when(javaMailSender).send(any(MimeMessage.class));

        mockMvc.perform(post("/api/auth/forgot-password")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {"email": "%s"}
                                """.formatted(email)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.message").value("If an account exists for that email, a password reset link has been sent."));
    }

    @Test
    void createAidRequest_geocodingFallback_handledGracefullyWithout500() throws Exception {
        String token = registerAndLogin("requester-geo", "REQUESTER");
        when(geocodingService.geocode(anyString())).thenReturn(Optional.empty());

        mockMvc.perform(post("/api/requests")
                        .header("Authorization", "Bearer " + token)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {
                                  "title": "No coordinates request",
                                  "description": "Coordinates should be resolved gracefully.",
                                  "location": "Somewhere in Cebu",
                                  "latitude": null,
                                  "longitude": null,
                                  "urgencyLevel": "LOW",
                                  "attachmentUrl": null,
                                  "resources": [
                                    {"resourceName": "Blankets", "quantityNeeded": 3, "unit": "packs"}
                                  ]
                                }
                                """))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.status").value("PENDING_VERIFICATION"))
                .andExpect(jsonPath("$.latitude").isEmpty())
                .andExpect(jsonPath("$.longitude").isEmpty());
    }
}
