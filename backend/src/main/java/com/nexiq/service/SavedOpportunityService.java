package com.nexiq.service;

import com.nexiq.dto.OpportunityDto;
import com.nexiq.dto.SavedOpportunityDto;
import com.nexiq.exception.DatabaseUnavailableException;
import com.nexiq.exception.UnauthorizedException;
import com.nexiq.security.AuthenticatedUser;
import org.springframework.core.ParameterizedTypeReference;
import org.springframework.http.MediaType;
import org.springframework.stereotype.Service;
import org.springframework.web.client.HttpClientErrorException;
import org.springframework.web.client.RestClient;
import org.springframework.web.client.RestClientException;

import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.Optional;
import java.util.UUID;

@Service
public class SavedOpportunityService {

    private static final String SELECT_JOINED =
            "select=id,opportunity_id,created_at,opportunities(*,domains(id,name,slug))";

    private final RestClient restClient;
    private final SupabaseRestSupport restSupport;

    public SavedOpportunityService(RestClient.Builder restClientBuilder, SupabaseRestSupport restSupport) {
        this.restClient = restClientBuilder.build();
        this.restSupport = restSupport;
    }

    public List<SavedOpportunityDto> listSaved(AuthenticatedUser user) {
        String baseUrl = restSupport.baseUrl();
        try {
            List<Map<String, Object>> rows = Optional.ofNullable(restClient.get()
                            .uri(SupabaseRestSupport.nn(baseUrl + "/rest/v1/saved_opportunities?user_id=eq." + user.id()
                                    + "&" + SELECT_JOINED + "&order=created_at.desc"))
                            .headers(headers -> restSupport.applyUserHeaders(SupabaseRestSupport.nn(headers), user.accessToken()))
                            .retrieve()
                            .body(new ParameterizedTypeReference<List<Map<String, Object>>>() {}))
                    .orElseGet(List::of);

            return rows.stream()
                    .map(this::mapRow)
                    .toList();
        } catch (HttpClientErrorException.Unauthorized ex) {
            throw new UnauthorizedException("Session expired while loading saved opportunities.", ex);
        } catch (RestClientException ex) {
            throw new DatabaseUnavailableException("Unable to load saved opportunities.", ex);
        }
    }

    public SavedOpportunityDto save(AuthenticatedUser user, String opportunityId) {
        validateUuid(opportunityId);
        String baseUrl = restSupport.baseUrl();
        Map<String, Object> body = new LinkedHashMap<>();
        body.put("user_id", user.id());
        body.put("opportunity_id", opportunityId);

        try {
            List<Map<String, Object>> rows = Optional.ofNullable(restClient.post()
                            .uri(SupabaseRestSupport.nn(baseUrl + "/rest/v1/saved_opportunities?on_conflict=user_id,opportunity_id&" + SELECT_JOINED))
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
                return new SavedOpportunityDto(null, opportunityId, null, null);
            }
            return mapRow(rows.get(0));
        } catch (HttpClientErrorException.Unauthorized ex) {
            throw new UnauthorizedException("Session expired while saving opportunity.", ex);
        } catch (RestClientException ex) {
            throw new DatabaseUnavailableException("Unable to save opportunity.", ex);
        }
    }

    public void remove(AuthenticatedUser user, String opportunityId) {
        validateUuid(opportunityId);
        String baseUrl = restSupport.baseUrl();
        try {
            restClient.delete()
                    .uri(SupabaseRestSupport.nn(baseUrl + "/rest/v1/saved_opportunities?user_id=eq." + user.id()
                            + "&opportunity_id=eq." + opportunityId))
                    .headers(headers -> restSupport.applyUserHeaders(SupabaseRestSupport.nn(headers), user.accessToken()))
                    .retrieve()
                    .toBodilessEntity();
        } catch (HttpClientErrorException.Unauthorized ex) {
            throw new UnauthorizedException("Session expired while removing saved opportunity.", ex);
        } catch (RestClientException ex) {
            throw new DatabaseUnavailableException("Unable to remove saved opportunity.", ex);
        }
    }

    private SavedOpportunityDto mapRow(Map<String, Object> row) {
        OpportunityDto opp = null;
        if (row.get("opportunities") instanceof Map<?, ?>) {
            opp = restSupport.mapOpportunity(SupabaseRestSupport.asObjectMap(row.get("opportunities")));
        }
        return new SavedOpportunityDto(
                SupabaseRestSupport.asString(row.get("id")),
                SupabaseRestSupport.asString(row.get("opportunity_id")),
                SupabaseRestSupport.asNullableString(row.get("created_at")),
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
