package com.nexiq.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;

public record ApplicationUpsertRequest(
        @NotBlank(message = "Application status is required.")
        @Pattern(
                regexp = "^(interested|applied|assessment|interview|offer|rejected|withdrawn)$",
                message = "Status must be one of: interested, applied, assessment, interview, offer, rejected, withdrawn."
        )
        String status,

        @Size(max = 2000, message = "Notes must be under 2000 characters.")
        String notes
) {
}
