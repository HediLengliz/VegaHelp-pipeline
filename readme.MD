# VegaOps - IT Operations Automation Platform

[![Spring Boot](https://img.shields.io/badge/Spring%20Boot-3.4.1-brightgreen.svg)](https://spring.io/projects/spring-boot)
[![Java](https://img.shields.io/badge/Java-17-orange.svg)](https://www.oracle.com/java/)
[![Spring Cloud](https://img.shields.io/badge/Spring%20Cloud-2024.0.0-blue.svg)](https://spring.io/projects/spring-cloud)
[![PostgreSQL](https://img.shields.io/badge/PostgreSQL-16-336791.svg)](https://www.postgresql.org/)
[![Keycloak](https://img.shields.io/badge/Keycloak-23.0-4D4D4D.svg)](https://www.keycloak.org/)

## 📋 Table of Contents
- [Overview](#overview)
- [Architecture](#architecture)
- [Features](#features)
- [Technology Stack](#technology-stack)
- [Microservices](#microservices)
- [Prerequisites](#prerequisites)
- [Installation & Setup](#installation--setup)
- [Configuration](#configuration)
- [API Documentation](#api-documentation)
- [Security](#security)
- [Integration](#integration)
- [Database Schema](#database-schema)
- [Monitoring & Health Checks](#monitoring--health-checks)
- [Development Guide](#development-guide)
- [Deployment](#deployment)
- [Troubleshooting](#troubleshooting)
- [Future Enhancements](#future-enhancements)
- [License](#license)

## 🎯 Overview

**VegaOps** is a secure internal automation portal designed to streamline essential IT operations including user management, security enforcement, and asset tracking. Built with a microservices architecture using Spring Boot and Spring Cloud, it provides a robust, scalable platform for automating critical IT workflows.

The platform is designed to be accessible via VPN, ensuring secure access to sensitive operations such as Active Directory account unlocking, password resets, MFA management, and session control.

### Key Objectives
- **Automation**: Reduce manual IT operations through automated workflows
- **Security**: Enforce strong security policies with comprehensive audit trails
- **Integration**: Seamlessly integrate with Microsoft Active Directory, Azure AD, and third-party tools
- **Scalability**: Microservices architecture enables independent scaling of services
- **Compliance**: Maintain detailed audit logs for compliance and security reviews

## 🏗️ Architecture

VegaOps follows a **microservices architecture** pattern with the following components:

```
┌─────────────────────────────────────────────────────────────────┐
│                          API Gateway                             │
│                      (Port 8080)                                 │
│        Routing, Load Balancing, Circuit Breaking                │
└────────────────────────┬────────────────────────────────────────┘
                         │
        ┌────────────────┼────────────────┐
        │                │                │
┌───────▼───────┐ ┌─────▼──────┐ ┌──────▼───────┐
│   Identity    │ │   Asset    │ │   Ticket     │
│   Service     │ │  Service   │ │   Service    │
│  (Port 8081)  │ │  (Future)  │ │  (Future)    │
└───────┬───────┘ └────────────┘ └──────────────┘
        │
        │     ┌──────────────────────┐
        ├────►│   Config Server      │
        │     │    (Port 8888)       │
        │     └──────────────────────┘
        │
        │     ┌──────────────────────┐
        ├────►│  Service Discovery   │
        │     │  (Eureka: 8761)      │
        │     └──────────────────────┘
        │
        │     ┌──────────────────────┐
        ├────►│    PostgreSQL        │
        │     │    (Port 5432)       │
        │     └──────────────────────┘
        │
        │     ┌──────────────────────┐
        └────►│     Keycloak         │
              │    (Port 8180)       │
              └──────────────────────┘
```

### Architecture Patterns Used
- **Service Discovery**: Netflix Eureka for dynamic service registration and discovery
- **API Gateway**: Spring Cloud Gateway for routing, load balancing, and circuit breaking
- **Centralized Configuration**: Spring Cloud Config Server for externalized configuration
- **Authentication & Authorization**: OAuth 2.0/OIDC with Keycloak
- **Circuit Breaker**: Resilience4j for fault tolerance
- **Database per Service**: Each microservice has its own PostgreSQL database

## ✨ Features

### Current Features (v0.0.1-SNAPSHOT)

#### Identity Management Service
- **Active Directory Account Unlock**: Unlock locked user accounts
- **Password Reset**: Generate temporary passwords with configurable complexity
- **MFA Reset**: Reset multi-factor authentication for users
- **Session Management**: View and terminate active user sessions
- **User Status Queries**: Check account status, lockout information, and session details
- **Comprehensive Audit Logging**: Track all identity operations with full context

#### Infrastructure Services
- **Service Discovery**: Automatic service registration and health monitoring
- **API Gateway**: Single entry point with intelligent routing
- **Centralized Configuration**: Dynamic configuration management without restarts
- **OAuth 2.0 Security**: Token-based authentication and authorization

### Planned Features
- **Asset Service**: IT asset tracking and management
- **BitLocker Service**: BitLocker key recovery and management
- **Ticket Service**: IT helpdesk ticket management
- **Audit Service**: Dedicated audit log analysis and reporting
- **Notification Service**: Multi-channel notification system (Email, SMS, Teams)

## 🛠️ Technology Stack

### Backend Framework
- **Spring Boot 3.4.1**: Core application framework
- **Spring Cloud 2024.0.0**: Microservices infrastructure
- **Java 17**: Programming language

### Microservices Components
- **Spring Cloud Netflix Eureka**: Service discovery
- **Spring Cloud Config**: Centralized configuration management
- **Spring Cloud Gateway**: API gateway and routing
- **Resilience4j**: Circuit breaker and fault tolerance

### Data & Security
- **PostgreSQL 16**: Relational database
- **Flyway**: Database migration and versioning
- **Spring Data JPA**: Data access layer with Hibernate
- **Spring Security OAuth2**: Resource server security
- **Keycloak 23.0**: Identity and access management

### Integration & Communication
- **Spring WebFlux**: Reactive HTTP client for external APIs
- **Microsoft Graph API**: Azure AD integration
- **SuperOps RMM**: Remote monitoring and management integration

### Development Tools
- **Lombok**: Reduce boilerplate code
- **Maven**: Build and dependency management
- **SpringDoc OpenAPI 3**: API documentation (Swagger UI)
- **Docker & Docker Compose**: Containerization

### DevOps & Monitoring
- **Spring Boot Actuator**: Application monitoring and health checks
- **MailDev**: Local email testing
- **Docker**: Container orchestration

## 🎛️ Microservices

### 1. VegaOps-Discovery (Service Registry)
**Port**: 8761  
**Purpose**: Netflix Eureka Server for service registration and discovery

**Key Features**:
- Automatic service registration
- Health monitoring
- Load balancing support
- Self-preservation mode (disabled in dev)

**Endpoints**:
- Dashboard: `http://localhost:8761`
- Health: `http://localhost:8761/actuator/health`

---

### 2. VegaOps-ConfigServer (Configuration Management)
**Port**: 8888  
**Purpose**: Centralized configuration management for all microservices

**Key Features**:
- Native file-based configuration
- Environment-specific configurations
- Dynamic configuration refresh
- Version-controlled configuration files

**Configuration Files**:
- `application.yml`: Common configuration
- `vegaops-gateway.yml`: Gateway-specific config
- `vegaops-identity-service.yml`: Identity service config

**Endpoints**:
- Config: `http://localhost:8888/{service-name}/{profile}`
- Health: `http://localhost:8888/actuator/health`

---

### 3. VegaOps-Gateway (API Gateway)
**Port**: 8080  
**Purpose**: Single entry point for all client requests

**Key Features**:
- Request routing to microservices
- Load balancing with service discovery
- Circuit breaker integration
- CORS configuration
- Global filters and predicates
- JWT token validation

**Routing Rules**:
- `/api/v1/identity/**` → Identity Service
- `/identity/swagger-ui/**` → Identity Service Swagger

**Circuit Breaker Configuration**:
- Sliding window size: 10 calls
- Failure rate threshold: 50%
- Wait duration in open state: 10s

---

### 4. VegaOps-Identity-Service (Core Service)
**Port**: 8081  
**Purpose**: User identity and access management operations

**Key Features**:
- Active Directory account unlocking
- Secure password reset with complexity rules
- MFA device reset
- Session management and termination
- User status queries
- Comprehensive audit logging
- Integration with Microsoft Graph API
- Integration with SuperOps RMM (optional)

**API Endpoints**:
- `GET /api/v1/identity/users/{userIdentifier}/status` - Get user account status
- `POST /api/v1/identity/users/unlock` - Unlock AD account
- `POST /api/v1/identity/users/password/reset` - Reset user password
- `POST /api/v1/identity/users/mfa/reset` - Reset user MFA
- `GET /api/v1/identity/users/{userIdentifier}/sessions` - Get active sessions
- `POST /api/v1/identity/users/{userIdentifier}/sessions/terminate` - Terminate all sessions

**Security Policies**:
- Password minimum length: 12 characters
- Requires: uppercase, lowercase, digit, special character
- Password history: 5 passwords
- Account lockout: 5 attempts, 30 minutes duration
- Session idle timeout: 30 minutes
- Audit retention: 365 days

**Database**: `vegaops_identity`

**Swagger UI**: `http://localhost:8081/swagger-ui.html`

---

## 📦 Prerequisites

### Required Software
- **Java 17** or higher ([Download](https://adoptium.net/))
- **Maven 3.8+** ([Download](https://maven.apache.org/download.cgi))
- **Docker Desktop** ([Download](https://www.docker.com/products/docker-desktop))
- **Docker Compose** (included with Docker Desktop)
- **Git** ([Download](https://git-scm.com/downloads))

### Optional Tools
- **IntelliJ IDEA** or **VS Code** with Java extensions
- **Postman** or similar API testing tool
- **pgAdmin** for PostgreSQL management

### External Services (for Production)
- **Microsoft Azure AD** (for Graph API integration)
  - Tenant ID
  - Client ID
  - Client Secret with appropriate permissions
- **SuperOps RMM** (optional for advanced automation)
  - API Key
  - Organization ID

## 🚀 Installation & Setup

### 1. Clone the Repository
```bash
git clone https://github.com/your-org/VegaOps.git
cd VegaOps
```

### 2. Build All Microservices
```bash
# Clean and build all modules
mvn clean install -DskipTests

# Or build individual services
cd VegaOps-Discovery && mvn clean install
cd ../VegaOps-ConfigServer && mvn clean install
cd ../VegaOps-Gateway && mvn clean install
cd ../VegaOps-Identity-Service && mvn clean install
```

### 3. Start Infrastructure with Docker Compose
```bash
# Start all services
docker-compose up -d

# View logs
docker-compose logs -f

# Check service status
docker-compose ps
```

### 4. Verify Services are Running

**Service Registry (Eureka)**:  
Open `http://localhost:8761` - All services should be registered

**Config Server**:  
```bash
curl http://localhost:8888/VegaOps-Gateway/default
```

**Keycloak Admin**:  
Open `http://localhost:8180` - Login with `vegaadmin` / `vegaOPS@159`

**API Gateway**:  
```bash
curl http://localhost:8080/actuator/health
```

**Identity Service Swagger**:  
Open `http://localhost:8080/identity/swagger-ui.html`

**MailDev** (Email Testing):  
Open `http://localhost:1080`

### 5. Initialize Keycloak Realm

1. Login to Keycloak at `http://localhost:8180`
2. Create a realm named `vegaops`
3. Configure clients, roles, and users as needed
4. Configure realm settings for JWT tokens

### 6. Database Access

**PostgreSQL Connection**:
- Host: `localhost`
- Port: `5432`
- Username: `vegaops`
- Password: `vegaOPS@159`

**Databases**:
- `keycloak` - Keycloak data
- `vegaops_identity` - Identity service data
- `vegaops_ticket` - Ticket service (future)
- `vegaops_audit` - Audit service (future)
- `vegaops_asset` - Asset service (future)

## ⚙️ Configuration

### Environment Variables

#### Docker Compose Environment
All services are configured via environment variables in [docker-compose.yml](docker-compose.yml):

**Identity Service**:
```yaml
EUREKA_URL: http://discovery:8761/eureka/
CONFIG_URL: http://config:8888
DB_HOST: postgres
DB_PORT: 5432
DB_NAME: vegaops_identity
DB_USERNAME: vegaops
DB_PASSWORD: vegaOPS@159
KEYCLOAK_URL: http://keycloak:8080
KEYCLOAK_REALM: vegaops
MSGRAPH_ENABLED: "true"
AZURE_TENANT_ID: your-tenant-id
AZURE_CLIENT_ID: your-client-id
AZURE_CLIENT_SECRET: your-client-secret
```

#### Local Development (without Docker)
Create `application-local.yml` files in each service's resources folder:

**VegaOps-Identity-Service/src/main/resources/application-local.yml**:
```yaml
spring:
  datasource:
    url: jdbc:postgresql://localhost:5432/vegaops_identity
    username: vegaops
    password: vegaOPS@159
  security:
    oauth2:
      resourceserver:
        jwt:
          issuer-uri: http://localhost:8180/realms/vegaops

integration:
  msgraph:
    enabled: true
    tenant-id: ${AZURE_TENANT_ID}
    client-id: ${AZURE_CLIENT_ID}
    client-secret: ${AZURE_CLIENT_SECRET}
```

### Configuration Files Structure
```
VegaOps-ConfigServer/src/main/resources/config/
├── application.yml                    # Common config for all services
├── vegaops-gateway.yml               # Gateway-specific configuration
└── vegaops-identity-service.yml      # Identity service configuration
```

## 📚 API Documentation

### Swagger UI
All microservices expose OpenAPI 3.0 documentation:

- **Identity Service**: `http://localhost:8080/identity/swagger-ui.html`
- **Direct Access** (dev): `http://localhost:8081/swagger-ui.html`

### Sample API Requests

#### Get User Status
```bash
curl -X GET "http://localhost:8080/api/v1/identity/users/john.doe@company.com/status" \
  -H "Authorization: Bearer {access_token}"
```

#### Unlock User Account
```bash
curl -X POST "http://localhost:8080/api/v1/identity/users/unlock" \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer {access_token}" \
  -d '{
    "userIdentifier": "john.doe@company.com",
    "reason": "User reported unable to login",
    "ticketNumber": "INC-12345"
  }'
```

#### Reset Password
```bash
curl -X POST "http://localhost:8080/api/v1/identity/users/password/reset" \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer {access_token}" \
  -d '{
    "userIdentifier": "john.doe@company.com",
    "reason": "User forgot password",
    "ticketNumber": "INC-12346",
    "notifyUser": true
  }'
```

#### Get Active Sessions
```bash
curl -X GET "http://localhost:8080/api/v1/identity/users/john.doe@company.com/sessions" \
  -H "Authorization: Bearer {access_token}"
```

## 🔒 Security

### Authentication & Authorization
- **OAuth 2.0 / OIDC** with Keycloak
- **JWT Bearer Tokens** for API access
- **Role-Based Access Control (RBAC)**
- **Resource Server Security** on all microservices

### Security Features
- **Password Complexity Enforcement**:
  - Minimum 12 characters
  - Requires: uppercase, lowercase, digit, special character
  - Password history tracking (last 5 passwords)

- **Account Lockout Policy**:
  - Maximum 5 failed attempts
  - 30-minute lockout duration

- **Session Management**:
  - Maximum 5 concurrent sessions per user
  - 30-minute idle timeout
  - Force logout capability

- **Audit Logging**:
  - All operations logged with full context
  - Retention period: 365 days
  - High-risk action tracking
  - IP address and user agent logging

### API Security
All API endpoints require:
- Valid JWT token from Keycloak
- Appropriate role/permission
- Request validation

### Network Security
- **VPN Access Required** (production)
- **Internal Network Only**
- **Docker Network Isolation**
- **TLS/SSL** for production deployments

## 🔗 Integration

### Microsoft Graph API (Azure AD)
**Purpose**: Manage users, groups, and authentication in Azure Active Directory

**Configuration**:
```yaml
integration:
  msgraph:
    enabled: true
    tenant-id: ${AZURE_TENANT_ID}
    client-id: ${AZURE_CLIENT_ID}
    client-secret: ${AZURE_CLIENT_SECRET}
    base-url: https://graph.microsoft.com/v1.0
```

**Required Azure AD App Permissions**:
- `User.ReadWrite.All`
- `Directory.ReadWrite.All`
- `UserAuthenticationMethod.ReadWrite.All`

**Operations Supported**:
- User account unlock
- Password reset
- MFA device management
- User status queries
- Session termination

### SuperOps RMM (Optional)
**Purpose**: Execute PowerShell scripts on domain controllers for advanced AD operations

**Configuration**:
```yaml
integration:
  superops:
    enabled: ${SUPEROPS_ENABLED:false}
    api-url: https://api.superops.ai/graphql
    api-key: ${SUPEROPS_API_KEY}
    org-id: ${SUPEROPS_ORG_ID}
    dc-asset-id: ${SUPEROPS_DC_ASSET_ID}
```

**Use Cases**:
- Direct Active Directory operations
- Complex AD queries
- GPO-based operations
- Legacy AD environments

### LDAP (Optional)
**Purpose**: Direct LDAP connectivity for on-premises Active Directory

**Configuration**:
```yaml
integration:
  ldap:
    enabled: false
    url: ldaps://dc01.company.local:636
    base-dn: DC=company,DC=local
    user-search-base: OU=Users
```

## 🗄️ Database Schema

### Identity Service Database (`vegaops_identity`)

**Tables**:
- `audit_log` - Comprehensive audit trail
- `password_history` - Password change tracking
- `user_sessions` - Active session management
- `lockout_events` - Account lockout tracking
- `flyway_schema_history` - Database migration tracking

**Migrations**: Located in `VegaOps-Identity-Service/src/main/resources/db/migration/`

## 📊 Monitoring & Health Checks

### Spring Boot Actuator Endpoints

All services expose health and monitoring endpoints:

**Identity Service**:
```bash
# Health check
curl http://localhost:8081/actuator/health

# Detailed health
curl http://localhost:8081/actuator/health | jq

# Metrics
curl http://localhost:8081/actuator/metrics

# Info
curl http://localhost:8081/actuator/info
```

**Gateway**:
```bash
curl http://localhost:8080/actuator/health
```

**Discovery**:
```bash
curl http://localhost:8761/actuator/health
```

**Config Server**:
```bash
curl http://localhost:8888/actuator/health
```

### Docker Health Checks

All containers have health checks configured:
```bash
# Check service health
docker-compose ps

# View service logs
docker-compose logs -f identity-service

# Check specific container health
docker inspect --format='{{json .State.Health}}' vegaops-identity | jq
```

### Database Health
```bash
# Check PostgreSQL container
docker exec vegaops-postgres pg_isready -U vegaops
```

## 💻 Development Guide

### Running Locally (Development Mode)

#### Option 1: Run with Docker Compose (Recommended)
```bash
# Build and start all services
mvn clean install -DskipTests
docker-compose up --build
```

#### Option 2: Run Services Individually
```bash
# Terminal 1: Start PostgreSQL, Keycloak, MailDev
docker-compose up postgres keycloak maildev

# Terminal 2: Discovery Service
cd VegaOps-Discovery
mvn spring-boot:run

# Terminal 3: Config Server
cd VegaOps-ConfigServer
mvn spring-boot:run

# Terminal 4: Gateway
cd VegaOps-Gateway
mvn spring-boot:run -Dspring-boot.run.profiles=local

# Terminal 5: Identity Service
cd VegaOps-Identity-Service
mvn spring-boot:run -Dspring-boot.run.profiles=local
```

### Hot Reload (Spring Boot DevTools)
Add to your service's `pom.xml`:
```xml
<dependency>
    <groupId>org.springframework.boot</groupId>
    <artifactId>spring-boot-devtools</artifactId>
    <optional>true</optional>
</dependency>
```

### Testing

#### Unit Tests
```bash
# Test all modules
mvn test

# Test specific service
cd VegaOps-Identity-Service
mvn test
```

#### Integration Tests
```bash
mvn verify
```

#### Manual API Testing
Use Postman collection (to be created) or Swagger UI at:
`http://localhost:8080/identity/swagger-ui.html`

### Code Quality

#### Format Code
```bash
mvn spring-javaformat:apply
```

#### Static Analysis
```bash
mvn checkstyle:check
```

### Database Migrations

#### Create New Migration
1. Create SQL file in `src/main/resources/db/migration/`
2. Follow naming convention: `V{version}__{description}.sql`
   - Example: `V2__add_mfa_reset_audit.sql`

#### Apply Migrations
Migrations run automatically on application startup. To manually apply:
```bash
mvn flyway:migrate
```

#### Rollback (Development Only)
```bash
mvn flyway:clean  # WARNING: Drops all objects in schema
mvn flyway:migrate
```

## 🚢 Deployment

### Production Deployment Checklist

#### Pre-Deployment
- [ ] Update all environment variables for production
- [ ] Configure production Keycloak realm
- [ ] Set up production PostgreSQL database
- [ ] Configure Azure AD app registration
- [ ] Set up VPN access
- [ ] Configure SSL/TLS certificates
- [ ] Review and update CORS settings
- [ ] Set strong database passwords
- [ ] Configure backup strategy
- [ ] Set up monitoring and alerting

#### Environment Variables (Production)
```bash
# Database
DB_HOST=prod-postgres.internal
DB_PASSWORD=<strong-password>

# Keycloak
KEYCLOAK_URL=https://keycloak.company.local
KEYCLOAK_ADMIN_PASSWORD=<strong-password>

# Azure AD
AZURE_TENANT_ID=<production-tenant-id>
AZURE_CLIENT_ID=<production-client-id>
AZURE_CLIENT_SECRET=<production-secret>

# Disable development features
EUREKA_SELF_PRESERVATION=true
SPRING_PROFILES_ACTIVE=prod
```

#### Docker Production Build
```bash
# Build production images
docker-compose -f docker-compose.prod.yml build

# Start services
docker-compose -f docker-compose.prod.yml up -d
```

### Kubernetes Deployment (Future)
Kubernetes manifests and Helm charts will be added in future releases.

## 🐛 Troubleshooting

### Common Issues

#### Services Not Registering with Eureka
**Symptoms**: Services not visible in Eureka dashboard

**Solutions**:
1. Check Discovery service is running: `http://localhost:8761`
2. Verify `EUREKA_URL` environment variable
3. Check service logs: `docker-compose logs [service-name]`
4. Ensure services can reach Discovery on the network

#### Database Connection Failures
**Symptoms**: `PSQLException` or connection timeout errors

**Solutions**:
1. Check PostgreSQL is running: `docker-compose ps postgres`
2. Verify database credentials
3. Check database exists: `docker exec -it vegaops-postgres psql -U vegaops -l`
4. Review connection pool settings in configuration

#### Keycloak JWT Token Errors
**Symptoms**: 401 Unauthorized or invalid token errors

**Solutions**:
1. Verify Keycloak realm `vegaops` exists
2. Check `issuer-uri` matches Keycloak configuration
3. Ensure token hasn't expired
4. Verify client configuration in Keycloak

#### Config Server Not Loading Configuration
**Symptoms**: Services using default configuration instead of Config Server

**Solutions**:
1. Check Config Server is running: `curl http://localhost:8888/actuator/health`
2. Verify `CONFIG_URL` environment variable
3. Test configuration: `curl http://localhost:8888/{service-name}/default`
4. Check configuration files exist in `config/` directory

### Debug Mode

Enable debug logging for specific packages:

**application.yml**:
```yaml
logging:
  level:
    com.vegaops: DEBUG
    org.springframework.cloud: DEBUG
    org.springframework.web: DEBUG
```

### Get Help

1. Check service logs: `docker-compose logs -f [service-name]`
2. Review health endpoints
3. Check Eureka dashboard for service status
4. Review audit logs in database
5. Enable debug logging



## 📄 License

This project is proprietary software developed for internal use only.



*Last Updated: January 2026*
