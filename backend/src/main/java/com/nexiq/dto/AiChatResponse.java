package com.nexiq.dto;

public record AiChatResponse(
        String reply,
        String topic,
        String providerMode,
        int dailyLimit,
        int usedToday,
        int remainingToday
) {
}
