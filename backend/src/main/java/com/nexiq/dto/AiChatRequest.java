package com.nexiq.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

public record AiChatRequest(
        @NotBlank(message = "Please enter a question or prompt.")
        @Size(max = 3000, message = "Message must be under 3000 characters.")
        String message,

        @Size(max = 60)
        String topic,

        @Size(max = 4000, message = "Context text must be under 4000 characters.")
        String contextText
) {
}
