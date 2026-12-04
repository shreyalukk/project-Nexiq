package com.nexiq.controller;

import com.nexiq.dto.OpportunityDto;
import com.nexiq.dto.OpportunityFilter;
import com.nexiq.dto.PagedResponse;
import com.nexiq.service.OpportunityService;
import org.springframework.http.ResponseEntity;
import org.springframework.util.StringUtils;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import java.math.BigDecimal;
import java.util.Arrays;
import java.util.List;

@RestController
@RequestMapping("/api/public/opportunities")
public class OpportunityController {

    private final OpportunityService opportunityService;

    public OpportunityController(OpportunityService opportunityService) {
        this.opportunityService = opportunityService;
    }

    @GetMapping
    public ResponseEntity<PagedResponse<OpportunityDto>> search(
            @RequestParam(required = false) String type,
            @RequestParam(required = false) String domainIds,
            @RequestParam(required = false) String workMode,
            @RequestParam(required = false) String compensation,
            @RequestParam(required = false) BigDecimal minSalary,
            @RequestParam(required = false) String location,
            @RequestParam(required = false) String experienceLevel,
            @RequestParam(required = false) String search,
            @RequestParam(defaultValue = "newest") String sort,
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "12") int size
    ) {
        List<String> parsedDomainIds = StringUtils.hasText(domainIds)
                ? Arrays.stream(domainIds.split(","))
                        .map(value -> value.trim())
                        .filter(StringUtils::hasText)
                        .toList()
                : List.of();

        OpportunityFilter filter = new OpportunityFilter(
                type,
                parsedDomainIds,
                workMode,
                compensation,
                minSalary,
                location,
                experienceLevel,
                search,
                sort,
                page,
                size
        );
        return ResponseEntity.ok(opportunityService.searchOpportunities(filter));
    }

    @GetMapping("/{id}")
    public ResponseEntity<OpportunityDto> getById(@PathVariable String id) {
        return ResponseEntity.ok(opportunityService.getOpportunityById(id));
    }
}
