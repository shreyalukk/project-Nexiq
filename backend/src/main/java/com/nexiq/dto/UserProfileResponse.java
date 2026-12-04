package com.nexiq.dto;

import java.util.List;

public record UserProfileResponse(
        String id,
        String email,
        String fullName,
        String phone,
        String college,
        String degree,
        String branch,
        Integer currentYearOfStudy,
        Integer graduationYear,
        List<String> skills,
        List<DomainSummaryDto> domains,
        String preferredWorkMode,
        String location,
        String country,
        String preferredOpportunityType,
        String bio,
        String profilePhotoPath,
        boolean onboardingCompleted,
        int profileCompletion,
        boolean isAdmin
) {
}
