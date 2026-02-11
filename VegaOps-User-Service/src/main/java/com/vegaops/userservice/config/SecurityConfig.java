package com.vegaops.userservice.config;

import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.security.config.Customizer;
import org.springframework.security.config.annotation.method.configuration.EnableMethodSecurity;
import org.springframework.security.config.annotation.web.builders.HttpSecurity;
import org.springframework.security.config.annotation.web.configuration.EnableWebSecurity;
import org.springframework.security.config.http.SessionCreationPolicy;
import org.springframework.security.oauth2.server.resource.authentication.JwtAuthenticationConverter;
import org.springframework.security.oauth2.server.resource.authentication.JwtGrantedAuthoritiesConverter;
import org.springframework.security.web.SecurityFilterChain;

@Configuration
@EnableWebSecurity
@EnableMethodSecurity
public class SecurityConfig {

        @Bean
        public SecurityFilterChain filterChain(HttpSecurity http) throws Exception {
                http
                                .csrf(csrf -> csrf.disable())
                                .sessionManagement(session -> session.sessionCreationPolicy(SessionCreationPolicy.STATELESS))
                                // Gateway performs authentication/authorization, but we still
                                // need to parse the JWT so controllers can access user info.
                                .oauth2ResourceServer(oauth2 -> oauth2
                                                .jwt(jwt -> jwt.jwtAuthenticationConverter(jwtAuthenticationConverter())))
                                .authorizeHttpRequests(auth -> auth
                                                .requestMatchers("/auth/**", "/users/register", "/users/login",
                                                                "/actuator/**", "/swagger-ui/**", "/v3/api-docs/**")
                                                .permitAll()
                                                .anyRequest().permitAll());

                return http.build();
        }

        @Bean
        public JwtAuthenticationConverter jwtAuthenticationConverter() {
                JwtAuthenticationConverter converter = new JwtAuthenticationConverter();
                converter.setJwtGrantedAuthoritiesConverter(jwt -> {
                        java.util.Set<org.springframework.security.core.GrantedAuthority> authorities = new java.util.HashSet<>();
                        java.util.Map<String, Object> realmAccess = jwt.getClaimAsMap("realm_access");
                        if (realmAccess != null && realmAccess.containsKey("roles")) {
                                @SuppressWarnings("unchecked")
                                java.util.List<String> roles = (java.util.List<String>) realmAccess.get("roles");
                                if (roles != null) {
                                        for (String role : roles) {
                                                // Original: SUPER_ADMIN -> ROLE_SUPER_ADMIN
                                                authorities.add(new org.springframework.security.core.authority.SimpleGrantedAuthority("ROLE_" + role));
                                                // Uppercase: super_admin -> ROLE_SUPER_ADMIN
                                                authorities.add(new org.springframework.security.core.authority.SimpleGrantedAuthority("ROLE_" + role.toUpperCase()));
                                                // Lowercase no underscore: SUPER_ADMIN -> ROLE_superadmin
                                                authorities.add(new org.springframework.security.core.authority.SimpleGrantedAuthority("ROLE_" + role.replace("_", "").toLowerCase()));
                                                // CamelCase: SUPER_ADMIN -> ROLE_superAdmin, IT_SUPPORT -> ROLE_itSupport
                                                authorities.add(new org.springframework.security.core.authority.SimpleGrantedAuthority("ROLE_" + toCamelCase(role)));
                                                // Title case: SUPER_ADMIN -> ROLE_Super_Admin
                                                // Also just the capitalized form: ROLE_Admin, ROLE_Manager, ROLE_User
                                                String capitalized = role.substring(0, 1).toUpperCase() + role.substring(1).toLowerCase().replace("_", "");
                                                authorities.add(new org.springframework.security.core.authority.SimpleGrantedAuthority("ROLE_" + capitalized));
                                        }
                                }
                        }
                        return new java.util.ArrayList<>(authorities);
                });
                return converter;
        }

        private String toCamelCase(String role) {
                String[] parts = role.split("_");
                StringBuilder sb = new StringBuilder(parts[0].toLowerCase());
                for (int i = 1; i < parts.length; i++) {
                        sb.append(parts[i].substring(0, 1).toUpperCase());
                        sb.append(parts[i].substring(1).toLowerCase());
                }
                return sb.toString();
        }
}