package com.vegaops.vegaopsgateway.config;

import org.springframework.core.convert.converter.Converter;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.security.authentication.AbstractAuthenticationToken;
import org.springframework.security.config.annotation.web.reactive.EnableWebFluxSecurity;
import org.springframework.security.config.web.server.ServerHttpSecurity;
import org.springframework.security.core.GrantedAuthority;
import org.springframework.security.core.authority.SimpleGrantedAuthority;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.security.oauth2.server.resource.authentication.JwtAuthenticationConverter;
import org.springframework.security.oauth2.server.resource.authentication.ReactiveJwtAuthenticationConverterAdapter;
import org.springframework.security.web.server.SecurityWebFilterChain;
import reactor.core.publisher.Mono;

import java.util.Collection;
import java.util.Collections;
import java.util.List;
import java.util.Map;
import java.util.stream.Collectors;

@Configuration
@EnableWebFluxSecurity
public class SecurityConfig {
    @Bean
    public SecurityWebFilterChain securityWebFilterChain(ServerHttpSecurity http) {
        http
                .csrf(csrf -> csrf.disable())
                .authorizeExchange(exchanges -> exchanges
                        // Root and public endpoints
                        .pathMatchers("/").permitAll()
                        .pathMatchers("/error").permitAll()
                        .pathMatchers("/favicon.ico").permitAll()

                        // Health & Actuator
                        .pathMatchers("/actuator/**").permitAll()
                        .pathMatchers("/health/**").permitAll()
                        .pathMatchers("/fallback/**").permitAll()

                        // Swagger UI & OpenAPI - Allow all services
                        .pathMatchers("/swagger-ui/**", "/swagger-ui.html", "/swagger-ui/index.html").permitAll()
                        .pathMatchers("/swagger-resources/**").permitAll()
                        .pathMatchers("/v3/api-docs/**", "/v3/api-docs", "/v3/api-docs.yaml").permitAll()
                        .pathMatchers("/webjars/**").permitAll()

                        // Gateway Swagger aggregation - route to services
                        .pathMatchers("/*/swagger-ui/**", "/*/swagger-ui.html").permitAll()
                        .pathMatchers("/*/v3/api-docs/**", "/*/v3/api-docs").permitAll()
                        .pathMatchers("/**/swagger-ui/**").permitAll()
                        .pathMatchers("/**/v3/api-docs/**").permitAll()

                        // Identity Service - Role based
                        .pathMatchers("/api/v1/identity/**").hasAnyRole("HELPDESK_AGENT", "IT_ADMIN", "SUPER_ADMIN")

                        // Asset Service - Role based
                        .pathMatchers("/api/v1/assets/**").hasAnyRole("HELPDESK_AGENT", "IT_ADMIN", "SUPER_ADMIN")

                        // Bitlocker Service - IT Admin and above
                        .pathMatchers("/api/v1/bitlocker/**").hasAnyRole("IT_ADMIN", "SUPER_ADMIN")

                        // Audit Service - IT Admin and above
                        .pathMatchers("/api/v1/audit/**").hasAnyRole("IT_ADMIN", "SUPER_ADMIN")

                        // Ticket Service - All authenticated
                        .pathMatchers("/api/v1/tickets/**").hasAnyRole("HELPDESK_AGENT", "IT_ADMIN", "SUPER_ADMIN")

                        // Everything else requires authentication
                        .anyExchange().authenticated()
                )
                .oauth2ResourceServer(oauth2 -> oauth2
                        .jwt(jwt -> jwt.jwtAuthenticationConverter(jwtAuthenticationConverter()))
                );

        return http.build();
    }

    private Converter<Jwt, Mono<AbstractAuthenticationToken>> jwtAuthenticationConverter() {
        JwtAuthenticationConverter converter = new JwtAuthenticationConverter();
        converter.setJwtGrantedAuthoritiesConverter(this::extractAuthorities);
        return new ReactiveJwtAuthenticationConverterAdapter(converter);
    }

    private Collection<GrantedAuthority> extractAuthorities(Jwt jwt) {
        // Extract roles from realm_access.roles (Keycloak format)
        Map<String, Object> realmAccess = jwt.getClaimAsMap("realm_access");

        if (realmAccess == null || !realmAccess.containsKey("roles")) {
            return Collections.emptyList();
        }

        @SuppressWarnings("unchecked")
        List<String> roles = (List<String>) realmAccess.get("roles");

        if (roles == null) {
            return Collections.emptyList();
        }

        return roles.stream()
                .filter(role -> role.startsWith("HELPDESK") || role.startsWith("IT_") || role.startsWith("SUPER_"))
                .map(role -> new SimpleGrantedAuthority("ROLE_" + role))
                .collect(Collectors.toList());
    }
}
