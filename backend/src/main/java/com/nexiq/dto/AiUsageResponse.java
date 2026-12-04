package com.nexiq.dto;

public record AiUsageResponse(
        int dailyLimit,
        int usedToday,
        int remainingToday,
        String providerMode
) {
}
