package com.nexiq.service;

import com.nexiq.config.AppProperties;
import com.nexiq.dto.DomainSummaryDto;
import com.nexiq.dto.PlatformStatsResponse;
import com.nexiq.exception.DatabaseUnavailableException;
import org.springframework.boot.autoconfigure.condition.ConditionalOnMissingBean;
import org.springframework.core.ParameterizedTypeReference;
import org.springframework.http.HttpHeaders;
import org.springframework.http.ResponseEntity;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Service;
import org.springframework.util.StringUtils;
import org.springframework.web.client.RestClient;
import org.springframework.web.client.RestClientException;

import java.time.Instant;
import java.util.Collections;
import java.util.List;
import java.util.Optional;

@Service
@ConditionalOnMissingBean(JdbcTemplate.class)
public class SupabaseRestPublicCatalogClient implements PublicCatalogClient {

    private final RestClient restClient;
    private final AppProperties appProperties;
    private final SupabaseRestSupport restSupport;

    public SupabaseRestPublicCatalogClient(
            RestClient.Builder restClientBuilder,
            AppProperties appProperties,
            SupabaseRestSupport restSupport
    ) {
        this.restClient = restClientBuilder.build();
        this.appProperties = appProperties;
        this.restSupport = restSupport;
    }

    @Override
    public PlatformStatsResponse fetchPlatformStats() {
        ensureConfigured();
        long internships = fetchExactCount("/rest/v1/opportunities?select=id&is_active=eq.true&opportunity_type=eq.internship");
        long jobs = fetchExactCount("/rest/v1/opportunities?select=id&is_active=eq.true&opportunity_type=eq.job");
        long domains = fetchExactCount("/rest/v1/domains?select=id");

        return new PlatformStatsResponse(
                internships,
                jobs,
                internships + jobs,
                domains,
                Instant.now()
        );
    }

    @Override
    public List<DomainSummaryDto> fetchDomains() {
        ensureConfigured();
        String baseUrl = restSupport.baseUrl();
        try {
            return Optional.ofNullable(restClient.get()
                            .uri(SupabaseRestSupport.nn(baseUrl + "/rest/v1/domains?select=id,name,slug&order=name.asc"))
                            .headers(headers -> restSupport.applyAnonHeaders(SupabaseRestSupport.nn(headers)))
                            .retrieve()
                            .body(new ParameterizedTypeReference<List<DomainSummaryDto>>() {}))
                    .orElseGet(Collections::emptyList);
        } catch (RestClientException ex) {
            throw new DatabaseUnavailableException("Unable to load career domains from Supabase.", ex);
        }
    }

    @Override
    public String getModeName() {
        return StringUtils.hasText(appProperties.getSupabase().getUrl())
                ? "supabase-rest"
                : "unconfigured";
    }

    private long fetchExactCount(String pathAndQuery) {
        String baseUrl = restSupport.baseUrl();
        try {
            ResponseEntity<Void> response = restClient.get()
                    .uri(SupabaseRestSupport.nn(baseUrl + pathAndQuery))
                    .headers(headers -> {
                        restSupport.applyAnonHeaders(SupabaseRestSupport.nn(headers));
                        headers.set("Prefer", "count=exact");
                        headers.set("Range", "0-0");
                    })
                    .retrieve()
                    .toBodilessEntity();

            String contentRange = response.getHeaders().getFirst(HttpHeaders.CONTENT_RANGE);
            return parseCountFromContentRange(contentRange);
        } catch (RestClientException ex) {
            throw new DatabaseUnavailableException("Unable to query opportunity counts from Supabase.", ex);
        }
    }

    private long parseCountFromContentRange(String contentRange) {
        if (!StringUtils.hasText(contentRange) || !contentRange.contains("/")) {
            return 0L;
        }
        String totalPart = contentRange.substring(contentRange.lastIndexOf('/') + 1).trim();
        if ("*".equals(totalPart)) {
            return 0L;
        }
        try {
            return Long.parseLong(totalPart);
        } catch (NumberFormatException ex) {
            throw new DatabaseUnavailableException("Received invalid count format from database response.", ex);
        }
    }

    private void ensureConfigured() {
        if (!StringUtils.hasText(appProperties.getSupabase().getUrl())
                || !StringUtils.hasText(appProperties.getSupabase().getPublishableKey())) {
            throw new DatabaseUnavailableException(
                    "Database connection is not configured. Set SPRING_DATASOURCE_URL or SUPABASE_URL and SUPABASE_PUBLISHABLE_KEY."
            );
        }
    }
}
