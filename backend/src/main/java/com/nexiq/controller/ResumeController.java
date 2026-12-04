package com.nexiq.controller;

import com.nexiq.dto.ResumeDto;
import com.nexiq.dto.ResumeUpsertRequest;
import com.nexiq.security.AuthenticatedUser;
import com.nexiq.service.ResumeService;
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
@RequestMapping("/api/me/resumes")
public class ResumeController {

    private final ResumeService resumeService;

    public ResumeController(ResumeService resumeService) {
        this.resumeService = resumeService;
    }

    @GetMapping
    public ResponseEntity<List<ResumeDto>> list(@AuthenticationPrincipal AuthenticatedUser user) {
        return ResponseEntity.ok(resumeService.listResumes(user));
    }

    @PostMapping
    public ResponseEntity<ResumeDto> create(
            @AuthenticationPrincipal AuthenticatedUser user,
            @Valid @RequestBody ResumeUpsertRequest request
    ) {
        return ResponseEntity.status(HttpStatus.CREATED)
                .body(resumeService.createResume(user, request));
    }

    @PutMapping("/{id}")
    public ResponseEntity<ResumeDto> update(
            @AuthenticationPrincipal AuthenticatedUser user,
            @PathVariable String id,
            @Valid @RequestBody ResumeUpsertRequest request
    ) {
        return ResponseEntity.ok(resumeService.updateResume(user, id, request));
    }

    @DeleteMapping("/{id}")
    public ResponseEntity<Void> delete(
            @AuthenticationPrincipal AuthenticatedUser user,
            @PathVariable String id
    ) {
        resumeService.deleteResume(user, id);
        return ResponseEntity.noContent().build();
    }
}
