package com.nexiq.service;

import com.nexiq.dto.DomainSummaryDto;
import com.nexiq.dto.OnboardingRequest;
import com.nexiq.exception.DatabaseUnavailableException;
import com.nexiq.exception.UnauthorizedException;
import com.nexiq.security.AuthenticatedUser;
import org.springframework.core.ParameterizedTypeReference;
import org.springframework.http.MediaType;
import org.springframework.stereotype.Service;
import org.springframework.util.StringUtils;
import org.springframework.web.client.HttpClientErrorException;
import org.springframework.web.client.RestClient;
import org.springframework.web.client.RestClientException;

import java.time.Instant;
import java.util.ArrayList;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.Optional;

@Service
public class SupabaseRestProfileClient implements UserProfileClient {

    private final RestClient restClient;
    private final SupabaseRestSupport restSupport;

    public SupabaseRestProfileClient(RestClient.Builder restClientBuilder, SupabaseRestSupport restSupport) {
        this.restClient = restClientBuilder.build();
        this.restSupport = restSupport;
    }

    @Override
    public Map<String, Object> findProfileRow(AuthenticatedUser user) {
        String baseUrl = restSupport.baseUrl();
        try {
            List<Map<String, Object>> rows = Optional.ofNullable(restClient.get()
                            .uri(SupabaseRestSupport.nn(baseUrl + "/rest/v1/profiles?id=eq." + user.id()
                                    + "&select=id,full_name,email,phone,location,bio,profile_photo_path,country,college,degree,branch,current_year_of_study,graduation_year,skills,preferred_work_mode,preferred_opportunity_type,onboarding_completed,is_admin,role"))
                            .headers(headers -> restSupport.applyUserHeaders(
                                    SupabaseRestSupport.nn(headers),
                                    user.accessToken()
                            ))
                            .retrieve()
                            .body(new ParameterizedTypeReference<List<Map<String, Object>>>() {}))
                    .orElseGet(List::of);

            if (rows.isEmpty()) {
                return Map.of();
            }
            return rows.get(0);
        } catch (HttpClientErrorException.Unauthorized ex) {
            throw new UnauthorizedException("Session expired while loading profile.", ex);
        } catch (RestClientException ex) {
            throw new DatabaseUnavailableException("Unable to load user profile from Supabase.", ex);
        }
    }

    @Override
    public List<DomainSummaryDto> findUserDomains(AuthenticatedUser user) {
        String baseUrl = restSupport.baseUrl();
        try {
            List<Map<String, Object>> rows = Optional.ofNullable(restClient.get()
                            .uri(SupabaseRestSupport.nn(baseUrl + "/rest/v1/user_domains?user_id=eq." + user.id()
                                    + "&select=domain_id,domains(id,name,slug)"))
                            .headers(headers -> restSupport.applyUserHeaders(
                                    SupabaseRestSupport.nn(headers),
                                    user.accessToken()
                            ))
                            .retrieve()
                            .body(new ParameterizedTypeReference<List<Map<String, Object>>>() {}))
                    .orElseGet(List::of);

            List<DomainSummaryDto> domains = new ArrayList<>();
            for (Map<String, Object> row : rows) {
                Object domainObj = row.get("domains");
                if (domainObj instanceof Map<?, ?> domainMap) {
                    String id = SupabaseRestSupport.asString(domainMap.get("id"));
                    String name = SupabaseRestSupport.asString(domainMap.get("name"));
                    String slug = SupabaseRestSupport.asString(domainMap.get("slug"));
                    if (StringUtils.hasText(id)) {
                        domains.add(new DomainSummaryDto(id, name, slug));
                    }
                }
            }
            return domains;
        } catch (HttpClientErrorException.Unauthorized ex) {
            throw new UnauthorizedException("Session expired while loading selected domains.", ex);
        } catch (RestClientException ex) {
            throw new DatabaseUnavailableException("Unable to load user domains from Supabase.", ex);
        }
    }

    @Override
    public Map<String, Object> upsertProfile(AuthenticatedUser user, OnboardingRequest request) {
        String baseUrl = restSupport.baseUrl();
        Map<String, Object> payload = new LinkedHashMap<>();
        payload.put("id", user.id());
        payload.put("email", user.email());
        payload.put("full_name", request.fullName().trim());
        payload.put("college", request.college().trim());
        payload.put("degree", request.degree().trim());
        payload.put("branch", trimToNull(request.branch()));
        payload.put("current_year_of_study", request.currentYearOfStudy());
        payload.put("graduation_year", request.graduationYear());
        payload.put("location", request.location().trim());
        payload.put("country", trimToNull(request.country()));
        payload.put("bio", trimToNull(request.bio()));
        payload.put("phone", trimToNull(request.phone()));
        if (request.profilePhotoPath() != null) {
            payload.put("profile_photo_path", trimToNull(request.profilePhotoPath()));
        }
        payload.put("skills", request.skills());
        payload.put("preferred_work_mode", request.preferredWorkMode());
        payload.put("preferred_opportunity_type", request.preferredOpportunityType());
        payload.put("onboarding_completed", true);
        payload.put("updated_at", Instant.now().toString());

        try {
            List<Map<String, Object>> rows = Optional.ofNullable(restClient.post()
                            .uri(SupabaseRestSupport.nn(baseUrl + "/rest/v1/profiles?on_conflict=id"))
                            .headers(headers -> {
                                restSupport.applyUserHeaders(SupabaseRestSupport.nn(headers), user.accessToken());
                                headers.setContentType(SupabaseRestSupport.nn(MediaType.APPLICATION_JSON));
                                headers.set("Prefer", "resolution=merge-duplicates,return=representation");
                            })
                            .body(SupabaseRestSupport.nn(payload))
                            .retrieve()
                            .body(new ParameterizedTypeReference<List<Map<String, Object>>>() {}))
                    .orElseGet(List::of);

            if (rows.isEmpty()) {
                return payload;
            }
            return rows.get(0);
        } catch (HttpClientErrorException.Unauthorized ex) {
            throw new UnauthorizedException("Session expired while saving profile.", ex);
        } catch (RestClientException ex) {
            throw new DatabaseUnavailableException("Unable to save user profile to Supabase.", ex);
        }
    }

    @Override
    public List<DomainSummaryDto> replaceUserDomains(AuthenticatedUser user, List<String> domainIds) {
        String baseUrl = restSupport.baseUrl();
        try {
            restClient.delete()
                    .uri(SupabaseRestSupport.nn(baseUrl + "/rest/v1/user_domains?user_id=eq." + user.id()))
                    .headers(headers -> restSupport.applyUserHeaders(
                            SupabaseRestSupport.nn(headers),
                            user.accessToken()
                    ))
                    .retrieve()
                    .toBodilessEntity();

            List<Map<String, Object>> rowsToInsert = domainIds.stream()
                    .distinct()
                    .map(domainId -> {
                        Map<String, Object> row = new LinkedHashMap<>();
                        row.put("user_id", user.id());
                        row.put("domain_id", domainId);
                        return row;
                    })
                    .toList();

            if (!rowsToInsert.isEmpty()) {
                restClient.post()
                        .uri(SupabaseRestSupport.nn(baseUrl + "/rest/v1/user_domains"))
                        .headers(headers -> {
                            restSupport.applyUserHeaders(SupabaseRestSupport.nn(headers), user.accessToken());
                            headers.setContentType(SupabaseRestSupport.nn(MediaType.APPLICATION_JSON));
                            headers.set("Prefer", "return=minimal");
                        })
                        .body(SupabaseRestSupport.nn(rowsToInsert))
                        .retrieve()
                        .toBodilessEntity();
            }

            return findUserDomains(user);
        } catch (HttpClientErrorException.Unauthorized ex) {
            throw new UnauthorizedException("Session expired while updating domains.", ex);
        } catch (RestClientException ex) {
            throw new DatabaseUnavailableException("Unable to save interested domains to Supabase.", ex);
        }
    }

    private static String trimToNull(String value) {
        return StringUtils.hasText(value) ? value.trim() : null;
    }
}
