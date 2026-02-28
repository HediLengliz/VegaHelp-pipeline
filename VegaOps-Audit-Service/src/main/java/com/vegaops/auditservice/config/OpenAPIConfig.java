package com.vegaops.auditservice.config;

import io.swagger.v3.oas.models.Components;
import io.swagger.v3.oas.models.OpenAPI;
import io.swagger.v3.oas.models.info.Contact;
import io.swagger.v3.oas.models.info.Info;
import io.swagger.v3.oas.models.info.License;
import io.swagger.v3.oas.models.security.SecurityRequirement;
import io.swagger.v3.oas.models.security.SecurityScheme;
import io.swagger.v3.oas.models.servers.Server;
import io.swagger.v3.oas.models.tags.Tag;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;

import java.util.Arrays;
import java.util.List;

@Configuration
public class OpenAPIConfig {

    @Bean
    public OpenAPI auditServiceOpenAPI() {
        return new OpenAPI()
                .info(new Info()
                        .title("VegaOps Audit Service API")
                        .description("""
                                ## Audit & Compliance Service
                                
                                Centralized audit logging and compliance reporting service for VegaOps platform.
                                
                                ### Features
                                - **Audit Logging** - Capture and store all system events
                                - **Full-Text Search** - Search audit logs with Elasticsearch
                                - **Compliance Reports** - Generate compliance reports
                                - **Real-time Analytics** - Dashboard statistics and metrics
                                
                                ### Event Sources
                                - Identity Service (login, password reset, MFA)
                                - Ticket Service (ticket operations)
                                - Asset Service (asset management)
                                
                                ### Data Retention
                                - Default: 365 days
                                - Compliance data: Configurable
                                
                                ### Required Roles
                                - `IT_ADMIN` - View audit logs and reports
                                - `SUPER_ADMIN` - Full access including configuration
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
                        new Server().url("http://localhost:8083").description("Local Development"),
                        new Server().url("http://localhost:8080/audit").description("Via API Gateway")))
                .tags(Arrays.asList(
                        new Tag().name("Audit Logs")
                                .description("Query and manage audit log entries"),
                        new Tag().name("Search")
                                .description("Full-text search across audit logs"),
                        new Tag().name("Compliance")
                                .description("Compliance reporting and analytics"),
                        new Tag().name("Statistics")
                                .description("Audit statistics and dashboard data")))
                .components(new Components()
                        .addSecuritySchemes("bearer-jwt", new SecurityScheme()
                                .type(SecurityScheme.Type.HTTP)
                                .scheme("bearer")
                                .bearerFormat("JWT")
                                .description("JWT token from Keycloak")))
                .addSecurityItem(new SecurityRequirement().addList("bearer-jwt"));
    }
}

