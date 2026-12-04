package com.nexiq.service;

import com.nexiq.dto.DomainSummaryDto;
import com.nexiq.dto.PlatformStatsResponse;
import com.nexiq.exception.DatabaseUnavailableException;
import org.springframework.boot.autoconfigure.condition.ConditionalOnBean;
import org.springframework.context.annotation.Primary;
import org.springframework.dao.DataAccessException;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Service;

import java.time.Instant;
import java.util.List;

@Service
@Primary
@ConditionalOnBean(JdbcTemplate.class)
public class JdbcPublicCatalogClient implements PublicCatalogClient {

    private final JdbcTemplate jdbcTemplate;

    public JdbcPublicCatalogClient(JdbcTemplate jdbcTemplate) {
        this.jdbcTemplate = jdbcTemplate;
    }

    @Override
    public PlatformStatsResponse fetchPlatformStats() {
        try {
            Long internshipsCount = jdbcTemplate.queryForObject(
                    "SELECT COUNT(*) FROM public.opportunities WHERE is_active = true AND opportunity_type = 'internship'",
                    Long.class
            );
            Long jobsCount = jdbcTemplate.queryForObject(
                    "SELECT COUNT(*) FROM public.opportunities WHERE is_active = true AND opportunity_type = 'job'",
                    Long.class
            );
            Long domainsCount = jdbcTemplate.queryForObject(
                    "SELECT COUNT(*) FROM public.domains",
                    Long.class
            );

            long internships = internshipsCount != null ? internshipsCount : 0L;
            long jobs = jobsCount != null ? jobsCount : 0L;
            long domains = domainsCount != null ? domainsCount : 0L;

            return new PlatformStatsResponse(
                    internships,
                    jobs,
                    internships + jobs,
                    domains,
                    Instant.now()
            );
        } catch (DataAccessException ex) {
            throw new DatabaseUnavailableException("Unable to query platform statistics from PostgreSQL.", ex);
        }
    }

    @Override
    public List<DomainSummaryDto> fetchDomains() {
        try {
            return jdbcTemplate.query(
                    "SELECT id::text, name, slug FROM public.domains ORDER BY name ASC",
                    (rs, rowNum) -> new DomainSummaryDto(
                            rs.getString("id"),
                            rs.getString("name"),
                            rs.getString("slug")
                    )
            );
        } catch (DataAccessException ex) {
            throw new DatabaseUnavailableException("Unable to load career domains from PostgreSQL.", ex);
        }
    }

    @Override
    public String getModeName() {
        return "postgresql-jdbc";
    }
}
