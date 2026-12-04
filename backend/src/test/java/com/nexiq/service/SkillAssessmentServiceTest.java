package com.nexiq.service;

import com.nexiq.dto.SkillAssessmentDto;
import com.nexiq.dto.SkillRoleDefinitionDto;
import org.junit.jupiter.api.Test;
import org.springframework.web.client.RestClient;

import java.util.Map;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertTrue;

class SkillAssessmentServiceTest {

    @Test
    void computesReadinessScoreAndMissingSkillsTransparently() {
        SkillAssessmentService service = new SkillAssessmentService(
                RestClient.builder(),
                new SupabaseRestSupport(new com.nexiq.config.AppProperties())
        );

        SkillRoleDefinitionDto javaRole = service.listRoles().stream()
                .filter(r -> "java-backend".equals(r.roleId()))
                .findFirst()
                .orElseThrow();

        SkillAssessmentDto result = service.computeAssessment(javaRole, Map.of(
                "Java", 4,
                "Spring Boot", 4,
                "SQL", 2,
                "Git", 3
        ));

        assertTrue(result.matchedSkills().contains("Java"));
        assertTrue(result.matchedSkills().contains("Spring Boot"));
        assertTrue(result.matchedSkills().contains("Git"));
        assertTrue(result.missingSkills().contains("PostgreSQL"));
        assertTrue(result.missingSkills().contains("REST APIs"));
        assertTrue(result.readinessScore() > 0 && result.readinessScore() < 100);
        assertEquals(2, result.projectSuggestions().size());
    }
}
