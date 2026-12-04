package com.nexiq.controller;

import com.nexiq.dto.ApplicationDto;
import com.nexiq.dto.ApplicationUpsertRequest;
import com.nexiq.security.AuthenticatedUser;
import com.nexiq.service.ApplicationService;
import jakarta.validation.Valid;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import java.util.List;

@RestController
@RequestMapping("/api/me/applications")
public class ApplicationController {

    private final ApplicationService applicationService;

    public ApplicationController(ApplicationService applicationService) {
        this.applicationService = applicationService;
    }

    @GetMapping
    public ResponseEntity<List<ApplicationDto>> list(@AuthenticationPrincipal AuthenticatedUser user) {
        return ResponseEntity.ok(applicationService.listApplications(user));
    }

    @PutMapping("/{opportunityId}")
    public ResponseEntity<ApplicationDto> upsert(
            @AuthenticationPrincipal AuthenticatedUser user,
            @PathVariable String opportunityId,
            @Valid @RequestBody ApplicationUpsertRequest request
    ) {
        return ResponseEntity.ok(applicationService.upsertApplication(user, opportunityId, request));
    }

    @DeleteMapping("/{opportunityId}")
    public ResponseEntity<Void> delete(
            @AuthenticationPrincipal AuthenticatedUser user,
            @PathVariable String opportunityId
    ) {
        applicationService.deleteApplication(user, opportunityId);
        return ResponseEntity.noContent().build();
    }
}
