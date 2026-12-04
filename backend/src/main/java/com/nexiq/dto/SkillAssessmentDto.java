package com.nexiq.dto;

import java.util.List;
import java.util.Map;

public record SkillAssessmentDto(
        String id,
        String targetRole,
        Map<String, Integer> skillRatings,
        int readinessScore,
        List<String> matchedSkills,
        List<String> missingSkills,
        List<String> recommendedSkills,
        List<ProjectSuggestion> projectSuggestions,
        String formulaExplanation,
        String createdAt
) {
    public record ProjectSuggestion(
            String title,
            String description,
            List<String> skillsCovered
    ) {
    }
}
