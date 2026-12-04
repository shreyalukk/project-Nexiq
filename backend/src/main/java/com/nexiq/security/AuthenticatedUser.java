package com.nexiq.security;

import java.util.Map;

public record AuthenticatedUser(
        String id,
        String email,
        String accessToken,
        Map<String, Object> userMetadata
) {
}
