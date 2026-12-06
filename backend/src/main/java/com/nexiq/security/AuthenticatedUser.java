package com.nexiq.security;

import org.springframework.lang.NonNull;

import java.util.Map;

public record AuthenticatedUser(
        @NonNull String id,
        @NonNull String email,
        @NonNull String accessToken,
        @NonNull Map<String, Object> userMetadata
) {
}
