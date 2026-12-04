package com.nexiq.controller;

import com.nexiq.config.SecurityConfig;
import com.nexiq.dto.DomainSummaryDto;
import com.nexiq.dto.PlatformStatsResponse;
import com.nexiq.exception.DatabaseUnavailableException;
import com.nexiq.security.SupabaseAuthClient;
import com.nexiq.security.SupabaseTokenAuthenticationFilter;
import com.nexiq.service.PublicCatalogService;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.WebMvcTest;
import org.springframework.context.annotation.Import;
import org.springframework.test.context.bean.override.mockito.MockitoBean;
import org.springframework.test.web.servlet.MockMvc;

import java.time.Instant;
import java.util.List;

import static org.mockito.Mockito.when;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

@WebMvcTest({HealthController.class, PublicCatalogController.class})
@Import({SecurityConfig.class, SupabaseTokenAuthenticationFilter.class})
class PublicCatalogControllerTest {

    @Autowired
    private MockMvc mockMvc;

    @MockitoBean
    private PublicCatalogService publicCatalogService;

    @MockitoBean
    private SupabaseAuthClient supabaseAuthClient;

    @Test
    void healthReturnsUp() throws Exception {
        when(publicCatalogService.getDataSourceMode()).thenReturn("supabase-rest");

        mockMvc.perform(get("/api/health"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.status").value("UP"))
                .andExpect(jsonPath("$.service").value("nexiq-backend"))
                .andExpect(jsonPath("$.dataSourceMode").value("supabase-rest"));
    }

    @Test
    void statsReturnsDatabaseCounts() throws Exception {
        when(publicCatalogService.getPlatformStats())
                .thenReturn(new PlatformStatsResponse(4, 7, 11, 10, Instant.parse("2026-12-04T15:00:00Z")));

        mockMvc.perform(get("/api/public/stats"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.internshipsCount").value(4))
                .andExpect(jsonPath("$.jobsCount").value(7))
                .andExpect(jsonPath("$.totalOpportunities").value(11))
                .andExpect(jsonPath("$.domainsCount").value(10));
    }

    @Test
    void statsReturnsServiceUnavailableWhenDatabaseFails() throws Exception {
        when(publicCatalogService.getPlatformStats())
                .thenThrow(new DatabaseUnavailableException("Database connection is not configured."));

        mockMvc.perform(get("/api/public/stats"))
                .andExpect(status().isServiceUnavailable())
                .andExpect(jsonPath("$.status").value(503))
                .andExpect(jsonPath("$.message").value("Database connection is not configured."));
    }

    @Test
    void domainsReturnsSortedDomains() throws Exception {
        when(publicCatalogService.getDomains()).thenReturn(List.of(
                new DomainSummaryDto("id-1", "Artificial Intelligence", "artificial-intelligence"),
                new DomainSummaryDto("id-2", "Web Development", "web-development")
        ));

        mockMvc.perform(get("/api/public/domains"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$[0].slug").value("artificial-intelligence"))
                .andExpect(jsonPath("$[1].slug").value("web-development"));
    }
}
