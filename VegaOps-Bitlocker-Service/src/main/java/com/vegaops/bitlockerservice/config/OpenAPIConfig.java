package com.vegaops.bitlockerservice.config;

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
    public OpenAPI bitlockerServiceOpenAPI() {
        return new OpenAPI()
                .info(new Info()
                        .title("VegaOps BitLocker Service API")
                        .description("""
                                ## BitLocker Recovery Key Management Service

                                This service retrieves and manages BitLocker recovery keys from Active Directory via SuperOps RMM.

                                ### Features
                                - **Recovery Key Retrieval** - Get BitLocker recovery keys for any domain-joined computer
                                - **Audit Logging** - All key retrievals are logged for compliance
                                - **Key History** - Track all recovery key lookups

                                ### Authentication
                                All endpoints are secured via the API Gateway (JWT/OAuth2).

                                ### Required Roles
                                - `IT_SUPPORT` - Standard BitLocker operations
                                - `ADMIN` - Full access to BitLocker operations
                                - `SUPERADMIN` - Administrative access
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
                        new Server().url("http://localhost:8086").description("Local Development"),
                        new Server().url("http://localhost:8080/bitlocker").description("Via API Gateway")))
                .tags(Arrays.asList(
                        new Tag().name("BitLocker Management")
                                .description("BitLocker recovery key retrieval and audit"),
                        new Tag().name("Audit")
                                .description("BitLocker operation audit logs")))
                .components(new Components()
                        .addSecuritySchemes("bearer-jwt", new SecurityScheme()
                                .type(SecurityScheme.Type.HTTP)
                                .scheme("bearer")
                                .bearerFormat("JWT")
                                .description("JWT token from Keycloak")))
                .addSecurityItem(new SecurityRequirement().addList("bearer-jwt"));
    }
}
