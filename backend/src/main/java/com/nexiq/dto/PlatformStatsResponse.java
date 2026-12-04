package com.nexiq.dto;

import java.time.Instant;

public record PlatformStatsResponse(
        long internshipsCount,
        long jobsCount,
        long totalOpportunities,
        long domainsCount,
        Instant fetchedAt
) {
}
