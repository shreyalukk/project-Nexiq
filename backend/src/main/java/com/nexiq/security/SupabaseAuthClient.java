package com.nexiq.security;

import com.nexiq.config.AppProperties;
import com.nexiq.exception.DatabaseUnavailableException;
import com.nexiq.exception.UnauthorizedException;
import com.nexiq.service.SupabaseRestSupport;
import org.springframework.core.ParameterizedTypeReference;
import org.springframework.http.MediaType;
import org.springframework.lang.NonNull;
import org.springframework.stereotype.Service;
import org.springframework.util.StringUtils;
import org.springframework.web.client.HttpClientErrorException;
import org.springframework.web.client.RestClient;
import org.springframework.web.client.RestClientException;

import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.security.NoSuchAlgorithmException;
import java.time.Instant;
import java.util.HexFormat;
import java.util.Map;
import java.util.Optional;
import java.util.concurrent.ConcurrentHashMap;

@Service
public class SupabaseAuthClient {

    private static final long CACHE_TTL_SECONDS = 30L;

    private final RestClient restClient;
    private final AppProperties appProperties;
    private final ConcurrentHashMap<String, CachedUser> tokenCache = new ConcurrentHashMap<>();

    public SupabaseAuthClient(RestClient.Builder restClientBuilder, AppProperties appProperties) {
        this.restClient = restClientBuilder.build();
        this.appProperties = appProperties;
    }

    public AuthenticatedUser verifyAccessToken(@NonNull String accessToken) {
        if (!StringUtils.hasText(accessToken)) {
            throw new UnauthorizedException("Missing authentication token.");
        }
        ensureConfigured();

        String cacheKey = sha256(accessToken);
        CachedUser cached = tokenCache.get(cacheKey);
        if (cached != null && cached.expiresAt().isAfter(Instant.now())) {
            return new AuthenticatedUser(
                    cached.id(),
                    cached.email(),
                    accessToken,
                    cached.userMetadata()
            );
        }

        String baseUrl = normalizeBaseUrl(appProperties.getSupabase().getUrl());
        try {
            Map<String, Object> body = Optional.ofNullable(restClient.get()
                            .uri(SupabaseRestSupport.nn(baseUrl + "/auth/v1/user"))
                            .headers(headers -> {
                                String publishableKey = appProperties.getSupabase().getPublishableKey();
                                headers.set("apikey", publishableKey == null ? "" : publishableKey);
                                headers.setBearerAuth(accessToken);
                            })
                            .retrieve()
                            .body(new ParameterizedTypeReference<Map<String, Object>>() {}))
                    .orElseGet(Map::of);

            if (!StringUtils.hasText(asString(body.get("id")))) {
                throw new UnauthorizedException("Invalid authentication session.");
            }

            String id = asString(body.get("id"));
            String email = asString(body.get("email"));
            Map<String, Object> metadata = SupabaseRestSupport.asObjectMap(body.get("user_metadata"));

            tokenCache.put(cacheKey, new CachedUser(id, email, metadata, Instant.now().plusSeconds(CACHE_TTL_SECONDS)));
            return new AuthenticatedUser(id, email, accessToken, metadata);
        } catch (HttpClientErrorException ex) {
            tokenCache.remove(cacheKey);
            throw new UnauthorizedException("Authentication token is invalid or expired.", ex);
        } catch (RestClientException ex) {
            throw new DatabaseUnavailableException("Unable to verify session with Supabase Auth.", ex);
        }
    }

    public Map<String, Object> updateUserMetadata(
            @NonNull String accessToken,
            @NonNull Map<String, Object> metadata
    ) {
        if (!StringUtils.hasText(accessToken)) {
            throw new UnauthorizedException("Missing authentication token.");
        }
        ensureConfigured();
        String baseUrl = normalizeBaseUrl(appProperties.getSupabase().getUrl());
        Map<String, Object> requestBody = Map.of("data", metadata);
        try {
            Optional<Map<String, Object>> updated = Optional.ofNullable(restClient.put()
                            .uri(SupabaseRestSupport.nn(baseUrl + "/auth/v1/user"))
                            .headers(headers -> {
                                String publishableKey = appProperties.getSupabase().getPublishableKey();
                                headers.set("apikey", publishableKey == null ? "" : publishableKey);
                                headers.setBearerAuth(accessToken);
                                headers.setContentType(MediaType.APPLICATION_JSON);
                            })
                            .body(SupabaseRestSupport.nn(requestBody))
                            .retrieve()
                            .body(new ParameterizedTypeReference<Map<String, Object>>() {}));

            tokenCache.remove(sha256(accessToken));
            return updated.map(body -> SupabaseRestSupport.asObjectMap(body.get("user_metadata"))).orElse(metadata);
        } catch (HttpClientErrorException ex) {
            throw new UnauthorizedException("Session is no longer valid to update preferences.", ex);
        } catch (RestClientException ex) {
            throw new DatabaseUnavailableException("Unable to update user preferences in Supabase Auth.", ex);
        }
    }

    private void ensureConfigured() {
        if (!StringUtils.hasText(appProperties.getSupabase().getUrl())
                || !StringUtils.hasText(appProperties.getSupabase().getPublishableKey())) {
            throw new DatabaseUnavailableException("Supabase Auth configuration is missing.");
        }
    }

    private String normalizeBaseUrl(String url) {
        String trimmed = url.trim();
        return trimmed.endsWith("/") ? trimmed.substring(0, trimmed.length() - 1) : trimmed;
    }

    private static String asString(Object value) {
        return value == null ? "" : String.valueOf(value);
    }

    private static String sha256(String value) {
        try {
            MessageDigest digest = MessageDigest.getInstance("SHA-256");
            byte[] hash = digest.digest(value.getBytes(StandardCharsets.UTF_8));
            return HexFormat.of().formatHex(hash);
        } catch (NoSuchAlgorithmException ex) {
            throw new IllegalStateException("SHA-256 unavailable", ex);
        }
    }

    private record CachedUser(
            String id,
            String email,
            Map<String, Object> userMetadata,
            Instant expiresAt
    ) {
    }
}
