package com.nexiq.dto;

import java.util.Map;

public record ResumeDto(
        String id,
        String resumeTitle,
        String templateName,
        Map<String, Object> resumeData,
        String createdAt,
        String updatedAt
) {
}
