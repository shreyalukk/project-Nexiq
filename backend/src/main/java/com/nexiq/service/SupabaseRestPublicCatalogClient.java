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

    public SupabaseRestPublicCatalogClient(RestClient.Builder restClientBuilder, AppProperties appProperties) {
        this.restClient = restClientBuilder.build();
        this.appProperties = appProperties;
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
        String baseUrl = normalizeBaseUrl(appProperties.getSupabase().getUrl());
        try {
            return Optional.ofNullable(restClient.get()
                            .uri(baseUrl + "/rest/v1/domains?select=id,name,slug&order=name.asc")
                            .headers(this::applySupabaseHeaders)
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
        String baseUrl = normalizeBaseUrl(appProperties.getSupabase().getUrl());
        try {
            ResponseEntity<Void> response = restClient.get()
                    .uri(baseUrl + pathAndQuery)
                    .headers(headers -> {
                        applySupabaseHeaders(headers);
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

    private void applySupabaseHeaders(HttpHeaders headers) {
        String key = appProperties.getSupabase().getPublishableKey();
        headers.set("apikey", key);
        // Only send Authorization Bearer when the configured key is a JWT (e.g. legacy anon key).
        if (key != null && key.contains(".")) {
            headers.setBearerAuth(key);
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

    private String normalizeBaseUrl(String url) {
        String trimmed = url.trim();
        return trimmed.endsWith("/") ? trimmed.substring(0, trimmed.length() - 1) : trimmed;
    }
}
