package com.nexiq.service;

import com.nexiq.dto.ResumeDto;
import com.nexiq.dto.ResumeUpsertRequest;
import com.nexiq.exception.DatabaseUnavailableException;
import com.nexiq.exception.ResourceNotFoundException;
import com.nexiq.exception.UnauthorizedException;
import com.nexiq.security.AuthenticatedUser;
import org.springframework.core.ParameterizedTypeReference;
import org.springframework.http.MediaType;
import org.springframework.stereotype.Service;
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
public class ResumeService {

    private final RestClient restClient;
    private final SupabaseRestSupport restSupport;

    public ResumeService(RestClient.Builder restClientBuilder, SupabaseRestSupport restSupport) {
        this.restClient = restClientBuilder.build();
        this.restSupport = restSupport;
    }

    public List<ResumeDto> listResumes(AuthenticatedUser user) {
        String baseUrl = restSupport.baseUrl();
        try {
            List<Map<String, Object>> rows = Optional.ofNullable(restClient.get()
                            .uri(SupabaseRestSupport.nn(baseUrl + "/rest/v1/resumes?user_id=eq." + user.id()
                                    + "&select=id,resume_title,template_name,resume_data,created_at,updated_at&order=updated_at.desc"))
                            .headers(headers -> restSupport.applyUserHeaders(SupabaseRestSupport.nn(headers), user.accessToken()))
                            .retrieve()
                            .body(new ParameterizedTypeReference<List<Map<String, Object>>>() {}))
                    .orElseGet(List::of);

            return rows.stream()
                    .map(this::mapRow)
                    .toList();
        } catch (HttpClientErrorException.Unauthorized ex) {
            throw new UnauthorizedException("Session expired while loading resumes.", ex);
        } catch (RestClientException ex) {
            throw new DatabaseUnavailableException("Unable to load resumes from Supabase.", ex);
        }
    }

    public ResumeDto createResume(AuthenticatedUser user, ResumeUpsertRequest request) {
        String baseUrl = restSupport.baseUrl();
        String now = Instant.now().toString();
        Map<String, Object> body = new LinkedHashMap<>();
        body.put("user_id", user.id());
        body.put("resume_title", request.resumeTitle().trim());
        body.put("template_name", request.templateName().trim().toLowerCase(Locale.ROOT));
        body.put("resume_data", request.resumeData());
        body.put("updated_at", now);

        try {
            List<Map<String, Object>> rows = Optional.ofNullable(restClient.post()
                            .uri(SupabaseRestSupport.nn(baseUrl + "/rest/v1/resumes?select=id,resume_title,template_name,resume_data,created_at,updated_at"))
                            .headers(headers -> {
                                restSupport.applyUserHeaders(SupabaseRestSupport.nn(headers), user.accessToken());
                                headers.setContentType(SupabaseRestSupport.nn(MediaType.APPLICATION_JSON));
                                headers.set("Prefer", "return=representation");
                            })
                            .body(SupabaseRestSupport.nn(body))
                            .retrieve()
                            .body(new ParameterizedTypeReference<List<Map<String, Object>>>() {}))
                    .orElseGet(List::of);

            if (rows.isEmpty()) {
                return new ResumeDto(null, request.resumeTitle(), request.templateName(), request.resumeData(), now, now);
            }
            return mapRow(rows.get(0));
        } catch (HttpClientErrorException.Unauthorized ex) {
            throw new UnauthorizedException("Session expired while creating resume.", ex);
        } catch (RestClientException ex) {
            throw new DatabaseUnavailableException("Unable to save resume.", ex);
        }
    }

    public ResumeDto updateResume(AuthenticatedUser user, String id, ResumeUpsertRequest request) {
        validateUuid(id);
        String baseUrl = restSupport.baseUrl();
        String now = Instant.now().toString();
        Map<String, Object> body = new LinkedHashMap<>();
        body.put("resume_title", request.resumeTitle().trim());
        body.put("template_name", request.templateName().trim().toLowerCase(Locale.ROOT));
        body.put("resume_data", request.resumeData());
        body.put("updated_at", now);

        try {
            List<Map<String, Object>> rows = Optional.ofNullable(restClient.patch()
                            .uri(SupabaseRestSupport.nn(baseUrl + "/rest/v1/resumes?id=eq." + id + "&user_id=eq." + user.id()
                                    + "&select=id,resume_title,template_name,resume_data,created_at,updated_at"))
                            .headers(headers -> {
                                restSupport.applyUserHeaders(SupabaseRestSupport.nn(headers), user.accessToken());
                                headers.setContentType(SupabaseRestSupport.nn(MediaType.APPLICATION_JSON));
                                headers.set("Prefer", "return=representation");
                            })
                            .body(SupabaseRestSupport.nn(body))
                            .retrieve()
                            .body(new ParameterizedTypeReference<List<Map<String, Object>>>() {}))
                    .orElseGet(List::of);

            if (rows.isEmpty()) {
                throw new ResourceNotFoundException("Resume not found.");
            }
            return mapRow(rows.get(0));
        } catch (ResourceNotFoundException ex) {
            throw ex;
        } catch (HttpClientErrorException.Unauthorized ex) {
            throw new UnauthorizedException("Session expired while updating resume.", ex);
        } catch (RestClientException ex) {
            throw new DatabaseUnavailableException("Unable to update resume.", ex);
        }
    }

    public void deleteResume(AuthenticatedUser user, String id) {
        validateUuid(id);
        String baseUrl = restSupport.baseUrl();
        try {
            restClient.delete()
                    .uri(SupabaseRestSupport.nn(baseUrl + "/rest/v1/resumes?id=eq." + id + "&user_id=eq." + user.id()))
                    .headers(headers -> restSupport.applyUserHeaders(SupabaseRestSupport.nn(headers), user.accessToken()))
                    .retrieve()
                    .toBodilessEntity();
        } catch (HttpClientErrorException.Unauthorized ex) {
            throw new UnauthorizedException("Session expired while deleting resume.", ex);
        } catch (RestClientException ex) {
            throw new DatabaseUnavailableException("Unable to delete resume.", ex);
        }
    }

    private ResumeDto mapRow(Map<String, Object> row) {
        Map<String, Object> data = row.get("resume_data") instanceof Map<?, ?>
                ? SupabaseRestSupport.asObjectMap(row.get("resume_data"))
                : Map.of();
        return new ResumeDto(
                SupabaseRestSupport.asString(row.get("id")),
                SupabaseRestSupport.asString(row.get("resume_title")),
                SupabaseRestSupport.asString(row.get("template_name")),
                data,
                SupabaseRestSupport.asNullableString(row.get("created_at")),
                SupabaseRestSupport.asNullableString(row.get("updated_at"))
        );
    }

    private static void validateUuid(String id) {
        try {
            UUID.fromString(id);
        } catch (IllegalArgumentException ex) {
            throw new IllegalArgumentException("Invalid resume ID.");
        }
    }
}
