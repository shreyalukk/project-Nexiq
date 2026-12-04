package com.nexiq.dto;

import java.time.Instant;

public record HealthResponse(
        String status,
        String service,
        String dataSourceMode,
        Instant timestamp
) {
}
