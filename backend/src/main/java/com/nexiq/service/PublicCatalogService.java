package com.nexiq.service;

import com.nexiq.dto.DomainSummaryDto;
import com.nexiq.dto.PlatformStatsResponse;
import org.springframework.stereotype.Service;

import java.util.List;

@Service
public class PublicCatalogService {

    private final PublicCatalogClient publicCatalogClient;

    public PublicCatalogService(PublicCatalogClient publicCatalogClient) {
        this.publicCatalogClient = publicCatalogClient;
    }

    public PlatformStatsResponse getPlatformStats() {
        return publicCatalogClient.fetchPlatformStats();
    }

    public List<DomainSummaryDto> getDomains() {
        return publicCatalogClient.fetchDomains();
    }

    public String getDataSourceMode() {
        return publicCatalogClient.getModeName();
    }
}
