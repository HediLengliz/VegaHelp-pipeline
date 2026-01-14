package com.vegaops.vegaopsidentityservice.config;

import io.swagger.v3.oas.models.Components;
import io.swagger.v3.oas.models.OpenAPI;
import io.swagger.v3.oas.models.info.Contact;
import io.swagger.v3.oas.models.info.Info;
import io.swagger.v3.oas.models.info.License;
import io.swagger.v3.oas.models.security.OAuthFlow;
import io.swagger.v3.oas.models.security.OAuthFlows;
import io.swagger.v3.oas.models.security.SecurityRequirement;
import io.swagger.v3.oas.models.security.SecurityScheme;
import io.swagger.v3.oas.models.servers.Server;
import io.swagger.v3.oas.models.tags.Tag;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;

import java.util.Arrays;
import java.util.List;

@Configuration
public class OpenAPIConfig {

    @Value("${spring.security.oauth2.resourceserver.jwt.issuer-uri:http://localhost:8180/realms/vegaops}")
    private String issuerUri;

    @Bean
    public OpenAPI identityServiceOpenAPI() {
        return new OpenAPI()
                .info(new Info()
                        .title("VegaOps Identity Service API")
                        .description("""
                                ## Identity Management Service
                                
                                This service provides comprehensive identity management capabilities for IT helpdesk operations:
                                
                                ### Features
                                - **AD Account Unlock** - Unlock locked Active Directory accounts
                                - **Password Reset** - Reset user passwords with secure temporary password generation
                                - **MFA Reset** - Reset Multi-Factor Authentication for users
                                - **Session Management** - View and terminate active user sessions
                                
                                ### Authentication
                                All endpoints require OAuth2/JWT authentication via Keycloak.
                                
                                ### Required Roles
                                - `HELPDESK_AGENT` - Basic identity operations
                                - `IT_ADMIN` - Full access to all operations
                                - `SUPER_ADMIN` - Administrative access
                                """)
                        .version("1.0.0")
                        .contact(new Contact()
                                .name("VegaOps Team")
                                .email("support@vegaops.com")
                                .url("https://vegaops.com"))
                        .license(new License()
                                .name("Proprietary")
                                .url("https://vegaops.com/license")))
                .servers(List.of(
                        new Server().url("http://localhost:8081").description("Local Development"),
                        new Server().url("http://localhost:8080/identity").description("Via API Gateway")))
                .tags(Arrays.asList(
                        new Tag().name("Identity Management")
                                .description("AD Unlock, Password Reset, MFA Reset, Session Management"),
                        new Tag().name("User Status")
                                .description("Check user account status and information")))
                .components(new Components()
                        .addSecuritySchemes("bearer-jwt", new SecurityScheme()
                                .type(SecurityScheme.Type.HTTP)
                                .scheme("bearer")
                                .bearerFormat("JWT")
                                .description("JWT token from Keycloak"))
                        .addSecuritySchemes("oauth2", new SecurityScheme()
                                .type(SecurityScheme.Type.OAUTH2)
                                .flows(new OAuthFlows()
                                        .authorizationCode(new OAuthFlow()
                                                .authorizationUrl(issuerUri + "/protocol/openid-connect/auth")
                                                .tokenUrl(issuerUri + "/protocol/openid-connect/token")))))
                .addSecurityItem(new SecurityRequirement().addList("bearer-jwt"));
    }
}

