package com.nexiq.controller;

import com.nexiq.dto.OnboardingRequest;
import com.nexiq.dto.UserProfileResponse;
import com.nexiq.security.AuthenticatedUser;
import com.nexiq.service.UserProfileService;
import jakarta.validation.Valid;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/me")
public class UserProfileController {

    private final UserProfileService userProfileService;

    public UserProfileController(UserProfileService userProfileService) {
        this.userProfileService = userProfileService;
    }

    @GetMapping("/profile")
    public ResponseEntity<UserProfileResponse> getProfile(@AuthenticationPrincipal AuthenticatedUser user) {
        return ResponseEntity.ok(userProfileService.getProfile(user));
    }

    @PutMapping({"/onboarding", "/profile"})
    public ResponseEntity<UserProfileResponse> saveProfile(
            @AuthenticationPrincipal AuthenticatedUser user,
            @Valid @RequestBody OnboardingRequest request
    ) {
        return ResponseEntity.ok(userProfileService.saveOnboarding(user, request));
    }
}
