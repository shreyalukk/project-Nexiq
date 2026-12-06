package com.nexiq.service;

import com.nexiq.dto.ApplicationDto;
import com.nexiq.dto.ApplicationUpsertRequest;
import com.nexiq.dto.OpportunityDto;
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
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import java.util.Optional;
import java.util.UUID;

@Service
public class ApplicationService {

    private static final String SELECT_JOINED =
            "select=id,opportunity_id,status,applied_at,notes,created_at,updated_at,opportunities(*,domains(id,name,slug))";

    private final RestClient restClient;
    private final SupabaseRestSupport restSupport;

    public ApplicationService(RestClient.Builder restClientBuilder, SupabaseRestSupport restSupport) {
        this.restClient = restClientBuilder.build();
        this.restSupport = restSupport;
    }

    public List<ApplicationDto> listApplications(AuthenticatedUser user) {
        String baseUrl = restSupport.baseUrl();
        try {
            List<Map<String, Object>> rows = Optional.ofNullable(restClient.get()
                            .uri(SupabaseRestSupport.nn(baseUrl + "/rest/v1/applications?user_id=eq." + user.id()
                                    + "&" + SELECT_JOINED + "&order=updated_at.desc"))
                            .headers(headers -> restSupport.applyUserHeaders(SupabaseRestSupport.nn(headers), user.accessToken()))
                            .retrieve()
                            .body(new ParameterizedTypeReference<List<Map<String, Object>>>() {}))
                    .orElseGet(List::of);

            return rows.stream()
                    .map(this::mapRow)
                    .toList();
        } catch (HttpClientErrorException.Unauthorized ex) {
            throw new UnauthorizedException("Session expired while loading applications.", ex);
        } catch (RestClientException ex) {
            throw new DatabaseUnavailableException("Unable to load applications.", ex);
        }
    }

    public ApplicationDto upsertApplication(
            AuthenticatedUser user,
            String opportunityId,
            ApplicationUpsertRequest request
    ) {
        validateUuid(opportunityId);
        String baseUrl = restSupport.baseUrl();
        String status = request.status().trim().toLowerCase(Locale.ROOT);
        String now = Instant.now().toString();

        Map<String, Object> body = new LinkedHashMap<>();
        body.put("user_id", user.id());
        body.put("opportunity_id", opportunityId);
        body.put("status", status);
        if (request.notes() != null) {
            body.put("notes", StringUtils.hasText(request.notes()) ? request.notes().trim() : null);
        }
        if ("applied".equals(status) || "assessment".equals(status) || "interview".equals(status) || "offer".equals(status)) {
            body.put("applied_at", now);
        }
        body.put("updated_at", now);

        try {
            List<Map<String, Object>> rows = Optional.ofNullable(restClient.post()
                            .uri(SupabaseRestSupport.nn(baseUrl + "/rest/v1/applications?on_conflict=user_id,opportunity_id&" + SELECT_JOINED))
                            .headers(headers -> {
                                restSupport.applyUserHeaders(SupabaseRestSupport.nn(headers), user.accessToken());
                                headers.setContentType(SupabaseRestSupport.nn(MediaType.APPLICATION_JSON));
                                headers.set("Prefer", "resolution=merge-duplicates,return=representation");
                            })
                            .body(SupabaseRestSupport.nn(body))
                            .retrieve()
                            .body(new ParameterizedTypeReference<List<Map<String, Object>>>() {}))
                    .orElseGet(List::of);

            if (rows.isEmpty()) {
                return new ApplicationDto(null, opportunityId, status, now, request.notes(), now, now, null);
            }
            return mapRow(rows.get(0));
        } catch (HttpClientErrorException.Unauthorized ex) {
            throw new UnauthorizedException("Session expired while updating application.", ex);
        } catch (RestClientException ex) {
            throw new DatabaseUnavailableException("Unable to save application status.", ex);
        }
    }

    public void deleteApplication(AuthenticatedUser user, String opportunityId) {
        validateUuid(opportunityId);
        String baseUrl = restSupport.baseUrl();
        try {
            restClient.delete()
                    .uri(SupabaseRestSupport.nn(baseUrl + "/rest/v1/applications?user_id=eq." + user.id()
                            + "&opportunity_id=eq." + opportunityId))
                    .headers(headers -> restSupport.applyUserHeaders(SupabaseRestSupport.nn(headers), user.accessToken()))
                    .retrieve()
                    .toBodilessEntity();
        } catch (HttpClientErrorException.Unauthorized ex) {
            throw new UnauthorizedException("Session expired while removing application.", ex);
        } catch (RestClientException ex) {
            throw new DatabaseUnavailableException("Unable to delete application.", ex);
        }
    }

    private ApplicationDto mapRow(Map<String, Object> row) {
        OpportunityDto opp = null;
        if (row.get("opportunities") instanceof Map<?, ?>) {
            opp = restSupport.mapOpportunity(SupabaseRestSupport.asObjectMap(row.get("opportunities")));
        }
        return new ApplicationDto(
                SupabaseRestSupport.asString(row.get("id")),
                SupabaseRestSupport.asString(row.get("opportunity_id")),
                SupabaseRestSupport.asString(row.get("status")),
                SupabaseRestSupport.asNullableString(row.get("applied_at")),
                SupabaseRestSupport.asNullableString(row.get("notes")),
                SupabaseRestSupport.asNullableString(row.get("created_at")),
                SupabaseRestSupport.asNullableString(row.get("updated_at")),
                opp
        );
    }

    private static void validateUuid(String id) {
        try {
            UUID.fromString(id);
        } catch (IllegalArgumentException ex) {
            throw new IllegalArgumentException("Invalid opportunity ID.");
        }
    }
}
