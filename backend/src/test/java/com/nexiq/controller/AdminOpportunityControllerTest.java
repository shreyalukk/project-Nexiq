package com.nexiq.controller;

import com.nexiq.config.SecurityConfig;
import com.nexiq.dto.OpportunityDto;
import com.nexiq.exception.ForbiddenException;
import com.nexiq.security.AuthenticatedUser;
import com.nexiq.security.SupabaseAuthClient;
import com.nexiq.security.SupabaseTokenAuthenticationFilter;
import com.nexiq.service.OpportunityService;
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
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

@WebMvcTest(AdminOpportunityController.class)
@Import({SecurityConfig.class, SupabaseTokenAuthenticationFilter.class})
class AdminOpportunityControllerTest {

    @Autowired
    private MockMvc mockMvc;

    @MockitoBean
    private OpportunityService opportunityService;

    @MockitoBean
    private SupabaseAuthClient supabaseAuthClient;

    private static final String VALID_BODY = """
            {
              "title": "Backend Intern",
              "company": "Acme Engineering",
              "domainId": "22222222-2222-2222-2222-222222222222",
              "opportunityType": "internship",
              "workMode": "remote",
              "compensationType": "paid"
            }
            """;

    @Test
    void nonAdminReceivesForbidden() throws Exception {
        AuthenticatedUser user = new AuthenticatedUser("u-1", "user@example.com", "tok", Map.of());
        when(supabaseAuthClient.verifyAccessToken("tok")).thenReturn(user);
        when(opportunityService.createOpportunity(eq(user), any()))
                .thenThrow(new ForbiddenException("Administrator privileges are required for this action."));

        mockMvc.perform(post("/api/admin/opportunities")
                        .header("Authorization", "Bearer tok")
                        .contentType(MediaType.APPLICATION_JSON_VALUE)
                        .content(VALID_BODY))
                .andExpect(status().isForbidden())
                .andExpect(jsonPath("$.status").value(403));
    }

    @Test
    void adminCanCreateOpportunity() throws Exception {
        AuthenticatedUser admin = new AuthenticatedUser("a-1", "admin@example.com", "admin-tok", Map.of());
        when(supabaseAuthClient.verifyAccessToken("admin-tok")).thenReturn(admin);
        when(opportunityService.createOpportunity(eq(admin), any())).thenReturn(new OpportunityDto(
                "11111111-1111-1111-1111-111111111111",
                "Backend Intern",
                "Acme Engineering",
                null, null, List.of(),
                "22222222-2222-2222-2222-222222222222",
                null, "internship", "remote", "paid",
                null, null, null, true, List.of(),
                null, null, null, null, null, null, null,
                null, null, null, null, null, true, null
        ));

        mockMvc.perform(post("/api/admin/opportunities")
                        .header("Authorization", "Bearer admin-tok")
                        .contentType(MediaType.APPLICATION_JSON_VALUE)
                        .content(VALID_BODY))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.title").value("Backend Intern"));
    }
}
