package com.nexiq.controller;

import com.nexiq.config.SecurityConfig;
import com.nexiq.dto.AiChatResponse;
import com.nexiq.dto.AiUsageResponse;
import com.nexiq.exception.RateLimitExceededException;
import com.nexiq.security.AuthenticatedUser;
import com.nexiq.security.SupabaseAuthClient;
import com.nexiq.security.SupabaseTokenAuthenticationFilter;
import com.nexiq.service.AiAssistantService;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.WebMvcTest;
import org.springframework.context.annotation.Import;
import org.springframework.http.MediaType;
import org.springframework.test.context.bean.override.mockito.MockitoBean;
import org.springframework.test.web.servlet.MockMvc;

import java.util.Map;

import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.when;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

@WebMvcTest(AiAssistantController.class)
@Import({SecurityConfig.class, SupabaseTokenAuthenticationFilter.class})
class AiAssistantControllerTest {

    @Autowired
    private MockMvc mockMvc;

    @MockitoBean
    private AiAssistantService aiAssistantService;

    @MockitoBean
    private SupabaseAuthClient supabaseAuthClient;

    @Test
    void usageReturnsRemainingQuota() throws Exception {
        AuthenticatedUser user = new AuthenticatedUser("u-1", "ada@example.com", "tok", Map.of());
        when(supabaseAuthClient.verifyAccessToken("tok")).thenReturn(user);
        when(aiAssistantService.getUsage(user))
                .thenReturn(new AiUsageResponse(15, 3, 12, "nexiq-structured-advisor"));

        mockMvc.perform(get("/api/me/ai/usage").header("Authorization", "Bearer tok"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.dailyLimit").value(15))
                .andExpect(jsonPath("$.remainingToday").value(12));
    }

    @Test
    void chatReturnsReplyAndUpdatedQuota() throws Exception {
        AuthenticatedUser user = new AuthenticatedUser("u-1", "ada@example.com", "tok", Map.of());
        when(supabaseAuthClient.verifyAccessToken("tok")).thenReturn(user);
        when(aiAssistantService.chat(eq(user), any()))
                .thenReturn(new AiChatResponse("Focus on Spring Boot tests.", "resume", "nexiq-structured-advisor", 15, 4, 11));

        mockMvc.perform(post("/api/me/ai/chat")
                        .header("Authorization", "Bearer tok")
                        .contentType(MediaType.APPLICATION_JSON_VALUE)
                        .content("{\"message\":\"How do I improve my resume?\",\"topic\":\"resume\"}"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.reply").value("Focus on Spring Boot tests."))
                .andExpect(jsonPath("$.remainingToday").value(11));
    }

    @Test
    void chatReturns429WhenQuotaExceeded() throws Exception {
        AuthenticatedUser user = new AuthenticatedUser("u-1", "ada@example.com", "tok", Map.of());
        when(supabaseAuthClient.verifyAccessToken("tok")).thenReturn(user);
        when(aiAssistantService.chat(eq(user), any()))
                .thenThrow(new RateLimitExceededException("Daily limit reached."));

        mockMvc.perform(post("/api/me/ai/chat")
                        .header("Authorization", "Bearer tok")
                        .contentType(MediaType.APPLICATION_JSON_VALUE)
                        .content("{\"message\":\"Help me prepare\",\"topic\":\"interview\"}"))
                .andExpect(status().isTooManyRequests())
                .andExpect(jsonPath("$.status").value(429));
    }
}
