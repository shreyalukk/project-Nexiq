package com.nexiq.dto;

import java.util.List;

public record SkillRoleDefinitionDto(
        String roleId,
        String title,
        String domain,
        String summary,
        List<RoleSkillRequirement> skills,
        String formulaExplanation
) {
    public record RoleSkillRequirement(
            String skill,
            String tier,
            int weight,
            int targetLevel
    ) {
    }
}
