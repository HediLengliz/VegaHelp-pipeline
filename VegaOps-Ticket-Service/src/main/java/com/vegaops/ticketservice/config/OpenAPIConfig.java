package com.vegaops.ticketservice.config;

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
    public OpenAPI ticketServiceOpenAPI() {
        return new OpenAPI()
                .info(new Info()
                        .title("VegaOps Ticket Service API")
                        .description("""
                                ## IT Helpdesk Ticketing System
                                
                                Complete ticketing solution for IT helpdesk operations with SLA management.
                                
                                ### Features
                                - **Ticket CRUD** - Create, read, update, delete tickets
                                - **Ticket Assignment** - Assign tickets to agents
                                - **Status Management** - Track ticket lifecycle (OPEN → RESOLVED → CLOSED)
                                - **Priority Handling** - LOW, MEDIUM, HIGH, CRITICAL priorities
                                - **Comments** - Add internal and public comments
                                - **Attachments** - File uploads for tickets
                                - **SLA Tracking** - Response and resolution SLA monitoring
                                - **Related Tickets** - Link related tickets together
                                
                                ### Ticket Types
                                - `INCIDENT` - Break/fix issues
                                - `SERVICE_REQUEST` - Standard requests
                                - `CHANGE_REQUEST` - Infrastructure changes
                                - `PROBLEM` - Root cause investigation
                                
                                ### Ticket Statuses
                                - `OPEN` - Newly created
                                - `IN_PROGRESS` - Being worked on
                                - `PENDING` - Awaiting response
                                - `ON_HOLD` - Temporarily paused
                                - `RESOLVED` - Solution provided
                                - `CLOSED` - Completed
                                
                                ### Required Roles
                                - `HELPDESK_AGENT` - Create and manage tickets
                                - `IT_ADMIN` - Full ticket access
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
                        new Server().url("http://localhost:8082").description("Local Development"),
                        new Server().url("http://localhost:8080/tickets").description("Via API Gateway")))
                .tags(Arrays.asList(
                        new Tag().name("Tickets")
                                .description("Core ticket operations - CRUD, status, priority"),
                        new Tag().name("Comments")
                                .description("Ticket comments and communication"),
                        new Tag().name("Attachments")
                                .description("File attachments for tickets"),
                        new Tag().name("Assignment")
                                .description("Ticket assignment to agents"),
                        new Tag().name("SLA")
                                .description("Service Level Agreement tracking"),
                        new Tag().name("Statistics")
                                .description("Ticket statistics and dashboard data")))
                .components(new Components()
                        .addSecuritySchemes("bearer-jwt", new SecurityScheme()
                                .type(SecurityScheme.Type.HTTP)
                                .scheme("bearer")
                                .bearerFormat("JWT")
                                .description("JWT token from Keycloak")))
                .addSecurityItem(new SecurityRequirement().addList("bearer-jwt"));
    }
}

