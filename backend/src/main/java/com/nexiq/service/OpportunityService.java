package com.nexiq.service;

import com.nexiq.config.AppProperties;
import com.nexiq.dto.OpportunityDto;
import com.nexiq.dto.OpportunityFilter;
import com.nexiq.dto.OpportunityRequest;
import com.nexiq.dto.PagedResponse;
import com.nexiq.exception.DatabaseUnavailableException;
import com.nexiq.exception.ForbiddenException;
import com.nexiq.exception.ResourceNotFoundException;
import com.nexiq.security.AuthenticatedUser;
import org.springframework.core.ParameterizedTypeReference;
import org.springframework.http.MediaType;
import org.springframework.stereotype.Service;
import org.springframework.util.StringUtils;
import org.springframework.web.client.RestClient;
import org.springframework.web.client.RestClientException;

import java.math.BigDecimal;
import java.time.Instant;
import java.util.Comparator;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import java.util.Optional;
import java.util.UUID;

@Service
public class OpportunityService {

    private static final String SELECT_WITH_DOMAIN = "select=*,domains(id,name,slug)";

    private final RestClient restClient;
    private final SupabaseRestSupport restSupport;
    private final AppProperties appProperties;
    private final UserProfileClient userProfileClient;

    public OpportunityService(
            RestClient.Builder restClientBuilder,
            SupabaseRestSupport restSupport,
            AppProperties appProperties,
            UserProfileClient userProfileClient
    ) {
        this.restClient = restClientBuilder.build();
        this.restSupport = restSupport;
        this.appProperties = appProperties;
        this.userProfileClient = userProfileClient;
    }

    public PagedResponse<OpportunityDto> searchOpportunities(OpportunityFilter filter) {
        String baseUrl = restSupport.baseUrl();
        try {
            List<Map<String, Object>> rows = Optional.ofNullable(restClient.get()
                            .uri(SupabaseRestSupport.nn(baseUrl + "/rest/v1/opportunities?" + SELECT_WITH_DOMAIN
                                    + "&is_active=eq.true&order=published_at.desc"))
                            .headers(headers -> restSupport.applyAnonHeaders(SupabaseRestSupport.nn(headers)))
                            .retrieve()
                            .body(new ParameterizedTypeReference<List<Map<String, Object>>>() {}))
                    .orElseGet(List::of);

            List<OpportunityDto> all = rows
                    .stream()
                    .map(restSupport::mapOpportunity)
                    .filter(opp -> matchesFilter(opp, filter))
                    .sorted(buildComparator(filter.sort()))
                    .toList();

            return paginate(all, filter.page(), filter.size());
        } catch (RestClientException ex) {
            throw new DatabaseUnavailableException("Unable to load opportunities from Supabase.", ex);
        }
    }

    public OpportunityDto getOpportunityById(String id) {
        validateUuid(id, "opportunity ID");
        String baseUrl = restSupport.baseUrl();
        try {
            List<Map<String, Object>> rows = Optional.ofNullable(restClient.get()
                            .uri(SupabaseRestSupport.nn(baseUrl + "/rest/v1/opportunities?" + SELECT_WITH_DOMAIN + "&id=eq." + id))
                            .headers(headers -> restSupport.applyAnonHeaders(SupabaseRestSupport.nn(headers)))
                            .retrieve()
                            .body(new ParameterizedTypeReference<List<Map<String, Object>>>() {}))
                    .orElseGet(List::of);

            if (rows.isEmpty()) {
                throw new ResourceNotFoundException("Opportunity not found.");
            }
            return restSupport.mapOpportunity(rows.get(0));
        } catch (ResourceNotFoundException ex) {
            throw ex;
        } catch (RestClientException ex) {
            throw new DatabaseUnavailableException("Unable to load opportunity details.", ex);
        }
    }

    public List<OpportunityDto> listAllForAdmin(AuthenticatedUser user) {
        requireAdmin(user);
        String baseUrl = restSupport.baseUrl();
        try {
            List<Map<String, Object>> rows = Optional.ofNullable(restClient.get()
                            .uri(SupabaseRestSupport.nn(baseUrl + "/rest/v1/opportunities?" + SELECT_WITH_DOMAIN + "&order=created_at.desc"))
                            .headers(headers -> restSupport.applyUserHeaders(SupabaseRestSupport.nn(headers), user.accessToken()))
                            .retrieve()
                            .body(new ParameterizedTypeReference<List<Map<String, Object>>>() {}))
                    .orElseGet(List::of);

            return rows
                    .stream()
                    .map(restSupport::mapOpportunity)
                    .toList();
        } catch (RestClientException ex) {
            throw new DatabaseUnavailableException("Unable to load admin opportunities.", ex);
        }
    }

    public OpportunityDto createOpportunity(AuthenticatedUser user, OpportunityRequest request) {
        requireAdmin(user);
        validateUuid(request.domainId(), "domain ID");
        String baseUrl = restSupport.baseUrl();
        Map<String, Object> payload = buildPayload(request, true);
        try {
            List<Map<String, Object>> rows = Optional.ofNullable(restClient.post()
                            .uri(SupabaseRestSupport.nn(baseUrl + "/rest/v1/opportunities?" + SELECT_WITH_DOMAIN))
                            .headers(headers -> {
                                restSupport.applyUserHeaders(SupabaseRestSupport.nn(headers), user.accessToken());
                                headers.setContentType(SupabaseRestSupport.nn(MediaType.APPLICATION_JSON));
                                headers.set("Prefer", "return=representation");
                            })
                            .body(SupabaseRestSupport.nn(payload))
                            .retrieve()
                            .body(new ParameterizedTypeReference<List<Map<String, Object>>>() {}))
                    .orElseGet(List::of);

            if (rows.isEmpty()) {
                throw new DatabaseUnavailableException("Opportunity creation returned no representation.");
            }
            return restSupport.mapOpportunity(rows.get(0));
        } catch (RestClientException ex) {
            throw new DatabaseUnavailableException("Unable to create opportunity. Check admin RLS permissions.", ex);
        }
    }

    public OpportunityDto updateOpportunity(AuthenticatedUser user, String id, OpportunityRequest request) {
        requireAdmin(user);
        validateUuid(id, "opportunity ID");
        validateUuid(request.domainId(), "domain ID");
        String baseUrl = restSupport.baseUrl();
        Map<String, Object> payload = buildPayload(request, false);
        try {
            List<Map<String, Object>> rows = Optional.ofNullable(restClient.patch()
                            .uri(SupabaseRestSupport.nn(baseUrl + "/rest/v1/opportunities?id=eq." + id + "&" + SELECT_WITH_DOMAIN))
                            .headers(headers -> {
                                restSupport.applyUserHeaders(SupabaseRestSupport.nn(headers), user.accessToken());
                                headers.setContentType(SupabaseRestSupport.nn(MediaType.APPLICATION_JSON));
                                headers.set("Prefer", "return=representation");
                            })
                            .body(SupabaseRestSupport.nn(payload))
                            .retrieve()
                            .body(new ParameterizedTypeReference<List<Map<String, Object>>>() {}))
                    .orElseGet(List::of);

            if (rows.isEmpty()) {
                throw new ResourceNotFoundException("Opportunity not found.");
            }
            return restSupport.mapOpportunity(rows.get(0));
        } catch (ResourceNotFoundException ex) {
            throw ex;
        } catch (RestClientException ex) {
            throw new DatabaseUnavailableException("Unable to update opportunity.", ex);
        }
    }

    public void deleteOpportunity(AuthenticatedUser user, String id) {
        requireAdmin(user);
        validateUuid(id, "opportunity ID");
        String baseUrl = restSupport.baseUrl();
        try {
            restClient.delete()
                    .uri(SupabaseRestSupport.nn(baseUrl + "/rest/v1/opportunities?id=eq." + id))
                    .headers(headers -> restSupport.applyUserHeaders(SupabaseRestSupport.nn(headers), user.accessToken()))
                    .retrieve()
                    .toBodilessEntity();
        } catch (RestClientException ex) {
            throw new DatabaseUnavailableException("Unable to delete opportunity.", ex);
        }
    }

    public boolean isAdmin(AuthenticatedUser user) {
        if (user == null) return false;
        if (appProperties.getAdmin().getEmails().stream()
                .anyMatch(email -> email.equalsIgnoreCase(user.email()))) {
            return true;
        }
        Map<String, Object> profile = userProfileClient.findProfileRow(user);
        boolean isAdminFlag = Boolean.TRUE.equals(profile.get("is_admin"));
        String role = SupabaseRestSupport.asString(profile.get("role"));
        return isAdminFlag || "admin".equalsIgnoreCase(role);
    }

    private void requireAdmin(AuthenticatedUser user) {
        if (!isAdmin(user)) {
            throw new ForbiddenException("Administrator privileges are required for this action.");
        }
    }

    private Map<String, Object> buildPayload(OpportunityRequest req, boolean isCreate) {
        Map<String, Object> payload = new LinkedHashMap<>();
        payload.put("title", req.title().trim());
        payload.put("company", req.company().trim());
        payload.put("company_description", trimToNull(req.companyDescription()));
        payload.put("description", trimToNull(req.description()));
        payload.put("responsibilities", cleanList(req.responsibilities()));
        payload.put("domain_id", req.domainId().trim());
        payload.put("opportunity_type", req.opportunityType().trim().toLowerCase(Locale.ROOT));
        String workMode = trimToNull(req.workMode());
        payload.put("work_mode", workMode != null ? workMode.toLowerCase(Locale.ROOT) : null);
        payload.put("is_remote", "remote".equalsIgnoreCase(workMode));
        String compType = trimToNull(req.compensationType());
        payload.put("compensation_type", compType != null ? compType.toLowerCase(Locale.ROOT) : null);
        payload.put("location", trimToNull(req.location()));
        payload.put("city", trimToNull(req.city()));
        payload.put("country", trimToNull(req.country()));
        payload.put("skills", cleanList(req.skills()));
        payload.put("experience_level", trimToNull(req.experienceLevel()));
        payload.put("eligibility", trimToNull(req.eligibility()));
        payload.put("qualifications", trimToNull(req.qualifications()));
        payload.put("salary_min", req.salaryMin());
        payload.put("salary_max", req.salaryMax());
        payload.put("salary_currency", trimToNull(req.salaryCurrency()));
        payload.put("salary_period", trimToNull(req.salaryPeriod()));
        payload.put("internship_duration", trimToNull(req.internshipDuration()));
        payload.put("contact_details", trimToNull(req.contactDetails()));
        payload.put("application_url", trimToNull(req.applicationUrl()));
        payload.put("source_name", trimToNull(req.sourceName()));
        payload.put("deadline", trimToNull(req.deadline()));
        payload.put("is_active", req.isActive() != null ? req.isActive() : Boolean.TRUE);
        payload.put("updated_at", Instant.now().toString());
        if (isCreate) {
            payload.put("published_at", Instant.now().toString());
        }
        return payload;
    }

    private boolean matchesFilter(OpportunityDto opp, OpportunityFilter filter) {
        if (StringUtils.hasText(filter.type())
                && !"all".equalsIgnoreCase(filter.type())
                && !"both".equalsIgnoreCase(filter.type())) {
            if (!filter.type().equalsIgnoreCase(opp.opportunityType())) {
                return false;
            }
        }

        if (filter.domainIds() != null && !filter.domainIds().isEmpty()) {
            if (opp.domainId() == null || !filter.domainIds().contains(opp.domainId())) {
                return false;
            }
        }

        if (StringUtils.hasText(filter.workMode())
                && !"all".equalsIgnoreCase(filter.workMode())
                && !"any".equalsIgnoreCase(filter.workMode())) {
            if (opp.workMode() == null || !filter.workMode().equalsIgnoreCase(opp.workMode())) {
                return false;
            }
        }

        if (StringUtils.hasText(filter.compensation()) && !"all".equalsIgnoreCase(filter.compensation())) {
            if (opp.compensationType() == null || !filter.compensation().equalsIgnoreCase(opp.compensationType())) {
                return false;
            }
        }

        if (filter.minSalary() != null) {
            BigDecimal candidate = opp.salaryMax() != null ? opp.salaryMax() : opp.salaryMin();
            if (candidate == null || candidate.compareTo(filter.minSalary()) < 0) {
                return false;
            }
        }

        if (StringUtils.hasText(filter.location())) {
            String needle = filter.location().trim().toLowerCase(Locale.ROOT);
            String haystack = String.join(" ",
                    nullToEmpty(opp.location()),
                    nullToEmpty(opp.city()),
                    nullToEmpty(opp.country())
            ).toLowerCase(Locale.ROOT);
            if (!haystack.contains(needle)) {
                return false;
            }
        }

        if (StringUtils.hasText(filter.experienceLevel()) && !"all".equalsIgnoreCase(filter.experienceLevel())) {
            String needle = filter.experienceLevel().trim().toLowerCase(Locale.ROOT);
            if (opp.experienceLevel() == null || !opp.experienceLevel().toLowerCase(Locale.ROOT).contains(needle)) {
                return false;
            }
        }

        if (StringUtils.hasText(filter.search())) {
            String needle = filter.search().trim().toLowerCase(Locale.ROOT);
            List<String> skills = opp.skills() == null ? List.of() : opp.skills();
            String skillsJoined = String.join(" ", skills).toLowerCase(Locale.ROOT);
            String domainName = opp.domain() != null ? nullToEmpty(opp.domain().name()).toLowerCase(Locale.ROOT) : "";
            boolean matched = nullToEmpty(opp.title()).toLowerCase(Locale.ROOT).contains(needle)
                    || nullToEmpty(opp.company()).toLowerCase(Locale.ROOT).contains(needle)
                    || nullToEmpty(opp.description()).toLowerCase(Locale.ROOT).contains(needle)
                    || skillsJoined.contains(needle)
                    || domainName.contains(needle);
            if (!matched) {
                return false;
            }
        }

        return true;
    }

    private Comparator<OpportunityDto> buildComparator(String sort) {
        if ("deadline".equalsIgnoreCase(sort)) {
            return Comparator.comparing(
                    (OpportunityDto opportunity) -> nullToEmpty(opportunity.deadline()),
                    Comparator.nullsLast(String.CASE_INSENSITIVE_ORDER)
            );
        }
        if ("salary_desc".equalsIgnoreCase(sort)) {
            return Comparator.comparing(
                    (OpportunityDto o) -> o.salaryMax() != null ? o.salaryMax() : o.salaryMin(),
                    Comparator.nullsLast(Comparator.naturalOrder())
            );
        }
        if ("title_asc".equalsIgnoreCase(sort)) {
            return Comparator.comparing(
                    (OpportunityDto opportunity) -> nullToEmpty(opportunity.title()),
                    Comparator.nullsLast(String.CASE_INSENSITIVE_ORDER)
            );
        }
        return Comparator.comparing(
                (OpportunityDto opportunity) -> nullToEmpty(opportunity.publishedAt()),
                Comparator.nullsLast(String.CASE_INSENSITIVE_ORDER)
        );
    }

    private <T> PagedResponse<T> paginate(List<T> items, int requestedPage, int requestedSize) {
        int size = Math.max(1, Math.min(requestedSize, 50));
        int page = Math.max(0, requestedPage);
        long totalItems = items.size();
        int totalPages = (int) Math.ceil((double) totalItems / size);
        int fromIndex = Math.min(page * size, items.size());
        int toIndex = Math.min(fromIndex + size, items.size());
        return new PagedResponse<>(items.subList(fromIndex, toIndex), page, size, totalItems, totalPages);
    }

    private static void validateUuid(String value, String label) {
        try {
            UUID.fromString(value);
        } catch (IllegalArgumentException ex) {
            throw new IllegalArgumentException("Invalid " + label + ".");
        }
    }

    private static List<String> cleanList(List<String> input) {
        if (input == null) return List.of();
        return input.stream()
                .map(value -> value == null ? "" : value.trim())
                .filter(StringUtils::hasText)
                .distinct()
                .toList();
    }

    private static String trimToNull(String value) {
        return StringUtils.hasText(value) ? value.trim() : null;
    }

    private static String nullToEmpty(String value) {
        return value != null ? value : "";
    }
}
