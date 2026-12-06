package com.nexiq.controller;

import com.nexiq.dto.HealthResponse;
import com.nexiq.service.PublicCatalogService;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RestController;

import java.time.Instant;

@RestController
public class HealthController {

    private final PublicCatalogService publicCatalogService;

    public HealthController(PublicCatalogService publicCatalogService) {
        this.publicCatalogService = publicCatalogService;
    }

    @GetMapping({"/", "/api/health"})
    public ResponseEntity<HealthResponse> health() {
        return ResponseEntity.ok(new HealthResponse(
                "UP",
                "nexiq-backend",
                publicCatalogService.getDataSourceMode(),
                Instant.now()
        ));
    }
}
