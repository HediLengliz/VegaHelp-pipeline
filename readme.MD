# VegaHelp IT Helpdesk & Operations Automation Platform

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
[![SuperOps](https://img.shields.io/badge/SuperOps.ai-RMM-FF6B35.svg)](https://superops.ai/)

## Table of Contents
- [Overview](#overview)
- [What's New (March 2026)](#whats-new-march-2026)
- [Architecture](#architecture)
  - [Dual Integration Model](#dual-integration-model-ms-graph--superops-rmm)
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
  - [Portal Hardware Service](#12-portal-hardware-nodejs-service)
  - [SuperOps Agent](#13-superops-agent-nodejs-service)
- [Frontend](#frontend)
- [SuperOps RMM Integration](#superops-rmm-integration)
- [SuperOps Portal Hardware Sync](#superops-portal-hardware-sync)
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

**VegaHelp** (codebase: VegaOps) is a secure, full-stack internal IT helpdesk and operations automation platform designed to centralise and streamline critical IT workflows for enterprise environments. Built on a microservices architecture with Spring Boot, Spring Cloud, and a React frontend, VegaHelp delivers a unified portal for IT support teams, system administrators, and end users.

The platform operates behind a VPN, providing secure access to sensitive operations: Active Directory account management (lock/unlock), password resets, MFA management, IT asset inventory, BitLocker key recovery, compliance management, AI-assisted support, and real-time notifications.

VegaHelp integrates bidirectionally with **SuperOps.ai RMM** for on-premise Windows Server operations via PowerShell scripts, and with **Microsoft Graph API** for cloud Azure AD/Entra ID management — forming a dual-integration model that covers both cloud and on-prem environments.

### Key Objectives
- **Helpdesk**: Full ticket lifecycle management with SLA tracking, escalation, compliance filing, and SuperOps bidirectional sync
- **Automation**: Reduce manual IT operations through automated workflows, PowerShell script execution, and event-driven Kafka pipelines
- **Security**: Enforce strong security policies — OAuth2/OIDC (Keycloak), TOTP MFA with backup codes, role-based access (USER / ADMIN / SUPERADMIN / IT_SUPPORT), and comprehensive audit trails
- **Integration**: Dual integration model — Microsoft Graph API for Azure AD + SuperOps RMM for on-prem Windows Server AD/BitLocker operations via PowerShell scripts
- **Scalability**: Microservices architecture (13 services) enables independent scaling; deployable via Docker Compose or Kubernetes (Minikube)
- **Compliance**: Ticket compliance management with violation tracking, audit timelines, and per-ticket compliance reports
- **AI Support**: VegaBot AI assistant with streaming responses, FAQ search, and ticket suggestions (OpenRouter / OpenAI / Anthropic)
- **Real-time**: WebSocket-based in-app notifications, live dashboard stats with 30s auto-refresh, no manual refresh required
- **Multi-Tenant**: Company management with Azure AD security group mapping and user provisioning per company
- **Cross-Service Sync**: User Service ↔ Identity Service sync via keycloak_id, email, and username matching; LDAP AD sync every 30 minutes

---

## What's New (March 2026)

### 🆕 Automated Hardware Sync (Chrome Extension)
- **Full hardware details**: Fetches detailed CPU, RAM, disk, GPU, and BIOS data from SuperOps internal portal
- **Chrome Extension**: Automatically syncs portal session cookies to a local proxy service (`portal-hardware`)
- **Auto-renewal**: Detects session expiry, silently re-authenticates via MS SSO, and triggers immediate asset sync
- **Zero-touch**: Hardware data is updated automatically in the background without manual intervention

### 🆕 SuperOps RMM Integration (On-Prem AD & BitLocker)
- **PowerShell script execution** on Windows Server 2022 domain controller via SuperOps GraphQL API
- 11 dedicated scripts for AD and BitLocker operations, each with unique SuperOps script IDs
- **PowerShell Webhook Server** (port 8888) on the Windows VM for direct AD operations when SuperOps is unavailable
- Dual-path fallback: SuperOps GraphQL → PowerShell Webhook → LDAP direct query

### 🆕 Ticket Compliance Management
- File compliance violations against tickets with violation type, severity, and description
- Compliance filter in ticket table (beside Overdue filter) — shows tickets with filed violations
- View/Edit/Delete compliance records per ticket
- Compliance detail dialog with full violation history
- When compliance filter is active, table status column switches to show violation type

### 🆕 User Service ↔ Identity Service Sync
- User Service is the **source of truth** — sync flows user-service → identity-service
- Matching strategy: keycloak_id (primary) → email → username
- Manual sync button in Identity UI + scheduled cron sync every 30 minutes
- Sync endpoint: `POST /identity/users/sync-from-users-service`

### 🆕 Multi-Tenant Company Management
- Companies mapped to Azure AD security groups (`adGroupId`)
- Provision users under a company: `POST /identity/companies/{companyId}/provision-user`
- Company CRUD with Flyway migrations (V5, V6)
- Frontend company switcher component

### 🆕 Company Wizard, Asset Import, and BitLocker UX
- **Company Wizard** added to simplify guided company onboarding and setup
- **Updated asset import flow** to bring in refreshed asset data more reliably
- **Enhanced BitLocker UI** with a cleaner layout and improved day-to-day usability

### 🆕 Frontend Enhancements
- **Unlock Account** action button in Identity user actions
- **Satisfaction Survey** dialog on ticket resolution
- **Paginated audit timeline** inside ticket detail dialog with page size dropdown
- **Smooth dialog transitions** — lightweight, fast-opening modals with Framer Motion animations
- **Real dashboard data** — home.jsx charts and KPI cards wired to live backend stats (identity, ticket, asset, audit)
- **Asset filterTab** — single `assets.jsx` page with `filterTab` state (`all` / `active` / `inactive` / `bitlocker`); stat cards scroll to filtered view instead of navigating to separate pages. Separate `/assets/active`, `/assets/inactive`, `/assets/bitlocker-status` routes removed
- **Asset Create/Edit/Detail pages** — standalone pages for full asset lifecycle
- **Company Wizard** — step-by-step company setup in the admin experience
- **Updated asset import** — supports importing refreshed asset inventories from latest exports
- **BitLocker UI refresh** — more interactive table/actions and improved visual feedback
- **User Detail page** with full profile, AD link status, and action buttons
- **Ticket Create page** (`/tickets/create`) — standalone full-form with all SuperOps fields (client, site, ticketType, template, requester, impact, urgency, category, subcategory)
- **Ticket Compliance page** (`/tickets/compliance`) — dedicated page replacing the inline modal; navigated to via `?ticketId=xxx&mode=file|edit`; includes violation form + violations list
- **Compliance navigation** — tickets.jsx compliance modal replaced by `navigate(/dashboard/tickets/compliance?ticketId=…)`; "Compliance" header button added
- **Auto-refresh everywhere** — 30s polling on dashboard, assets, and all stat widgets; all manual refresh buttons removed
- **Mobile-first responsive design** — all pages adapt to small viewports; sidebar collapses on mobile
- **Add User Wizard** for multi-step admin user creation
- **Company Switcher** and **Client Switcher** context providers
- **Theme Context** with dark/light mode persistence

### 🆕 Identity Service — AD Operations via SuperOps Scripts
All AD operations are executed via SuperOps RMM PowerShell scripts on the Windows Server 2022 VM:

| Operation | Script | SuperOps Script ID |
|-----------|--------|--------------------|
| Lock AD Account | `Lock-ADAccount.ps1` | `3652397699694583808` |
| Unlock AD Account | `Unlock-ADAccount.ps1` | `3652397954917982208` |
| Get AD User Status | `Get-ADUserStatus.ps1` | `3652383948723445760` |
| Reset AD Password | `Reset-ADPassword.ps1` | `3652397235020226560` |
| Create AD User | `Create-ADUser.ps1` | `3652390399038709760` |
| Sync AD User | `Sync-ADUser.ps1` | `3652397037921492992` |
| Get BitLocker Recovery Key | `Get-BitLockerRecoveryKey.ps1` | `3652396905738002432` |
| Get BitLocker Status | `Get-BitLockerStatus.ps1` | `3652396098191876096` |
| Enable BitLocker | `Enable-BitLocker.ps1` | `3652396743087087616` |
| Disable BitLocker | `Disable-BitLocker.ps1` | `3652396619015380992` |
| Get Live Metrics | `Get-AssetLiveMetrics.ps1` | `3652526508985016320` |

---

## Dual Integration Model (MS Graph + SuperOps RMM)

VegaOps uses a **dual integration model** for maximum flexibility:

1. **Microsoft Graph API** — For Azure AD / Entra ID operations (cloud-native tenant)
2. **SuperOps.ai RMM** — For on-premise Windows Server 2022 AD/BitLocker operations via PowerShell script execution

```
┌─────────────┐
│   Frontend   │
└──────┬──────┘
       │ HTTP / WebSocket
┌──────▼──────────────────────────────────────────────────┐
│  API Gateway (8080) — JWT via Keycloak                   │
└──────┬──────────────────────────────────────────────────┘
       │
┌──────▼──────────────────────────────────────────────────┐
│  Identity / BitLocker / Asset Services                   │
│  (Spring Boot, MS Graph SDK, SuperOps Client, Kafka)     │
└──────┬──────────────────┬───────────────────────────────┘
       │                  │
       │ OAuth2 MSAL4J    │ GraphQL + REST
       ▼                  ▼
┌─────────────────┐  ┌─────────────────────────────────────┐
│ Microsoft Graph  │  │  SuperOps.ai RMM Platform            │
│ API (cloud)      │  │  → PowerShell scripts on Win Server  │
│ - Azure AD       │  │  → DC: Windows Server 2022           │
│ - User/Group     │  │  → LDAP / AD / BitLocker             │
│ - Device mgmt    │  │  → Webhook server (port 8888)        │
│ - MFA methods    │  │                                       │
│ - Sessions       │  │  Fallback: PowerShell Webhook → LDAP │
└─────────────────┘  └─────────────────────────────────────┘
```

### Identity Service — Current API Endpoints (Port 8081)

| Method | Endpoint | Purpose |
|--------|----------|---------|
| `GET` | `/identity/users/{id}/status` | Cached status from local DB |
| `GET` | `/identity/users/{id}/status/live` | Live status fetched from Azure AD / SuperOps |
| `GET` | `/identity/users/{id}/verify-lock-status` | Verify lock state directly from Azure AD |
| `GET` | `/identity/users/{id}/audit-logs` | User audit history |
| `POST` | `/identity/users/unlock` | Unlock account + post-op verification |
| `POST` | `/identity/users/{id}/lock` | Lock account + post-op verification |
| `POST` | `/identity/users/password/reset` | Reset password (temp password returned) |
| `POST` | `/identity/users/mfa/reset` | Reset MFA authentication methods |
| `GET` | `/identity/users/{id}/sessions` | Active Azure AD sessions |
| `POST` | `/identity/users/{id}/sessions/terminate` | Revoke all sessions |
| `POST` | `/identity/users/{userId}/link-ad` | Link VegaOps user → Azure AD UPN |
| `DELETE` | `/identity/users/{userId}/link-ad` | Unlink Azure AD from VegaOps user |
| `GET` | `/identity/users/{userId}/ad-status` | Live Azure AD status by VegaOps UUID |
| `POST` | `/identity/users/{userId}/sync-ad` | Sync profile (dept, title, displayName) from AD |
| `GET` | `/identity/ad-users/list` | List Azure AD users merged with app users |
| `POST` | `/identity/ad-users/create-full` | Create user in Azure AD + register in app |
| `PATCH` | `/identity/ad-users/{adObjectId}` | Update AD user attributes |
| `DELETE` | `/identity/ad-users/{adObjectId}` | Delete AD user |
| `POST` | `/identity/companies/{companyId}/provision-user` | Provision user under a company |
| `GET` | `/identity/users/{userId}/summary` | User summary (for User Detail page) |
| `PATCH` | `/identity/users/{userId}` | Update profile fields |
| `DELETE` | `/identity/users/{userId}` | Delete identity user |
| `POST` | `/identity/users/sync-from-users-service` | Sync users from User Service |
| `GET` | `/identity/tenant-domain` | Azure AD tenant domain config |
| `GET` | `/identity/health` | Service health check |

### Lock/Unlock Verification Flow

```
POST /identity/users/unlock  (or /lock)
         │
         ▼
   Resolve user (adObjectId → UPN → email)
         │
         ├─── MS Graph path: PATCH /users/{id} → accountEnabled = true/false
         │                    GET /users/{id}?$select=accountEnabled (re-read)
         │
         ├─── SuperOps path: GraphQL runScriptOnAsset (Lock/Unlock-ADAccount.ps1)
         │                    Poll for script result
         │
         └─── Webhook path: POST http://vm-ip:8888/ad/unlock (direct PowerShell)
         │
         ▼
   OperationResponse {
     success: true,
     verifiedInAzureAd: true,
     azureAdStatus: "ENABLED"/"DISABLED"
   }
```

### Getting Started with Integrations

**MS Graph (Azure AD)**:
1. Register an app in Azure AD → App registrations → New registration
2. Grant API permissions: `User.ReadWrite.All`, `UserAuthenticationMethod.ReadWrite.All`, `Directory.ReadWrite.All`
3. Create a client secret → note `tenantId`, `clientId`, `clientSecret`
4. Set environment variables (see Configuration section)

**SuperOps RMM**:
1. Sign up at [SuperOps.ai](https://superops.ai) and get a trial account
2. Note your subdomain (e.g., `veganextt`) and generate an API key from Settings → API
3. Upload PowerShell scripts from `scripts/superops/` directory to SuperOps
4. Note the script IDs assigned to each script
5. Configure DC Asset ID (the SuperOps asset representing your domain controller)
6. Set `SUPEROPS_API_KEY`, `SUPEROPS_SUBDOMAIN`, `SUPEROPS_DC_ASSET_ID` in docker-compose.yml

---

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
│ Svc  │ │ Svc  │ │ Svc  │ │ Svc  │ │ 8085 │ │ 8086 │ │ 8087 │ │     8089     │
│ 8081 │ │ 8082 │ │ 8083 │ │ 8084 │ │      │ │      │ │      │ │              │
└──┬───┘ └──┬───┘ └──┬───┘ └──┬───┘ └──────┘ └──────┘ └──────┘ └──────────────┘
   │        │        │        │        │        │        │
   │  ┌─────┴────────┴────────┴────────┴────────┴────┐  │
   │  │          Apache Kafka (9092)                  │◄─┘
   │  │       Event-Driven Messaging Bus              │
   │  │                                               │◄─────┘
   │  │  Topics: ticket-events │ identity-events      │
   │  │  asset-events │ user-events │ audit-events    │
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
│  │  vegaops_identity │ vegaops_ticket │ vegaops_audit │ vegaops_asset          │     │
│  │  vegaops_users    │ vegaops_bitlocker │ vegaops_ai │ vegaops_notification   │     │
│  └─────────────────────────────────────────────────────────────────────────────┘     │
│                                                                                      │
│  ┌───────────────────────┐  ┌───────────────────────┐  ┌────────────────────────┐   │
│  │  Elasticsearch (9200) │  │    Redis 7 (6379)     │  │   Keycloak 23 (8180)   │   │
│  │  Audit full-text      │  │  Session cache        │  │  OAuth 2.0 / OIDC      │   │
│  │  search + indexing    │  │  Token store           │  │  JWT token issuer      │   │
│  └───────────────────────┘  └───────────────────────┘  └────────────────────────┘   │
│                                                                                      │
│  ┌───────────────────────┐  ┌───────────────────────────────────────────────────┐    │
│  │   MailDev (1080)      │  │  SuperOps.ai RMM + Win Server 2022 DC            │    │
│  │   SMTP testing        │  │  GraphQL API + PowerShell scripts + Webhook:8888  │    │
│  └───────────────────────┘  └───────────────────────────────────────────────────┘    │
│                                                                                      │
│  ┌───────────────────────┐  ┌───────────────────────┐  ┌────────────────────────┐    │
│  │ superops-agent (Node) │  │ portal-hardware (3099)│  │ ngrok (host net)       │    │
│  │ Ticket Polling Agent  │  │ Hardware Data Proxy   │  │ Public Tunnel for Hooks│    │
│  └───────────────────────┘  └───────────────────────┘  └────────────────────────┘    │
│                                                                                      │
│  ┌───────────────────────┐  ┌───────────────────────┐                                │
│  │  Config Server (8888) │  │  Eureka Discovery     │                                │
│  │  Centralized config   │  │  (8761)               │                                │
│  └───────────────────────┘  └───────────────────────┘                                │
│                                                                                      │
│  ┌─────────────────────────────────────────────────────────────────────────────┐     │
│  │  Admin UIs: PgAdmin (5050) │ Redis Commander (8079) │ ES Head (9100)       │     │
│  └─────────────────────────────────────────────────────────────────────────────┘     │
└──────────────────────────────────────────────────────────────────────────────────────┘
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
- **Dual Integration**: MS Graph (cloud) + SuperOps RMM (on-prem) with fallback chain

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
 │          │  ─── Unlock AD ──►│  • AD Account Unlock                     │  │
 │          │  ─── Manage Users ──►│  • User Management (CRUD)             │  │
 │          │  ─── View Assets ──►│  • Asset Inventory                      │  │
 │          │  ─── Create Ticket ──►│  • Ticket Creation                     │  │
 │          │  ─── View Reports ──►│  • Audit Logs, Compliance Reports      │  │
 │   USER   │                 │  └────────────────────────────────────────┘  │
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
 │          │  ─── Manage ─────►│         Asset Administration             │  │
 │          │  ─── Register ───►│  • CRUD Assets                          │  │
 │          │  ─── BitLocker ──►│  • Register Machines                    │  │
 │          │                 │  │  • Retrieve BitLocker Keys             │  │
 └──────────┘                 │  └────────────────────────────────────────┘  │
                              │                                              │
                              │  ┌────────────────────────────────────────┐  │
 ┌──────────┐                 │  │         Platform Administration         │  │
 │ SUPER    │  ─── Users ──────►│  • Manage Users & Roles                 │  │
 │ ADMIN    │  ─── Roles ──────►│  • Assign: USER, ADMIN, IT_SUPPORT     │  │
 │          │  ─── Compliance ─►│  • Compliance Reports                   │  │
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
 │                            │  │      Notifications (Automated)          │  │
 │                            │  │  • Email Alerts (Ticket/Identity)       │  │
 │                            │  │  • SMS via Twilio (OTP/Alerts)          │  │
 │                            │  │  • In-App Real-time (WebSocket)         │  │
 │                            │  │  • Push Notifications (Firebase)        │  │
 │                            │  └────────────────────────────────────────┘  │
                              └──────────────────────────────────────────────┘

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
```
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
```
### Class Diagram
```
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
│  │ + slaResolutionBreached: Boolean │       │    │ LOW      (72h/48h SLA) │   │
│  │ + resolvedAt: LocalDateTime      │       │    └─────────────────────────┘   │
│  │ + closedAt: LocalDateTime        │       │                                  │
│  │ + resolution: String             │       │    ┌─────────────────────────┐   │
│  │ + escalationLevel: Integer       │       └───►│ «enum» TicketCategory  │   │
│  │ + satisfactionRating: Integer    │       └───►│ HARDWARE               │   │
│  │ + tags: List<String>             │            │ SOFTWARE               │   │
│  │ + comments: List<TicketComment>──┼──┐         │ NETWORK                │   │
│  │ + attachments: List<Attachment> ─┼──┼──┐      │ PASSWORD_RESET         │   │
│  │ + createdAt: LocalDateTime       │  │  │      │ MFA                    │   │
│  │ + updatedAt: LocalDateTime       │  │  │      │ ACCOUNT_ACCESS         │   │
│  │                                     │  │      │ SECURITY               │   │
│  │                                     │  │      │ NEW_REQUEST            │   │
│  │                                     │  │      │ ...                    │   │
│  └──────────────────────────────────┘  │  │      └─────────────────────────┘   │
│                                        │  │                                    │
│              1 ◄───────────── * ───────┘  │                                    │
│                                           │                                    │
│  ┌──────────────────────────────────┐      │                                    │
│  │          TicketComment            │      │                                    │
│  ├──────────────────────────────────┤      │                                    │
│  │ + id: UUID                       │      │                                    │
│  │ + ticket: Ticket                 │      │      ┌─────────────────────────┐   │
│  │ + content: String                │      │      │ «enum» TicketSource    │   │
│  │ + authorId: String               │      │      ├─────────────────────────┤   │
│  │ + authorName: String             │      │      │ WEB_PORTAL             │   │
│  │ + authorRole: String             │      │      │ EMAIL                  │   │
│  │ + isPublic: Boolean              │      │      │ PHONE                  │   │
│  │ + parentId: UUID                 │      │      │ CHAT                   │   │
│  │ + createdAt: LocalDateTime       │      │      │ API                    │   │
│  │                                     │      │      │ AUTOMATED              │   │
│  └──────────────────────────────────┘      │      └─────────────────────────┘   │
│                                           │                                    │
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
- **Dual integration**: Azure AD via Microsoft Graph API + On-prem AD via SuperOps RMM PowerShell scripts
- AD account lock/unlock with post-operation verification (`verifiedInAzureAd`, `azureAdStatus`)
- Standalone `GET /identity/users/{id}/verify-lock-status` — query live lock state without triggering an operation
- Secure password reset with temporary password generation and force-change-on-next-login
- MFA reset: deletes authentication methods or falls back to session revocation
- Session management: list active sessions, revoke all via Graph `/revokeSignInSessions`
- Azure AD user creation (full flow: create in AD + register in VegaOps app)
- **Multi-tenant company management**: companies mapped to Azure AD security groups with `adGroupId`
- **User sync from User Service** (every 30 min, configurable cron) — matches by keycloak_id → email → username
- Link / unlink VegaOps users to Azure AD accounts (adObjectId, UPN, or email)
- **SuperOps script execution**: 11 PowerShell scripts for AD and BitLocker operations on Windows Server 2022
- **PowerShell Webhook fallback**: Direct HTTP calls to VM port 8888 when SuperOps is unavailable
- Comprehensive audit logging with actor, target, IP, and Azure AD confirmation status

### Ticket Management Service (Port 8082)
- Full ticket lifecycle management (CRUD) with dedicated Create Ticket page
- Categories: PASSWORD_RESET, MFA_ISSUES, ACCOUNT_UNLOCK, ACCESS_REQUEST, GENERAL_INQUIRY, HARDWARE, SOFTWARE
- Priority levels: LOW, MEDIUM, HIGH, CRITICAL
- Status workflow: OPEN → IN_PROGRESS → PENDING → RESOLVED → CLOSED (CANCELLED from any state)
- Ticket assignment, comment system, and SLA tracking
- **Compliance management**: File violations against tickets with type, severity, and description
- **Compliance filter**: Toggle compliance view in ticket table to see violation types instead of status
- **Satisfaction survey**: Rating prompt on ticket resolution
- **Audit timeline**: Paginated audit history per ticket with page size dropdown
- SuperOps ticket sync (bidirectional via `SuperOpsTicketClient`)
- Kafka event publishing for notifications

### Audit Service (Port 8083)
- Dual storage: PostgreSQL for structured data + Elasticsearch for full-text search
- Advanced search with date range filtering
- Action types: USER_UNLOCK, AD_ACCOUNT_LOCK, PASSWORD_RESET, MFA_RESET, SESSION_TERMINATE, USER_STATUS_CHECK, COMPLIANCE_VIOLATION, USER_SYNC
- High-risk action flagging and compliance reporting
- Configurable retention policies
- Real-time Elasticsearch indexing

### Asset Service (Port 8084)
- IT asset inventory with full lifecycle management (Create, Edit, Detail pages)
- **Sub-pages**: Active Assets, Inactive Assets, BitLocker Status overview
- Asset types: DESKTOP, LAPTOP, SERVER, PRINTER, NETWORK_DEVICE, and more
- Asset statuses: ACTIVE, INACTIVE, MAINTENANCE, RETIRED, LOST, etc.
- **Live metrics via SuperOps**: CPU, memory, disk usage fetched by executing `Get-AssetLiveMetrics.ps1` on the DC
- **Deep hardware sync**: Detailed CPU, RAM, disk, and GPU info fetched via `portal-hardware` integration
- BitLocker key tracking and storage
- Export capabilities: PDF (iText), Excel (Apache POI), CSV (OpenCSV)
- Kafka event publishing (ASSET_CREATED, ASSET_ASSIGNED, ASSET_UPDATED)

### User Service (Port 8085)
- Complete user lifecycle management with authentication
- **Source of truth** for user data — synced to Identity Service
- Multi-factor authentication (TOTP via Google Authenticator with QR code generation)
- Email verification and password reset flows with configurable expiry
- OTP-based verification (6-digit codes, 5-minute expiry, max 3 attempts)
- Keycloak integration for admin user creation
- Twilio SMS integration for OTP delivery
- Redis-based session caching and token management
- Role-based access control: USER, ADMIN, SUPERADMIN, IT_SUPPORT
- AD fields: `adUsername`, `adObjectGuid`, `adLinked`, `adDisplayName`, `adDepartment`, `adJobTitle`

### BitLocker Service (Port 8086)
- Dedicated BitLocker recovery key management
- Machine registration and status tracking
- **SuperOps script execution**: Get-BitLockerStatus, Get-BitLockerRecoveryKey, Enable-BitLocker, Disable-BitLocker
- Recovery key retrieval via SuperOps PowerShell scripts on Windows Server 2022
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
- Kafka consumer for 8 event topics
- Automatic retry mechanism (max 3 attempts, 5-minute intervals)
- Thymeleaf HTML email templates
- PostgreSQL persistence for notification audit trail

### Frontend (Port 3000)
- Modern React 18.2 SPA built with Vite
- Material-Tailwind + Tailwind CSS 3.3 with dark mode support (ThemeContext)
- Keycloak, Google OAuth, and Microsoft Azure AD authentication
- Real-time WebSocket notifications with reconnection and exponential backoff
- Full-featured VegaBot AI chat widget with file attachments and export
- **Dashboard with live data**: Recharts and ApexCharts visualizations wired to real backend stats
- **Pages**: Dashboard, Identity, Assets (Active/Inactive/BitLocker Status/Create/Edit/Detail), Tickets (Create, Compliance), Users (Detail), Companies, Audits, BitLocker, Profile, Notifications
- **Identity actions**: Unlock Account, Lock Account, Reset Password, Reset MFA, Sync AD, Link/Unlink AD
- **Ticket compliance**: File/View/Edit/Delete compliance violations per ticket with violation type filter
- **Satisfaction survey**: Dialog on ticket resolution with rating system
- **Paginated audit timeline** in ticket detail with page size dropdown
- **Smooth Framer Motion animations** on dialogs and page transitions
- **Company Switcher** and **Client Switcher** context providers for multi-tenant support
- **Add User Wizard** for multi-step admin user creation
- **Custom hooks**: `useDashboardData`, `useUsers`, `useAssets`, `useAssetMonitor`, `useNotifications`

---

## SuperOps RMM Integration

### Overview
VegaOps integrates with [SuperOps.ai](https://superops.ai) RMM platform to execute PowerShell scripts on a Windows Server 2022 domain controller for on-premise Active Directory and BitLocker operations.

### How It Works
1. VegaOps backend sends a GraphQL mutation (`runScriptOnAsset`) to the SuperOps API
2. SuperOps executes the specified PowerShell script on the target DC asset
3. VegaOps polls for the script execution result
4. Results are parsed and returned to the frontend

### SuperOps GraphQL API
```graphql
mutation RunScript($args: JSON!) {
    runScriptOnAsset(input: {
        scriptId: "3652397954917982208",
        assetId: "6046864717111779328",
        scriptArguments: $args
    }) {
        actionConfigId
    }
}
```

### PowerShell Scripts

All scripts are located in `scripts/superops/`:

| Script | Purpose | Arguments |
|--------|---------|-----------|
| `Lock-ADAccount.ps1` | Lock an AD user account | `Username` |
| `Unlock-ADAccount.ps1` | Unlock an AD user account | `Username` |
| `Get-ADUserStatus.ps1` | Get AD user account status | `Username` |
| `Reset-ADPassword.ps1` | Reset AD user password | `Username`, `NewPassword` |
| `Create-ADUser.ps1` | Create a new AD user | `Username`, `FirstName`, `LastName`, `Email`, `Password` |
| `Sync-ADUser.ps1` | Sync AD user attributes | `Username` |
| `Get-BitLockerRecoveryKey.ps1` | Retrieve BitLocker recovery key | `ComputerName` |
| `Get-BitLockerStatus.ps1` | Get BitLocker encryption status | `ComputerName` |
| `Enable-BitLocker.ps1` | Enable BitLocker | `ComputerName` |
| `Disable-BitLocker.ps1` | Disable BitLocker | `ComputerName` |
| `Get-AssetLiveMetrics.ps1` | Get live CPU/memory/disk metrics | (none) |

### PowerShell Webhook Fallback
A PowerShell HTTP server runs on the Windows Server VM (port 8888) as a fallback:

```
GET  http://<vm-ip>:8888/api/health        → Health check
POST http://<vm-ip>:8888/ad/status         → Get AD user status
POST http://<vm-ip>:8888/ad/unlock         → Unlock AD account
POST http://<vm-ip>:8888/ad/lock           → Lock AD account
POST http://<vm-ip>:8888/ad/reset-password → Reset AD password
```

### Windows Server VM Setup
1. Windows Server 2022 with Active Directory Domain Services (AD DS)
2. SuperOps agent installed and registered
3. PowerShell Webhook server running: `powershell -ExecutionPolicy Bypass -File PowerShellWebServer.ps1 -Port 8888`
4. Firewall rules: Port 389 (LDAP), Port 8888 (Webhook), Port 5985/5986 (WinRM)

---

## SuperOps Portal Hardware Sync

VegaOps integrates with the SuperOps RMM portal to pull rich hardware data (CPU, RAM, disks, GPU, BIOS) that is not available through the public GraphQL API.

### Automated Pipeline
1. **Chrome Extension**: A custom extension runs in the administrator's browser, monitoring the SuperOps portal session.
2. **Auto-Renewal**: When the session expires, the extension reloads a background tab to silently re-authenticate via Microsoft SSO.
3. **Cookie Sync**: The extension pushes the fresh session cookies to the local `portal-hardware` service.
4. **Data Fetch**: The `portal-hardware` service uses these cookies to query the internal SuperOps API.
5. **Asset Sync**: Once the session is valid, the Asset Service is automatically triggered to sync hardware data for all assets.

This ensures that hardware specifications are always up-to-date without manual intervention or copying of cookies.

---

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
| Azure | Azure SDK / MSAL4J | 1.45.1 |
| RMM | SuperOps.ai GraphQL API | - |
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

### Infrastructure
| Category | Technology | Version |
|----------|-----------|---------|
| Containers | Docker + Docker Compose | 24.0 |
| Orchestration | Kubernetes / Minikube | 1.28 / 1.32 |
| RMM Platform | SuperOps.ai | - |
| DC OS | Windows Server 2022 | - |
| Visualization | Kibana | 8.11 |
| DB Admin | PgAdmin | Latest |
| Cache Admin | Redis Commander | Latest |
| Email Testing | MailDev | Latest |
| Tunneling | ngrok | Latest |

---

## Microservices

### 1. VegaOps-Discovery (Service Registry)
**Port**: 8761 — Netflix Eureka Server for service registration and discovery

### 2. VegaOps-ConfigServer (Configuration Management)
**Port**: 8888 — Centralized configuration for all microservices

### 3. VegaOps-Gateway (API Gateway)
**Port**: 8080 — Single entry point with JWT validation and circuit breakers

| Path Pattern | Target Service |
|-------------|---------------|
| `/identity/**` | Identity Service (8081) |
| `/tickets/**` | Ticket Service (8082) |
| `/audit/**` | Audit Service (8083) |
| `/assets/**`, `/superops/**` | Asset Service (8084) |
| `/auth/**`, `/users/**`, `/uploads/**` | User Service (8085) |
| `/bitlocker/**` | BitLocker Service (8086) |
| `/ai/**` | AI Service (8087) |
| `/notifications/**` | Notification Service (8089) |

### 4. VegaOps-Identity-Service (Core Service)
**Port**: 8081 — User identity operations with MS Graph + SuperOps + PowerShell Webhook + LDAP

### 5. VegaOps-Ticket-Service (Helpdesk)
**Port**: 8082 — Ticket management, compliance, SLA, SuperOps ticket sync

### 6. VegaOps-Audit-Service (Compliance & Logging)
**Port**: 8083 — PostgreSQL + Elasticsearch dual storage, compliance reporting

### 7. VegaOps-Asset-Service (IT Asset Management)
**Port**: 8084 — Asset inventory, live metrics, BitLocker keys, export (PDF/Excel/CSV)

### 8. VegaOps-User-Service (User Management & Authentication)
**Port**: 8085 — Auth, MFA (TOTP), email verification, Keycloak, Twilio SMS, Redis

### 9. VegaOps-Bitlocker-Service (Encryption Management)
**Port**: 8086 — BitLocker key management via SuperOps PowerShell scripts

### 10. VegaOps-AI-Service (VegaBot Assistant)
**Port**: 8087 — AI chatbot (OpenRouter/OpenAI/Anthropic), WebSocket, file attachments

### 11. VegaOps-Notification-Service (Multi-Channel Notifications)
**Port**: 8089 — Email, SMS, Push, In-App via Kafka consumers (8 topics)

### 12. Portal Hardware (Node.js Service)
**Port**: 3099 — Proxy for SuperOps portal internal API (hardware details) using session cookies synced via Chrome extension.

### 13. SuperOps Agent (Node.js Service)
**Port**: N/A (runs as agent) — Polls SuperOps for ticket changes and pushes webhook events to VegaOps.

---
### 🆕 CI/CD & Kubernetes Enhancements (April 2026)
- **Full CI/CD Pipeline**: Updated `Jenkinsfile` to build and push all 11 microservice containers to Docker Hub.
- **Automated K8s Deployment**: Enhanced Jenkins pipeline to automatically update deployment images in Minikube using build tags.
- **Complete Tilt Configuration**: Updated `Tiltfile` to include all 11 microservices with live-update support for faster local development.
- **Full K8s Manifests**: Added missing Kubernetes service manifests for BitLocker, User, AI, and Notification services.
- **Standardized Image Naming**: All images now follow a consistent naming convention: `vegahelp-{service-name}`.
## Frontend

### Project Structure
```
vegaops-frontend/
├── package.json                   # React 18.2, Vite 4.5
├── vite.config.js                 # Dev server on 0.0.0.0:3000
└── src/
    ├── main.jsx                   # Providers: Auth, Notification, Theme, Company
    ├── routes.jsx                 # Route definitions with role guards
    ├── contexts/
    │   ├── AuthContext.jsx         # Auth state, login/logout, MFA, social login
    │   ├── NotificationContext.jsx # WebSocket notifications
    │   ├── ThemeContext.jsx        # Dark/light mode
    │   ├── CompanyContext.jsx      # Multi-tenant company state
    │   └── ClientContext.jsx       # Client switching
    ├── hooks/
    │   ├── useDashboardData.js    # Dashboard KPI and chart data
    │   ├── useUsers.js            # User management
    │   ├── useAssets.js           # Asset management
    │   └── useAssetMonitor.js     # Live asset metrics monitoring
    ├── services/                   # API service layer
    │   ├── api.js, identityService.js, ticketService.js, userService.js
    │   ├── auditService.js, dashboardService.js, mfaService.js
    │   ├── adUserService.js, companyService.js, slaService.js
    │   └── notificationService.js
    ├── pages/dashboard/
    │   ├── home.jsx               # Live charts and KPIs (30s auto-refresh)
    │   ├── identity.jsx           # AD operations with action dialogs
    │   ├── tickets.jsx            # Ticket list + compliance filter + navigate to create/compliance
    │   ├── ticket-create.jsx      # Standalone ticket creation (SuperOps fields)
    │   ├── ticket-compliance.jsx  # Compliance violations + file-compliance form (dedicated page)
    │   ├── users.jsx, user-detail.jsx, companies.jsx
    │   ├── assets.jsx             # Unified asset page with filterTab (all/active/inactive/bitlocker)
    │   ├── asset-create.jsx, asset-detail.jsx, asset-edit.jsx
    │   ├── audits.jsx, bitlocker.jsx, profile.jsx, notifications.jsx
    │   └── ...
    ├── components/admin/
    │   ├── IdentityDialogs.jsx    # Lock/unlock/reset/MFA dialogs
    │   └── AddUserWizard.jsx      # Multi-step user creation
    └── widgets/layout/
        ├── sidenav.jsx, dashboard-navbar.jsx
        └── ai-chat-widget.jsx     # VegaBot floating chat
```

---

## Prerequisites

- **Java 17+**, **Maven 3.8+**, **Node.js 20+**, **Docker Desktop**, **Git**
- **Windows Server 2022 VM** with AD DS (for SuperOps integration)
- **SuperOps.ai account** with API key
- Optional: **Minikube 1.32+** for K8s deployment

## Installation & Setup

### 1. Clone & Build
```bash
git clone https://github.com/your-org/VegaOps.git
cd VegaOps
mvn clean install -DskipTests
```

### 2. Start with Docker Compose
```bash
docker-compose up -d                    # Start all
docker-compose up -d --build identity-service asset-service  # Rebuild specific
docker-compose logs -f identity-service # View logs
```

### 3. Start Frontend
```bash
cd vegaops-frontend && npm install && npm run dev
```

### 4. Verify
- Eureka: http://localhost:8761
- Frontend: http://localhost:3000
- Keycloak: http://localhost:8180 (`vegaadmin` / `vegaOPS@159`)
- Gateway Health: `curl http://localhost:8080/actuator/health`

## Configuration

Key environment variables in `docker-compose.yml`:

| Variable | Service | Description |
|----------|---------|-------------|
| `AZURE_TENANT_ID` | Identity | Azure AD tenant |
| `AZURE_CLIENT_ID` | Identity | Azure app client ID |
| `AZURE_CLIENT_SECRET` | Identity | Azure app secret |
| `SUPEROPS_API_KEY` | Identity, Asset, BitLocker | SuperOps API key |
| `SUPEROPS_SUBDOMAIN` | Identity, Asset, BitLocker | SuperOps subdomain (e.g., `veganextt`) |
| `SUPEROPS_DC_ASSET_ID` | Identity, Asset, BitLocker | DC asset ID in SuperOps |
| `SUPEROPS_*_SCRIPT_ID` | Various | Script IDs for each operation |
| `IDENTITY_SERVICE_URL` | User | URL for user→identity sync |
| `PORTAL_SESSION_COOKIE` | Portal Hardware | Session cookie for hardware sync (auto-filled by extension) |

## Security

- **OAuth 2.0 / OIDC** with Keycloak, **JWT Bearer Tokens**
- **Role-Based Access**: USER, ADMIN, SUPERADMIN, IT_SUPPORT
- **Social Login**: Google OAuth, Microsoft Azure AD
- **MFA**: TOTP-based with backup codes
- Account lockout: 5 failed attempts, 30-minute duration
- Session idle timeout: 30 minutes, audit retention: 365 days

## Troubleshooting

| Issue | Solution |
|-------|----------|
| SuperOps 401 | Verify API key and subdomain, regenerate from Settings → API |
| SuperOps 563 (expired) | Subscription expired — renew or create new trial |
| LDAP refused from Docker | Add Windows firewall rule: `New-NetFirewallRule -DisplayName "Allow LDAP All" -Direction Inbound -Protocol TCP -LocalPort 389 -Action Allow -Profile Any` |
| Webhook unreachable | Start webhook server and open port 8888 on VM firewall |
| Graph returns null | Check `AZURE_TENANT_ID`, `AZURE_CLIENT_ID`, `AZURE_CLIENT_SECRET` |
| AI 429 rate limit | Switch `AI_PROVIDER` to paid tier or wait |
| Frontend 401 on `/uploads/` | Check JWT token in request headers |
| Services not in Eureka | Verify `EUREKA_URL` and check container logs |
| Database restoration | Use `restore-db.sh` to restore from backup if data corruption occurs |
| AI DB errors | Run `fix-ai-db.sql` if AI service fails to start due to schema mismatch |

## License

This project is proprietary software developed for internal use only.

---

*Last Updated: Monday 13 April 2026*



