package com.nexiq.service;

import com.nexiq.config.AppProperties;
import com.nexiq.dto.AiChatRequest;
import com.nexiq.dto.AiChatResponse;
import com.nexiq.dto.AiUsageResponse;
import com.nexiq.dto.UserProfileResponse;
import com.nexiq.exception.DatabaseUnavailableException;
import com.nexiq.exception.RateLimitExceededException;
import com.nexiq.exception.UnauthorizedException;
import com.nexiq.security.AuthenticatedUser;
import org.springframework.core.ParameterizedTypeReference;
import org.springframework.http.MediaType;
import org.springframework.lang.NonNull;
import org.springframework.lang.Nullable;
import org.springframework.stereotype.Service;
import org.springframework.util.StringUtils;
import org.springframework.web.client.HttpClientErrorException;
import org.springframework.web.client.RestClient;
import org.springframework.web.client.RestClientException;

import java.time.Instant;
import java.time.LocalDate;
import java.time.ZoneOffset;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import java.util.stream.Collectors;

@Service
public class AiAssistantService {

    private final RestClient restClient;
    private final SupabaseRestSupport restSupport;
    private final AppProperties appProperties;
    private final UserProfileService userProfileService;

    public AiAssistantService(
            RestClient.Builder restClientBuilder,
            SupabaseRestSupport restSupport,
            AppProperties appProperties,
            UserProfileService userProfileService
    ) {
        this.restClient = restClientBuilder.build();
        this.restSupport = restSupport;
        this.appProperties = appProperties;
        this.userProfileService = userProfileService;
    }

    public AiUsageResponse getUsage(AuthenticatedUser user) {
        int dailyLimit = Math.max(1, appProperties.getAi().getDailyLimit());
        int usedToday = fetchTodayUsageCount(user);
        int remaining = Math.max(0, dailyLimit - usedToday);
        return new AiUsageResponse(dailyLimit, usedToday, remaining, resolveProviderMode());
    }

    public AiChatResponse chat(AuthenticatedUser user, AiChatRequest request) {
        int dailyLimit = Math.max(1, appProperties.getAi().getDailyLimit());
        int usedToday = fetchTodayUsageCount(user);
        if (usedToday >= dailyLimit) {
            throw new RateLimitExceededException(
                    "Daily AI Career Assistant limit (" + dailyLimit + " requests) reached. Please try again tomorrow."
            );
        }

        UserProfileResponse profile = userProfileService.getProfile(user);
        String topic = StringUtils.hasText(request.topic()) ? request.topic().trim() : "general";
        String providerMode = resolveProviderMode();
        String reply = generateReply(providerMode, profile, topic, request.message(), request.contextText());

        int newCount = incrementTodayUsage(user, usedToday);
        int remaining = Math.max(0, dailyLimit - newCount);

        return new AiChatResponse(reply, topic, providerMode, dailyLimit, newCount, remaining);
    }

    private String generateReply(
            String providerMode,
            UserProfileResponse profile,
            String topic,
            String message,
            String contextText
    ) {
        if ("groq".equals(providerMode)) {
            try {
                return callGroq(profile, topic, message, contextText);
            } catch (RestClientException ignored) {
                return buildStructuredReply(profile, topic, message, contextText)
                        + "\n\n(Note: External LLM endpoint was unreachable; served via NEXIQ Structured Career Advisor.)";
            }
        }
        if ("gemini".equals(providerMode)) {
            try {
                return callGemini(profile, topic, message, contextText);
            } catch (RestClientException ignored) {
                return buildStructuredReply(profile, topic, message, contextText)
                        + "\n\n(Note: External LLM endpoint was unreachable; served via NEXIQ Structured Career Advisor.)";
            }
        }
        return buildStructuredReply(profile, topic, message, contextText);
    }

    private String callGroq(
            UserProfileResponse profile,
            String topic,
            String message,
            String contextText
    ) {
        String model = StringUtils.hasText(appProperties.getAi().getModel())
                ? appProperties.getAi().getModel()
                : "llama-3.1-8b-instant";

        Map<String, Object> body = Map.of(
                "model", model,
                "temperature", 0.4,
                "max_tokens", 700,
                "messages", List.of(
                        Map.of("role", "system", "content", buildSystemPrompt(profile, topic)),
                        Map.of("role", "user", "content", buildUserPrompt(message, contextText))
                )
        );

        return extractOpenAiChoice(restClient.post()
                .uri("https://api.groq.com/openai/v1/chat/completions")
                .headers(headers -> {
                    String apiKey = appProperties.getAi().getApiKey();
                    headers.setBearerAuth(SupabaseRestSupport.nn(apiKey == null ? "" : apiKey));
                    headers.setContentType(SupabaseRestSupport.nn(MediaType.APPLICATION_JSON));
                })
                .body(SupabaseRestSupport.nn(body))
                .retrieve()
                .body(new ParameterizedTypeReference<>() {}));
    }

    private String callGemini(
            UserProfileResponse profile,
            String topic,
            String message,
            String contextText
    ) {
        String model = StringUtils.hasText(appProperties.getAi().getModel())
                ? appProperties.getAi().getModel()
                : "gemini-2.0-flash";
        String url = "https://generativelanguage.googleapis.com/v1beta/models/"
                + model + ":generateContent?key=" + appProperties.getAi().getApiKey();

        String combinedPrompt = buildSystemPrompt(profile, topic) + "\n\n" + buildUserPrompt(message, contextText);
        Map<String, Object> body = Map.of(
                "contents", List.of(Map.of("parts", List.of(Map.of("text", combinedPrompt))))
        );

        return extractGeminiText(restClient.post()
                .uri(SupabaseRestSupport.nn(url))
                .contentType(SupabaseRestSupport.nn(MediaType.APPLICATION_JSON))
                .body(SupabaseRestSupport.nn(body))
                .retrieve()
                .body(new ParameterizedTypeReference<>() {}));
    }

    private String buildSystemPrompt(UserProfileResponse profile, String topic) {
        String skills = profile.skills().isEmpty() ? "None listed yet" : String.join(", ", profile.skills());
        String domains = profile.domains().isEmpty()
                ? "None selected"
                : profile.domains().stream().map(domain -> domain.name()).collect(Collectors.joining(", "));
        return "You are NEXIQ AI Career Assistant. Provide practical, concise, honest career guidance on: "
                + topic + ". Never fabricate qualifications, companies, or experience. "
                + "User context — Name: " + profile.fullName()
                + "; Education: " + profile.degree() + " at " + profile.college()
                + "; Skills: " + skills
                + "; Domains: " + domains
                + "; Preferred work mode: " + profile.preferredWorkMode() + ".";
    }

    private String buildUserPrompt(String message, String contextText) {
        if (!StringUtils.hasText(contextText)) {
            return message;
        }
        return message + "\n\nReference context provided by user:\n" + contextText;
    }

    private String buildStructuredReply(
            UserProfileResponse profile,
            String topic,
            String message,
            String contextText
    ) {
        String skills = profile.skills().isEmpty() ? "your listed technical skills" : String.join(", ", profile.skills());
        String domains = profile.domains().isEmpty()
                ? "your target domain"
                : profile.domains().stream().map(domain -> domain.name()).collect(Collectors.joining(", "));
        String normalized = (topic + " " + message).toLowerCase(Locale.ROOT);

        if (normalized.contains("resume") || normalized.contains("cv")) {
            return "Resume Improvement Guidance for " + nonEmpty(profile.fullName(), "you") + ":\n"
                    + "1. Lead with a focused 2-line objective aligned to " + domains + ".\n"
                    + "2. Quantify impact in your project bullets using Action + Technology + Measurable Result.\n"
                    + "3. Group your verified skills (" + skills + ") clearly under Languages, Frameworks, and Tools for ATS parsing.\n"
                    + "4. Keep formatting single-column and verify every bullet matches real work you completed."
                    + (StringUtils.hasText(contextText)
                        ? "\n5. Based on your pasted text, mirror key role terminology truthfully in your project descriptions."
                        : "");
        }
        if (normalized.contains("interview")) {
            return "Interview Preparation Plan (" + domains + "):\n"
                    + "1. Technical Core: Review fundamentals and trade-offs behind " + skills + ".\n"
                    + "2. Project Deep-Dive: Prepare a 90-second architecture walkthrough (problem, constraints, your decisions, outcome) for each project.\n"
                    + "3. Problem Solving: Practice explaining edge cases and time/space complexity aloud.\n"
                    + "4. Behavioral: Prepare 3 STAR stories covering ownership, debugging a hard issue, and team collaboration.";
        }
        if (normalized.contains("job description") || normalized.contains("jd")) {
            return "Job Description Breakdown Framework:\n"
                    + "1. Separate Must-Have core skills from Nice-to-Have skills.\n"
                    + "2. Compare requirements against your current profile (" + skills + ").\n"
                    + "3. Highlight matching projects in your resume and use NEXIQ Skill Assessment to identify any missing skills to practice before applying."
                    + (StringUtils.hasText(contextText)
                        ? "\n4. Focus your preparation on the top 3 recurring technical keywords in the description you shared."
                        : "");
        }
        if (normalized.contains("project")) {
            return "Project Recommendations for " + domains + ":\n"
                    + "1. Build a deployable end-to-end project combining " + skills + " with automated tests and clear documentation.\n"
                    + "2. Include real data validation, authentication/error handling, and a README explaining architecture decisions.\n"
                    + "3. Run NEXIQ Skill Assessment to target missing skills directly in your next build.";
        }
        return "Career Roadmap & Next Steps (" + domains + "):\n"
                + "1. Current Profile Strength: " + profile.profileCompletion() + "% complete with skills: " + skills + ".\n"
                + "2. Skill Validation: Run the Skill Assessment for your target role to benchmark gaps.\n"
                + "3. Targeted Applications: Filter NEXIQ Opportunities by " + domains + " ("
                + nonEmpty(profile.preferredWorkMode(), "preferred work mode") + ") and track each stage from Interested to Offer.\n"
                + "4. Resume Readiness: Tailor an ATS-friendly resume in the NEXIQ Resume Builder before submitting.";
    }

    private String extractOpenAiChoice(@Nullable Map<String, Object> response) {
        if (response != null && response.get("choices") instanceof List<?> choices && !choices.isEmpty()) {
            if (choices.get(0) instanceof Map<?, ?> choice && choice.get("message") instanceof Map<?, ?> msg) {
                String content = SupabaseRestSupport.asString(msg.get("content"));
                if (StringUtils.hasText(content)) {
                    return content.trim();
                }
            }
        }
        return "No response content returned by provider.";
    }

    private String extractGeminiText(@Nullable Map<String, Object> response) {
        if (response != null && response.get("candidates") instanceof List<?> candidates && !candidates.isEmpty()) {
            if (candidates.get(0) instanceof Map<?, ?> cand && cand.get("content") instanceof Map<?, ?> content) {
                if (content.get("parts") instanceof List<?> parts && !parts.isEmpty()) {
                    if (parts.get(0) instanceof Map<?, ?> part) {
                        String text = SupabaseRestSupport.asString(part.get("text"));
                        if (StringUtils.hasText(text)) {
                            return text.trim();
                        }
                    }
                }
            }
        }
        return "No response content returned by provider.";
    }

    private String resolveProviderMode() {
        String apiKey = appProperties.getAi().getApiKey();
        if (!StringUtils.hasText(apiKey)) {
            return "nexiq-structured-advisor";
        }
        String configured = appProperties.getAi().getProvider();
        if ("gemini".equalsIgnoreCase(configured) || apiKey.startsWith("AIza")) {
            return "gemini";
        }
        return "groq";
    }

    private int fetchTodayUsageCount(AuthenticatedUser user) {
        String baseUrl = restSupport.baseUrl();
        String today = LocalDate.now(ZoneOffset.UTC).toString();
        try {
            List<Map<String, Object>> rows = java.util.Optional.ofNullable(restClient.get()
                            .uri(SupabaseRestSupport.nn(baseUrl + "/rest/v1/ai_usage_logs?user_id=eq." + user.id()
                                    + "&usage_date=eq." + today + "&select=request_count"))
                            .headers(headers -> restSupport.applyUserHeaders(SupabaseRestSupport.nn(headers), user.accessToken()))
                            .retrieve()
                            .body(new ParameterizedTypeReference<List<Map<String, Object>>>() {}))
                    .orElseGet(List::of);

            if (rows.isEmpty()) {
                return 0;
            }
            Integer count = SupabaseRestSupport.asInteger(rows.get(0).get("request_count"));
            return count != null ? count : 0;
        } catch (HttpClientErrorException.Unauthorized ex) {
            throw new UnauthorizedException("Session expired while checking AI usage quota.", ex);
        } catch (RestClientException ex) {
            throw new DatabaseUnavailableException("Unable to check AI usage quota.", ex);
        }
    }

    private int incrementTodayUsage(AuthenticatedUser user, int currentCount) {
        String baseUrl = restSupport.baseUrl();
        String today = LocalDate.now(ZoneOffset.UTC).toString();
        int nextCount = currentCount + 1;

        Map<String, Object> body = new LinkedHashMap<>();
        body.put("user_id", user.id());
        body.put("usage_date", today);
        body.put("request_count", nextCount);
        body.put("updated_at", Instant.now().toString());

        try {
            restClient.post()
                    .uri(SupabaseRestSupport.nn(baseUrl + "/rest/v1/ai_usage_logs?on_conflict=user_id,usage_date"))
                    .headers(headers -> {
                        restSupport.applyUserHeaders(SupabaseRestSupport.nn(headers), user.accessToken());
                        headers.setContentType(SupabaseRestSupport.nn(MediaType.APPLICATION_JSON));
                        headers.set("Prefer", "resolution=merge-duplicates,return=minimal");
                    })
                    .body(SupabaseRestSupport.nn(body))
                    .retrieve()
                    .toBodilessEntity();
            return nextCount;
        } catch (HttpClientErrorException.Unauthorized ex) {
            throw new UnauthorizedException("Session expired while recording AI usage.", ex);
        } catch (RestClientException ex) {
            throw new DatabaseUnavailableException("Unable to record AI usage quota.", ex);
        }
    }

    private static String nonEmpty(String value, String fallback) {
        return StringUtils.hasText(value) ? value : fallback;
    }
}
