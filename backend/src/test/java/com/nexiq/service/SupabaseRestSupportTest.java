package com.nexiq.service;

import com.nexiq.config.AppProperties;
import org.junit.jupiter.api.Test;
import org.springframework.http.HttpHeaders;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertNull;

class SupabaseRestSupportTest {

    @Test
    void anonymousRequestsUsePublishableKeyWithoutBearerToken() {
        AppProperties properties = new AppProperties();
        properties.getSupabase().setPublishableKey("sb_publishable_test");
        HttpHeaders headers = new HttpHeaders();

        new SupabaseRestSupport(properties).applyAnonHeaders(headers);

        assertEquals("sb_publishable_test", headers.getFirst("apikey"));
        assertNull(headers.getFirst(HttpHeaders.AUTHORIZATION));
    }
}
