package com.nexiq.controller;

import com.nexiq.dto.SavedOpportunityDto;
import com.nexiq.security.AuthenticatedUser;
import com.nexiq.service.SavedOpportunityService;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import java.util.List;

@RestController
@RequestMapping("/api/me/saved-opportunities")
public class SavedOpportunityController {

    private final SavedOpportunityService savedOpportunityService;

    public SavedOpportunityController(SavedOpportunityService savedOpportunityService) {
        this.savedOpportunityService = savedOpportunityService;
    }

    @GetMapping
    public ResponseEntity<List<SavedOpportunityDto>> list(@AuthenticationPrincipal AuthenticatedUser user) {
        return ResponseEntity.ok(savedOpportunityService.listSaved(user));
    }

    @PostMapping("/{opportunityId}")
    public ResponseEntity<SavedOpportunityDto> save(
            @AuthenticationPrincipal AuthenticatedUser user,
            @PathVariable String opportunityId
    ) {
        return ResponseEntity.ok(savedOpportunityService.save(user, opportunityId));
    }

    @DeleteMapping("/{opportunityId}")
    public ResponseEntity<Void> remove(
            @AuthenticationPrincipal AuthenticatedUser user,
            @PathVariable String opportunityId
    ) {
        savedOpportunityService.remove(user, opportunityId);
        return ResponseEntity.noContent().build();
    }
}
