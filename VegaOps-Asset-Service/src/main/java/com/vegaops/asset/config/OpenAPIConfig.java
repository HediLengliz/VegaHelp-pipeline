package com.vegaops.asset.config;

import io.swagger.v3.oas.models.Components;
import io.swagger.v3.oas.models.OpenAPI;
import io.swagger.v3.oas.models.info.Contact;
import io.swagger.v3.oas.models.info.Info;
import io.swagger.v3.oas.models.info.License;
import io.swagger.v3.oas.models.security.SecurityRequirement;
import io.swagger.v3.oas.models.security.SecurityScheme;
import io.swagger.v3.oas.models.servers.Server;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;

import java.util.List;

@Configuration
public class OpenAPIConfig {

    @Value("${spring.application.name:VegaOps-Asset-Service}")
    private String applicationName;

    @Bean
    public OpenAPI customOpenAPI() {
        final String securitySchemeName = "bearer-jwt";

        return new OpenAPI()
            .info(new Info()
                .title("VegaOps Asset Service API")
                .version("1.0.0")
                .description("""
                    # VegaOps IT Asset Management Service
                    
                    Comprehensive IT asset inventory and lifecycle management system.
                    
                    ## Features
                    
                    ### 🖥️ Asset Inventory
                    - Full hardware classification (CPU, RAM, Storage, GPU, Battery)
                    - WMI data integration
                    - Form factor detection (Laptop, Desktop, Workstation, Server)
                    
                    ### 🔐 BitLocker Key Management
                    - Secure storage of BitLocker recovery keys
                    - Audit trail for key access
                    - Multiple retrieval methods (Asset Tag, Hostname, Recovery Key ID)
                    
                    ### 📊 Lifecycle Management
                    - User assignment tracking
                    - Status management (Active, Deployed, Maintenance, Retired)
                    - Warranty tracking
                    
                    ### 📈 Analytics & Reports
                    - Dashboard statistics
                    - Department/location distribution
                    - Battery health monitoring
                    
                    ## Authentication
                    
                    This API uses **JWT Bearer tokens** from Keycloak.
                    
                    ### Required Roles
                    - `HELPDESK_ADMIN` - Full asset management access
                    - `IT_ADMIN` - Full access including deletion
                    - `ASSET_MANAGER` - Asset CRUD operations
                    - `HELPDESK_AGENT` - Read access + assignment
                    """)
                .contact(new Contact()
                    .name("VegaOps Team")
                    .email("support@vegaops.local")
                    .url("https://vegaops.company.local"))
                .license(new License()
                    .name("Proprietary")
                    .url("https://vegaops.company.local/license")))
            .servers(List.of(
                new Server()
                    .url("http://localhost:8084")
                    .description("Local Development Server"),
                new Server()
                    .url("http://gateway:8080/assets")
                    .description("Via API Gateway (Docker)"),
                new Server()
                    .url("https://api.vegaops.company.local/assets")
                    .description("Production Server")
            ))
            .addSecurityItem(new SecurityRequirement().addList(securitySchemeName))
            .components(new Components()
                .addSecuritySchemes(securitySchemeName,
                    new SecurityScheme()
                        .name(securitySchemeName)
                        .type(SecurityScheme.Type.HTTP)
                        .scheme("bearer")
                        .bearerFormat("JWT")
                        .description("JWT token obtained from Keycloak. Use the Authorization header with format: `Bearer <token>`")
                )
            );
    }
}

