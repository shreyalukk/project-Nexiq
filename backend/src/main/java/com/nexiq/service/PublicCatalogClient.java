package com.nexiq.service;

import com.nexiq.dto.DomainSummaryDto;
import com.nexiq.dto.PlatformStatsResponse;

import java.util.List;

public interface PublicCatalogClient {

    PlatformStatsResponse fetchPlatformStats();

    List<DomainSummaryDto> fetchDomains();

    String getModeName();
}
