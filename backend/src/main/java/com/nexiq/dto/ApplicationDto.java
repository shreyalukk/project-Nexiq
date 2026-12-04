package com.nexiq.dto;

public record ApplicationDto(
        String id,
        String opportunityId,
        String status,
        String appliedAt,
        String notes,
        String createdAt,
        String updatedAt,
        OpportunityDto opportunity
) {
}
