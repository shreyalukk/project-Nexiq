package com.nexiq.service;

import com.fasterxml.jackson.core.JsonProcessingException;
import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.nexiq.config.AppProperties;
import com.nexiq.dto.DomainSummaryDto;
import com.nexiq.dto.PlatformStatsResponse;
import com.nexiq.exception.DatabaseUnavailableException;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.boot.autoconfigure.condition.ConditionalOnMissingBean;
import org.springframework.core.ParameterizedTypeReference;
import org.springframework.http.HttpHeaders;
import org.springframework.http.ResponseEntity;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Service;
import org.springframework.util.StringUtils;
import org.springframework.web.client.RestClient;
import org.springframework.web.client.RestClientException;
import org.springframework.web.client.RestClientResponseException;

import java.time.Instant;
import java.util.Collections;
import java.util.IdentityHashMap;
import java.util.List;
import java.util.Optional;
import java.util.Set;
import java.util.regex.Pattern;

@Service
@ConditionalOnMissingBean(JdbcTemplate.class)
public class SupabaseRestPublicCatalogClient implements PublicCatalogClient {

    private static final Logger log = LoggerFactory.getLogger(SupabaseRestPublicCatalogClient.class);
    private static final int MAX_DIAGNOSTIC_LENGTH = 200;
    private static final Pattern URL_PATTERN = Pattern.compile("(?i)https?://\\S+");
    private static final Pattern SENSITIVE_ASSIGNMENT_PATTERN = Pattern.compile(
            "(?i)(\\b(?:api[_ -]?key|key|authorization|(?:(?:access|refresh|id)[_ -]?)?token|password|secret|service[_ -]?role|private[_ -]?key)\\b\\s*[:=]\\s*)(?:\"[^\"]*\"|'[^']*'|[^,;]+)"
    );
    private static final Pattern BEARER_TOKEN_PATTERN = Pattern.compile("(?i)\\bBearer\\s+\\S+");
    private static final Pattern SUPABASE_KEY_PATTERN = Pattern.compile(
            "\\bsb_(?:publishable|secret)_[A-Za-z0-9_-]+\\b"
    );
    private static final Pattern JWT_PATTERN = Pattern.compile(
            "\\beyJ[A-Za-z0-9_-]+\\.[A-Za-z0-9_-]+\\.[A-Za-z0-9_-]+\\b"
    );
    private static final Pattern LONG_OPAQUE_VALUE_PATTERN = Pattern.compile("\\b[A-Za-z0-9_-]{32,}\\b");
    private static final Pattern CONTROL_CHARACTER_PATTERN = Pattern.compile("[\\p{Cntrl}]");

    private final RestClient restClient;
    private final AppProperties appProperties;
    private final SupabaseRestSupport restSupport;
    private final ObjectMapper objectMapper;

    public SupabaseRestPublicCatalogClient(
            RestClient.Builder restClientBuilder,
            AppProperties appProperties,
            SupabaseRestSupport restSupport,
            ObjectMapper objectMapper
    ) {
        this.restClient = restClientBuilder.build();
        this.appProperties = appProperties;
        this.restSupport = restSupport;
        this.objectMapper = objectMapper;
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
            logSupabaseFailureSafely("/rest/v1/domains", ex);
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
        int queryStart = pathAndQuery.indexOf('?');
        String endpoint = queryStart < 0 ? pathAndQuery : pathAndQuery.substring(0, queryStart);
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
            logSupabaseFailureSafely(endpoint, ex);
            throw new DatabaseUnavailableException("Unable to query opportunity counts from Supabase.", ex);
        }
    }

    private void logSupabaseFailureSafely(String endpoint, RestClientException exception) {
        try {
            logSupabaseFailure(endpoint, exception);
        } catch (RuntimeException diagnosticException) {
            if (diagnosticException != exception) {
                exception.addSuppressed(diagnosticException);
            }
        }
    }

    private void logSupabaseFailure(String endpoint, RestClientException exception) {
        Throwable rootCause = rootCause(exception);
        RestClientResponseException responseException = findResponseException(exception);
        String upstreamStatus = responseException == null
                ? "unavailable"
                : String.valueOf(responseException.getStatusCode().value());
        String diagnostic = responseException == null
                ? sanitizeMessage(rootCause.getMessage())
                : extractResponseMessage(responseException);

        log.error(
                "Supabase REST request failed: endpoint={}, exceptionClass={}, rootCauseClass={}, upstreamStatus={}, diagnostic={}",
                endpoint,
                exception.getClass().getName(),
                rootCause.getClass().getName(),
                upstreamStatus,
                diagnostic == null ? "unavailable" : diagnostic
        );
    }

    private String extractResponseMessage(RestClientResponseException exception) {
        String responseBody = exception.getResponseBodyAsString();
        if (!StringUtils.hasText(responseBody)) {
            return null;
        }

        try {
            JsonNode body = objectMapper.readTree(responseBody);
            String code = extractSafeErrorField(body, "code");
            String message = extractSafeErrorField(body, "message");
            if (code == null) {
                return message;
            }
            return message == null ? "code=" + code : "code=" + code + "; message=" + message;
        } catch (JsonProcessingException ex) {
            return "Unable to parse upstream error response";
        }
    }

    private String extractSafeErrorField(JsonNode body, String field) {
        JsonNode value = body.get(field);
        return value != null && value.isTextual() ? sanitizeMessage(value.asText()) : null;
    }

    private static Throwable rootCause(Throwable exception) {
        Set<Throwable> visited = Collections.newSetFromMap(new IdentityHashMap<>());
        Throwable root = exception;
        visited.add(root);
        while (root.getCause() != null && visited.add(root.getCause())) {
            root = root.getCause();
        }
        return root;
    }

    private static RestClientResponseException findResponseException(Throwable exception) {
        Set<Throwable> visited = Collections.newSetFromMap(new IdentityHashMap<>());
        Throwable current = exception;
        while (current != null && visited.add(current)) {
            if (current instanceof RestClientResponseException responseException) {
                return responseException;
            }
            current = current.getCause();
        }
        return null;
    }

    private static String sanitizeMessage(String message) {
        if (!StringUtils.hasText(message)) {
            return null;
        }

        String sanitized = URL_PATTERN.matcher(message).replaceAll("[URL]");
        sanitized = SENSITIVE_ASSIGNMENT_PATTERN.matcher(sanitized).replaceAll("$1[REDACTED]");
        sanitized = BEARER_TOKEN_PATTERN.matcher(sanitized).replaceAll("Bearer [REDACTED]");
        sanitized = SUPABASE_KEY_PATTERN.matcher(sanitized).replaceAll("[REDACTED]");
        sanitized = JWT_PATTERN.matcher(sanitized).replaceAll("[REDACTED]");
        sanitized = LONG_OPAQUE_VALUE_PATTERN.matcher(sanitized).replaceAll("[REDACTED]");
        sanitized = CONTROL_CHARACTER_PATTERN.matcher(sanitized).replaceAll(" ").trim();
        return sanitized.length() > MAX_DIAGNOSTIC_LENGTH
                ? sanitized.substring(0, MAX_DIAGNOSTIC_LENGTH)
                : sanitized;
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
