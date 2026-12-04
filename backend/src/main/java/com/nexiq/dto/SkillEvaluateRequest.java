package com.nexiq.dto;

import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;

import java.util.Map;

public record SkillEvaluateRequest(
        @NotBlank(message = "Target career role is required.")
        String targetRole,

        @NotNull(message = "Skill ratings map is required.")
        Map<String, @Min(0) @Max(5) Integer> skillRatings
) {
}
