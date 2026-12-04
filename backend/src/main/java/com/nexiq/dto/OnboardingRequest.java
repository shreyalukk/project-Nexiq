package com.nexiq.dto;

import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotEmpty;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;

import java.util.List;

public record OnboardingRequest(
        @NotBlank(message = "Full name is required.")
        @Size(max = 120, message = "Full name must be under 120 characters.")
        String fullName,

        @NotBlank(message = "College or university is required.")
        @Size(max = 160, message = "College name must be under 160 characters.")
        String college,

        @NotBlank(message = "Degree or program is required.")
        @Size(max = 120, message = "Degree must be under 120 characters.")
        String degree,

        @Size(max = 120, message = "Branch/specialization must be under 120 characters.")
        String branch,

        @Min(value = 1, message = "Current year of study must be at least 1.")
        @Max(value = 8, message = "Current year of study must be 8 or less.")
        Integer currentYearOfStudy,

        @Min(value = 1990, message = "Graduation year must be 1990 or later.")
        @Max(value = 2040, message = "Graduation year must be 2040 or earlier.")
        Integer graduationYear,

        @NotEmpty(message = "Please add at least one skill.")
        @Size(max = 40, message = "You can list up to 40 skills.")
        List<@NotBlank(message = "Skill entries cannot be blank.") String> skills,

        @NotEmpty(message = "Please select at least one domain of interest.")
        List<@NotBlank(message = "Domain ID cannot be blank.") String> domainIds,

        @NotBlank(message = "Preferred work mode is required.")
        @Pattern(
                regexp = "^(remote|hybrid|onsite|any)$",
                message = "Preferred work mode must be remote, hybrid, onsite, or any."
        )
        String preferredWorkMode,

        @NotBlank(message = "Preferred location is required.")
        @Size(max = 160, message = "Location must be under 160 characters.")
        String location,

        @Size(max = 100, message = "Country must be under 100 characters.")
        String country,

        @Pattern(
                regexp = "^(internship|job|both)$",
                message = "Opportunity preference must be internship, job, or both."
        )
        String preferredOpportunityType,

        @Size(max = 600, message = "Bio must be under 600 characters.")
        String bio,

        @Size(max = 30, message = "Phone number must be under 30 characters.")
        String phone,

        @Size(max = 500, message = "Profile photo URL must be under 500 characters.")
        String profilePhotoPath
) {
}
