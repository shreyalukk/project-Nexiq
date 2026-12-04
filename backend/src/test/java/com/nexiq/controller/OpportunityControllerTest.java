package com.nexiq.controller;

import com.nexiq.config.SecurityConfig;
import com.nexiq.dto.DomainSummaryDto;
import com.nexiq.dto.OpportunityDto;
import com.nexiq.dto.PagedResponse;
import com.nexiq.exception.ResourceNotFoundException;
import com.nexiq.security.SupabaseAuthClient;
import com.nexiq.security.SupabaseTokenAuthenticationFilter;
import com.nexiq.service.OpportunityService;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.WebMvcTest;
import org.springframework.context.annotation.Import;
import org.springframework.test.context.bean.override.mockito.MockitoBean;
import org.springframework.test.web.servlet.MockMvc;

import java.util.List;

import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.when;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

@WebMvcTest(OpportunityController.class)
@Import({SecurityConfig.class, SupabaseTokenAuthenticationFilter.class})
class OpportunityControllerTest {

    @Autowired
    private MockMvc mockMvc;

    @MockitoBean
    private OpportunityService opportunityService;

    @MockitoBean
    private SupabaseAuthClient supabaseAuthClient;

    @Test
    void searchOpportunitiesReturnsPagedResults() throws Exception {
        OpportunityDto dto = new OpportunityDto(
                "11111111-1111-1111-1111-111111111111",
                "Software Engineering Intern",
                "Atlassian",
                null,
                "Build Java services.",
                List.of("Write APIs"),
                "22222222-2222-2222-2222-222222222222",
                new DomainSummaryDto("22222222-2222-2222-2222-222222222222", "Software Development", "software-development"),
                "internship",
                "hybrid",
                "paid",
                "Bengaluru, India",
                "Bengaluru",
                "India",
                false,
                List.of("Java", "Spring Boot"),
                "Internship",
                "Final year students",
                null,
                null,
                null,
                null,
                null,
                "12 weeks",
                null,
                "https://www.atlassian.com/company/careers",
                "Company Career Portal",
                null,
                true,
                "2026-12-01T10:00:00Z"
        );

        when(opportunityService.searchOpportunities(any()))
                .thenReturn(new PagedResponse<>(List.of(dto), 0, 12, 1, 1));

        mockMvc.perform(get("/api/public/opportunities?type=internship"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.totalItems").value(1))
                .andExpect(jsonPath("$.items[0].title").value("Software Engineering Intern"))
                .andExpect(jsonPath("$.items[0].opportunityType").value("internship"));
    }

    @Test
    void getOpportunityByIdReturns404WhenMissing() throws Exception {
        when(opportunityService.getOpportunityById("11111111-1111-1111-1111-111111111111"))
                .thenThrow(new ResourceNotFoundException("Opportunity not found."));

        mockMvc.perform(get("/api/public/opportunities/11111111-1111-1111-1111-111111111111"))
                .andExpect(status().isNotFound())
                .andExpect(jsonPath("$.status").value(404));
    }
}
