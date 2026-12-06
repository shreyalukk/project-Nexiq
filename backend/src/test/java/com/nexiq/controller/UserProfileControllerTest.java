package com.nexiq.controller;

import com.nexiq.config.SecurityConfig;
import com.nexiq.dto.DomainSummaryDto;
import com.nexiq.dto.UserProfileResponse;
import com.nexiq.security.AuthenticatedUser;
import com.nexiq.security.SupabaseAuthClient;
import com.nexiq.security.SupabaseTokenAuthenticationFilter;
import com.nexiq.service.UserProfileService;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.WebMvcTest;
import org.springframework.context.annotation.Import;
import org.springframework.http.MediaType;
import org.springframework.test.context.bean.override.mockito.MockitoBean;
import org.springframework.test.web.servlet.MockMvc;

import java.util.List;
import java.util.Map;

import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.when;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.put;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

@WebMvcTest(UserProfileController.class)
@Import({SecurityConfig.class, SupabaseTokenAuthenticationFilter.class})
class UserProfileControllerTest {

    @Autowired
    private MockMvc mockMvc;

    @MockitoBean
    private UserProfileService userProfileService;

    @MockitoBean
    private SupabaseAuthClient supabaseAuthClient;

    @Test
    void profileRejectsUnauthenticatedRequests() throws Exception {
        mockMvc.perform(get("/api/me/profile"))
                .andExpect(status().isUnauthorized())
                .andExpect(jsonPath("$.status").value(401));
    }

    @Test
    void profileReturnsUserWhenAuthenticated() throws Exception {
        AuthenticatedUser user = new AuthenticatedUser("user-123", "ada@example.com", "valid-token", Map.of());
        when(supabaseAuthClient.verifyAccessToken("valid-token")).thenReturn(user);
        when(userProfileService.getProfile(user)).thenReturn(new UserProfileResponse(
                "user-123",
                "ada@example.com",
                "Ada Lovelace",
                "",
                "MIT",
                "B.Tech",
                "Computer Science",
                3,
                2027,
                List.of("Java", "Spring Boot"),
                List.of(new DomainSummaryDto("d-1", "Java Development", "java-development")),
                "remote",
                "Bengaluru",
                "India",
                "internship",
                "Building scalable Java systems.",
                "",
                true,
                100,
                false
        ));

        mockMvc.perform(get("/api/me/profile")
                        .header("Authorization", "Bearer valid-token"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.fullName").value("Ada Lovelace"))
                .andExpect(jsonPath("$.onboardingCompleted").value(true))
                .andExpect(jsonPath("$.profileCompletion").value(100));
    }

    @Test
    void onboardingValidatesRequiredFields() throws Exception {
        AuthenticatedUser user = new AuthenticatedUser("user-123", "ada@example.com", "valid-token", Map.of());
        when(supabaseAuthClient.verifyAccessToken("valid-token")).thenReturn(user);

        mockMvc.perform(put("/api/me/onboarding")
                        .header("Authorization", "Bearer valid-token")
                        .contentType(MediaType.APPLICATION_JSON_VALUE)
                        .content("{\"fullName\":\"\"}"))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.status").value(400));
    }

    @Test
    void onboardingSavesValidProfile() throws Exception {
        AuthenticatedUser user = new AuthenticatedUser("user-123", "ada@example.com", "valid-token", Map.of());
        when(supabaseAuthClient.verifyAccessToken("valid-token")).thenReturn(user);
        when(userProfileService.saveOnboarding(eq(user), any())).thenReturn(new UserProfileResponse(
                "user-123",
                "ada@example.com",
                "Ada Lovelace",
                "",
                "MIT",
                "B.Tech",
                "CS",
                3,
                2027,
                List.of("Java", "React"),
                List.of(new DomainSummaryDto("d-1", "Web Development", "web-development")),
                "hybrid",
                "Hyderabad",
                "India",
                "both",
                "",
                "",
                true,
                95,
                false
        ));

        String validBody = """
                {
                  "fullName": "Ada Lovelace",
                  "college": "MIT",
                  "degree": "B.Tech",
                  "branch": "CS",
                  "currentYearOfStudy": 3,
                  "graduationYear": 2027,
                  "skills": ["Java", "React"],
                  "domainIds": ["d-1"],
                  "preferredWorkMode": "hybrid",
                  "location": "Hyderabad",
                  "country": "India",
                  "preferredOpportunityType": "both"
                }
                """;

        mockMvc.perform(put("/api/me/onboarding")
                        .header("Authorization", "Bearer valid-token")
                        .contentType(MediaType.APPLICATION_JSON_VALUE)
                        .content(validBody))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.onboardingCompleted").value(true))
                .andExpect(jsonPath("$.preferredWorkMode").value("hybrid"));
    }
}
