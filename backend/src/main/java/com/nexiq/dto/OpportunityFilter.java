package com.nexiq.dto;

import java.math.BigDecimal;
import java.util.List;

public record OpportunityFilter(
        String type,
        List<String> domainIds,
        String workMode,
        String compensation,
        BigDecimal minSalary,
        String location,
        String experienceLevel,
        String search,
        String sort,
        int page,
        int size
) {
}
