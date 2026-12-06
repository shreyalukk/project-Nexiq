package com.nexiq.service;

import com.nexiq.config.AppProperties;
import com.nexiq.dto.DomainSummaryDto;
import com.nexiq.dto.OpportunityDto;
import com.nexiq.exception.DatabaseUnavailableException;
import com.nexiq.exception.UnauthorizedException;
import org.springframework.http.HttpHeaders;
import org.springframework.lang.NonNull;
import org.springframework.stereotype.Component;
import org.springframework.util.StringUtils;

import java.math.BigDecimal;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;

@Component
public class SupabaseRestSupport {

    private final AppProperties appProperties;

    public SupabaseRestSupport(AppProperties appProperties) {
        this.appProperties = appProperties;
    }

    @NonNull
    public String baseUrl() {
        String url = appProperties.getSupabase().getUrl();
        String key = appProperties.getSupabase().getPublishableKey();
        if (!StringUtils.hasText(url) || !StringUtils.hasText(key)) {
            throw new DatabaseUnavailableException(
                    "Database connection is not configured. Set SUPABASE_URL and SUPABASE_PUBLISHABLE_KEY."
            );
        }
        String trimmed = url.trim();
        String normalized = trimmed.endsWith("/") ? trimmed.substring(0, trimmed.length() - 1) : trimmed;
        return nn(normalized);
    }

    @NonNull
    @SuppressWarnings("null")
    public static <T> T nn(T value) {
        if (value == null) {
            throw new IllegalStateException("Expected non-null value.");
        }
        return value;
    }

    public void applyAnonHeaders(@NonNull HttpHeaders headers) {
        String key = appProperties.getSupabase().getPublishableKey();
        headers.set("apikey", key);
        if (key != null && key.contains(".")) {
            headers.setBearerAuth(nn(key));
        }
    }

    public void applyUserHeaders(@NonNull HttpHeaders headers, @NonNull String accessToken) {
        String key = appProperties.getSupabase().getPublishableKey();
        if (!StringUtils.hasText(key)) {
            throw new DatabaseUnavailableException("Supabase configuration is missing.");
        }
        if (!StringUtils.hasText(accessToken)) {
            throw new UnauthorizedException("Access token is missing.");
        }
        headers.set("apikey", nn(key));
        headers.setBearerAuth(nn(accessToken));
    }

    public OpportunityDto mapOpportunity(Map<String, Object> row) {
        DomainSummaryDto domain = null;
        Object domainObj = row.get("domains");
        if (domainObj instanceof Map<?, ?> dm) {
            String dId = asString(dm.get("id"));
            if (StringUtils.hasText(dId)) {
                domain = new DomainSummaryDto(dId, asString(dm.get("name")), asString(dm.get("slug")));
            }
        }

        return new OpportunityDto(
                asString(row.get("id")),
                asString(row.get("title")),
                asString(row.get("company")),
                asNullableString(row.get("company_description")),
                asNullableString(row.get("description")),
                asStringList(row.get("responsibilities")),
                asNullableString(row.get("domain_id")),
                domain,
                asString(row.get("opportunity_type")),
                asNullableString(row.get("work_mode")),
                asNullableString(row.get("compensation_type")),
                asNullableString(row.get("location")),
                asNullableString(row.get("city")),
                asNullableString(row.get("country")),
                Boolean.TRUE.equals(row.get("is_remote")),
                asStringList(row.get("skills")),
                asNullableString(row.get("experience_level")),
                asNullableString(row.get("eligibility")),
                asNullableString(row.get("qualifications")),
                asBigDecimal(row.get("salary_min")),
                asBigDecimal(row.get("salary_max")),
                asNullableString(row.get("salary_currency")),
                asNullableString(row.get("salary_period")),
                asNullableString(row.get("internship_duration")),
                asNullableString(row.get("contact_details")),
                asNullableString(row.get("application_url")),
                asNullableString(row.get("source_name")),
                asNullableString(row.get("deadline")),
                !Boolean.FALSE.equals(row.get("is_active")),
                asNullableString(row.get("published_at"))
        );
    }

    @NonNull
    public static String asString(Object value) {
        return nn(value == null ? "" : String.valueOf(value));
    }

    public static String asNullableString(Object value) {
        if (value == null) return null;
        String text = String.valueOf(value).trim();
        return text.isEmpty() ? null : text;
    }

    @NonNull
    public static Map<String, Object> asObjectMap(Object value) {
        if (!(value instanceof Map<?, ?> raw)) {
            return nn(Map.of());
        }
        Map<String, Object> result = new LinkedHashMap<>();
        raw.forEach((key, item) -> {
            if (key instanceof String stringKey) {
                result.put(stringKey, item);
            }
        });
        return result;
    }

    public static BigDecimal asBigDecimal(Object value) {
        if (value == null) return null;
        if (value instanceof BigDecimal bd) return bd;
        if (value instanceof Number n) return BigDecimal.valueOf(n.doubleValue());
        try {
            return new BigDecimal(String.valueOf(value).trim());
        } catch (NumberFormatException ex) {
            return null;
        }
    }

    public static Integer asInteger(Object value) {
        if (value instanceof Number n) return n.intValue();
        if (value instanceof String str && StringUtils.hasText(str)) {
            try {
                return Integer.parseInt(str.trim());
            } catch (NumberFormatException ignored) {
                return null;
            }
        }
        return null;
    }

    @NonNull
    public static List<String> asStringList(Object value) {
        if (value instanceof List<?> raw) {
            return nn(raw.stream()
                    .map(item -> {
                        String text = item == null ? "" : String.valueOf(item);
                        return text == null ? "" : text.trim();
                    })
                    .filter(StringUtils::hasText)
                    .toList());
        }
        return nn(List.of());
    }
}
