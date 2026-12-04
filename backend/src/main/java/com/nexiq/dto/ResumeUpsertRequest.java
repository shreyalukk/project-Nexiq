package com.nexiq.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;

import java.util.Map;

public record ResumeUpsertRequest(
        @NotBlank(message = "Resume title is required.")
        @Size(max = 120, message = "Resume title must be under 120 characters.")
        String resumeTitle,

        @NotBlank(message = "Template name is required.")
        @Pattern(
                regexp = "^(classic|minimal|technical)$",
                message = "Template must be classic, minimal, or technical."
        )
        String templateName,

        @NotNull(message = "Resume data is required.")
        Map<String, Object> resumeData
) {
}
