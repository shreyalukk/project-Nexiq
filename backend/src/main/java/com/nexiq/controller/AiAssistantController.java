package com.nexiq.controller;

import com.nexiq.dto.AiChatRequest;
import com.nexiq.dto.AiChatResponse;
import com.nexiq.dto.AiUsageResponse;
import com.nexiq.security.AuthenticatedUser;
import com.nexiq.service.AiAssistantService;
import jakarta.validation.Valid;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/me/ai")
public class AiAssistantController {

    private final AiAssistantService aiAssistantService;

    public AiAssistantController(AiAssistantService aiAssistantService) {
        this.aiAssistantService = aiAssistantService;
    }

    @GetMapping("/usage")
    public ResponseEntity<AiUsageResponse> getUsage(@AuthenticationPrincipal AuthenticatedUser user) {
        return ResponseEntity.ok(aiAssistantService.getUsage(user));
    }

    @PostMapping("/chat")
    public ResponseEntity<AiChatResponse> chat(
            @AuthenticationPrincipal AuthenticatedUser user,
            @Valid @RequestBody AiChatRequest request
    ) {
        return ResponseEntity.ok(aiAssistantService.chat(user, request));
    }
}
