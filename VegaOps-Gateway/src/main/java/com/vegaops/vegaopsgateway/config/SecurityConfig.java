package com.vegaops.vegaopsgateway.config;

import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.core.convert.converter.Converter;
import org.springframework.http.HttpMethod;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.security.authentication.AbstractAuthenticationToken;
import org.springframework.security.config.Customizer;
import org.springframework.security.config.annotation.web.reactive.EnableWebFluxSecurity;
import org.springframework.security.config.web.server.ServerHttpSecurity;
import org.springframework.security.core.GrantedAuthority;
import org.springframework.security.core.authority.SimpleGrantedAuthority;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.security.oauth2.server.resource.authentication.JwtAuthenticationConverter;
import org.springframework.security.oauth2.server.resource.authentication.ReactiveJwtAuthenticationConverterAdapter;
import org.springframework.security.web.server.SecurityWebFilterChain;
import org.springframework.security.web.server.ServerAuthenticationEntryPoint;
import org.springframework.security.web.server.authorization.ServerAccessDeniedHandler;
import org.springframework.security.web.server.util.matcher.NegatedServerWebExchangeMatcher;
import org.springframework.security.web.server.util.matcher.OrServerWebExchangeMatcher;
import org.springframework.security.web.server.util.matcher.ServerWebExchangeMatchers;
import org.springframework.web.cors.CorsConfiguration;
import org.springframework.web.cors.reactive.CorsConfigurationSource;
import org.springframework.web.cors.reactive.UrlBasedCorsConfigurationSource;
import reactor.core.publisher.Mono;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;

import java.nio.charset.StandardCharsets;
import java.util.ArrayList;
import java.util.Collection;
import java.util.Collections;
import java.util.HashSet;
import java.util.List;
import java.util.Map;
import java.util.Set;

@Configuration
@EnableWebFluxSecurity
public class SecurityConfig {

        private static final Logger log = LoggerFactory.getLogger(SecurityConfig.class);

        @Bean
        public SecurityWebFilterChain securityWebFilterChain(ServerHttpSecurity http) {
                http
                                .cors(Customizer.withDefaults())
                                .csrf(csrf -> csrf.disable())
                                // Disable OAuth2 resource server for all requests
                                // Authentication will be handled at service level
                                .authorizeExchange(exchanges -> exchanges
                                                // OPTIONS requests for CORS preflight
                                                .pathMatchers(HttpMethod.OPTIONS, "/**").permitAll()

                                                // WebSocket endpoints
                                                .pathMatchers("/ws/**").permitAll()

                                                // Public auth endpoints - NO JWT validation required
                                                .pathMatchers("/auth/login", "/auth/register", "/auth/mfa/verify",
                                                              "/auth/refresh", "/auth/social/**").permitAll()

                                                // User registration/login
                                                .pathMatchers("/users/register", "/users/login").permitAll()

                                                // Health & Actuator
                                                .pathMatchers("/actuator/**", "/health/**", "/fallback/**").permitAll()
                                                .pathMatchers("/*/health", "/*/info").permitAll()

                                                // Swagger UI & OpenAPI
                                                .pathMatchers("/swagger-ui/**", "/swagger-ui.html",
                                                                "/v3/api-docs/**", "/swagger-resources/**",
                                                                "/webjars/**").permitAll()
                                                .pathMatchers("/*/swagger-ui/**", "/*/swagger-ui.html",
                                                                "/*/v3/api-docs/**").permitAll()

                                                // Root and misc
                                                .pathMatchers("/", "/error", "/favicon.ico").permitAll()

                                                // Everything else passes through (services will validate)
                                                .anyExchange().permitAll());

                return http.build();
        }

        private ServerAuthenticationEntryPoint jwtAuthenticationEntryPoint() {
                return (exchange, ex) -> {
                        var response = exchange.getResponse();
                        response.setStatusCode(HttpStatus.UNAUTHORIZED);
                        response.getHeaders().setContentType(MediaType.APPLICATION_JSON);
                        String body = "{\"error\":\"Unauthorized\",\"message\":\"" +
                                        ex.getMessage().replace("\"", "'") +
                                        "\",\"status\":401}";
                        var buffer = response.bufferFactory()
                                        .wrap(body.getBytes(StandardCharsets.UTF_8));
                        return response.writeWith(Mono.just(buffer));
                };
        }

        private ServerAccessDeniedHandler accessDeniedHandler() {
                return (exchange, denied) -> {
                        var response = exchange.getResponse();
                        response.setStatusCode(HttpStatus.FORBIDDEN);
                        response.getHeaders().setContentType(MediaType.APPLICATION_JSON);
                        String body = "{\"error\":\"Forbidden\",\"message\":\"" +
                                        denied.getMessage().replace("\"", "'") +
                                        "\",\"status\":403}";
                        var buffer = response.bufferFactory().wrap(body.getBytes(StandardCharsets.UTF_8));
                        return response.writeWith(Mono.just(buffer));
                };
        }

        private Converter<Jwt, Mono<AbstractAuthenticationToken>> jwtAuthenticationConverter() {
                JwtAuthenticationConverter converter = new JwtAuthenticationConverter();
                converter.setJwtGrantedAuthoritiesConverter(this::extractAuthorities);
                return new ReactiveJwtAuthenticationConverterAdapter(converter);
        }

        @Bean
        public CorsConfigurationSource corsConfigurationSource() {
                CorsConfiguration config = new CorsConfiguration();
                config.setAllowedOriginPatterns(List.of(
                                "http://localhost:*",
                                "http://127.0.0.1:*",
                                "https://localhost:*",
                                "https://vegaops.company.local"));
                config.setAllowedMethods(List.of("GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"));
                config.setAllowedHeaders(List.of("*"));
                config.setExposedHeaders(List.of("Authorization", "Content-Disposition"));
                config.setAllowCredentials(true);
                config.setMaxAge(3600L);

                UrlBasedCorsConfigurationSource source = new UrlBasedCorsConfigurationSource();
                source.registerCorsConfiguration("/**", config);
                return source;
        }

        private Collection<GrantedAuthority> extractAuthorities(Jwt jwt) {
                Map<String, Object> realmAccess = jwt.getClaimAsMap("realm_access");

                if (realmAccess == null || !realmAccess.containsKey("roles")) {
                        return Collections.emptyList();
                }

                @SuppressWarnings("unchecked")
                List<String> roles = (List<String>) realmAccess.get("roles");

                if (roles == null) {
                        return Collections.emptyList();
                }

                Set<GrantedAuthority> authorities = new HashSet<>();
                for (String role : roles) {
                        String upper = role.toUpperCase();
                        authorities.add(new SimpleGrantedAuthority("ROLE_" + upper));

                        String snakeCase = role.replaceAll("([a-z])([A-Z])", "$1_$2").toUpperCase();
                        if (!snakeCase.equals(upper)) {
                                authorities.add(new SimpleGrantedAuthority("ROLE_" + snakeCase));
                        }
                }

                log.debug("JWT roles extracted: {} -> authorities: {}", roles, authorities);

                return new ArrayList<>(authorities);
        }
}
