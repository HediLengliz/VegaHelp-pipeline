# VegaOps Setup Guide

Complete guide to get VegaOps running from a fresh `git clone`.

---

## Prerequisites

| Tool | Version | Check |
|------|---------|-------|
| Docker + Docker Compose | v2+ | `docker compose version` |
| Node.js | 20+ | `node -v` |
| npm | 9+ | `npm -v` |
| Git | any | `git --version` |
| A Chromium-based browser | Edge or Chrome | For the cookie sync extension |

> Java 17 and Maven are **not** required locally — all backend services build inside Docker multi-stage images.

---

## 1. Clone the Repository

```bash
git clone <repository-url> vegaHelp
cd vegaHelp
```

---

## 2. Create the `.env` File

The root `.env` holds all secrets. It is **git-ignored** — you must create it manually.

```bash
cp .env.example .env   # if .env.example exists, otherwise create from scratch
```

Create `.env` in the project root with the following content:

```env
# ─── SuperOps Integration ───────────────────────────────────────────────────
# Get from: SuperOps Portal → Settings → API → Generate API Key
SUPEROPS_API_KEY=your-superops-api-key-here
SUPEROPS_SUBDOMAIN=veganext

# SuperOps Script IDs (pre-configured — change only if you created new scripts)
SUPEROPS_LIVE_METRICS_SCRIPT_ID=3652526508985016320
SUPEROPS_BITLOCKER_KEY_SCRIPT_ID=3652396905738002432
SUPEROPS_BITLOCKER_STATUS_SCRIPT_ID=3652396098191876096
SUPEROPS_BITLOCKER_ENABLE_SCRIPT_ID=3652396743087087616
SUPEROPS_BITLOCKER_DISABLE_SCRIPT_ID=3652396619015380992

# ─── ngrok Tunneling (for SuperOps webhooks) ─────────────────────────────────
# Get from: https://dashboard.ngrok.com/get-started/your-authtoken
# Sign up for free at https://ngrok.com
NGROK_AUTHTOKEN=your-ngrok-authtoken-here

# ─── Azure AD (Identity Service) ─────────────────────────────────────────────
# Get from: Azure Portal → App Registrations → Your App
AZURE_TENANT_ID=your-azure-tenant-id
AZURE_CLIENT_ID=your-azure-client-id
AZURE_CLIENT_SECRET=your-azure-client-secret

# ─── SuperOps Portal Session (portal-hardware agent) ─────────────────────────
# See Section 6 below for how to get this cookie
PORTAL_SESSION_COOKIE=paste-cookie-string-here

# ─── User Service ─────────────────────────────────────────────────────────────
USERS_SERVICE_URL=http://localhost:8085
USERS_SERVICE_TOKEN=
USERS_SYNC_ENABLED=false
USERS_SYNC_CRON=0 */30 * * * *
```

### Where to get each value

| Variable | Where to find it |
|----------|-----------------|
| `SUPEROPS_API_KEY` | SuperOps Portal → Settings → API → Generate Key |
| `NGROK_AUTHTOKEN` | https://dashboard.ngrok.com/get-started/your-authtoken (free account) |
| `AZURE_TENANT_ID` | Azure Portal → Azure Active Directory → Overview → Tenant ID |
| `AZURE_CLIENT_ID` | Azure Portal → App Registrations → VegaOps app → Application (client) ID |
| `AZURE_CLIENT_SECRET` | Azure Portal → App Registrations → VegaOps app → Certificates & Secrets → New Client Secret |
| `PORTAL_SESSION_COOKIE` | See [Section 6: Browser Extension](#6-install-the-cookie-sync-browser-extension) |

---

## 3. Create the Frontend `.env`

```bash
cd vegaops-frontend
```

Create `vegaops-frontend/.env`:

```env
# API Gateway URL (leave empty to use same origin via proxy)
VITE_API_URL=

# Dev Server
VITE_PORT=3000

# App Info
VITE_APP_NAME=VegaOps
VITE_APP_VERSION=1.0.0

# Social Login — Azure AD
VITE_MICROSOFT_CLIENT_ID=your-azure-client-id
VITE_MICROSOFT_TENANT_ID=your-azure-tenant-id
VITE_MICROSOFT_TENANT_DOMAIN=veganext.com

# Social Login — Google (optional)
VITE_GOOGLE_CLIENT_ID=your-google-client-id

# Mail Settings (for password reset emails)
MAIL_HOST=smtp.gmail.com
MAIL_PORT=587
MAIL_USERNAME=your-email@gmail.com
MAIL_PASSWORD=your-app-password
MAIL_SMTP_AUTH=true
MAIL_STARTTLS=true
MAIL_FROM=your-email@gmail.com
MAIL_FROM_NAME=VegaHelp Team

# Twilio SMS (optional — for SMS notifications)
TWILIO_ACCOUNT_SID=your-twilio-sid
TWILIO_AUTH_TOKEN=your-twilio-token
TWILIO_PHONE_NUMBER=+1234567890
```

> For Gmail: use an **App Password** (Google Account → Security → 2FA → App Passwords), not your regular password.

```bash
cd ..
```

---

## 4. Create the SuperOps Agent `.env`

```bash
cp superops-agent/.env.example superops-agent/.env
```

Edit `superops-agent/.env`:

```env
SUPEROPS_API_KEY=your-superops-api-key-here
SUPEROPS_SUBDOMAIN=veganext
SUPEROPS_API_URL=https://api.superops.ai/msp
VEGAOPS_BASE_URL=http://localhost:8080
POLL_INTERVAL_MS=30000

# Portal hardware scraping credentials
SUPEROPS_PORTAL_EMAIL=your-portal-login-email@company.com
SUPEROPS_PORTAL_PASSWORD=your-portal-password
PORTAL_HW_PORT=3099
```

---

## 5. Start the Stack

### Option A: Full stack startup (recommended for first run)

```bash
# Build all Docker images and start everything in order
./vegaops-start.sh build
./vegaops-start.sh
```

This starts services in dependency order across 8 tiers:

| Tier | Services | Wait |
|------|----------|------|
| 1 | PostgreSQL, Redis, Zookeeper, MailDev | ~60s |
| 2 | Kafka, Keycloak | ~180s (Keycloak JVM cold-start) |
| 3 | Eureka Discovery, Config Server | ~90s |
| 4 | API Gateway | ~120s |
| 5 | Identity Service, User Service | ~120s |
| 6 | Ticket, Asset, BitLocker, Notification services | ~120s |
| 7 | Nginx SSL terminator | instant |
| 8 | ngrok, SuperOps Agent, Portal Hardware | ~10s |

> Total first-run time: **~10-15 minutes** (Docker image pulls + JVM startup).

### Option B: Infrastructure only

```bash
./vegaops-start.sh infra
# Starts: PostgreSQL, Redis, Zookeeper, MailDev, Kafka, Keycloak
```

### Useful commands

```bash
# Check all service states
./vegaops-start.sh status

# Rebuild + restart a single service
./vegaops-start.sh build asset-service
./vegaops-start.sh restart asset-service

# Start on-demand (lazy) services to save RAM
./vegaops-start.sh wake audit    # Elasticsearch + Kibana + Audit Service (~700 MB)
./vegaops-start.sh wake ai       # AI Service (~400 MB)
./vegaops-start.sh wake tools    # Kafka UI + PgAdmin
./vegaops-start.sh wake all      # Everything

# Stop services to free RAM (data preserved)
./vegaops-start.sh sleep audit
./vegaops-start.sh sleep ai
```

### Lazy services (not started by default)

These are excluded from the default startup to save RAM:

- **Elasticsearch** + Kibana + ES Head — ~700 MB
- **Audit Service** — needs Elasticsearch
- **AI Service** — ~400 MB
- **Kafka UI** + **PgAdmin** — admin tools

Wake them when needed: `./vegaops-start.sh wake all`

---

## 6. Set Up Keycloak (Identity Provider)

Once Keycloak is healthy (Tier 2), run the setup script:

```bash
bash scripts/setup-keycloak.sh
```

This automatically creates:
- **Realm:** `vegaops`
- **Client:** `vegaops` (public, no secret needed)
- **Roles:** `superadmin`, `Admin`, `Manager`, `itSupport`, `User`
- **Test Users:**

| Username | Password | Role |
|----------|----------|------|
| superadmin | superadmin | superadmin |
| admin | admin | Admin |
| manager | manager | Manager |
| itsupport | itsupport | itSupport |
| user | user | User |

You can also configure Keycloak manually at **http://localhost:8180**:
- Admin login: `vegaadmin` / `vegaOPS@159`

---

## 7. Install the Cookie Sync Browser Extension

The portal-hardware service needs a valid SuperOps portal session cookie to fetch hardware details (CPU, RAM, GPU, disk). A browser extension auto-syncs this cookie.

### Works on: **Microsoft Edge** or **Google Chrome**

#### Step 1: Load the extension

1. Open your browser and navigate to:
   - **Edge:** `edge://extensions/`
   - **Chrome:** `chrome://extensions/`
2. Enable **Developer mode** (toggle in top-right)
3. Click **"Load unpacked"**
4. Select the folder: `superops-agent/chrome-extension/`
5. The extension **"VegaOps Portal Cookie Sync"** should appear and be enabled

#### Step 2: Generate the initial cookie

1. In the same browser, navigate to **https://portal.veganext.com** (or your SuperOps portal URL)
2. Log in with your SuperOps portal credentials
3. The extension automatically:
   - Detects the login cookies
   - Sends them to `localhost:3099` (portal-hardware service)
   - Triggers a hardware sync with the asset service
4. Check the extension's service worker console for `[VegaOps] Cookie synced` messages

#### Step 3: Copy the cookie to `.env` (first-time only)

For Docker startup (before the extension can sync), you need the cookie in `.env`:

1. After logging in to the portal, open DevTools (F12)
2. Go to **Application** tab → **Cookies** → `https://portal.veganext.com`
3. Copy all cookie name=value pairs into a single semicolon-separated string:
   ```
   uitoken=xxx; app-csrf=xxx; app-token=xxx; so-marketplace-token=xxx; so-marketplace-csrf=xxx; ingress_cookie=xxx
   ```
4. Paste into `.env` as `PORTAL_SESSION_COOKIE=...`

> The extension auto-renews expired cookies. Once running, you don't need to manually update `.env` again — the extension POSTs fresh cookies directly to the portal-hardware service.

#### How it works

- Monitors cookies on `*.veganext.com` and `*.superops.ai`
- On cookie change → debounces 2 seconds → POSTs cookie string to `localhost:3099/api/session`
- Every 5 minutes → health check → re-syncs if needed
- After successful sync → triggers `POST /superops/assets/sync/portal-hardware` on the asset service

---

## 8. Start the Frontend

```bash
cd vegaops-frontend
npm install
npm run dev
```

The frontend runs at **https://localhost:3000**

> First `npm install` takes a few minutes to download dependencies.

---

## 9. Verify Everything

### Service URLs

| Service | URL | Notes |
|---------|-----|-------|
| Frontend | https://localhost:3000 | Main app |
| Gateway (HTTPS) | https://localhost | Via Nginx SSL |
| Gateway (HTTP) | http://localhost:8080 | Direct |
| Eureka Dashboard | http://localhost:8761 | Service registry |
| Config Server | http://localhost:8889 | Centralized config |
| Keycloak Admin | http://localhost:8180 | `vegaadmin` / `vegaOPS@159` |
| MailDev | http://localhost:1080 | Email inbox (dev) |
| Swagger (Assets) | http://localhost:8084/swagger-ui.html | API docs |
| Swagger (Tickets) | http://localhost:8082/swagger-ui.html | API docs |

### Lazy service URLs (wake first)

| Service | URL | Wake command |
|---------|-----|-------------|
| Kibana | http://localhost:5601 | `./vegaops-start.sh wake audit` |
| ES Head | http://localhost:9100 | `./vegaops-start.sh wake audit` |
| Kafka UI | http://localhost:9093 | `./vegaops-start.sh wake tools` |
| PgAdmin | http://localhost:5050 | `./vegaops-start.sh wake tools` |

### Quick health checks

```bash
# All services status
./vegaops-start.sh status

# Gateway health
curl http://localhost:8080/actuator/health

# Asset service health
curl http://localhost:8084/assets/health

# Check Docker logs for any service
docker compose logs -f asset-service
docker compose logs -f gateway
docker compose logs -f keycloak
```

---

## 10. Port Reference

| Port | Service |
|------|---------|
| 80 | Nginx (redirects to 443) |
| 443 | Nginx HTTPS |
| 1025 | MailDev SMTP |
| 1080 | MailDev UI |
| 2181 | Zookeeper |
| 3000 | Frontend (Vite dev) |
| 3099 | Portal Hardware proxy |
| 5050 | PgAdmin (lazy) |
| 5432 | PostgreSQL |
| 5601 | Kibana (lazy) |
| 6379 | Redis |
| 8080 | API Gateway |
| 8081 | Identity Service |
| 8082 | Ticket Service |
| 8083 | Audit Service (lazy) |
| 8084 | Asset Service |
| 8085 | User Service |
| 8086 | BitLocker Service |
| 8087 | AI Service (lazy) |
| 8089 | Notification Service |
| 8180 | Keycloak |
| 8761 | Eureka Discovery |
| 8889 | Config Server |
| 9092 | Kafka |
| 9093 | Kafka UI (lazy) |
| 9100 | ES Head (lazy) |
| 9200 | Elasticsearch (lazy) |

---

## 11. Database Info

PostgreSQL auto-creates 9 databases on first start via `init-db.sql`:

| Database | Service |
|----------|---------|
| keycloak | Keycloak OAuth2/OIDC |
| vegaops_identity | Identity Service (AD operations) |
| vegaops_ticket | Ticket Service |
| vegaops_audit | Audit Service |
| vegaops_asset | Asset Service |
| vegaops_users | User Service |
| vegaops_bitlocker | BitLocker Service |
| vegaops_ai | AI Service |
| vegaops_notification | Notification Service |

**Credentials:** `vegaops` / `vegaOPS@159`

Schema migrations run automatically via **Flyway** on each service startup.

### Restore from backup (optional)

If you have a database backup:

```bash
./restore-db.sh ./backups/<backup-folder-name>
```

---

## 12. Architecture Overview

```
Browser ──→ Nginx (443/SSL) ──→ Gateway (8080) ──→ Microservices
                                      │
                                      ├── Identity Service (8081)  ──→ Azure AD / Windows AD
                                      ├── User Service (8085)      ──→ PostgreSQL + Redis
                                      ├── Ticket Service (8082)    ──→ PostgreSQL + Kafka
                                      ├── Asset Service (8084)     ──→ PostgreSQL + Redis + ES
                                      ├── Audit Service (8083)     ──→ PostgreSQL + Elasticsearch
                                      ├── BitLocker Service (8086) ──→ PostgreSQL
                                      ├── AI Service (8087)        ──→ PostgreSQL + OpenRouter
                                      └── Notification Service (8089) ──→ PostgreSQL + Kafka + MailDev

SuperOps ←──webhook──→ ngrok tunnel ──→ Gateway ──→ Ticket Service
SuperOps ←──API──→ SuperOps Agent ──→ Gateway
SuperOps Portal ←──cookie──→ Browser Extension ──→ Portal Hardware (3099) ──→ Asset Service
```

### Tech Stack

- **Backend:** Spring Boot 3.4.2, Spring Cloud 2024.0.0, Java 17
- **Frontend:** React 18, Vite, Tailwind CSS
- **Auth:** Keycloak 23 (OAuth2/OIDC), Azure AD MSAL, Google OAuth
- **Database:** PostgreSQL 16, Redis 7, Elasticsearch 8.11
- **Messaging:** Apache Kafka
- **External:** SuperOps.ai, Microsoft Graph API, ngrok, Twilio, OpenRouter

---

## Troubleshooting

### Keycloak won't start
Keycloak takes up to 3 minutes on first boot (JVM cold start + database schema creation). Check logs:
```bash
docker compose logs -f keycloak
```

### Services fail to register with Eureka
Ensure Discovery (8761) and Config (8889) are healthy before other services start. The startup script handles this, but if starting manually:
```bash
docker compose up -d discovery && sleep 30
docker compose up -d config && sleep 30
docker compose up -d gateway
```

### ngrok tunnel URL changes on restart
This is expected (free tier). The `superops-agent` container automatically detects the new URL from ngrok's local API (`localhost:4040/api/tunnels`) and re-registers the webhook with SuperOps.

### Portal hardware returns 401
The session cookie expired. Either:
1. Log in to the SuperOps portal again in your browser (extension auto-syncs)
2. Or manually update `PORTAL_SESSION_COOKIE` in `.env` and restart portal-hardware

### "No space left on device" (Docker)
```bash
docker system prune -a --volumes  # WARNING: removes all unused images + volumes
```

### Database not initialized
If PostgreSQL starts but databases are missing, the `init-db.sql` didn't run (only executes on first volume creation):
```bash
docker compose down -v  # WARNING: destroys all data
docker compose up -d postgres
```
