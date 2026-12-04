package com.nexiq.controller;

import com.nexiq.dto.SkillAssessmentDto;
import com.nexiq.dto.SkillEvaluateRequest;
import com.nexiq.dto.SkillRoleDefinitionDto;
import com.nexiq.security.AuthenticatedUser;
import com.nexiq.service.SkillAssessmentService;
import jakarta.validation.Valid;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import java.util.List;

@RestController
@RequestMapping("/api/me/skill-assessments")
public class SkillAssessmentController {

    private final SkillAssessmentService skillAssessmentService;

    public SkillAssessmentController(SkillAssessmentService skillAssessmentService) {
        this.skillAssessmentService = skillAssessmentService;
    }

    @GetMapping("/roles")
    public ResponseEntity<List<SkillRoleDefinitionDto>> listRoles() {
        return ResponseEntity.ok(skillAssessmentService.listRoles());
    }

    @GetMapping
    public ResponseEntity<List<SkillAssessmentDto>> listHistory(@AuthenticationPrincipal AuthenticatedUser user) {
        return ResponseEntity.ok(skillAssessmentService.listHistory(user));
    }

    @PostMapping("/evaluate")
    public ResponseEntity<SkillAssessmentDto> evaluate(
            @AuthenticationPrincipal AuthenticatedUser user,
            @Valid @RequestBody SkillEvaluateRequest request
    ) {
        return ResponseEntity.ok(skillAssessmentService.evaluateAndSave(user, request));
    }
}
