package com.nexiq.service;

import com.nexiq.dto.DomainSummaryDto;
import com.nexiq.dto.OnboardingRequest;
import com.nexiq.dto.UserProfileResponse;
import com.nexiq.security.AuthenticatedUser;
import com.nexiq.security.SupabaseAuthClient;
import org.springframework.stereotype.Service;
import org.springframework.util.StringUtils;

import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;

@Service
public class UserProfileService {

    private final UserProfileClient userProfileClient;
    private final SupabaseAuthClient supabaseAuthClient;

    public UserProfileService(UserProfileClient userProfileClient, SupabaseAuthClient supabaseAuthClient) {
        this.userProfileClient = userProfileClient;
        this.supabaseAuthClient = supabaseAuthClient;
    }

    public UserProfileResponse getProfile(AuthenticatedUser user) {
        Map<String, Object> profileRow = userProfileClient.findProfileRow(user);
        List<DomainSummaryDto> domains = userProfileClient.findUserDomains(user);
        return mapToResponse(user, profileRow, domains, user.userMetadata());
    }

    public UserProfileResponse saveOnboarding(AuthenticatedUser user, OnboardingRequest request) {
        List<String> cleanedSkills = request.skills().stream()
                .map(String::trim)
                .filter(StringUtils::hasText)
                .distinct()
                .toList();

        OnboardingRequest normalized = new OnboardingRequest(
                request.fullName(),
                request.college(),
                request.degree(),
                request.branch(),
                request.currentYearOfStudy(),
                request.graduationYear(),
                cleanedSkills,
                request.domainIds(),
                request.preferredWorkMode().trim().toLowerCase(),
                request.location(),
                request.country(),
                StringUtils.hasText(request.preferredOpportunityType())
                        ? request.preferredOpportunityType().trim().toLowerCase()
                        : "both",
                request.bio()
        );

        Map<String, Object> profileRow = userProfileClient.upsertProfile(user, normalized);
        List<DomainSummaryDto> domains = userProfileClient.replaceUserDomains(user, normalized.domainIds());

        Map<String, Object> metadataUpdate = new LinkedHashMap<>();
        metadataUpdate.put("full_name", normalized.fullName().trim());
        metadataUpdate.put("preferred_work_mode", normalized.preferredWorkMode());
        metadataUpdate.put("preferred_opportunity_type", normalized.preferredOpportunityType());
        metadataUpdate.put("onboarding_completed", true);

        Map<String, Object> updatedMetadata = supabaseAuthClient.updateUserMetadata(user.accessToken(), metadataUpdate);
        return mapToResponse(user, profileRow, domains, updatedMetadata);
    }

    private UserProfileResponse mapToResponse(
            AuthenticatedUser user,
            Map<String, Object> profileRow,
            List<DomainSummaryDto> domains,
            Map<String, Object> metadata
    ) {
        String fullName = firstNonBlank(
                asString(profileRow.get("full_name")),
                asString(metadata.get("full_name"))
        );
        String email = firstNonBlank(asString(profileRow.get("email")), user.email());
        String college = asString(profileRow.get("college"));
        String degree = asString(profileRow.get("degree"));
        String branch = asString(profileRow.get("branch"));
        Integer currentYearOfStudy = asInteger(profileRow.get("current_year_of_study"));
        Integer graduationYear = asInteger(profileRow.get("graduation_year"));
        List<String> skills = asStringList(profileRow.get("skills"));
        String preferredWorkMode = firstNonBlank(
                asString(profileRow.get("preferred_work_mode")),
                asString(metadata.get("preferred_work_mode"))
        );
        String location = asString(profileRow.get("location"));
        String country = asString(profileRow.get("country"));
        String preferredOpportunityType = firstNonBlank(
                asString(profileRow.get("preferred_opportunity_type")),
                firstNonBlank(asString(metadata.get("preferred_opportunity_type")), "both")
        );
        String bio = asString(profileRow.get("bio"));
        String profilePhotoPath = asString(profileRow.get("profile_photo_path"));

        boolean dbCompleted = Boolean.TRUE.equals(profileRow.get("onboarding_completed"));
        boolean metadataCompleted = Boolean.TRUE.equals(metadata.get("onboarding_completed"));
        boolean hasRequiredOnboardingFields = StringUtils.hasText(fullName)
                && StringUtils.hasText(college)
                && StringUtils.hasText(degree)
                && !skills.isEmpty()
                && !domains.isEmpty()
                && StringUtils.hasText(preferredWorkMode)
                && StringUtils.hasText(location);

        boolean onboardingCompleted = dbCompleted || metadataCompleted || hasRequiredOnboardingFields;
        int completion = calculateCompletion(
                fullName,
                college,
                degree,
                branch,
                graduationYear,
                skills,
                domains,
                preferredWorkMode,
                location,
                bio
        );

        return new UserProfileResponse(
                user.id(),
                email,
                fullName,
                college,
                degree,
                branch,
                currentYearOfStudy,
                graduationYear,
                skills,
                domains,
                preferredWorkMode,
                location,
                country,
                preferredOpportunityType,
                bio,
                profilePhotoPath,
                onboardingCompleted,
                completion
        );
    }

    private int calculateCompletion(
            String fullName,
            String college,
            String degree,
            String branch,
            Integer graduationYear,
            List<String> skills,
            List<DomainSummaryDto> domains,
            String preferredWorkMode,
            String location,
            String bio
    ) {
        int score = 0;
        if (StringUtils.hasText(fullName)) score += 15;
        if (StringUtils.hasText(college)) score += 10;
        if (StringUtils.hasText(degree)) score += 10;
        if (StringUtils.hasText(branch)) score += 10;
        if (graduationYear != null) score += 5;
        if (!skills.isEmpty()) score += 15;
        if (!domains.isEmpty()) score += 15;
        if (StringUtils.hasText(preferredWorkMode)) score += 10;
        if (StringUtils.hasText(location)) score += 5;
        if (StringUtils.hasText(bio)) score += 5;
        return Math.min(100, score);
    }

    private static String firstNonBlank(String primary, String fallback) {
        return StringUtils.hasText(primary) ? primary : (fallback != null ? fallback : "");
    }

    private static String asString(Object value) {
        return value != null ? value.toString() : "";
    }

    private static Integer asInteger(Object value) {
        if (value instanceof Number number) {
            return number.intValue();
        }
        if (value instanceof String str && StringUtils.hasText(str)) {
            try {
                return Integer.parseInt(str.trim());
            } catch (NumberFormatException ignored) {
                return null;
            }
        }
        return null;
    }

    @SuppressWarnings("unchecked")
    private static List<String> asStringList(Object value) {
        if (value instanceof List<?> raw) {
            return raw.stream()
                    .filter(item -> item != null && StringUtils.hasText(item.toString()))
                    .map(Object::toString)
                    .toList();
        }
        return List.of();
    }
}
