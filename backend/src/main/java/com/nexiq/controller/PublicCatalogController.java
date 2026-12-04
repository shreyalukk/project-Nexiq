package com.nexiq.controller;

import com.nexiq.dto.DomainSummaryDto;
import com.nexiq.dto.PlatformStatsResponse;
import com.nexiq.service.PublicCatalogService;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import java.util.List;

@RestController
@RequestMapping("/api/public")
public class PublicCatalogController {

    private final PublicCatalogService publicCatalogService;

    public PublicCatalogController(PublicCatalogService publicCatalogService) {
        this.publicCatalogService = publicCatalogService;
    }

    @GetMapping("/stats")
    public ResponseEntity<PlatformStatsResponse> getPlatformStats() {
        return ResponseEntity.ok(publicCatalogService.getPlatformStats());
    }

    @GetMapping("/domains")
    public ResponseEntity<List<DomainSummaryDto>> getDomains() {
        return ResponseEntity.ok(publicCatalogService.getDomains());
    }
}
