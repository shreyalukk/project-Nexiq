package com.nexiq.controller;

import com.nexiq.dto.OpportunityDto;
import com.nexiq.dto.OpportunityRequest;
import com.nexiq.security.AuthenticatedUser;
import com.nexiq.service.OpportunityService;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import java.util.List;

@RestController
@RequestMapping("/api/admin/opportunities")
public class AdminOpportunityController {

    private final OpportunityService opportunityService;

    public AdminOpportunityController(OpportunityService opportunityService) {
        this.opportunityService = opportunityService;
    }

    @GetMapping
    public ResponseEntity<List<OpportunityDto>> listAll(@AuthenticationPrincipal AuthenticatedUser user) {
        return ResponseEntity.ok(opportunityService.listAllForAdmin(user));
    }

    @PostMapping
    public ResponseEntity<OpportunityDto> create(
            @AuthenticationPrincipal AuthenticatedUser user,
            @Valid @RequestBody OpportunityRequest request
    ) {
        return ResponseEntity.status(HttpStatus.CREATED)
                .body(opportunityService.createOpportunity(user, request));
    }

    @PutMapping("/{id}")
    public ResponseEntity<OpportunityDto> update(
            @AuthenticationPrincipal AuthenticatedUser user,
            @PathVariable String id,
            @Valid @RequestBody OpportunityRequest request
    ) {
        return ResponseEntity.ok(opportunityService.updateOpportunity(user, id, request));
    }

    @DeleteMapping("/{id}")
    public ResponseEntity<Void> delete(
            @AuthenticationPrincipal AuthenticatedUser user,
            @PathVariable String id
    ) {
        opportunityService.deleteOpportunity(user, id);
        return ResponseEntity.noContent().build();
    }
}
