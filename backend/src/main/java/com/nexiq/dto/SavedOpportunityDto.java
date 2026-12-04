package com.nexiq.dto;

public record SavedOpportunityDto(
        String id,
        String opportunityId,
        String savedAt,
        OpportunityDto opportunity
) {
}
