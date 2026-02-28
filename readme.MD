# VegaOps - IT Operations Automation Platform

[![Spring Boot](https://img.shields.io/badge/Spring%20Boot-3.4.2-brightgreen.svg)](https://spring.io/projects/spring-boot)
[![Java](https://img.shields.io/badge/Java-17-orange.svg)](https://www.oracle.com/java/)
[![Spring Cloud](https://img.shields.io/badge/Spring%20Cloud-2024.0.0-blue.svg)](https://spring.io/projects/spring-cloud)
[![React](https://img.shields.io/badge/React-18.2-61DAFB.svg)](https://reactjs.org/)
[![Vite](https://img.shields.io/badge/Vite-4.5-646CFF.svg)](https://vitejs.dev/)
[![Tailwind CSS](https://img.shields.io/badge/Tailwind%20CSS-3.3-06B6D4.svg)](https://tailwindcss.com/)
[![PostgreSQL](https://img.shields.io/badge/PostgreSQL-16-336791.svg)](https://www.postgresql.org/)
[![Elasticsearch](https://img.shields.io/badge/Elasticsearch-8.11-005571.svg)](https://www.elastic.co/)
[![Keycloak](https://img.shields.io/badge/Keycloak-23.0-4D4D4D.svg)](https://www.keycloak.org/)
[![Docker](https://img.shields.io/badge/Docker-24.0-2496ED.svg)](https://www.docker.com/)
[![Kubernetes](https://img.shields.io/badge/Kubernetes-1.28-326CE5.svg)](https://kubernetes.io/)
[![Apache Kafka](https://img.shields.io/badge/Apache%20Kafka-7.5-231F20.svg)](https://kafka.apache.org/)
[![Redis](https://img.shields.io/badge/Redis-7-DC382D.svg)](https://redis.io/)
[![Maven](https://img.shields.io/badge/Maven-3.8+-C71A36.svg)](https://maven.apache.org/)

## Table of Contents
- [Overview](#overview)
- [Microsoft Graph Integration](#microsoft-graph-integration)
- [Architecture](#architecture)
  - [Use Case Diagram](#use-case-diagram)
  - [Activity Diagrams](#activity-diagram---ticket-lifecycle)
  - [Class Diagram](#class-diagram)
- [Features](#features)
- [Technology Stack](#technology-stack)
- [Microservices](#microservices)
  - [Discovery Service](#1-vegaops-discovery-service-registry)
  - [Config Server](#2-vegaops-configserver-configuration-management)
  - [Gateway](#3-vegaops-gateway-api-gateway)
  - [Identity Service](#4-vegaops-identity-service-core-service)
  - [Ticket Service](#5-vegaops-ticket-service-helpdesk)
  - [Audit Service](#6-vegaops-audit-service-compliance--logging)
  - [Asset Service](#7-vegaops-asset-service-it-asset-management)
  - [User Service](#8-vegaops-user-service-user-management--authentication)
  - [BitLocker Service](#9-vegaops-bitlocker-service-encryption-management)
  - [AI Service](#10-vegaops-ai-service-vegabot-assistant)
  - [Notification Service](#11-vegaops-notification-service-multi-channel-notifications)
- [Frontend](#frontend)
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

## Overview

**VegaOps** is a secure internal automation portal designed to streamline essential IT operations including user management, security enforcement, and asset tracking. Built with a microservices architecture using Spring Boot and Spring Cloud, it provides a robust, scalable platform for automating critical IT workflows.

The platform is designed to be accessible via VPN, ensuring secure access to sensitive operations such as Active Directory account unlocking, password resets, MFA management, asset inventory, BitLocker key recovery, and session control.

### Key Objectives
- **Automation**: Reduce manual IT operations through automated workflows
- **Security**: Enforce strong security policies with comprehensive audit trails
- **Integration**: Seamlessly integrate with Microsoft Azure AD via Microsoft Graph API, and third-party tools
- **Scalability**: Microservices architecture enables independent scaling of services
- **Compliance**: Maintain detailed audit logs for compliance and security reviews
- **Real-time Communication**: WebSocket-based notifications and AI chatbot for instant support

## Microsoft Graph Integration

VegaOps uses the **Microsoft Graph API** as the primary backend for all Azure AD / Active Directory operations. SuperOps.ai and LDAP integrations have been removed in favour of a direct, token-authenticated connection to the Microsoft 365 tenant.

### ✨ Features
- **Azure AD Account Management**: Lock/unlock accounts, reset passwords, create users, sync profile attributes
- **MFA Reset**: Delete authentication methods (forces re-registration) with session revocation fallback
- **Session Control**: List and revoke all active sign-in sessions via Graph `/revokeSignInSessions`
- **Post-Operation Verification**: Every lock/unlock call re-reads `accountEnabled` from Azure AD immediately and returns `verifiedInAzureAd` + `azureAdStatus` in the response
- **Standalone Verify Endpoint**: `GET /identity/users/{id}/verify-lock-status` — query live Azure AD state at any time without triggering an operation
- **Multi-Tenant Company Management**: Companies mapped to Azure AD security groups; users provisioned per company
- **BitLocker via MS Graph**: BitLocker operations routed through Microsoft Graph (Device management)
- **Audit Trail**: All operations logged with actor, target, IP, timestamp, and Azure AD confirmation status

### 📋 Identity Service — Current API Endpoints (Port 8081)

| Method | Endpoint | Purpose |
|--------|----------|---------|
| `GET` | `/identity/users/{id}/status` | Cached status from local DB |
| `GET` | `/identity/users/{id}/status/live` | Live status fetched from Azure AD |
| `GET` | `/identity/users/{id}/verify-lock-status` | **Verify** lock state directly from Azure AD (no DB) |
| `GET` | `/identity/users/{id}/audit-logs` | User audit history |
| `POST` | `/identity/users/unlock` | Unlock account + post-op Azure AD verification |
| `POST` | `/identity/users/{id}/lock` | Lock account + post-op Azure AD verification |
| `POST` | `/identity/users/password/reset` | Reset password (temp password returned) |
| `POST` | `/identity/users/mfa/reset` | Reset MFA authentication methods |
| `GET` | `/identity/users/{id}/sessions` | Active Azure AD sessions |
| `POST` | `/identity/users/{id}/sessions/terminate` | Revoke all sessions |
| `POST` | `/identity/users/{id}/link-ad` | Link VegaOps user → Azure AD UPN |
| `DELETE` | `/identity/users/{id}/link-ad` | Unlink Azure AD from VegaOps user |
| `GET` | `/identity/users/{id}/ad-status` | Live Azure AD status by VegaOps UUID |
| `POST` | `/identity/users/{id}/sync-ad` | Sync profile (dept, title, displayName) from AD |
| `GET` | `/identity/ad-users/list` | List Azure AD users merged with app users |
| `POST` | `/identity/ad-users/create-full` | Create user in Azure AD + register in app |
| `POST` | `/identity/companies/{companyId}/provision-user` | Provision user under a company |
| `GET` | `/identity/users/{id}/summary` | User summary (for User Detail page) |
| `PATCH` | `/identity/users/{id}` | Update profile fields |
| `DELETE` | `/identity/users/{id}` | Delete identity user |
| `POST` | `/identity/users/sync-from-users-service` | Sync users from User Service |
| `GET` | `/identity/tenant-domain` | Azure AD tenant domain config |
| `GET` | `/identity/health` | Service health check |

### 🔐 Lock/Unlock Verification Flow

```
POST /identity/users/unlock  (or /lock)
         │
         ▼
   Resolve Azure AD identifier (adObjectId → UPN → email)
         │
         ▼
   PATCH /users/{id}  →  accountEnabled = true/false
         │
         ▼
   GET /users/{id}?$select=accountEnabled   ← immediate re-read
         │
         ▼
   OperationResponse {
     success: true,
     verifiedInAzureAd: true,          ← matches expected state
     azureAdStatus: "ENABLED"/"DISABLED"
   }
```

**Standalone verification** (no state change):
```
GET /identity/users/{userIdentifier}/verify-lock-status
→ { username, adObjectId, linkedToAzureAd, azureAdStatus, isLocked, message }
```

### 🚀 Getting Started with MS Graph

1. **Register an app in Azure AD**: App registrations → New registration
2. **Grant API permissions**: `User.ReadWrite.All`, `UserAuthenticationMethod.ReadWrite.All`, `Directory.ReadWrite.All`
3. **Create a client secret** and note the `tenantId`, `clientId`, `clientSecret`
4. **Set environment variables** (see Configuration section)
5. **Start services**: `docker-compose up`

### 🔄 Architecture

```
┌─────────────┐
│   Frontend  │
└──────┬──────┘
       │ HTTP / WebSocket
┌──────▼──────────────────────────────────────┐
│  API Gateway (8080) — JWT via Keycloak       │
└──────┬──────────────────────────────────────┘
       │
┌──────▼──────────────────────────────────────┐
│  Identity / BitLocker / Asset Services       │
│  (Spring Boot, MS Graph SDK, Kafka)          │
└──────┬──────────────────────────────────────┘
       │ OAuth2 client credentials (MSAL4J)
┌──────▼──────────────────────────────────────┐
│  Microsoft Graph API (graph.microsoft.com)   │
│  - Azure Active Directory                   │
│  - User / Group / Device management         │
│  - Authentication methods (MFA)             │
│  - Sign-in activity / session revocation    │
└──────────────────────────────────────────────┘
```

## Architecture

VegaOps follows a **microservices architecture** pattern with the following components:

```
┌─────────────────────────────────────────────────────────────────────────────────────┐
│                                    CLIENTS                                          │
│                                                                                     │
│              ┌─────────────────────────────────────┐                                │
│              │         React Frontend (3000)        │                                │
│              │     Vite + Tailwind CSS + MFA        │                                │
│              │  Google OAuth │ Azure AD │ Keycloak  │                                │
│              └──────────────────┬──────────────────┘                                │
└─────────────────────────────────┼───────────────────────────────────────────────────┘
                                  │ HTTP / WebSocket
┌─────────────────────────────────▼───────────────────────────────────────────────────┐
│                         API GATEWAY (8080)                                           │
│           Spring Cloud Gateway │ Resilience4j Circuit Breakers │ CORS               │
│                    JWT Validation via Keycloak                                       │
└──┬────────┬────────┬────────┬────────┬────────┬────────┬────────┬───────────────────┘
   │        │        │        │        │        │        │        │
   ▼        ▼        ▼        ▼        ▼        ▼        ▼        ▼
┌──────┐ ┌──────┐ ┌──────┐ ┌──────┐ ┌──────┐ ┌──────┐ ┌──────┐ ┌──────────────┐
│Ident.│ │Ticket│ │Audit │ │Asset │ │ User │ │BitLo.│ │  AI  │ │ Notification │
│ Svc  │ │ Svc  │ │ Svc  │ │ Svc  │ │ Svc  │ │ Svc  │ │ Svc  │ │    Service   │
│ 8081 │ │ 8082 │ │ 8083 │ │ 8084 │ │ 8085 │ │ 8086 │ │ 8087 │ │     8089     │
└──┬───┘ └──┬───┘ └──┬───┘ └──┬───┘ └──┬───┘ └──┬───┘ └──┬───┘ └───────┬──────┘
   │        │        │        │        │        │        │              │
   │        │        │        │        │        │        │   ┌──────────┘
   │        │        │        │        │        │        │   │
   │  ┌─────┴────────┴────────┴────────┴────────┴────┐  │   │
   │  │          Apache Kafka (9092)                  │◄─┘   │
   │  │       Event-Driven Messaging Bus              │      │
   │  │                                               │◄─────┘
   │  │  Topics: ticket-events │ identity-events      │  Notification Service
   │  │  asset-events │ user-events │ audit-events    │  consumes ALL topics
   │  │  notification-events │ email/sms-notifications│
   │  └──┬────────────────────────────────────────────┘
   │     │
   │     │  ┌──────────────────────┐
   │     └──► Zookeeper (2181)     │
   │        └──────────────────────┘
   │
┌──▼──────────────────────────────────────────────────────────────────────────────────┐
│                              DATA LAYER                                              │
│                                                                                      │
│  ┌─────────────────────────────────────────────────────────────────────────────┐     │
│  │                      PostgreSQL 16 (5432)                                   │     │
│  │                                                                             │     │
│  │  vegaops_identity │ vegaops_ticket │ vegaops_audit │ vegaops_asset          │     │
│  │  vegaops_users    │ vegaops_bitlocker │ vegaops_ai │ vegaops_notification   │     │
│  │                                                                             │     │
│  │  ◄── All 8 services connect here (database-per-service pattern)             │     │
│  └─────────────────────────────────────────────────────────────────────────────┘     │
│                                                                                      │
│  ┌───────────────────────┐  ┌───────────────────────┐  ┌────────────────────────┐   │
│  │  Elasticsearch (9200) │  │    Redis 7 (6379)     │  │   Keycloak 23 (8180)   │   │
│  │  Audit full-text      │  │  Session cache        │  │  OAuth 2.0 / OIDC      │   │
│  │  search + indexing    │  │  Token store           │  │  JWT token issuer      │   │
│  │  ◄── Audit Service    │  │  ◄── User, AI,        │  │  ◄── All services      │   │
│  │      Kibana (5601)    │  │      Notification Svc  │  │      validate tokens   │   │
│  └───────────────────────┘  └───────────────────────┘  └────────────────────────┘   │
│                                                                                      │
│  ┌───────────────────────┐                                                           │
│  │   MailDev (1080)      │                                                           │
│  │   SMTP testing        │                                                           │
│  │   ◄── User Service    │                                                           │
│  │       Notification Svc│                                                           │
│  └───────────────────────┘                                                           │
└──────────────────────────────────────────────────────────────────────────────────────┘

┌──────────────────────────────────────────────────────────────────────────────────────┐
│                         PLATFORM SERVICES                                            │
│                                                                                      │
│  ┌───────────────────────┐  ┌───────────────────────┐                                │
│  │  Config Server (8888) │  │  Eureka Discovery     │                                │
│  │  Centralized config   │  │  (8761)               │                                │
│  │  for all services     │  │  Service registry     │                                │
│  └───────────────────────┘  └───────────────────────┘                                │
│                                                                                      │
│  ┌─────────────────────────────────────────────────────────────────────────────┐     │
│  │  Admin UIs: PgAdmin (5050) │ Redis Commander (8079) │ ES Head (9100)       │     │
│  └─────────────────────────────────────────────────────────────────────────────┘     │
└──────────────────────────────────────────────────────────────────────────────────────┘
```

**Service Communication Flow:**
```
                                    publishes events
 ┌──────────┐  ┌──────────┐  ┌──────────┐  ┌──────────┐  ┌──────────┐
 │ Identity │  │  Ticket  │  │  Asset   │  │   User   │  │  Audit   │
 │ Service  │  │ Service  │  │ Service  │  │ Service  │  │ Service  │
 └────┬─────┘  └────┬─────┘  └────┬─────┘  └────┬─────┘  └────┬─────┘
      │              │             │              │              │
      │ identity-    │ ticket-     │ asset-       │ user-        │ audit-
      │ events       │ events      │ events       │ events       │ events
      ▼              ▼             ▼              ▼              ▼
 ┌────────────────────────────────────────────────────────────────────┐
 │                     Apache Kafka (Message Bus)                     │
 │   notification-events │ email-notifications │ sms-notifications   │
 └──────────────────────────────┬─────────────────────────────────────┘
                                │  consumes all topics
                                ▼
                  ┌──────────────────────────┐
                  │   Notification Service   │
                  │        (8089)            │
                  │                          │
                  │  ┌────────┐ ┌─────────┐ │
                  │  │ Email  │ │   SMS   │ │
                  │  │(SMTP)  │ │(Twilio) │ │
                  │  └────────┘ └─────────┘ │
                  │  ┌────────┐ ┌─────────┐ │
                  │  │ Push   │ │ In-App  │ │
                  │  │(Firebase)│ │         │ │
                  │  └────────┘ └─────────┘ │
                  └──────────────────────────┘
```

### Architecture Patterns Used
- **Service Discovery**: Netflix Eureka for dynamic service registration and discovery
- **API Gateway**: Spring Cloud Gateway for routing, load balancing, and circuit breaking
- **Centralized Configuration**: Spring Cloud Config Server for externalized configuration
- **Authentication & Authorization**: OAuth 2.0/OIDC with Keycloak
- **Circuit Breaker**: Resilience4j for fault tolerance
- **Event-Driven Architecture**: Apache Kafka for asynchronous messaging across services
- **Database per Service**: Each microservice has its own PostgreSQL database
- **WebSocket Communication**: Real-time chat and notifications

### Use Case Diagram

```
                              ┌──────────────────────────────────────────────┐
                              │              VegaOps Platform                │
                              │                                              │
 ┌──────────┐                 │  ┌────────────────────────────────────────┐  │
 │          │  ─── Login ──────►│         Authentication                  │  │
 │          │  ─── Register ───►│  • Email/Password Login                 │  │
 │          │  ─── MFA ────────►│  • Google / Microsoft SSO               │  │
 │          │  ─── Reset Pwd ──►│  • MFA Setup & Verification (TOTP)     │  │
 │   USER   │                 │  │  • Password Reset / Email Verify       │  │
 │          │                 │  └────────────────────────────────────────┘  │
 │          │                 │                                              │
 │          │                 │  ┌────────────────────────────────────────┐  │
 │          │  ─── Create ─────►│         Ticket Management               │  │
 │          │  ─── Comment ────►│  • Create / View / Update Tickets       │  │
 │          │  ─── Track ──────►│  • Add Comments & Attachments           │  │
 │          │                 │  │  • Track SLA & Resolution              │  │
 └──────────┘                 │  └────────────────────────────────────────┘  │
                              │                                              │
                              │  ┌────────────────────────────────────────┐  │
 ┌──────────┐                 │  │         Asset Management                │  │
 │          │  ─── Browse ─────►│  • View Asset Inventory                 │  │
 │          │  ─── Export ─────►│  • Export Reports (PDF/Excel/CSV)       │  │
 │          │                 │  │  • View BitLocker Recovery Keys        │  │
 │ IT_SUPPORT│                 │  └────────────────────────────────────────┘  │
 │          │                 │                                              │
 │          │                 │  ┌────────────────────────────────────────┐  │
 │          │  ─── Assign ─────►│         Ticket Operations                │  │
 │          │  ─── Resolve ────►│  • Assign / Escalate Tickets            │  │
 │          │  ─── Audit ──────►│  • Resolve & Close Tickets              │  │
 │          │                 │  │  • View Audit Logs                     │  │
 └──────────┘                 │  └────────────────────────────────────────┘  │
                              │                                              │
                              │  ┌────────────────────────────────────────┐  │
 ┌──────────┐                 │  │         Identity Operations             │  │
 │          │  ─── Unlock ─────►│  • AD Account Unlock (Graph API)        │  │
 │          │  ─── Reset ──────►│  • Password Reset (SuperOps)            │  │
 │  ADMIN   │  ─── MFA ────────►│  • MFA Reset                           │  │
 │          │  ─── Sessions ───►│  • Terminate User Sessions              │  │
 │          │                 │  └────────────────────────────────────────┘  │
 │          │                 │                                              │
 │          │                 │  ┌────────────────────────────────────────┐  │
 │          │  ─── Manage ─────►│         Asset Administration             │  │
 │          │  ─── Register ───►│  • CRUD Assets                          │  │
 │          │  ─── BitLocker ──►│  • Register Machines                    │  │
 │          │                 │  │  • Retrieve BitLocker Keys             │  │
 └──────────┘                 │  └────────────────────────────────────────┘  │
                              │                                              │
                              │  ┌────────────────────────────────────────┐  │
 ┌──────────┐                 │  │         Platform Administration         │  │
 │          │  ─── Users ──────►│  • Manage Users & Roles                 │  │
 │ SUPER    │  ─── Roles ──────►│  • Assign: USER, ADMIN, IT_SUPPORT     │  │
 │ ADMIN    │  ─── Compliance ─►│  • Compliance Reports                   │  │
 │          │  ─── Config ─────►│  • System Configuration                 │  │
 │          │                 │  └────────────────────────────────────────┘  │
 └──────────┘                 │                                              │
                              │  ┌────────────────────────────────────────┐  │
 ┌──────────┐                 │  │         AI Assistant (VegaBot)          │  │
 │ ALL USERS│  ─── Chat ───────►│  • IT Support Chat (WebSocket)          │  │
 │          │  ─── Upload ─────►│  • File Attachments & Analysis          │  │
 │          │  ─── Export ─────►│  • Export Conversations                  │  │
 └──────────┘                 │  └────────────────────────────────────────┘  │
                              │                                              │
                              │  ┌────────────────────────────────────────┐  │
                              │  │      Notifications (Automated)          │  │
                              │  │  • Email Alerts (Ticket/Identity)       │  │
                              │  │  • SMS via Twilio (OTP/Alerts)          │  │
                              │  │  • In-App Real-time (WebSocket)         │  │
                              │  │  • Push Notifications (Firebase)        │  │
                              │  └────────────────────────────────────────┘  │
                              └──────────────────────────────────────────────┘

  Role Access Summary:
  ┌─────────────┬───────┬───────┬────────┬──────────┬───────┬──────────┬─────────┐
  │ Feature     │ USER  │IT_SUP │ ADMIN  │SUPERADMIN│ Asset │ Identity │ Users   │
  ├─────────────┼───────┼───────┼────────┼──────────┼───────┼──────────┼─────────┤
  │ Dashboard   │  ✔    │  ✔    │   ✔    │    ✔     │       │          │         │
  │ Tickets     │  ✔    │  ✔    │   ✔    │    ✔     │       │          │         │
  │ Assets      │  ✔    │  ✔    │   ✔    │    ✔     │  ✔    │          │         │
  │ BitLocker   │  ✔    │  ✔    │   ✔    │    ✔     │  ✔    │          │         │
  │ Audits      │       │  ✔    │   ✔    │    ✔     │       │          │         │
  │ Identity    │       │       │   ✔    │    ✔     │       │    ✔     │         │
  │ User Mgmt   │       │       │        │    ✔     │       │          │    ✔    │
  │ AI Chat     │  ✔    │  ✔    │   ✔    │    ✔     │       │          │         │
  └─────────────┴───────┴───────┴────────┴──────────┴───────┴──────────┴─────────┘
```

### Activity Diagram - Ticket Lifecycle

```
                                    ┌───────────┐
                                    │   START   │
                                    └─────┬─────┘
                                          │
                                          ▼
                                ┌───────────────────┐
                                │  User Submits      │
                                │  Ticket via Portal │
                                └─────────┬─────────┘
                                          │
                                          ▼
                               ┌────────────────────┐
                               │ Ticket Created      │
                               │ Status: NEW         │
                               │ Kafka → ticket-     │
                               │ events published    │
                               └─────────┬──────────┘
                                         │
                              ┌──────────▼──────────┐
                              │ Notification Service │
                              │ Sends Email + In-App │
                              │ to requester         │
                              └──────────┬──────────┘
                                         │
                                         ▼
                              ┌─────────────────────┐
                              │  Auto-Assignment     │
                              │  or Manual Assign    │
                              │  by IT_SUPPORT/ADMIN │
                              └─────────┬───────────┘
                                        │
                                        ▼
                              ┌─────────────────────┐
                              │ Status: OPEN         │◄─────────────────────────┐
                              │ Assigned to agent    │                          │
                              │ SLA timer starts     │                          │
                              └─────────┬───────────┘                          │
                                        │                                      │
                                        ▼                                      │
                              ┌─────────────────────┐                          │
                              │ Agent Works on       │                          │
                              │ Ticket               │                          │
                              │ Status: IN_PROGRESS  │                          │
                              └─────────┬───────────┘                          │
                                        │                                      │
                          ┌─────────────┼─────────────┐                        │
                          │             │             │                        │
                          ▼             ▼             ▼                        │
                 ┌──────────────┐ ┌──────────┐ ┌──────────────┐               │
                 │Need Info from│ │ Waiting  │ │  Issue       │               │
                 │User          │ │ Vendor   │ │  Resolved    │               │
                 │PENDING_USER  │ │PENDING_  │ │              │               │
                 │              │ │VENDOR    │ │              │               │
                 └──────┬───────┘ └────┬─────┘ └──────┬───────┘               │
                        │              │              │                        │
                        │   User       │  Vendor      │                        │
                        │   Responds   │  Responds    │                        │
                        └──────┬───────┘              │                        │
                               │                      │                        │
                               └──────────────────────┤                        │
                                                      │                        │
                                           ┌──────────▼──────────┐             │
                                           │ Status: RESOLVED    │             │
                                           │ Resolution recorded │             │
                                           │ Kafka event fired   │             │
                                           └──────────┬──────────┘             │
                                                      │                        │
                                      ┌───────────────┼───────────────┐        │
                                      │               │               │        │
                                      ▼               ▼               ▼        │
                             ┌──────────────┐ ┌─────────────┐ ┌────────────┐   │
                             │ User Accepts │ │User Reopens │ │ Auto-Close │   │
                             │ Resolution   │ │ (Not Fixed) │ │ (SLA timer)│   │
                             └──────┬───────┘ └──────┬──────┘ └─────┬──────┘   │
                                    │                │              │           │
                                    ▼                └──────────────┘───────────┘
                           ┌─────────────────┐
                           │ Status: CLOSED   │
                           │ Satisfaction     │
                           │ Survey Sent      │
                           └────────┬────────┘
                                    │
                                    ▼               ┌──────────────────────────┐
                              ┌──────────┐          │ CANCELLED                │
                              │   END    │          │ (from any state by admin)│
                              └──────────┘          └──────────────────────────┘

  SLA Escalation (runs in parallel):
  ┌─────────────────────────────────────────────────────────────┐
  │  Priority │ Response SLA │ Resolution SLA │ Escalation      │
  ├──────────┼──────────────┼────────────────┼─────────────────┤
  │ CRITICAL │    1 hour    │    4 hours     │ Auto-escalate   │
  │ HIGH     │    8 hours   │   16 hours     │ Notify manager  │
  │ MEDIUM   │   24 hours   │   24 hours     │ Reminder sent   │
  │ LOW      │   72 hours   │   48 hours     │ Weekly digest   │
  └──────────┴──────────────┴────────────────┴─────────────────┘
```

### Activity Diagram - Identity Operations (AD Account Unlock)

```
  ┌───────────┐
  │   START   │
  └─────┬─────┘
        │
        ▼
  ┌─────────────────────────┐
  │ Admin enters user       │
  │ identifier (UPN/email)  │
  └───────────┬─────────────┘
              │
              ▼
  ┌─────────────────────────┐     ┌──────────────────────────┐
  │ Identity Service calls  │     │ Audit Log Created        │
  │ Microsoft Graph API     │────►│ action: USER_LOOKUP      │
  │ GET /users/{id}         │     │ → Audit Service (Kafka)  │
  └───────────┬─────────────┘     └──────────────────────────┘
              │
       ┌──────┴──────┐
       │             │
       ▼             ▼
  ┌──────────┐  ┌──────────────┐
  │  User    │  │  User NOT    │
  │  Found   │  │  Found       │
  └────┬─────┘  └──────┬───────┘
       │               │
       │               ▼
       │         ┌──────────────┐
       │         │ Return 404   │
       │         │ Error        │──────► END
       │         └──────────────┘
       ▼
  ┌─────────────────────────┐
  │ Check Account Status    │
  │ accountEnabled?         │
  │ accountLockedDateTime?  │
  └───────────┬─────────────┘
              │
       ┌──────┴──────┐
       │             │
       ▼             ▼
  ┌──────────┐  ┌──────────────────────┐
  │ Account  │  │ Account NOT Locked   │
  │ Locked   │  │ Return: already      │
  └────┬─────┘  │ unlocked message     │──────► END
       │        └──────────────────────┘
       ▼
  ┌───────────────────────────┐
  │  Option A: Graph API      │
  │  PATCH /users/{id}        │
  │  {accountEnabled: true}   │
  └─────────┬─────────────────┘
            │
            │  OR (if SuperOps enabled)
            │
  ┌─────────▼─────────────────┐
  │  Option B: SuperOps RMM   │
  │  Execute PowerShell on DC │
  │  Unlock-ADAccount -Id ... │
  └─────────┬─────────────────┘
            │
     ┌──────┴──────┐
     │             │
     ▼             ▼
┌──────────┐  ┌──────────────┐
│ Success  │  │  Failed      │
└────┬─────┘  └──────┬───────┘
     │               │
     ▼               ▼
┌───────────────┐ ┌────────────────┐
│ Audit Log:    │ │ Audit Log:     │
│ AD_UNLOCK     │ │ AD_UNLOCK      │
│ success: true │ │ success: false │
└───────┬───────┘ └────────┬───────┘
        │                  │
        ▼                  ▼
┌────────────────┐  ┌──────────────┐
│ Kafka Event:   │  │ Return Error │
│ identity-events│  │ Response     │──────► END
│ Notification   │  └──────────────┘
│ Service sends  │
│ email to user  │
└───────┬────────┘
        │
        ▼
  ┌──────────┐
  │   END    │
  └──────────┘
```

### Class Diagram

```
┌─────────────────────────────────────────────────────────────────────────────────┐
│                              USER SERVICE                                       │
│                                                                                 │
│  ┌─────────────────────────────────────────────────────┐    ┌────────────────┐  │
│  │                      User                            │    │    «enum»      │  │
│  ├─────────────────────────────────────────────────────┤    │     Role       │  │
│  │ + id: UUID                                          │    ├────────────────┤  │
│  │ + username: String «unique»                         │    │ SUPER_ADMIN    │  │
│  │ + email: String «unique»                            │    │ ADMIN          │  │
│  │ + firstName: String                                 │    │ MANAGER        │  │
│  │ + lastName: String                                  │    │ IT_SUPPORT     │  │
│  │ + phoneNumber: String                               │    │ ASSET_MANAGER  │  │
│  │ + role: Role                      ─────────────────►│    │ HELPDESK_ADMIN │  │
│  │ + keycloakId: String «unique»                       │    │ HELPDESK_AGENT │  │
│  │ + emailVerified: Boolean                            │    │ USER           │  │
│  │ + phoneVerified: Boolean                            │    └────────────────┘  │
│  │ + enabled: Boolean                                  │                        │
│  │ + authProvider: String {LOCAL,GOOGLE,MICROSOFT}     │                        │
│  │ + profilePictureUrl: String                         │                        │
│  │ + lastLogin: LocalDateTime                          │                        │
│  │ + failedLoginAttempts: Integer                      │                        │
│  │ + accountLockedUntil: LocalDateTime                 │                        │
│  │ + mfaEnabled: Boolean                               │                        │
│  │ + mfaSecret: String                                 │                        │
│  │ + adUsername: String                                 │                        │
│  │ + adObjectGuid: String «unique»                     │                        │
│  │ + adLinked: Boolean                                 │                        │
│  │ + createdAt: LocalDateTime                          │                        │
│  │ + updatedAt: LocalDateTime                          │                        │
│  └─────────────────────────────────────────────────────┘                        │
└─────────────────────────────────────────────────────────────────────────────────┘

┌─────────────────────────────────────────────────────────────────────────────────┐
│                            TICKET SERVICE                                       │
│                                                                                 │
│  ┌──────────────────────────────────────────┐                                   │
│  │                Ticket                     │    ┌─────────────────────────┐   │
│  ├──────────────────────────────────────────┤    │  «enum» TicketStatus    │   │
│  │ + id: UUID                               │    ├─────────────────────────┤   │
│  │ + ticketNumber: String «unique»          │    │ NEW                     │   │
│  │ + subject: String                        │    │ OPEN                    │   │
│  │ + description: String                    │    │ IN_PROGRESS             │   │
│  │ + status: TicketStatus    ──────────────►│    │ PENDING_USER            │   │
│  │ + priority: TicketPriority ─────────┐    │    │ PENDING_VENDOR          │   │
│  │ + category: TicketCategory ──────┐  │    │    │ ON_HOLD                 │   │
│  │ + source: TicketSource           │  │    │    │ RESOLVED                │   │
│  │ + requesterId: String            │  │    │    │ CLOSED                  │   │
│  │ + requesterName: String          │  │    │    │ CANCELLED               │   │
│  │ + requesterEmail: String         │  │    │    └─────────────────────────┘   │
│  │ + assigneeId: String             │  │    │                                  │
│  │ + assigneeName: String           │  │    │    ┌─────────────────────────┐   │
│  │ + teamName: String               │  └────┼───►│ «enum» TicketPriority  │   │
│  │ + slaResponseDeadline: DateTime  │       │    ├─────────────────────────┤   │
│  │ + slaResolutionDeadline: DateTime│       │    │ CRITICAL (1h/4h SLA)   │   │
│  │ + slaResponseBreached: Boolean   │       │    │ HIGH     (8h/16h SLA)  │   │
│  │ + slaResolutionBreached: Boolean │       │    │ MEDIUM   (24h/24h SLA) │   │
│  │ + resolvedAt: LocalDateTime      │       │    │ LOW      (72h/48h SLA) │   │
│  │ + closedAt: LocalDateTime        │       │    └─────────────────────────┘   │
│  │ + resolution: String             │       │                                  │
│  │ + escalationLevel: Integer       │       │    ┌─────────────────────────┐   │
│  │ + satisfactionRating: Integer    │       └───►│ «enum» TicketCategory  │   │
│  │ + tags: List<String>             │            ├─────────────────────────┤   │
│  │ + comments: List<TicketComment>──┼──┐         │ HARDWARE               │   │
│  │ + attachments: List<Attachment> ─┼──┼──┐      │ SOFTWARE               │   │
│  │ + createdAt: LocalDateTime       │  │  │      │ NETWORK                │   │
│  │ + updatedAt: LocalDateTime       │  │  │      │ PASSWORD_RESET         │   │
│  └──────────────────────────────────┘  │  │      │ MFA                    │   │
│                                        │  │      │ ACCOUNT_ACCESS         │   │
│              1 ◄───────────── * ───────┘  │      │ SECURITY               │   │
│                                           │      │ NEW_REQUEST            │   │
│  ┌──────────────────────────────────┐     │      │ ...                    │   │
│  │          TicketComment            │     │      └─────────────────────────┘   │
│  ├──────────────────────────────────┤     │                                    │
│  │ + id: UUID                       │     │                                    │
│  │ + ticket: Ticket                 │     │      ┌─────────────────────────┐   │
│  │ + content: String                │     │      │ «enum» TicketSource    │   │
│  │ + authorId: String               │     │      ├─────────────────────────┤   │
│  │ + authorName: String             │     │      │ WEB_PORTAL             │   │
│  │ + authorRole: String             │     │      │ EMAIL                  │   │
│  │ + isPublic: Boolean              │     │      │ PHONE                  │   │
│  │ + parentId: UUID                 │     │      │ CHAT                   │   │
│  │ + createdAt: LocalDateTime       │     │      │ API                    │   │
│  └──────────────────────────────────┘     │      │ AUTOMATED              │   │
│                                           │      └─────────────────────────┘   │
│              1 ◄───────────── * ─────────┘                                    │
│                                                                                │
│  ┌──────────────────────────────────┐                                          │
│  │        TicketAttachment           │                                          │
│  ├──────────────────────────────────┤                                          │
│  │ + id: UUID                       │                                          │
│  │ + ticket: Ticket                 │                                          │
│  │ + fileName: String               │                                          │
│  │ + contentType: String            │                                          │
│  │ + fileSize: Long                 │                                          │
│  │ + storagePath: String            │                                          │
│  │ + checksum: String               │                                          │
│  │ + uploadedAt: LocalDateTime      │                                          │
│  └──────────────────────────────────┘                                          │
└─────────────────────────────────────────────────────────────────────────────────┘

┌─────────────────────────────────────────────────────────────────────────────────┐
│                            ASSET SERVICE                                        │
│                                                                                 │
│  ┌──────────────────────────────────────────┐                                   │
│  │                 Asset                     │    ┌──────────────────────────┐  │
│  ├──────────────────────────────────────────┤    │   «enum» AssetType      │  │
│  │ + id: UUID                               │    ├──────────────────────────┤  │
│  │ + assetTag: String «unique»              │    │ LAPTOP                  │  │
│  │ + hostname: String                       │    │ DESKTOP                 │  │
│  │ + serialNumber: String «unique»          │    │ SERVER                  │  │
│  │ + assetType: AssetType    ──────────────►│    │ VIRTUAL_MACHINE         │  │
│  │ + status: AssetStatus     ──────────┐    │    │ TABLET                  │  │
│  │ + manufacturer: String              │    │    │ PRINTER                 │  │
│  │ + model: String                     │    │    │ NETWORK_DEVICE          │  │
│  │ + cpuName: String                   │    │    │ MONITOR                 │  │
│  │ + totalMemoryGB: Long               │    │    │ PERIPHERAL              │  │
│  │ + totalStorageGB: Long              │    │    └──────────────────────────┘  │
│  │ + osName: String                    │    │                                  │
│  │ + osVersion: String                 │    │    ┌──────────────────────────┐  │
│  │ + ipAddress: String                 │    └───►│  «enum» AssetStatus     │  │
│  │ + macAddress: String                │         ├──────────────────────────┤  │
│  │ + isDomainJoined: Boolean           │         │ ACTIVE                  │  │
│  │ + bitlockerStatus: BitlockerStatus  │───┐     │ INACTIVE                │  │
│  │ + assignedUserId: String            │   │     │ IN_STOCK                │  │
│  │ + assignedUserName: String          │   │     │ DEPLOYED                │  │
│  │ + department: String                │   │     │ MAINTENANCE             │  │
│  │ + location: String                  │   │     │ RETIRED                 │  │
│  │ + superOpsAssetId: String           │   │     │ LOST | STOLEN           │  │
│  │ + purchaseDate: LocalDateTime       │   │     └──────────────────────────┘  │
│  │ + warrantyEndDate: LocalDateTime    │   │                                   │
│  │ + storageDevices: List<StorageDev>──┼─┐ │     ┌──────────────────────────┐  │
│  │ + version: Long «optimistic lock»  │ │ └────►│ «enum» BitlockerStatus  │  │
│  │ + createdAt: LocalDateTime          │ │       ├──────────────────────────┤  │
│  │ + updatedAt: LocalDateTime          │ │       │ ENABLED                 │  │
│  └──────────────────────────────────────┘ │       │ DISABLED                │  │
│                                           │       │ SUSPENDED               │  │
│              1 ◄───────────── * ──────────┘       │ ENCRYPTING              │  │
│                                                   │ UNKNOWN                 │  │
│  ┌──────────────────────────────────┐             └──────────────────────────┘  │
│  │         StorageDevice             │                                          │
│  ├──────────────────────────────────┤                                          │
│  │ + id: UUID                       │                                          │
│  │ + asset: Asset                   │                                          │
│  │ + deviceName: String             │                                          │
│  │ + deviceType: String {SSD,HDD}   │                                          │
│  │ + capacityGB: Long               │                                          │
│  │ + serialNumber: String           │                                          │
│  │ + healthPercentage: Integer      │                                          │
│  │ + interfaceType: String          │                                          │
│  └──────────────────────────────────┘                                          │
└─────────────────────────────────────────────────────────────────────────────────┘

┌─────────────────────────────────────────────────────────────────────────────────┐
│                            AUDIT SERVICE                                        │
│                                                                                 │
│  ┌──────────────────────────────────────────┐    ┌──────────────────────────┐  │
│  │       AuditEntry (PostgreSQL)             │    │  «enum» AuditAction     │  │
│  │       AuditLog   (Elasticsearch)          │    ├──────────────────────────┤  │
│  ├──────────────────────────────────────────┤    │ USER_LOGIN               │  │
│  │ + id: UUID                               │    │ USER_LOGIN_FAILED        │  │
│  │ + action: AuditAction     ──────────────►│    │ AD_ACCOUNT_UNLOCK        │  │
│  │ + entityType: EntityType  ─────────┐     │    │ PASSWORD_RESET           │  │
│  │ + entityId: String                 │     │    │ MFA_RESET                │  │
│  │ + entityName: String               │     │    │ SESSION_TERMINATE        │  │
│  │ + userId: String                   │     │    │ TICKET_CREATED           │  │
│  │ + userName: String                 │     │    │ TICKET_UPDATED           │  │
│  │ + severity: AuditSeverity ──┐      │     │    │ TICKET_RESOLVED          │  │
│  │ + ipAddress: String         │      │     │    │ ASSET_CREATED            │  │
│  │ + userAgent: String         │      │     │    │ ASSET_UPDATED            │  │
│  │ + description: String       │      │     │    │ BITLOCKER_KEY_RETRIEVED  │  │
│  │ + oldValue: String (JSON)   │      │     │    │ ROLE_ASSIGNED            │  │
│  │ + newValue: String (JSON)   │      │     │    │ SECURITY_ALERT           │  │
│  │ + success: Boolean          │      │     │    │ DATA_EXPORT              │  │
│  │ + errorMessage: String      │      │     │    │ ...                      │  │
│  │ + correlationId: String     │      │     │    └──────────────────────────┘  │
│  │ + timestamp: LocalDateTime  │      │     │                                  │
│  │ + complianceViolation: Bool │      │     │    ┌──────────────────────────┐  │
│  └──────────────────────────────┘      │     └───►│  «enum» EntityType      │  │
│                                        │         ├──────────────────────────┤  │
│  ┌──────────────────────────────┐      │         │ USER | TICKET | ASSET   │  │
│  │      ComplianceRule           │      │         │ ROLE | SESSION          │  │
│  ├──────────────────────────────┤      │         │ BITLOCKER_KEY           │  │
│  │ + id: UUID                   │      │         │ NOTIFICATION | REPORT   │  │
│  │ + ruleCode: String «unique»  │      │         └──────────────────────────┘  │
│  │ + ruleName: String           │      │                                       │
│  │ + standard: String           │      │         ┌──────────────────────────┐  │
│  │   {COBIT,ISO27001,SOC2}     │      └────────►│ «enum» AuditSeverity    │  │
│  │ + monitoredActions: List     │                ├──────────────────────────┤  │
│  │ + alertThreshold: Integer    │                │ LOW (1)                  │  │
│  │ + alertSeverity: String      │                │ MEDIUM (2)               │  │
│  │ + enabled: Boolean           │                │ HIGH (3)                 │  │
│  └──────────────────────────────┘                │ CRITICAL (4)             │  │
│                                                  └──────────────────────────┘  │
└─────────────────────────────────────────────────────────────────────────────────┘

┌─────────────────────────────────────────────────────────────────────────────────┐
│                        NOTIFICATION SERVICE                                     │
│                                                                                 │
│  ┌──────────────────────────────────────────┐    ┌──────────────────────────┐  │
│  │             Notification                  │    │ «enum» NotificationType │  │
│  ├──────────────────────────────────────────┤    ├──────────────────────────┤  │
│  │ + id: Long                               │    │ EMAIL                   │  │
│  │ + type: NotificationType  ──────────────►│    │ SMS                     │  │
│  │ + status: NotificationStatus ────────┐   │    │ PUSH                    │  │
│  │ + recipient: String                  │   │    │ IN_APP                  │  │
│  │ + subject: String                    │   │    └──────────────────────────┘  │
│  │ + content: String                    │   │                                  │
│  │ + eventType: String                  │   │    ┌──────────────────────────┐  │
│  │ + eventSource: String                │   └───►│«enum» NotificationStatus│  │
│  │ + userId: String                     │        ├──────────────────────────┤  │
│  │ + referenceId: String                │        │ PENDING                  │  │
│  │ + referenceType: String              │        │ SENT                     │  │
│  │ + retryCount: Integer                │        │ FAILED                   │  │
│  │ + maxRetries: Integer (default: 3)   │        │ RETRYING                 │  │
│  │ + errorMessage: String               │        │ CANCELLED                │  │
│  │ + sentAt: LocalDateTime              │        │ SCHEDULED                │  │
│  │ + scheduledFor: LocalDateTime        │        └──────────────────────────┘  │
│  │ + templateName: String               │                                      │
│  │ + templateData: String (JSON)        │                                      │
│  │ + createdAt: LocalDateTime           │                                      │
│  │ + updatedAt: LocalDateTime           │                                      │
│  └──────────────────────────────────────┘                                      │
└─────────────────────────────────────────────────────────────────────────────────┘

  ┌─────────────────────────────────────────────────────────────────────────────┐
  │                     CROSS-SERVICE RELATIONSHIPS                             │
  │                                                                             │
  │  User ──(requesterId)──► Ticket          "User creates tickets"            │
  │  User ──(assigneeId)───► Ticket          "IT staff assigned to tickets"    │
  │  User ──(assignedUserId)► Asset           "User has assigned assets"        │
  │                                                                             │
  │  Ticket ──(1:N)────────► TicketComment   "Ticket has comments"             │
  │  Ticket ──(1:N)────────► TicketAttachment "Ticket has attachments"         │
  │  Asset  ──(1:N)────────► StorageDevice   "Asset has storage devices"       │
  │                                                                             │
  │  AuditEntry ──(entityId)──► User|Ticket|Asset  "Tracks changes on any      │
  │                                                  entity across services"    │
  │                                                                             │
  │  Notification ──(referenceId)──► Ticket|User   "Notification about a       │
  │                                                  specific entity"           │
  │                                                                             │
  │  ComplianceRule ──(monitors)──► AuditAction[]  "Watches for specific       │
  │                                                  audit events"              │
  └─────────────────────────────────────────────────────────────────────────────┘
```

## Features

### Identity Management Service (Port 8081)
- Azure AD account lock/unlock via **Microsoft Graph API** (`accountEnabled` PATCH + immediate re-read verification)
- Post-operation verification: every lock/unlock returns `verifiedInAzureAd` (boolean) and `azureAdStatus` (`ENABLED`/`DISABLED`) confirming the state directly from Azure AD
- Standalone `GET /identity/users/{id}/verify-lock-status` — query live Azure AD lock state at any time without triggering an operation
- Secure password reset with temporary password generation and force-change-on-next-login
- MFA reset: deletes authentication methods or falls back to session revocation
- Session management: list active sessions, revoke all via Graph `/revokeSignInSessions`
- Azure AD user creation (full flow: create in AD + register in VegaOps app)
- Multi-tenant company management: companies mapped to Azure AD security groups
- User sync from User Service (every 30 min, configurable cron)
- Link / unlink VegaOps users to Azure AD accounts (adObjectId, UPN, or email)
- Comprehensive audit logging with actor, target, IP, and Azure AD confirmation status

### Ticket Management Service (Port 8082)
- Full ticket lifecycle management (CRUD)
- Categories: PASSWORD_RESET, MFA_ISSUES, ACCOUNT_UNLOCK, ACCESS_REQUEST, GENERAL_INQUIRY, HARDWARE, SOFTWARE
- Priority levels: LOW, MEDIUM, HIGH, CRITICAL
- Status workflow: OPEN -> IN_PROGRESS -> PENDING -> RESOLVED -> CLOSED (CANCELLED from any state)
- Ticket assignment, comment system, and SLA tracking
- Kafka event publishing for notifications

### Audit Service (Port 8083)
- Dual storage: PostgreSQL for structured data + Elasticsearch for full-text search
- Advanced search with date range filtering
- Action types: USER_UNLOCK, PASSWORD_RESET, MFA_RESET, SESSION_TERMINATE, USER_STATUS_CHECK
- High-risk action flagging and compliance reporting
- Configurable retention policies
- Real-time Elasticsearch indexing

### Asset Service (Port 8084)
- IT asset inventory with full lifecycle management
- Asset types: DESKTOP, LAPTOP, SERVER, PRINTER, NETWORK_DEVICE, and more
- Asset statuses: ACTIVE, INACTIVE, MAINTENANCE, RETIRED, LOST, etc.
- BitLocker key tracking and storage via Microsoft Graph (Device management)
- Export capabilities: PDF (iText), Excel (Apache POI), CSV (OpenCSV)
- Kafka event publishing (ASSET_CREATED, ASSET_ASSIGNED, ASSET_UPDATED)
- Comprehensive search, filtering, and pagination

### User Service (Port 8085)
- Complete user lifecycle management with authentication
- Multi-factor authentication (TOTP via Google Authenticator with QR code generation)
- Email verification and password reset flows with configurable expiry
- OTP-based verification (6-digit codes, 5-minute expiry, max 3 attempts)
- Keycloak integration for admin user creation
- Twilio SMS integration for OTP delivery
- Redis-based session caching and token management
- Role-based access control: USER, ADMIN, SUPERADMIN, IT_SUPPORT

### BitLocker Service (Port 8086)
- Dedicated BitLocker recovery key management
- Machine registration and status tracking
- Recovery key retrieval via Microsoft Graph API (Device management)
- BitLocker operation audit trail
- Statistics and compliance reporting

### AI Chatbot Service - VegaBot (Port 8087)
- AI-powered conversational assistant for IT operations
- Multiple AI provider support: OpenRouter (Nvidia Nemotron free tier), OpenAI (GPT-4o-mini), Anthropic (Claude-3-Sonnet)
- Real-time WebSocket communication with typing indicators
- Conversation history and session management
- File attachment support (up to 50MB, multiple formats)
- Chat export (PDF, DOC, TXT, CSV)
- Context-aware FAQ knowledge base with similarity matching
- Ticket auto-resolution assistant (with confirmation)

### Notification Service (Port 8089)
- Centralized multi-channel notification hub
- Channels: Email (SMTP/MailDev), SMS (Twilio), Push (Firebase stub), In-App
- Kafka consumer for 8 event topics: notification-events, user-events, ticket-events, identity-events, asset-events, audit-events, email-notifications, sms-notifications
- Automatic retry mechanism (max 3 attempts, 5-minute intervals)
- Thymeleaf HTML email templates (welcome, account-unlocked, ticket lifecycle, etc.)
- PostgreSQL persistence for notification audit trail

### Frontend (Port 3000)
- Modern React 18.2 SPA built with Vite
- Material-Tailwind + Tailwind CSS 3.3 with dark mode support
- Keycloak, Google OAuth, and Microsoft Azure AD authentication
- Real-time WebSocket notifications with reconnection
- Full-featured VegaBot AI chat widget with file attachments and export
- Dashboard with Recharts and ApexCharts visualizations
- Role-based page access (USER, ADMIN, SUPERADMIN, IT_SUPPORT)
- Pages: Dashboard, Identity, Assets, Tickets, Users, Audits, BitLocker, Profile, Notifications

### Infrastructure Services
- **Service Discovery**: Automatic registration and health monitoring (Eureka 8761)
- **API Gateway**: Single entry point with circuit breakers for all services (Port 8080)
- **Centralized Configuration**: Dynamic configuration without restarts (Config Server 8888)
- **OAuth 2.0 Security**: Token-based authentication via Keycloak (Port 8180)
- **Event Messaging**: Kafka for event-driven architecture (Port 9092)
- **Caching**: Redis for session and data caching (Port 6379)
- **Search**: Elasticsearch with Kibana for audit log indexing and visualization
- **Dev Tools**: MailDev (email testing), PgAdmin (DB management), Redis Commander (cache UI)

## Technology Stack

### Backend
| Category | Technology | Version |
|----------|-----------|---------|
| Framework | Spring Boot | 3.4.2 |
| Microservices | Spring Cloud | 2024.0.0 |
| Language | Java | 17 |
| Service Discovery | Netflix Eureka | - |
| Configuration | Spring Cloud Config | - |
| API Gateway | Spring Cloud Gateway | - |
| Circuit Breaker | Resilience4j | - |
| Database | PostgreSQL | 16 |
| Search Engine | Elasticsearch | 8.11 |
| Cache | Redis | 7 |
| Messaging | Apache Kafka (Confluent) | 7.5 |
| IAM | Keycloak | 23.0 |
| Security | Spring Security OAuth2 + JWT | - |
| API Docs | SpringDoc OpenAPI | 2.3.0 |
| DB Migration | Flyway | - |
| ORM | Spring Data JPA + Hibernate | - |
| PDF Export | iText | 7.2.5 |
| Excel Export | Apache POI | 5.2.3 |
| CSV Export | OpenCSV | 5.7.1 |
| QR Codes | ZXing | 3.5.2 |
| SMS | Twilio SDK | 8.31.1 |
| Azure | Azure SDK | 1.45.1 |
| Build Tool | Maven | 3.8+ |

### Frontend
| Category | Technology | Version |
|----------|-----------|---------|
| Framework | React | 18.2 |
| Build Tool | Vite | 4.5 |
| Styling | Tailwind CSS + Material-Tailwind | 3.3 / 2.1.4 |
| Routing | React Router | 6.17 |
| HTTP Client | Axios | 1.13.3 |
| Animations | Framer Motion | 10.18 |
| Charts | Recharts + ApexCharts | 2.15 / 3.44 |
| Icons | Heroicons | 2.0.18 |
| Auth (Microsoft) | @azure/msal-react | 2.0.10 |
| Auth (Google) | @react-oauth/google | 0.12.1 |
| PDF Generation | jsPDF + AutoTable | 4.0 / 5.0.7 |
| Notifications | React Hot Toast + React Toastify | - |

### Infrastructure
| Category | Technology | Version |
|----------|-----------|---------|
| Containers | Docker + Docker Compose | 24.0 |
| Orchestration | Kubernetes / Minikube | 1.28 / 1.32 |
| Visualization | Kibana | 8.11 |
| DB Admin | PgAdmin | Latest |
| Cache Admin | Redis Commander | Latest |
| ES Admin | Elasticsearch Head | 6 |
| Email Testing | MailDev | Latest |

## Microservices

### 1. VegaOps-Discovery (Service Registry)
**Port**: 8761
**Purpose**: Netflix Eureka Server for service registration and discovery

**Endpoints**:
- Dashboard: `http://localhost:8761`
- Health: `http://localhost:8761/actuator/health`

---

### 2. VegaOps-ConfigServer (Configuration Management)
**Port**: 8888
**Purpose**: Centralized configuration management for all microservices

**Configuration Files**:
```
VegaOps-ConfigServer/src/main/resources/config/
├── application.yml                    # Common config for all services
├── vegaops-gateway.yml               # Gateway routing and circuit breakers
├── vegaops-identity-service.yml      # Identity service configuration
├── vegaops-ticket-service.yml        # Ticket service configuration
├── vegaops-audit-service.yml         # Audit service configuration
├── vegaops-asset-service.yml         # Asset service configuration
└── vegaops-user-service.yml          # User service configuration
```

**Endpoints**:
- Config: `http://localhost:8888/{service-name}/{profile}`
- Health: `http://localhost:8888/actuator/health`

---

### 3. VegaOps-Gateway (API Gateway)
**Port**: 8080
**Purpose**: Single entry point for all client requests

**Routing Rules**:

| Path Pattern | Target Service |
|-------------|---------------|
| `/identity/**` | Identity Service (8081) |
| `/tickets/**`, `/superops/tickets/**` | Ticket Service (8082) |
| `/audit/**`, `/auditservice/**` | Audit Service (8083) |
| `/assets/**`, `/superops/**` | Asset Service (8084) |
| `/bitlocker/**` | Asset Service (8084) via rewrite |
| `/auth/**`, `/users/**`, `/uploads/**` | User Service (8085) |
| `/ai/**` | AI Service (8087) |
| `/notifications/**` | Notification Service (8089) |

**Circuit Breaker Configuration**:
- Sliding window size: 10 calls
- Minimum calls: 5
- Failure rate threshold: 50%
- Wait duration in open state: 10s
- Timeout: 10s

**CORS Origins**: `localhost:3000`, `localhost:4200`, `vegaops.company.local`

---

### 4. VegaOps-Identity-Service (Core Service)
**Port**: 8081
**Purpose**: User identity and access management operations

**API Endpoints**:
- `GET /api/v1/identity/users/{userIdentifier}/status` - Get user account status
- `POST /api/v1/identity/users/unlock` - Unlock AD account
- `POST /api/v1/identity/users/password/reset` - Reset user password
- `POST /api/v1/identity/users/mfa/reset` - Reset user MFA
- `GET /api/v1/identity/users/{userIdentifier}/sessions` - Get active sessions
- `POST /api/v1/identity/users/{userIdentifier}/sessions/terminate` - Terminate all sessions

**Integrations**: Microsoft Graph API, SuperOps RMM (PowerShell script execution on domain controllers)

**Database**: `vegaops_identity`

**Swagger UI**: `http://localhost:8081/swagger-ui.html`

---

### 5. VegaOps-Ticket-Service (Helpdesk)
**Port**: 8082
**Purpose**: IT helpdesk ticket management and tracking

**API Endpoints**:
- `POST /api/v1/tickets` - Create a new ticket
- `GET /api/v1/tickets` - List all tickets (paginated)
- `GET /api/v1/tickets/{ticketId}` - Get ticket details
- `PUT /api/v1/tickets/{ticketId}` - Update ticket information
- `DELETE /api/v1/tickets/{ticketId}` - Delete a ticket
- `POST /api/v1/tickets/{ticketId}/assign` - Assign ticket to technician
- `PUT /api/v1/tickets/{ticketId}/status` - Update ticket status
- `POST /api/v1/tickets/{ticketId}/comments` - Add a comment

**Ticket Categories**: PASSWORD_RESET, MFA_ISSUES, ACCOUNT_UNLOCK, ACCESS_REQUEST, GENERAL_INQUIRY, HARDWARE, SOFTWARE

**Ticket Statuses**: OPEN -> IN_PROGRESS -> PENDING -> RESOLVED -> CLOSED (CANCELLED from any state)

**Priority Levels**: LOW, MEDIUM, HIGH, CRITICAL

**Database**: `vegaops_ticket`

**Swagger UI**: `http://localhost:8082/swagger-ui.html`

---

### 6. VegaOps-Audit-Service (Compliance & Logging)
**Port**: 8083
**Purpose**: Comprehensive audit logging and compliance reporting

**API Endpoints**:
- `GET /api/v1/audit/logs` - Search audit logs (with filters)
- `GET /api/v1/audit/logs/{logId}` - Get specific audit log
- `POST /auditservice/createaudit` - Create audit entry (internal)
- `GET /api/v1/audit/search` - Advanced Elasticsearch search
- `GET /api/v1/audit/reports/compliance` - Generate compliance report

**Action Types**: USER_UNLOCK, PASSWORD_RESET, MFA_RESET, SESSION_TERMINATE, USER_STATUS_CHECK

**Storage**: PostgreSQL (`vegaops_audit`) + Elasticsearch (`audit-logs` index)

**Swagger UI**: `http://localhost:8083/swagger-ui.html`

---

### 7. VegaOps-Asset-Service (IT Asset Management)
**Port**: 8084
**Purpose**: IT asset inventory, classification, and lifecycle tracking

**Key Components**:
- `AssetController` - CRUD operations, search, filtering, pagination
- `AssetStatsController` - Asset statistics and analytics
- `BitlockerController` - BitLocker key management
- `SuperOpsController` - SuperOps API integration endpoints

**Entities**:
- `Asset` - Main entity with indexes on tag, hostname, serial, type, status, assigned user, department, location
- `BitlockerKey` - BitLocker recovery key storage
- `StorageDevice` - Storage device specifications
- `AssetHistory` - Audit trail of asset changes

**Asset Types**: DESKTOP, LAPTOP, SERVER, PRINTER, NETWORK_DEVICE, etc.

**Asset Statuses**: ACTIVE, INACTIVE, MAINTENANCE, RETIRED, LOST, etc.

**Features**:
- SuperOps integration for remote asset discovery
- Export to PDF, Excel, and CSV
- Kafka event publishing (ASSET_CREATED, ASSET_ASSIGNED, ASSET_UPDATED)

**Database**: `vegaops_asset`

**Swagger UI**: `http://localhost:8084/swagger-ui.html`

---

### 8. VegaOps-User-Service (User Management & Authentication)
**Port**: 8085
**Purpose**: Complete user lifecycle management with authentication, MFA, and verification

**Controllers**:
- `AuthController` - Login, register, password reset, email verification
- `UserController` - User CRUD, profile management
- `MfaController` - MFA setup/verification (TOTP via Google Authenticator)
- `DashboardController` - User dashboard statistics
- `UserStatsController` - User analytics

**Features**:
- TOTP-based MFA with QR code generation (ZXing library)
- Email verification (24-hour expiry)
- Password reset links (1-hour expiry)
- OTP verification (6-digit codes, 5-minute expiry, max 3 attempts)
- Keycloak admin client for user provisioning
- Twilio SMS integration for OTP delivery
- Redis-based session and token caching (30-minute timeout)
- Thymeleaf HTML email templates

**Roles**: USER, ADMIN, SUPERADMIN, IT_SUPPORT

**Database**: `vegaops_users`

**Swagger UI**: `http://localhost:8085/swagger-ui.html`

---

### 9. VegaOps-Bitlocker-Service (Encryption Management)
**Port**: 8086
**Purpose**: Dedicated BitLocker key management and monitoring

**Controllers**:
- `BitLockerController` - REST endpoints for BitLocker operations
- `BitLockerMachineController` - Machine registration and management
- `BitLockerStatsController` - Analytics and statistics

**Features**:
- Machine registration and BitLocker status tracking
- Recovery key retrieval via SuperOps PowerShell scripts
- Comprehensive audit logging of BitLocker operations
- Statistics and compliance reporting

**Database**: `vegaops_bitlocker`

**Swagger UI**: `http://localhost:8086/swagger-ui.html`

---

### 10. VegaOps-AI-Service (VegaBot Assistant)
**Port**: 8087
**Purpose**: Intelligent AI chatbot for IT operations support

**AI Provider Configuration**:

| Provider | Model | Notes |
|----------|-------|-------|
| OpenRouter (default) | nvidia/nemotron-3-nano-30b-a3b:free | Free tier, rate limited |
| OpenAI | gpt-4o-mini | Paid, higher quality |
| Anthropic | claude-3-sonnet-20240229 | Paid, higher quality |

**Communication**:
- REST API: `POST /ai/chat` - Send message
- REST API: `POST /ai/chat/with-attachment` - Message with file
- REST API: `GET /ai/chat/history` - Fetch chat history
- REST API: `POST /ai/chat/export` - Export conversation
- WebSocket: Real-time bidirectional messaging with typing indicators

**WebSocket Protocol**:
```json
{ "type": "connected", "sessionId": "..." }
{ "type": "typing", "status": true }
{ "type": "message", "response": "...", "provider": "openrouter", "model": "..." }
{ "type": "error", "message": "..." }
```

**Features**:
- Context-aware FAQ knowledge base (similarity threshold: 0.75)
- Conversation history persistence
- File attachments (50MB max, 6+ file types)
- Export conversations to PDF/Excel
- Ticket auto-resolution assistant (requires confirmation)
- 30-minute session timeout, max 50 conversations per session

**Database**: `vegaops_ai`

**Swagger UI**: `http://localhost:8087/swagger-ui.html`

---

### 11. VegaOps-Notification-Service (Multi-Channel Notifications)
**Port**: 8089
**Purpose**: Centralized notification hub for all platform events

**Channels**:
- Email (via SMTP / MailDev for development)
- SMS (Twilio - conditional, enabled via `twilio.enabled=true`)
- Push Notifications (Firebase - stub, enabled via `firebase.enabled`)
- In-App Notifications

**Kafka Topics Consumed**:
1. `notification-events` - General notifications
2. `user-events` - Registration, password reset
3. `ticket-events` - Ticket lifecycle events
4. `identity-events` - AD operations
5. `asset-events` - Asset creation/assignment
6. `audit-events` - Audit trail events
7. `email-notifications` - Direct email requests
8. `sms-notifications` - Direct SMS requests

**Email Templates** (Thymeleaf): welcome, account-unlocked, ticket-created, ticket-assigned, ticket-updated, ticket-resolved, comment-added

**Features**:
- Automatic retry (max 3 attempts, 5-minute intervals)
- Scheduled notification processing
- PostgreSQL persistence for audit trail
- Redis caching

**Database**: `vegaops_notification`

---

## Frontend

### Overview
The VegaOps frontend is a React 18 single-page application built with Vite 4.5 and styled with Material-Tailwind + Tailwind CSS 3.3. It runs on port 3000 and communicates with the backend through the API Gateway (port 8080).

### Tech Stack
- **React 18.2** with hooks and Context API for state management
- **Vite 4.5** for fast development and builds
- **Material-Tailwind 2.1.4** + **Tailwind CSS 3.3** with dark mode support
- **React Router 6.17** for client-side routing
- **Axios 1.13** with automatic token injection and refresh interceptors
- **Framer Motion 10.18** for animations
- **Recharts 2.15** + **ApexCharts 3.44** for data visualization
- **Heroicons 2.0** for icons, FontAwesome 6.2 via CDN
- **Fonts**: Inter (body) + Space Grotesk (headings) from Google Fonts

### Authentication
- Email/password login with "Remember Me" (localStorage vs sessionStorage)
- Google OAuth via `@react-oauth/google`
- Microsoft Azure AD via `@azure/msal-react`
- MFA flow: detects MFA requirement, prompts for TOTP code or backup code
- Automatic token refresh on 401 with request queuing
- Protected routes with role-based access control

### Pages

| Page | Roles | Description |
|------|-------|-------------|
| Dashboard (Home) | All roles | KPIs, charts, recent activity, quick actions |
| Identity | ADMIN, SUPERADMIN | AD unlock, password reset, MFA reset, sessions |
| Assets | All roles | Asset inventory, search, filtering |
| Tickets | All roles | Helpdesk tickets, comments, assignment, SLA |
| Users | SUPERADMIN only | User management, role assignment |
| Audits | ADMIN, SUPERADMIN, IT_SUPPORT | Audit log viewer, Elasticsearch search |
| BitLocker | All roles | Recovery key management, device status |
| Profile | All roles (hidden from nav) | Account settings, MFA enrollment, photo upload |
| Notifications | All roles | Notification center |

### Key Components
- **VegaBot AI Chat Widget** - Floating chat with maximize mode, file attachments, chat history sidebar, code highlighting, export functionality
- **Notification System** - WebSocket-based real-time notifications with bell icon, dropdown, toast alerts, and auto-reconnect with exponential backoff
- **Sidebar Navigation** - Collapsible with role-based menu items
- **Dashboard Navbar** - User menu, notifications, theme toggle
- **Theme Configurator** - Dark/light mode toggle

### Project Structure
```
vegaops-frontend/
├── index.html                     # Entry HTML with Inter + Space Grotesk fonts
├── package.json                   # v2.1.0, React 18.2, Vite 4.5
├── vite.config.js                 # Dev server on 0.0.0.0:3000, @ alias
├── tailwind.config.cjs            # Material-Tailwind + custom theme
├── .env                           # API URL, social login credentials
└── src/
    ├── main.jsx                   # Entry point with providers
    ├── App.jsx                    # Root routing component
    ├── routes.jsx                 # Route definitions with role guards
    ├── config/
    │   └── msalConfig.js          # Azure AD configuration
    ├── contexts/
    │   ├── AuthContext.jsx         # Auth state, login/logout, MFA, social login
    │   ├── NotificationContext.jsx # WebSocket notifications, activity log
    │   └── ConfigContext.jsx       # UI configuration
    ├── services/                   # API service layer (14 modules)
    │   ├── api.js                 # Axios instance with interceptors
    │   ├── authService.js         # Auth endpoints
    │   ├── userService.js         # User management
    │   ├── ticketService.js       # Ticket operations
    │   ├── assetService.js        # Asset management
    │   ├── identityService.js     # Identity operations
    │   ├── bitlockerService.js    # BitLocker management
    │   ├── auditService.js        # Audit log operations
    │   ├── mfaService.js          # MFA/2FA operations
    │   ├── notificationService.js # Notification endpoints
    │   ├── aiChatService.js       # VegaBot AI chat integration
    │   ├── dashboardService.js    # Dashboard metrics
    │   ├── commentService.js      # Ticket comments
    │   └── slaService.js          # SLA management
    ├── pages/
    │   ├── auth/                  # sign-in, sign-up, forgot/reset password, verify
    │   └── dashboard/             # home, identity, assets, tickets, users, audits, etc.
    ├── components/                # ProtectedRoute, notifications, tickets, MFA modals
    ├── widgets/                   # cards, charts, layout (sidenav, navbar, ai-chat-widget)
    ├── hooks/                     # useDashboardData, useNotifications, useUsers
    └── styles/                    # tailwind.css, auth.css
```

---

## Prerequisites

### Required Software
- **Java 17** or higher
- **Maven 3.8+**
- **Node.js 20+** and **npm** (for frontend)
- **Docker Desktop** (includes Docker Compose)
- **Git**

### For Kubernetes Deployment
- **Minikube 1.32+**
- **kubectl**

### Optional Tools
- **IntelliJ IDEA** or **VS Code** with Java extensions
- **Postman** or similar API testing tool
- **Lens** or **k9s** for Kubernetes cluster management

### External Services (for Production)
- **Microsoft Azure AD** - Tenant ID, Client ID, Client Secret
- **SuperOps RMM** - API Key, Organization ID, DC Asset ID
- **Twilio** - Account SID, Auth Token, Phone Number (for SMS)

## Installation & Setup

### 1. Clone the Repository
```bash
git clone https://github.com/your-org/VegaOps.git
cd VegaOps
```

### 2. Build All Microservices
```bash
# Clean and build all modules
mvn clean install -DskipTests

# Or build specific services
mvn clean package -pl VegaOps-Identity-Service,VegaOps-User-Service,VegaOps-Asset-Service -DskipTests
```

### 3. Start Infrastructure with Docker Compose
```bash
# Start all services (infrastructure + applications)
docker-compose up -d

# Start only infrastructure (for local development)
docker-compose up -d postgres keycloak maildev redis zookeeper kafka elasticsearch kibana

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

### 4. Start Frontend
```bash
cd vegaops-frontend
npm install
npm run dev
# Frontend runs at http://localhost:3000
```

### Docker Compose Services Overview

| Service | Port | Description |
|---------|------|-------------|
| `postgres` | 5432 | PostgreSQL 16 database |
| `keycloak` | 8180 | Identity and Access Management |
| `maildev` | 1080, 1025 | Email testing (Web UI, SMTP) |
| `redis` | 6379 | Redis 7 caching layer |
| `redis-commander` | 8079 | Redis web UI |
| `zookeeper` | 2181 | Kafka coordination |
| `kafka` | 9092 | Confluent Kafka 7.5 message broker |
| `elasticsearch` | 9200 | Elasticsearch 8.11 search engine |
| `kibana` | 5601 | Elasticsearch visualization UI |
| `elasticsearch-head` | 9100 | Elasticsearch admin UI |
| `pgadmin` | 5050 | PostgreSQL web admin |
| `discovery` | 8761 | Eureka Service Registry |
| `config` | 8888 | Config Server |
| `gateway` | 8080 | API Gateway |
| `identity-service` | 8081 | Identity Management |
| `ticket-service` | 8082 | Ticket Management |
| `audit-service` | 8083 | Audit & Compliance |
| `asset-service` | 8084 | IT Asset Management |
| `user-service` | 8085 | User Management & Auth |
| `bitlocker-service` | 8086 | BitLocker Key Management |
| `ai-service` | 8087 | VegaBot AI Assistant |
| `notification-service` | 8089 | Multi-Channel Notifications |

### 5. Verify Services are Running

**Service Registry (Eureka)**: `http://localhost:8761`

**Keycloak Admin**: `http://localhost:8180` (login: `vegaadmin` / `vegaOPS@159`)

**Frontend**: `http://localhost:3000`

**API Gateway Health**: `curl http://localhost:8080/actuator/health`

**MailDev (Email Testing)**: `http://localhost:1080`

**Kibana**: `http://localhost:5601`

**PgAdmin**: `http://localhost:5050`

**Redis Commander**: `http://localhost:8079`

### 6. Database Access

**PostgreSQL Connection**:
- Host: `localhost`
- Port: `5432`
- Username: `vegaops`
- Password: `vegaOPS@159`

**Databases**:

| Database | Service |
|----------|---------|
| `keycloak` | Keycloak IAM data |
| `vegaops_identity` | Identity service |
| `vegaops_ticket` | Ticket service |
| `vegaops_audit` | Audit service |
| `vegaops_asset` | Asset service |
| `vegaops_users` | User service |
| `vegaops_bitlocker` | BitLocker service |
| `vegaops_ai` | AI service |
| `vegaops_notification` | Notification service |

## Configuration

### Environment Variables

All services are configured via environment variables in `docker-compose.yml`. Key variables per service:

**Common**: `EUREKA_URL`, `CONFIG_URL`, `DB_HOST`, `DB_PORT`, `DB_NAME`, `DB_USERNAME`, `DB_PASSWORD`, `KEYCLOAK_URL`, `KEYCLOAK_REALM`

**Identity Service**: `MSGRAPH_ENABLED`, `AZURE_TENANT_ID`, `AZURE_CLIENT_ID`, `AZURE_CLIENT_SECRET`, `SUPEROPS_ENABLED`, `SUPEROPS_API_KEY`, `SUPEROPS_SUBDOMAIN`, `SUPEROPS_DC_ASSET_ID`

**User Service**: `REDIS_HOST`, `REDIS_PORT`, `MAIL_HOST`, `MAIL_PORT`, `APP_BASE_URL`, `TWILIO_ACCOUNT_SID`, `TWILIO_AUTH_TOKEN`, `TWILIO_PHONE_NUMBER`, `IDENTITY_SERVICE_URL`

**AI Service**: `AI_PROVIDER`, `OPENROUTER_API_KEY`, `OPENROUTER_MODEL`, `REDIS_HOST`, `KAFKA_SERVERS`

**Notification Service**: `KAFKA_SERVERS`, `REDIS_HOST`, `MAIL_HOST`, `TWILIO_ENABLED`, `FIREBASE_ENABLED`

**Frontend (.env)**: `VITE_API_URL`, `VITE_PORT`, `VITE_GOOGLE_CLIENT_ID`, `VITE_MICROSOFT_CLIENT_ID`

## API Documentation

### Swagger UI

| Service | Direct Access | Via Gateway |
|---------|---------------|-------------|
| Identity Service | http://localhost:8081/swagger-ui.html | http://localhost:8080/identity/swagger-ui.html |
| Ticket Service | http://localhost:8082/swagger-ui.html | http://localhost:8080/tickets/swagger-ui.html |
| Audit Service | http://localhost:8083/swagger-ui.html | http://localhost:8080/audit/swagger-ui.html |
| Asset Service | http://localhost:8084/swagger-ui.html | http://localhost:8080/assets/swagger-ui.html |
| User Service | http://localhost:8085/swagger-ui.html | http://localhost:8080/user-service/swagger-ui.html |
| BitLocker Service | http://localhost:8086/swagger-ui.html | - |
| AI Service | http://localhost:8087/swagger-ui.html | http://localhost:8080/ai/swagger-ui.html |

### Sample API Requests

**Unlock User Account**
```bash
curl -X POST "http://localhost:8080/identity/api/v1/identity/users/unlock" \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer {token}" \
  -d '{"userIdentifier": "john.doe@company.com", "reason": "User locked out", "ticketNumber": "INC-12345"}'
```

**Create Ticket**
```bash
curl -X POST "http://localhost:8080/tickets/api/v1/tickets" \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer {token}" \
  -d '{"title": "Password Reset Request", "description": "User needs password reset", "category": "PASSWORD_RESET", "priority": "HIGH"}'
```

**Chat with VegaBot**
```bash
curl -X POST "http://localhost:8087/ai/chat" \
  -H "Content-Type: application/json" \
  -d '{"message": "What is BitLocker?", "sessionId": "test-123"}'
```

**Search Audit Logs**
```bash
curl -X GET "http://localhost:8080/audit/api/v1/audit/logs?startDate=2026-01-01&endDate=2026-02-10" \
  -H "Authorization: Bearer {token}"
```

## Security

### Authentication & Authorization
- **OAuth 2.0 / OIDC** with Keycloak for all backend services
- **JWT Bearer Tokens** validated at Gateway and individual services
- **Role-Based Access Control**: USER, ADMIN, SUPERADMIN, IT_SUPPORT
- **Social Login**: Google OAuth, Microsoft Azure AD
- **MFA**: TOTP-based (Google Authenticator compatible) with backup codes

### Security Policies
- Password minimum length: 12 characters (uppercase, lowercase, digit, special character)
- Password history: last 5 passwords
- Account lockout: 5 failed attempts, 30-minute duration
- Session idle timeout: 30 minutes
- Maximum concurrent sessions: 5 per user
- Audit retention: 365 days

### API Security
- All endpoints require valid JWT token (except public auth endpoints)
- Circuit breakers on all gateway routes for fault tolerance
- Request validation on all services
- CORS configured for specific origins only

### Network Security
- **VPN Access Required** (production)
- Docker network isolation between services
- TLS/SSL for production deployments

## Integration

### Microsoft Graph API (Azure AD)
- Account lock/unlock with **immediate post-operation verification** (re-reads `accountEnabled` from Azure AD after PATCH)
- Standalone `GET /identity/users/{id}/verify-lock-status` — query live Azure AD state without triggering a state change
- Password reset, MFA reset (auth method deletion + session revocation fallback), session listing and termination
- Azure AD user creation, group management, profile sync
- Required permissions: `User.ReadWrite.All`, `Directory.ReadWrite.All`, `UserAuthenticationMethod.ReadWrite.All`
- Authentication: OAuth2 client credentials via MSAL4J
- Config: `AZURE_TENANT_ID`, `AZURE_CLIENT_ID`, `AZURE_CLIENT_SECRET`, `AZURE_TENANT_DOMAIN`

### Twilio
- SMS-based OTP delivery for phone verification
- Conditional enablement via `twilio.enabled` property

### Apache Kafka Event Topics

| Topic | Publishers | Consumer |
|-------|-----------|----------|
| `notification-events` | All services | Notification Service |
| `user-events` | User Service | Notification Service |
| `ticket-events` | Ticket Service | Notification Service |
| `identity-events` | Identity Service | Notification Service |
| `asset-events` | Asset Service | Notification Service |
| `audit-events` | Audit Service | Notification Service |
| `email-notifications` | Any service | Notification Service |
| `sms-notifications` | Any service | Notification Service |

## Database Schema

### Databases

| Database | Service | Storage |
|----------|---------|---------|
| `vegaops_identity` | Identity Service | Audit logs, password history, lockout events |
| `vegaops_ticket` | Ticket Service | Tickets, comments, attachments, history |
| `vegaops_audit` | Audit Service | Audit logs (+ Elasticsearch `audit-logs` index) |
| `vegaops_asset` | Asset Service | Assets, BitLocker keys, storage devices, asset history |
| `vegaops_users` | User Service | Users, roles, sessions, MFA configs, email verifications |
| `vegaops_bitlocker` | BitLocker Service | Machines, audit logs |
| `vegaops_ai` | AI Service | Chat sessions, messages, attachments |
| `vegaops_notification` | Notification Service | Notifications, delivery status |
| `keycloak` | Keycloak | IAM data |

### Database Initialization
The `init-db.sql` script creates all 9 databases automatically when PostgreSQL starts.

### Migrations
Flyway migrations are located in each service's `src/main/resources/db/migration/` directory. Migrations run automatically on application startup.

## Monitoring & Health Checks

### Spring Boot Actuator Endpoints

All services expose health and monitoring endpoints:

```bash
# Health check (any service)
curl http://localhost:{port}/actuator/health

# Gateway health (includes downstream services)
curl http://localhost:8080/actuator/health

# Metrics
curl http://localhost:{port}/actuator/metrics
```

### Admin UIs

| Tool | URL | Purpose |
|------|-----|---------|
| Eureka Dashboard | http://localhost:8761 | Service registry and health |
| Kibana | http://localhost:5601 | Elasticsearch visualization |
| PgAdmin | http://localhost:5050 | PostgreSQL database admin |
| Redis Commander | http://localhost:8079 | Redis cache inspection |
| Elasticsearch Head | http://localhost:9100 | Elasticsearch cluster admin |
| MailDev | http://localhost:1080 | Email testing inbox |

### Docker Health Checks
All containers have health checks configured. Use `docker-compose ps` to check status.

## Development Guide

### Running Locally

**Option 1: Full Stack with Docker Compose (Recommended)**
```bash
mvn clean install -DskipTests
docker-compose up --build

# Frontend (separate terminal)
cd vegaops-frontend && npm run dev
```

**Option 2: Infrastructure Only + Local Services**
```bash
# Start infrastructure
docker-compose up -d postgres keycloak maildev redis zookeeper kafka elasticsearch kibana

# Run services individually (each in a separate terminal)
cd VegaOps-Discovery && mvn spring-boot:run
cd VegaOps-ConfigServer && mvn spring-boot:run
cd VegaOps-Gateway && mvn spring-boot:run
cd VegaOps-Identity-Service && mvn spring-boot:run
# ... repeat for other services

# Frontend
cd vegaops-frontend && npm run dev
```

### Frontend Development
```bash
cd vegaops-frontend
npm install          # Install dependencies
npm run dev          # Start dev server (http://localhost:3000)
npm run build        # Build for production (output: dist/)
npm run preview      # Preview production build
```

### Database Migrations
```bash
# Migrations run automatically on startup
# To create a new migration:
# Add SQL file to src/main/resources/db/migration/
# Naming convention: V{version}__{description}.sql
```

### Scripts
```bash
scripts/setup-keycloak.sh          # Initialize Keycloak realm
scripts/test-ad-user-creation.sh   # Test AD user creation flow
scripts/test-gateway-routing.sh    # Test gateway route configuration
```

## Deployment

### Kubernetes Deployment (Minikube)

```bash
# 1. Start Minikube
minikube start --cpus=4 --memory=8192 --driver=docker

# 2. Create namespace and base resources
kubectl apply -f k8s/namespace.yaml
kubectl apply -f k8s/configmap.yaml
kubectl apply -f k8s/secrets.yaml

# 3. Deploy infrastructure
kubectl apply -f k8s/infrastructure/

# 4. Wait for infrastructure readiness
kubectl -n vegaops wait --for=condition=ready pod -l app=postgres --timeout=120s
kubectl -n vegaops wait --for=condition=ready pod -l app=keycloak --timeout=180s

# 5. Build service images in Minikube
eval $(minikube docker-env)
for svc in VegaOps-Discovery VegaOps-ConfigServer VegaOps-Gateway VegaOps-Identity-Service VegaOps-Ticket-Service VegaOps-Audit-Service VegaOps-Asset-Service VegaOps-User-Service VegaOps-Bitlocker-Service VegaOps-AI-Service VegaOps-Notification-Service; do
  cd $svc && minikube image build -t $(echo $svc | tr '[:upper:]' '[:lower:]'):latest . && cd ..
done

# 6. Deploy application services
kubectl apply -f k8s/services/

# 7. Check status
kubectl -n vegaops get pods
```

### Kubernetes Port Forwarding
```bash
kubectl -n vegaops port-forward svc/discovery 8761:8761 &
kubectl -n vegaops port-forward svc/gateway 8080:8080 &
kubectl -n vegaops port-forward svc/identity-service 8081:8081 &
kubectl -n vegaops port-forward svc/ticket-service 8082:8082 &
kubectl -n vegaops port-forward svc/audit-service 8083:8083 &
kubectl -n vegaops port-forward svc/asset-service 8084:8084 &
kubectl -n vegaops port-forward svc/user-service 8085:8085 &
kubectl -n vegaops port-forward svc/bitlocker-service 8086:8086 &
kubectl -n vegaops port-forward svc/ai-service 8087:8087 &
kubectl -n vegaops port-forward svc/notification-service 8089:8089 &
kubectl -n vegaops port-forward svc/keycloak 8180:8080 &
kubectl -n vegaops port-forward svc/maildev 1080:1080 &
```

### Kubernetes Service Ports

| Service | Internal Port | NodePort |
|---------|--------------|----------|
| Discovery | 8761 | 30761 |
| Config | 8888 | 30888 |
| Gateway | 8080 | 30080 |
| Identity | 8081 | 30081 |
| Ticket | 8082 | 30082 |
| Audit | 8083 | 30083 |
| Asset | 8084 | 30084 |
| User | 8085 | 30085 |
| BitLocker | 8086 | 30086 |
| AI | 8087 | 30087 |
| Notification | 8089 | 30089 |
| Keycloak | 8080 | 30180 |

### Kubernetes Cleanup
```bash
kubectl delete namespace vegaops
minikube stop
minikube delete
```

## Troubleshooting

### Services Not Registering with Eureka
1. Check Discovery service is running: `http://localhost:8761`
2. Verify `EUREKA_URL` environment variable
3. Check service logs: `docker-compose logs [service-name]`

### Database Connection Failures
1. Check PostgreSQL is running: `docker-compose ps postgres`
2. Verify database exists: `docker exec -it vegaops-postgres psql -U vegaops -l`
3. Review connection pool settings

### Keycloak JWT Token Errors
1. Verify Keycloak realm `vegaops` exists
2. Check `issuer-uri` matches Keycloak configuration
3. Ensure token hasn't expired

### Config Server Not Loading
1. Check Config Server health: `curl http://localhost:8888/actuator/health`
2. Test config: `curl http://localhost:8888/{service-name}/default`
3. Verify configuration files exist in `config/` directory

### Frontend Not Connecting to API
1. Verify `VITE_API_URL` in `.env` points to gateway (`http://localhost:8080`)
2. Check CORS configuration in gateway allows `localhost:3000`
3. Verify JWT token is being sent in requests (browser dev tools Network tab)

### Kafka Not Starting
```bash
# Ensure Zookeeper is ready first
docker-compose logs zookeeper
# Restart Kafka
docker-compose restart kafka
```

### Azure AD Lock/Unlock Verification Fails (`verifiedInAzureAd: false`)
The post-operation verification reads `accountEnabled` from Azure AD immediately after the PATCH call. A mismatch means:
1. Azure AD propagation delay — wait a few seconds and call `GET /identity/users/{id}/verify-lock-status` to re-check
2. Insufficient Graph API permissions — ensure the app registration has `User.ReadWrite.All` (not just `User.Read`)
3. MS Graph client not ready — check logs for `Graph not ready` warnings; verify `AZURE_TENANT_ID`, `AZURE_CLIENT_ID`, `AZURE_CLIENT_SECRET` are set and the app secret has not expired

### Microsoft Graph Client Returns Null
```bash
# Verify MS Graph config is loaded
curl http://localhost:8081/identity/health
# Check identity service logs for "Graph not ready"
docker-compose logs vegaops-identity-service | grep -i graph
```

### AI Service Rate Limiting (429 Errors)
The default OpenRouter free-tier model has strict rate limits. Options:
1. Wait and retry
2. Switch to a paid API key
3. Change `AI_PROVIDER` to `openai` or `anthropic` with valid keys

### Debug Mode
```yaml
logging:
  level:
    com.vegaops: DEBUG
    org.springframework.cloud: DEBUG
    org.springframework.security: DEBUG
```

## License

This project is proprietary software developed for internal use only.

---

*Last Updated: Saturday 21 February 2026*