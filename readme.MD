# VegaOps - IT Operations Automation Platform

[![Spring Boot](https://img.shields.io/badge/Spring%20Boot-3.4.1-brightgreen.svg)](https://spring.io/projects/spring-boot)
[![Java](https://img.shields.io/badge/Java-17-orange.svg)](https://www.oracle.com/java/)
[![Spring Cloud](https://img.shields.io/badge/Spring%20Cloud-2024.0.0-blue.svg)](https://spring.io/projects/spring-cloud)
[![PostgreSQL](https://img.shields.io/badge/PostgreSQL-16-336791.svg)](https://www.postgresql.org/)
[![Elasticsearch](https://img.shields.io/badge/Elasticsearch-8.11-005571.svg)](https://www.elastic.co/)
[![Keycloak](https://img.shields.io/badge/Keycloak-23.0-4D4D4D.svg)](https://www.keycloak.org/)
[![Docker](https://img.shields.io/badge/Docker-24.0-2496ED.svg)](https://www.docker.com/)
[![Kubernetes](https://img.shields.io/badge/Kubernetes-1.28-326CE5.svg)](https://kubernetes.io/)
[![Minikube](https://img.shields.io/badge/Minikube-1.32-0099FF.svg)](https://minikube.sigs.k8s.io/docs/)
[![Apache Kafka](https://img.shields.io/badge/Apache%20Kafka-3.6-231F20.svg)](https://kafka.apache.org/)
[![React JS](https://img.shields.io/badge/ReactJS-18.2-61DAFB.svg)](https://reactjs.org/)
[![Maven](https://img.shields.io/badge/Maven-3.8+-C71A36.svg)](https://maven.apache.org/)

## 📋 Table of Contents
- [Overview](#overview)
- [Architecture](#architecture)
- [Features](#features)
- [Technology Stack](#technology-stack)
- [Microservices](#microservices)
  - [Discovery Service](#1-vegaops-discovery-service-registry)
  - [Config Server](#2-vegaops-configserver-configuration-management)
  - [Gateway](#3-vegaops-gateway-api-gateway)
  - [Identity Service](#4-vegaops-identity-service-core-service)
  - [Ticket Service](#5-vegaops-ticket-service-helpdesk)
  - [Audit Service](#6-vegaops-audit-service-compliance--logging)
- [Prerequisites](#prerequisites)
- [Installation & Setup](#installation--setup)
  - [Docker Compose](#3-start-infrastructure-with-docker-compose)
  - [Kubernetes (Minikube)](#kubernetes-deployment-minikube)
- [Configuration](#configuration)
- [API Documentation](#api-documentation)
- [Security](#security)
- [Integration](#integration)
- [Database Schema](#database-schema)
- [Monitoring & Health Checks](#monitoring--health-checks)
- [Development Guide](#development-guide)
- [Deployment](#deployment)
- [Troubleshooting](#troubleshooting)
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
        ┌────────────────┼────────────────┬────────────────┐
        │                │                │                │
┌───────▼───────┐ ┌─────▼──────┐ ┌──────▼───────┐ ┌──────▼───────┐
│   Identity    │ │   Ticket   │ │    Audit     │ │    Asset     │
│   Service     │ │  Service   │ │   Service    │ │   Service    │
│  (Port 8081)  │ │ (Port 8082)│ │  (Port 8083) │ │   (Future)   │
└───────┬───────┘ └─────┬──────┘ └──────┬───────┘ └──────────────┘
        │               │               │
        │     ┌─────────┴───────────────┴─────────┐
        │     │                                   │
        │     ▼                                   ▼
        │  ┌──────────────────────┐    ┌──────────────────────┐
        ├─►│    PostgreSQL        │    │    Elasticsearch     │
        │  │    (Port 5432)       │    │    (Port 9200)       │
        │  └──────────────────────┘    └──────────────────────┘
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
        │     ┌──────────────────────┐    ┌──────────────────────┐
        ├────►│     Keycloak         │    │   Kafka/Zookeeper    │
        │     │    (Port 8180)       │    │    (Port 9092)       │
        │     └──────────────────────┘    └──────────────────────┘
        │
        │     ┌──────────────────────┐    ┌──────────────────────┐
        └────►│       Redis          │    │      MailDev         │
              │    (Port 6379)       │    │    (Port 1080)       │
              └──────────────────────┘    └──────────────────────┘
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

#### Identity Management Service (Port 8081)
- **Active Directory Account Unlock**: Unlock locked user accounts via Microsoft Graph API
- **Password Reset**: Generate temporary passwords with configurable complexity
- **MFA Reset**: Reset multi-factor authentication for users
- **Session Management**: View and terminate active user sessions
- **User Status Queries**: Check account status, lockout information, and session details
- **Microsoft Graph API Integration**: Full Azure AD integration
- **SuperOps RMM Integration**: Remote script execution on domain controllers
- **Comprehensive Audit Logging**: Track all identity operations with full context

#### Ticket Management Service (Port 8082)
- **Ticket CRUD Operations**: Create, read, update, delete support tickets
- **Ticket Categories**: PASSWORD_RESET, MFA_ISSUES, ACCOUNT_UNLOCK, ACCESS_REQUEST, GENERAL_INQUIRY, HARDWARE, SOFTWARE
- **Priority Levels**: LOW, MEDIUM, HIGH, CRITICAL
- **Ticket Status Workflow**: OPEN → IN_PROGRESS → PENDING → RESOLVED → CLOSED → CANCELLED
- **Ticket Assignment**: Assign tickets to IT staff members
- **Comment System**: Add comments and updates to tickets
- **SLA Tracking**: Track ticket resolution times
- **Scheduled Tasks**: Automatic escalation and reminder jobs
- **Kafka Integration**: Event-driven ticket notifications

#### Audit Service (Port 8083)
- **Dual Storage**: PostgreSQL for structured data, Elasticsearch for full-text search
- **Audit Log Search**: Advanced search with date range filtering
- **Compliance Reporting**: Generate audit reports for compliance
- **Action Types**: USER_UNLOCK, PASSWORD_RESET, MFA_RESET, SESSION_TERMINATE, USER_STATUS_CHECK
- **High-Risk Action Tracking**: Flag and monitor sensitive operations
- **Retention Policies**: Configurable log retention periods
- **Real-time Indexing**: Elasticsearch integration for fast queries

#### Infrastructure Services
- **Service Discovery**: Automatic service registration and health monitoring (Eureka)
- **API Gateway**: Single entry point with intelligent routing (Spring Cloud Gateway)
- **Centralized Configuration**: Dynamic configuration management without restarts (Config Server)
- **OAuth 2.0 Security**: Token-based authentication and authorization (Keycloak)
- **Event Messaging**: Kafka for event-driven architecture
- **Caching**: Redis for session and data caching

### Planned Features
- **Asset Service**: IT asset tracking and management
- **BitLocker Service**: BitLocker key recovery and management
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

### Data & Storage
- **PostgreSQL 16**: Relational database for structured data
- **Elasticsearch 8.11**: Full-text search and audit log indexing
- **Redis**: Caching and session management
- **Flyway**: Database migration and versioning
- **Spring Data JPA**: Data access layer with Hibernate
- **Spring Data Elasticsearch**: Elasticsearch integration

### Security
- **Spring Security OAuth2**: Resource server security
- **Keycloak 23.0**: Identity and access management
- **JWT Tokens**: Stateless authentication

### Messaging & Events
- **Apache Kafka 3.6**: Event-driven messaging
- **Zookeeper**: Kafka coordination
- **Spring Kafka**: Kafka integration

### Integration & Communication
- **Spring WebFlux**: Reactive HTTP client for external APIs
- **Microsoft Graph API**: Azure AD integration
- **SuperOps RMM**: Remote monitoring and management integration

### Development Tools
- **Lombok**: Reduce boilerplate code
- **Maven**: Build and dependency management
- **SpringDoc OpenAPI 3**: API documentation (Swagger UI)
- **Docker & Docker Compose**: Containerization

### DevOps & Orchestration
- **Docker**: Container runtime
- **Docker Compose**: Local development orchestration
- **Kubernetes**: Container orchestration for production
- **Minikube**: Local Kubernetes cluster for development
- **kubectl**: Kubernetes CLI
- **Spring Boot Actuator**: Application monitoring and health checks
- **MailDev**: Local email testing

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

### 5. VegaOps-Ticket-Service (Helpdesk)
**Port**: 8082  
**Purpose**: IT helpdesk ticket management and tracking

**Key Features**:
- Full ticket lifecycle management (CRUD)
- Ticket assignment and reassignment
- Priority-based ticket handling
- Comment and update system
- SLA tracking and escalation
- Scheduled reminder jobs
- Kafka event publishing for notifications

**API Endpoints**:
- `POST /api/v1/tickets` - Create a new ticket
- `GET /api/v1/tickets` - List all tickets (paginated)
- `GET /api/v1/tickets/{ticketId}` - Get ticket details
- `PUT /api/v1/tickets/{ticketId}` - Update ticket information
- `DELETE /api/v1/tickets/{ticketId}` - Delete a ticket
- `POST /api/v1/tickets/{ticketId}/assign` - Assign ticket to technician
- `PUT /api/v1/tickets/{ticketId}/status` - Update ticket status
- `POST /api/v1/tickets/{ticketId}/comments` - Add a comment

**Ticket Categories**:
- `PASSWORD_RESET` - Password reset requests
- `MFA_ISSUES` - MFA configuration issues
- `ACCOUNT_UNLOCK` - Account unlock requests
- `ACCESS_REQUEST` - Access permission requests
- `GENERAL_INQUIRY` - General IT inquiries
- `HARDWARE` - Hardware issues
- `SOFTWARE` - Software issues

**Ticket Statuses**:
- `OPEN` → `IN_PROGRESS` → `PENDING` → `RESOLVED` → `CLOSED`
- `CANCELLED` (can transition from any state)

**Priority Levels**:
- `LOW` - Non-urgent issues
- `MEDIUM` - Normal priority
- `HIGH` - Important issues
- `CRITICAL` - Urgent, business-impacting

**Database**: `vegaops_ticket`

**Swagger UI**: `http://localhost:8082/swagger-ui.html`

---

### 6. VegaOps-Audit-Service (Compliance & Logging)
**Port**: 8083  
**Purpose**: Comprehensive audit logging and compliance reporting

**Key Features**:
- Dual storage: PostgreSQL + Elasticsearch
- Full-text search across audit logs
- Date range filtering
- Action type filtering
- High-risk action flagging
- Compliance report generation
- Real-time log indexing
- Retention policy management

**API Endpoints**:
- `GET /api/v1/audit/logs` - Search audit logs (with filters)
- `GET /api/v1/audit/logs/{logId}` - Get specific audit log
- `POST /auditservice/createaudit` - Create audit entry (internal)
- `GET /api/v1/audit/search` - Advanced Elasticsearch search
- `GET /api/v1/audit/reports/compliance` - Generate compliance report

**Action Types**:
- `USER_UNLOCK` - Account unlock operations
- `PASSWORD_RESET` - Password reset operations
- `MFA_RESET` - MFA device reset operations
- `SESSION_TERMINATE` - Session termination operations
- `USER_STATUS_CHECK` - User status query operations

**Storage**:
- **PostgreSQL**: Structured audit log storage (`vegaops_audit`)
- **Elasticsearch**: Full-text search index (`audit-logs`)

**Database**: `vegaops_audit`

**Swagger UI**: `http://localhost:8083/swagger-ui.html`

---

## 📦 Prerequisites

### Required Software
- **Java 17** or higher ([Download](https://adoptium.net/))
- **Maven 3.8+** ([Download](https://maven.apache.org/download.cgi))
- **Docker Desktop** ([Download](https://www.docker.com/products/docker-desktop))
- **Docker Compose** (included with Docker Desktop)
- **Git** ([Download](https://git-scm.com/downloads))

### For Kubernetes Deployment
- **Minikube 1.32+** ([Download](https://minikube.sigs.k8s.io/docs/start/))
- **kubectl** ([Download](https://kubernetes.io/docs/tasks/tools/))

### Optional Tools
- **IntelliJ IDEA** or **VS Code** with Java extensions
- **Postman** or similar API testing tool
- **pgAdmin** for PostgreSQL management
- **Lens** or **k9s** for Kubernetes cluster management
- **Elasticvue** for Elasticsearch management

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
cd VegaOps-Discovery && mvn clean package -DskipTests
cd ../VegaOps-ConfigServer && mvn clean package -DskipTests
cd ../VegaOps-Gateway && mvn clean package -DskipTests
cd ../VegaOps-Identity-Service && mvn clean package -DskipTests
cd ../VegaOps-Ticket-Service && mvn clean package -DskipTests
cd ../VegaOps-Audit-Service && mvn clean package -DskipTests

# Build specific services only
mvn clean package -pl VegaOps-Identity-Service,VegaOps-Ticket-Service,VegaOps-Audit-Service -DskipTests
```

### 3. Start Infrastructure with Docker Compose
```bash
 # Start all services (infrastructure + applications)
docker-compose up -d

# Start only infrastructure (for local development)
docker-compose up -d postgres keycloak maildev redis zookeeper kafka elasticsearch

# View logs
docker-compose logs -f

# View logs for specific service
docker-compose logs -f identity-service

# Check service status
docker-compose ps

# Stop all services
docker-compose down

# Stop and remove volumes (clean start)
docker-compose down -v
```

#### Docker Compose Services Overview

| Service | Port | Description |
|---------|------|-------------|
| `postgres` | 5432 | PostgreSQL database |
| `keycloak` | 8180 | Identity and Access Management |
| `maildev` | 1080, 1025 | Email testing (Web UI, SMTP) |
| `redis` | 6379 | Caching layer |
| `zookeeper` | 2181 | Kafka coordination |
| `kafka` | 9092 | Message broker |
| `elasticsearch` | 9200 | Search engine for Audit |
| `discovery` | 8761 | Eureka Service Registry |
| `config` | 8888 | Config Server |
| `gateway` | 8080 | API Gateway |
| `identity-service` | 8081 | Identity Management |
| `ticket-service` | 8082 | Ticket Management |
| `audit-service` | 8083 | Audit & Compliance |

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
- `vegaops_ticket` - Ticket service data
- `vegaops_audit` - Audit service data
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
├── vegaops-identity-service.yml      # Identity service configuration
├── vegaops-ticket-service.yml        # Ticket service configuration
└── vegaops-audit-service.yml         # Audit service configuration
```

### Config Server Configuration

The Config Server provides centralized configuration for all microservices:

**Fetching configuration**:
```bash
# Get Identity Service config
curl http://localhost:8888/VegaOps-Identity-Service/default

# Get Ticket Service config
curl http://localhost:8888/VegaOps-Ticket-Service/default

# Get Audit Service config
curl http://localhost:8888/VegaOps-Audit-Service/default
```

**Key Configuration Properties**:
- Database connections (PostgreSQL)
- Elasticsearch settings
- Kafka broker configuration
- Keycloak/OAuth2 settings
- Microsoft Graph API credentials
- SuperOps RMM integration

## 📚 API Documentation

### Swagger UI
All microservices expose OpenAPI 3.0 documentation:

| Service | Direct Access | Via Gateway |
|---------|---------------|-------------|
| **Identity Service** | http://localhost:8081/swagger-ui.html | http://localhost:8080/identity/swagger-ui.html |
| **Ticket Service** | http://localhost:8082/swagger-ui.html | http://localhost:8080/ticket/swagger-ui.html |
| **Audit Service** | http://localhost:8083/swagger-ui.html | http://localhost:8080/audit/swagger-ui.html |

### OpenAPI JSON Endpoints

| Service | Endpoint |
|---------|----------|
| **Identity Service** | http://localhost:8081/v3/api-docs |
| **Ticket Service** | http://localhost:8082/v3/api-docs |
| **Audit Service** | http://localhost:8083/v3/api-docs |

### Sample API Requests

#### Identity Service

**Get User Status**
```bash
curl -X GET "http://localhost:8081/api/v1/identity/users/john.doe@company.com/status" \
  -H "Authorization: Bearer {access_token}"
```

**Unlock User Account**
```bash
curl -X POST "http://localhost:8081/api/v1/identity/users/unlock" \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer {access_token}" \
  -d '{
    "userIdentifier": "john.doe@company.com",
    "reason": "User reported unable to login",
    "ticketNumber": "INC-12345"
  }'
```

**Reset Password**
```bash
curl -X POST "http://localhost:8081/api/v1/identity/users/password/reset" \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer {access_token}" \
  -d '{
    "userIdentifier": "john.doe@company.com",
    "reason": "User forgot password",
    "ticketNumber": "INC-12346",
    "notifyUser": true
  }'
```

#### Ticket Service

**Create Ticket**
```bash
curl -X POST "http://localhost:8082/api/v1/tickets" \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer {access_token}" \
  -d '{
    "title": "Password Reset Request",
    "description": "User needs password reset",
    "category": "PASSWORD_RESET",
    "priority": "HIGH",
    "requestedBy": "john.doe@company.com"
  }'
```

**List Tickets**
```bash
curl -X GET "http://localhost:8082/api/v1/tickets?page=0&size=20" \
  -H "Authorization: Bearer {access_token}"
```

**Update Ticket Status**
```bash
curl -X PUT "http://localhost:8082/api/v1/tickets/{id}/status" \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer {access_token}" \
  -d '{
    "status": "IN_PROGRESS"
  }'
```

#### Audit Service

**Search Audit Logs**
```bash
curl -X GET "http://localhost:8083/api/v1/audit/logs?startDate=2026-01-01&endDate=2026-01-31" \
  -H "Authorization: Bearer {access_token}"
```

**Create Audit Log (Internal)**
```bash
curl -X POST "http://localhost:8083/auditservice/createaudit" \
  -H "Content-Type: application/json" \
  -d '{
    "auditAction": "USER_UNLOCK",
    "targetUserId": "john.doe",
    "performedBy": "admin@company.com",
    "success": true,
    "ipAddress": "192.168.1.100"
  }'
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
- `audit_logs` - Comprehensive audit trail for identity operations
- `password_history` - Password change tracking
- `user_sessions` - Active session management
- `lockout_events` - Account lockout tracking
- `flyway_schema_history` - Database migration tracking

**Migrations**: Located in `VegaOps-Identity-Service/src/main/resources/db/migration/`

### Ticket Service Database (`vegaops_ticket`)

**Tables**:
- `tickets` - Main ticket table
- `ticket_comments` - Comments on tickets
- `ticket_attachments` - File attachments
- `ticket_history` - Ticket status change history
- `flyway_schema_history` - Database migration tracking

**Migrations**: Located in `VegaOps-Ticket-Service/src/main/resources/db/migration/`

### Audit Service Database (`vegaops_audit`)

**Tables**:
- `audit_logs` - Audit log entries (PostgreSQL)
- `flyway_schema_history` - Database migration tracking

**Elasticsearch Index**:
- `audit-logs` - Full-text searchable audit entries

**Migrations**: Located in `VegaOps-Audit-Service/src/main/resources/db/migration/`

### Database Initialization

The `init-db.sql` script creates all required databases:
```sql
CREATE DATABASE keycloak;
CREATE DATABASE vegaops_identity;
CREATE DATABASE vegaops_ticket;
CREATE DATABASE vegaops_audit;
CREATE DATABASE vegaops_asset;
```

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

### Kubernetes Deployment (Minikube)

VegaOps includes complete Kubernetes manifests for deploying to Minikube or any Kubernetes cluster.

#### Kubernetes Directory Structure
```
k8s/
├── namespace.yaml              # vegaops namespace
├── configmap.yaml              # Shared configuration
├── secrets.yaml                # Sensitive data (base64 encoded)
├── infrastructure/
│   ├── postgres.yaml           # PostgreSQL StatefulSet
│   ├── elasticsearch.yaml      # Elasticsearch for Audit Service
│   ├── kafka.yaml              # Kafka + Zookeeper
│   ├── redis.yaml              # Redis cache
│   ├── keycloak.yaml           # Keycloak IAM
│   └── maildev.yaml            # Email testing
└── services/
    ├── discovery.yaml          # Eureka Server
    ├── config.yaml             # Config Server
    ├── gateway.yaml            # API Gateway
    ├── identity-service.yaml   # Identity Service
    ├── ticket-service.yaml     # Ticket Service
    └── audit-service.yaml      # Audit Service
```

#### Prerequisites for Kubernetes
```bash
# Install Minikube
curl -LO https://storage.googleapis.com/minikube/releases/latest/minikube-linux-amd64
sudo install minikube-linux-amd64 /usr/local/bin/minikube

# Install kubectl
curl -LO "https://dl.k8s.io/release/$(curl -L -s https://dl.k8s.io/release/stable.txt)/bin/linux/amd64/kubectl"
sudo install -o root -g root -m 0755 kubectl /usr/local/bin/kubectl
```

#### Quick Start with Minikube

```bash
# 1. Start Minikube with sufficient resources
minikube start --cpus=4 --memory=8192 --driver=docker

# 2. Create namespace and base resources
kubectl apply -f k8s/namespace.yaml
kubectl apply -f k8s/configmap.yaml
kubectl apply -f k8s/secrets.yaml

# 3. Deploy infrastructure
kubectl apply -f k8s/infrastructure/

# 4. Wait for infrastructure to be ready
kubectl -n vegaops wait --for=condition=ready pod -l app=postgres --timeout=120s
kubectl -n vegaops wait --for=condition=ready pod -l app=zookeeper --timeout=120s
kubectl -n vegaops wait --for=condition=ready pod -l app=keycloak --timeout=180s

# 5. Build service images in Minikube
eval $(minikube docker-env)  # Use Minikube's Docker daemon

# Build all service images
cd VegaOps-Discovery && minikube image build -t vegaops-discovery:latest .
cd ../VegaOps-ConfigServer && minikube image build -t vegaops-config:latest .
cd ../VegaOps-Gateway && minikube image build -t vegaops-gateway:latest .
cd ../VegaOps-Identity-Service && minikube image build -t vegaops-identity-service:latest .
cd ../VegaOps-Ticket-Service && minikube image build -t vegaops-ticket-service:latest .
cd ../VegaOps-Audit-Service && minikube image build -t vegaops-audit-service:latest .

# 6. Deploy application services
kubectl apply -f k8s/services/

# 7. Check deployment status
kubectl -n vegaops get pods
kubectl -n vegaops get deployments
kubectl -n vegaops get services
```

#### Accessing Services in Kubernetes

**Option 1: Port Forwarding (Recommended for Development)**
```bash
# Kill any existing port forwards
pkill -f "kubectl.*port-forward"

# Start port forwarding for all services
kubectl -n vegaops port-forward svc/discovery 8761:8761 &
kubectl -n vegaops port-forward svc/gateway 8080:8080 &
kubectl -n vegaops port-forward svc/identity-service 8081:8081 &
kubectl -n vegaops port-forward svc/ticket-service 8082:8082 &
kubectl -n vegaops port-forward svc/audit-service 8083:8083 &
kubectl -n vegaops port-forward svc/keycloak 8180:8080 &
kubectl -n vegaops port-forward svc/maildev 1080:1080 &

# Access URLs:
# Eureka Dashboard:    http://localhost:8761
# Identity Swagger:    http://localhost:8081/swagger-ui.html
# Ticket Swagger:      http://localhost:8082/swagger-ui.html
# Audit Swagger:       http://localhost:8083/swagger-ui.html
# Keycloak:            http://localhost:8180
# MailDev:             http://localhost:1080
```

**Option 2: Minikube Service (Opens in Browser)**
```bash
minikube service discovery-external -n vegaops
minikube service identity-service-external -n vegaops
minikube service ticket-service-external -n vegaops
minikube service audit-service-external -n vegaops
```

**Option 3: Minikube Tunnel (LoadBalancer Services)**
```bash
# In a separate terminal (requires sudo)
minikube tunnel

# Gateway will be accessible at http://localhost:8080
```

#### Kubernetes Commands Reference

```bash
# View all resources in vegaops namespace
kubectl -n vegaops get all

# View pod logs
kubectl -n vegaops logs deployment/identity-service
kubectl -n vegaops logs -f deployment/identity-service  # Follow logs

# Restart a deployment (after code changes)
kubectl -n vegaops rollout restart deployment/identity-service

# Scale a deployment
kubectl -n vegaops scale deployment/identity-service --replicas=3

# Check pod health and events
kubectl -n vegaops describe pod <pod-name>

# Execute command in pod
kubectl -n vegaops exec -it <pod-name> -- /bin/sh

# Delete and recreate deployment
kubectl -n vegaops delete deployment identity-service
kubectl apply -f k8s/services/identity-service.yaml

# View service endpoints
kubectl -n vegaops get endpoints
```

#### Hot Reload Workflow (Kubernetes)

For rapid development iteration:

```bash
# 1. Make code changes in your IDE

# 2. Rebuild JAR file
./mvnw clean package -pl VegaOps-Identity-Service -DskipTests

# 3. Rebuild Docker image in Minikube
cd VegaOps-Identity-Service
minikube image build -t vegaops-identity-service:latest .

# 4. Restart deployment to pick up new image
kubectl -n vegaops rollout restart deployment/identity-service

# 5. Watch rollout status
kubectl -n vegaops rollout status deployment/identity-service

# 6. View logs
kubectl -n vegaops logs -f deployment/identity-service
```

#### Kubernetes Cleanup

```bash
# Delete all VegaOps resources
kubectl delete namespace vegaops

# Stop Minikube
minikube stop

# Delete Minikube cluster (removes all data)
minikube delete

# Remove all Minikube data
minikube delete --all --purge
```

#### Service Ports Summary (Kubernetes)

| Service | Internal Port | NodePort | Description |
|---------|--------------|----------|-------------|
| Discovery | 8761 | 30761 | Eureka Dashboard |
| Config | 8888 | 30888 | Config Server |
| Gateway | 8080 | 30080 | API Gateway |
| Identity | 8081 | 30081 | Identity Service |
| Ticket | 8082 | 30082 | Ticket Service |
| Audit | 8083 | 30083 | Audit Service |
| Keycloak | 8080 | 30180 | IAM Server |
| PostgreSQL | 5432 | - | Database |
| Elasticsearch | 9200 | - | Search Engine |
| Kafka | 9092 | - | Message Broker |
| Redis | 6379 | - | Cache |
| MailDev | 1080 | 31080 | Email Testing |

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

### Kubernetes Troubleshooting

#### Pod Not Starting
**Symptoms**: Pod stuck in `Pending`, `CrashLoopBackOff`, or `ImagePullBackOff`

**Solutions**:
```bash
# Check pod events
kubectl -n vegaops describe pod <pod-name>

# Check pod logs
kubectl -n vegaops logs <pod-name>

# Check if image exists in Minikube
minikube image ls | grep vegaops

# Rebuild image if needed
minikube image build -t vegaops-identity-service:latest ./VegaOps-Identity-Service
```

#### Service Not Accessible
**Symptoms**: Cannot connect to service via port-forward

**Solutions**:
```bash
# Check service exists
kubectl -n vegaops get svc

# Check endpoints
kubectl -n vegaops get endpoints

# Check pod is running
kubectl -n vegaops get pods -l app=identity-service

# Restart port forwarding
pkill -f "kubectl.*port-forward"
kubectl -n vegaops port-forward svc/identity-service 8081:8081
```

#### Kafka Not Starting
**Symptoms**: Kafka pod in `CrashLoopBackOff`

**Solutions**:
```bash
# Ensure Zookeeper is running first
kubectl -n vegaops wait --for=condition=ready pod -l app=zookeeper --timeout=120s

# Delete and recreate Kafka
kubectl -n vegaops delete deployment kafka
kubectl apply -f k8s/infrastructure/kafka.yaml
```

#### Database Connection Issues
**Symptoms**: Service fails with database connection errors

**Solutions**:
```bash
# Check PostgreSQL is running
kubectl -n vegaops get pods -l app=postgres

# Check PostgreSQL logs
kubectl -n vegaops logs deployment/postgres

# Connect to PostgreSQL
kubectl -n vegaops exec -it deployment/postgres -- psql -U vegaops -d vegaops_identity
```

### Get Help

1. Check service logs: `docker-compose logs -f [service-name]`
2. Review health endpoints
3. Check Eureka dashboard for service status
4. Review audit logs in database
5. Enable debug logging



## 📄 License

This project is proprietary software developed for internal use only.



*Last Updated: tuesday 13 January 2026*
