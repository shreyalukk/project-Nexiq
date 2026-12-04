package com.nexiq.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;

import java.math.BigDecimal;
import java.util.List;

public record OpportunityRequest(
        @NotBlank(message = "Title is required.")
        @Size(max = 180)
        String title,

        @NotBlank(message = "Company name is required.")
        @Size(max = 140)
        String company,

        @Size(max = 1200)
        String companyDescription,

        @Size(max = 3000)
        String description,

        List<String> responsibilities,

        @NotBlank(message = "Domain is required.")
        String domainId,

        @NotBlank(message = "Opportunity type is required.")
        @Pattern(regexp = "^(internship|job)$", message = "Opportunity type must be internship or job.")
        String opportunityType,

        @Pattern(regexp = "^(remote|hybrid|onsite)$", message = "Work mode must be remote, hybrid, or onsite.")
        String workMode,

        @Pattern(regexp = "^(paid|unpaid)$", message = "Compensation type must be paid or unpaid.")
        String compensationType,

        @Size(max = 160)
        String location,

        @Size(max = 100)
        String city,

        @Size(max = 100)
        String country,

        List<String> skills,

        @Size(max = 80)
        String experienceLevel,

        @Size(max = 500)
        String eligibility,

        @Size(max = 500)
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
        Boolean isActive
) {
}
