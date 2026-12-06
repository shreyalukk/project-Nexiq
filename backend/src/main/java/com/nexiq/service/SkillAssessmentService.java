package com.nexiq.service;

import com.nexiq.dto.SkillAssessmentDto;
import com.nexiq.dto.SkillAssessmentDto.ProjectSuggestion;
import com.nexiq.dto.SkillEvaluateRequest;
import com.nexiq.dto.SkillRoleDefinitionDto;
import com.nexiq.dto.SkillRoleDefinitionDto.RoleSkillRequirement;
import com.nexiq.exception.DatabaseUnavailableException;
import com.nexiq.exception.UnauthorizedException;
import com.nexiq.security.AuthenticatedUser;
import org.springframework.core.ParameterizedTypeReference;
import org.springframework.http.MediaType;
import org.springframework.stereotype.Service;
import org.springframework.util.StringUtils;
import org.springframework.web.client.HttpClientErrorException;
import org.springframework.web.client.RestClient;
import org.springframework.web.client.RestClientException;

import java.time.Instant;
import java.util.ArrayList;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import java.util.Optional;

@Service
public class SkillAssessmentService {

    public static final String FORMULA_EXPLANATION =
            "Readiness Score = round((Earned Weighted Points / Total Role Points) * 100). "
                    + "Core skills carry weight 2 (target level 4/5) and Supporting skills carry weight 1 (target level 3/5). "
                    + "Each skill contributes min(1, yourLevel / targetLevel) * weight.";

    private static final List<SkillRoleDefinitionDto> ROLE_DEFINITIONS = List.of(
            role("java-backend", "Java Backend Developer", "Software Development",
                    "Designs scalable REST APIs, database schemas, and secure microservices using Java and Spring Boot.",
                    List.of(
                            core("Java"), core("Spring Boot"), core("SQL"), core("PostgreSQL"), core("REST APIs"),
                            support("Docker"), support("Git"), support("JUnit")
                    )),
            role("fullstack-web", "Full-Stack Web Developer", "Web Development",
                    "Builds responsive frontend interfaces and backend APIs with end-to-end data persistence.",
                    List.of(
                            core("React"), core("JavaScript"), core("HTML"), core("CSS"), core("REST APIs"),
                            support("SQL"), support("Git"), support("Docker")
                    )),
            role("ai-ml-engineer", "AI & Machine Learning Engineer", "Artificial Intelligence and Machine Learning",
                    "Trains, evaluates, and deploys machine learning models and applied AI workflows.",
                    List.of(
                            core("Python"), core("Machine Learning"), core("PyTorch"), core("Linear Algebra"),
                            support("SQL"), support("Docker"), support("REST APIs"), support("Git")
                    )),
            role("data-scientist", "Data Scientist", "Data Science",
                    "Extracts insights from structured and unstructured datasets using statistical modeling and experimentation.",
                    List.of(
                            core("Python"), core("SQL"), core("Statistics"), core("Pandas"),
                            support("Data Visualization"), support("Machine Learning"), support("Git")
                    )),
            role("cloud-devops", "Cloud & DevOps Engineer", "Cloud Computing and DevOps",
                    "Automates CI/CD pipelines, container orchestration, infrastructure provisioning, and observability.",
                    List.of(
                            core("Linux"), core("Docker"), core("CI/CD"), core("Cloud Architecture"),
                            support("Networking"), support("Kubernetes"), support("Git"), support("Python")
                    )),
            role("cybersecurity", "Cybersecurity Analyst", "Cybersecurity",
                    "Protects applications and infrastructure through vulnerability analysis, threat modeling, and secure controls.",
                    List.of(
                            core("OWASP"), core("Networking"), core("Linux"), core("Authentication & IAM"),
                            support("Python"), support("Cloud Security"), support("SQL")
                    )),
            role("ui-ux-designer", "UI/UX Designer", "UI/UX Design",
                    "Designs intuitive, accessible user flows, wireframes, design systems, and interactive prototypes.",
                    List.of(
                            core("Figma"), core("UI Design"), core("UX Research"), core("Design Systems"),
                            support("Prototyping"), support("Accessibility"), support("HTML")
                    )),
            role("robotics-embedded", "Robotics & Embedded Engineer", "Robotics and Electronics",
                    "Develops microcontroller firmware, sensor drivers, and real-time hardware-software systems.",
                    List.of(
                            core("C"), core("C++"), core("Embedded Systems"), core("RTOS"),
                            support("Python"), support("Linux"), support("Git")
                    )),
            role("business-analyst", "Product & Business Analyst", "Business and Marketing",
                    "Connects product metrics, user funnels, and market research to drive measurable business decisions.",
                    List.of(
                            core("SQL"), core("Analytics"), core("Product Strategy"), core("Excel"),
                            support("Data Visualization"), support("Communication"), support("A/B Testing")
                    ))
    );

    private final RestClient restClient;
    private final SupabaseRestSupport restSupport;

    public SkillAssessmentService(RestClient.Builder restClientBuilder, SupabaseRestSupport restSupport) {
        this.restClient = restClientBuilder.build();
        this.restSupport = restSupport;
    }

    public List<SkillRoleDefinitionDto> listRoles() {
        return ROLE_DEFINITIONS;
    }

    public List<SkillAssessmentDto> listHistory(AuthenticatedUser user) {
        String baseUrl = restSupport.baseUrl();
        try {
            List<Map<String, Object>> rows = Optional.ofNullable(restClient.get()
                            .uri(SupabaseRestSupport.nn(baseUrl + "/rest/v1/skill_assessments?user_id=eq." + user.id()
                                    + "&select=*&order=created_at.desc&limit=10"))
                            .headers(headers -> restSupport.applyUserHeaders(SupabaseRestSupport.nn(headers), user.accessToken()))
                            .retrieve()
                            .body(new ParameterizedTypeReference<List<Map<String, Object>>>() {}))
                    .orElseGet(List::of);

            return rows.stream()
                    .map(this::mapRow)
                    .toList();
        } catch (HttpClientErrorException.Unauthorized ex) {
            throw new UnauthorizedException("Session expired while loading skill assessments.", ex);
        } catch (RestClientException ex) {
            throw new DatabaseUnavailableException("Unable to load skill assessment history.", ex);
        }
    }

    public SkillAssessmentDto evaluateAndSave(AuthenticatedUser user, SkillEvaluateRequest request) {
        SkillRoleDefinitionDto role = findRole(request.targetRole());
        SkillAssessmentDto computed = computeAssessment(role, request.skillRatings());

        String baseUrl = restSupport.baseUrl();
        Map<String, Object> body = new LinkedHashMap<>();
        body.put("user_id", user.id());
        body.put("target_role", role.title());
        body.put("skill_ratings", computed.skillRatings());
        body.put("readiness_score", computed.readinessScore());
        body.put("matched_skills", computed.matchedSkills());
        body.put("missing_skills", computed.missingSkills());
        body.put("recommended_skills", computed.recommendedSkills());
        body.put("project_suggestions", computed.projectSuggestions());
        body.put("updated_at", Instant.now().toString());

        try {
            List<Map<String, Object>> rows = Optional.ofNullable(restClient.post()
                            .uri(SupabaseRestSupport.nn(baseUrl + "/rest/v1/skill_assessments?select=*"))
                            .headers(headers -> {
                                restSupport.applyUserHeaders(SupabaseRestSupport.nn(headers), user.accessToken());
                                headers.setContentType(SupabaseRestSupport.nn(MediaType.APPLICATION_JSON));
                                headers.set("Prefer", "return=representation");
                            })
                            .body(SupabaseRestSupport.nn(body))
                            .retrieve()
                            .body(new ParameterizedTypeReference<List<Map<String, Object>>>() {}))
                    .orElseGet(List::of);

            if (rows.isEmpty()) {
                return computed;
            }
            return mapRow(rows.get(0));
        } catch (HttpClientErrorException.Unauthorized ex) {
            throw new UnauthorizedException("Session expired while saving skill assessment.", ex);
        } catch (RestClientException ex) {
            throw new DatabaseUnavailableException("Unable to save skill assessment.", ex);
        }
    }

    public SkillAssessmentDto computeAssessment(
            SkillRoleDefinitionDto role,
            Map<String, Integer> rawRatings
    ) {
        Map<String, Integer> normalizedInput = new LinkedHashMap<>();
        if (rawRatings != null) {
            rawRatings.forEach((k, v) -> {
                if (k != null && v != null) {
                    normalizedInput.put(k.trim().toLowerCase(Locale.ROOT), Math.max(0, Math.min(5, v)));
                }
            });
        }

        Map<String, Integer> recordedRatings = new LinkedHashMap<>();
        List<String> matched = new ArrayList<>();
        List<String> missing = new ArrayList<>();
        List<SkillGap> gaps = new ArrayList<>();

        double totalWeight = 0;
        double earnedWeight = 0;

        for (RoleSkillRequirement req : role.skills()) {
            String skill = safeSkill(req.skill());
            int level = normalizedInput.getOrDefault(skill.toLowerCase(Locale.ROOT), 0);
            recordedRatings.put(skill, level);

            double ratio = Math.min(1.0, (double) level / req.targetLevel());
            earnedWeight += ratio * req.weight();
            totalWeight += req.weight();

            if (level >= req.targetLevel()) {
                matched.add(skill);
            } else {
                if (level == 0) {
                    missing.add(skill);
                }
                double impact = (1.0 - ratio) * req.weight();
                gaps.add(new SkillGap(skill, impact));
            }
        }

        int score = totalWeight > 0 ? (int) Math.round((earnedWeight / totalWeight) * 100.0) : 0;
        List<String> recommended = gaps.stream()
                .sorted((left, right) -> Double.compare(right.impact(), left.impact()))
                .map(gap -> gap.skill())
                .toList();

        List<ProjectSuggestion> projects = buildProjectSuggestions(role, recommended);

        return new SkillAssessmentDto(
                null,
                role.title(),
                recordedRatings,
                score,
                matched,
                missing,
                recommended,
                projects,
                FORMULA_EXPLANATION,
                Instant.now().toString()
        );
    }

    private List<ProjectSuggestion> buildProjectSuggestions(
            SkillRoleDefinitionDto role,
            List<String> prioritySkills
    ) {
        List<String> focus = prioritySkills.isEmpty()
                ? role.skills().stream().limit(3).map(req -> safeSkill(req.skill())).toList()
                : prioritySkills.stream().limit(4).toList();

        List<String> primaryPair = focus.stream().limit(2).toList();
        List<String> secondaryPair = focus.size() > 2
                ? focus.subList(2, focus.size())
                : focus;

        return List.of(
                new ProjectSuggestion(
                        role.title() + " Capstone Service",
                        "Build and document an end-to-end portfolio project targeting "
                                + String.join(" and ", primaryPair)
                                + " with automated tests and a clear architecture README.",
                        primaryPair
                ),
                new ProjectSuggestion(
                        "Production Readiness & Verification Lab",
                        "Create a focused engineering lab exercising "
                                + String.join(" and ", secondaryPair)
                                + " with measurable benchmarks and error-handling cases.",
                        secondaryPair
                )
        );
    }

    private SkillRoleDefinitionDto findRole(String targetRole) {
        String key = targetRole.trim().toLowerCase(Locale.ROOT);
        return ROLE_DEFINITIONS.stream()
                .filter(r -> r.roleId().equalsIgnoreCase(key) || r.title().equalsIgnoreCase(key))
                .findFirst()
                .orElseThrow(() -> new IllegalArgumentException("Unknown target career role: " + targetRole));
    }

    private static String safeSkill(String skill) {
        return StringUtils.hasText(skill) ? skill.trim() : "Unspecified skill";
    }

    private SkillAssessmentDto mapRow(Map<String, Object> row) {
        Map<String, Integer> ratings = new LinkedHashMap<>();
        if (row.get("skill_ratings") instanceof Map<?, ?> rawMap) {
            rawMap.forEach((k, v) -> {
                Integer parsed = SupabaseRestSupport.asInteger(v);
                if (k instanceof String skill && parsed != null) {
                    ratings.put(skill, parsed);
                }
            });
        }

        List<ProjectSuggestion> suggestions = new ArrayList<>();
        if (row.get("project_suggestions") instanceof List<?> rawList) {
            for (Object item : rawList) {
                if (item instanceof Map<?, ?> map) {
                    suggestions.add(new ProjectSuggestion(
                            SupabaseRestSupport.asString(map.get("title")),
                            SupabaseRestSupport.asString(map.get("description")),
                            SupabaseRestSupport.asStringList(map.get("skillsCovered"))
                    ));
                }
            }
        }

        Integer score = SupabaseRestSupport.asInteger(row.get("readiness_score"));
        return new SkillAssessmentDto(
                SupabaseRestSupport.asString(row.get("id")),
                SupabaseRestSupport.asString(row.get("target_role")),
                ratings,
                score != null ? score : 0,
                SupabaseRestSupport.asStringList(row.get("matched_skills")),
                SupabaseRestSupport.asStringList(row.get("missing_skills")),
                SupabaseRestSupport.asStringList(row.get("recommended_skills")),
                suggestions,
                FORMULA_EXPLANATION,
                SupabaseRestSupport.asNullableString(row.get("created_at"))
        );
    }

    private static SkillRoleDefinitionDto role(
            String id,
            String title,
            String domain,
            String summary,
            List<RoleSkillRequirement> skills
    ) {
        return new SkillRoleDefinitionDto(id, title, domain, summary, skills, FORMULA_EXPLANATION);
    }

    private static RoleSkillRequirement core(String skill) {
        return new RoleSkillRequirement(skill, "Core", 2, 4);
    }

    private static RoleSkillRequirement support(String skill) {
        return new RoleSkillRequirement(skill, "Supporting", 1, 3);
    }

    private record SkillGap(String skill, double impact) {
    }
}
