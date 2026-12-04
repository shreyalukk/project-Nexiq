package com.nexiq.dto;

import java.math.BigDecimal;
import java.util.List;

public record OpportunityDto(
        String id,
        String title,
        String company,
        String companyDescription,
        String description,
        List<String> responsibilities,
        String domainId,
        DomainSummaryDto domain,
        String opportunityType,
        String workMode,
        String compensationType,
        String location,
        String city,
        String country,
        boolean isRemote,
        List<String> skills,
        String experienceLevel,
        String eligibility,
        String qualifications,
        BigDecimal salaryMin,
        BigDecimal salaryMax,
        String salaryCurrency,
        String salaryPeriod,
        String internshipDuration,
        String contactDetails,
        String applicationUrl,
        String sourceName,
        String deadline,
        boolean isActive,
        String publishedAt
) {
}
