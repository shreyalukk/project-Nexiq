package com.nexiq.service;

import com.nexiq.dto.DomainSummaryDto;
import com.nexiq.dto.OnboardingRequest;
import com.nexiq.security.AuthenticatedUser;

import java.util.List;
import java.util.Map;

public interface UserProfileClient {

    Map<String, Object> findProfileRow(AuthenticatedUser user);

    List<DomainSummaryDto> findUserDomains(AuthenticatedUser user);

    Map<String, Object> upsertProfile(AuthenticatedUser user, OnboardingRequest request);

    List<DomainSummaryDto> replaceUserDomains(AuthenticatedUser user, List<String> domainIds);
}
