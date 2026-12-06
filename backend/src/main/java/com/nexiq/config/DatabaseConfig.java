package com.nexiq.config;

import com.nexiq.service.SupabaseRestSupport;
import com.zaxxer.hikari.HikariDataSource;
import org.springframework.boot.autoconfigure.condition.ConditionOutcome;
import org.springframework.boot.autoconfigure.condition.SpringBootCondition;
import org.springframework.boot.jdbc.DataSourceBuilder;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.ConditionContext;
import org.springframework.context.annotation.Conditional;
import org.springframework.context.annotation.Configuration;
import org.springframework.core.env.Environment;
import org.springframework.core.type.AnnotatedTypeMetadata;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.lang.NonNull;
import org.springframework.util.StringUtils;

import javax.sql.DataSource;

@Configuration
@Conditional(DatabaseConfig.OnNonEmptyDatasourceUrlCondition.class)
public class DatabaseConfig {

    @Bean
    @NonNull
    public DataSource dataSource(@NonNull Environment env) {
        return SupabaseRestSupport.nn(DataSourceBuilder.create()
                .type(HikariDataSource.class)
                .url(env.getProperty("spring.datasource.url"))
                .username(env.getProperty("spring.datasource.username"))
                .password(env.getProperty("spring.datasource.password"))
                .driverClassName(env.getProperty("spring.datasource.driver-class-name", "org.postgresql.Driver"))
                .build());
    }

    @Bean
    @NonNull
    public JdbcTemplate jdbcTemplate(@NonNull DataSource dataSource) {
        return new JdbcTemplate(dataSource);
    }

    public static class OnNonEmptyDatasourceUrlCondition extends SpringBootCondition {
        @Override
        public ConditionOutcome getMatchOutcome(
                @NonNull ConditionContext context,
                @NonNull AnnotatedTypeMetadata metadata
        ) {
            String url = context.getEnvironment().getProperty("spring.datasource.url");
            if (StringUtils.hasText(url)) {
                return ConditionOutcome.match("Non-empty spring.datasource.url provided");
            }
            return ConditionOutcome.noMatch("spring.datasource.url is empty or unset");
        }
    }
}
