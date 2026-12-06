package com.nexiq.security;

import com.fasterxml.jackson.databind.ObjectMapper;
import com.nexiq.dto.ApiErrorResponse;
import com.nexiq.exception.DatabaseUnavailableException;
import com.nexiq.exception.UnauthorizedException;
import com.nexiq.service.SupabaseRestSupport;
import jakarta.servlet.FilterChain;
import jakarta.servlet.ServletException;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import org.springframework.http.HttpHeaders;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.lang.NonNull;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.authority.SimpleGrantedAuthority;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.stereotype.Component;
import org.springframework.util.StringUtils;
import org.springframework.web.filter.OncePerRequestFilter;

import java.io.IOException;
import java.time.Instant;
import java.util.List;

@Component
public class SupabaseTokenAuthenticationFilter extends OncePerRequestFilter {

    private static final String BEARER_PREFIX = "Bearer ";

    private final SupabaseAuthClient supabaseAuthClient;
    private final ObjectMapper objectMapper;

    public SupabaseTokenAuthenticationFilter(SupabaseAuthClient supabaseAuthClient, ObjectMapper objectMapper) {
        this.supabaseAuthClient = supabaseAuthClient;
        this.objectMapper = objectMapper;
    }

    @Override
    protected void doFilterInternal(
            @NonNull HttpServletRequest request,
            @NonNull HttpServletResponse response,
            @NonNull FilterChain filterChain
    ) throws ServletException, IOException {
        String authHeader = request.getHeader(HttpHeaders.AUTHORIZATION);
        if (!StringUtils.hasText(authHeader) || !authHeader.startsWith(BEARER_PREFIX)) {
            filterChain.doFilter(request, response);
            return;
        }

        String token = SupabaseRestSupport.nn(authHeader.substring(BEARER_PREFIX.length()).trim());
        try {
            AuthenticatedUser user = supabaseAuthClient.verifyAccessToken(token);
            UsernamePasswordAuthenticationToken authentication =
                    new UsernamePasswordAuthenticationToken(
                            user,
                            null,
                            List.of(new SimpleGrantedAuthority("ROLE_USER"))
                    );
            SecurityContextHolder.getContext().setAuthentication(authentication);
            filterChain.doFilter(request, response);
        } catch (UnauthorizedException ex) {
            SecurityContextHolder.clearContext();
            String errorMessage = ex.getMessage();
            writeError(
                    response,
                    request,
                    SupabaseRestSupport.nn(HttpStatus.UNAUTHORIZED),
                    SupabaseRestSupport.nn(errorMessage == null ? "Authentication failed." : errorMessage)
            );
        } catch (DatabaseUnavailableException ex) {
            SecurityContextHolder.clearContext();
            String errorMessage = ex.getMessage();
            writeError(
                    response,
                    request,
                    SupabaseRestSupport.nn(HttpStatus.SERVICE_UNAVAILABLE),
                    SupabaseRestSupport.nn(errorMessage == null ? "Authentication service is unavailable." : errorMessage)
            );
        }
    }

    private void writeError(
            @NonNull HttpServletResponse response,
            @NonNull HttpServletRequest request,
            @NonNull HttpStatus status,
            @NonNull String message
    ) throws IOException {
        response.setStatus(status.value());
        response.setContentType(MediaType.APPLICATION_JSON_VALUE);
        ApiErrorResponse error = new ApiErrorResponse(
                status.value(),
                status.getReasonPhrase(),
                message,
                request.getRequestURI(),
                Instant.now()
        );
        objectMapper.writeValue(response.getWriter(), error);
    }
}
