# SuperOps Portal Hardware Sync — Setup & Automation Guide

## Overview

VegaOps integrates with the SuperOps RMM portal to pull rich hardware data
(CPU, RAM, disks, GPU, BIOS) for each managed asset. This data is not available
through the SuperOps public GraphQL API — it lives behind the portal's internal
GraphQL endpoint (`/rmm-web/rmm/api`) and requires an authenticated browser
session cookie.

This document covers the full automation pipeline we built:

- `portal-hardware.js` — Node.js proxy server (port 3099) that uses a portal session cookie to fetch hardware data
- Chrome extension — automatically syncs the session cookie and detects when it expires
- Auto-renew loop — detects `tokenValid = false` on the `/health` endpoint and silently refreshes the session
- Auto hardware sync — triggers `POST /superops/assets/sync` on the asset service immediately after session is restored
- Docker Compose integration — `portal-hardware` runs as a dedicated container alongside all other VegaOps services
- `start.sh` — sequenced local-dev launcher with time gaps between each process

---

## Architecture

```
Chrome (extension running)
  │
  │  every 5 min: GET localhost:3099/health
  │  tokenExpired || !sessionValid?
  │    └─ YES → reload portal.veganext.com tab (silent MS SSO re-auth)
  │                └─ cookies change → onChanged fires
  │                     └─ POST localhost:3099/reload-cookie
  │                          └─ session validates → POST localhost:8084/superops/assets/sync
  │
  └─ also: detects any cookie change on veganext.com → instant push to /reload-cookie

portal-hardware.js (port 3099)
  ├─ GET  /health              → session state, token expiry, last sync time
  ├─ POST /reload-cookie       → hot-reload cookie + validate + trigger asset sync
  ├─ POST /sync                → manually trigger hardware import (503 if session invalid)
  ├─ GET  /hardware/:assetId   → all hardware (CPU, RAM, disk, GPU, drives)
  ├─ GET  /hardware/:id/cpu    → CPU specs + usage
  ├─ GET  /hardware/:id/memory → RAM slots + usage
  ├─ GET  /hardware/:id/disk   → disk partition usage
  ├─ GET  /hardware/:id/gpu    → GPU / video controller
  └─ GET  /hardware/:id/drives → physical hard drives

Asset Service (port 8084)
  └─ INTEGRATION_SUPEROPS_PORTAL_HW_URL = http://172.17.0.1:3099
       └─ calls portal-hardware on-demand when asset detail is requested
       └─ full sync via POST /superops/assets/sync
```

---

## Files Changed / Created

| File | Change |
|------|--------|
| `superops-agent/portal-hardware.js` | Added `triggerAssetSync()`, auto-triggers sync after `/reload-cookie` and after `validateSession()` recovery. Added `POST /sync` endpoint. Added `VEGAOPS_ASSET_URL` env var. |
| `superops-agent/chrome-extension/background.js` | Added alarm-based health poller (every 5 min), `refreshPortalTab()`, `triggerHardwareSync()`, hardware sync call after successful cookie renewal. |
| `superops-agent/chrome-extension/manifest.json` | Added `alarms`, `tabs` permissions and `http://localhost:8084/*` host permission. |
| `superops-agent/start.sh` | Added `portal-hardware.js` launch step with 5s init gap, 3s gap before agent. Unified cleanup trap kills all three processes. |
| `docker-compose.yml` | Added `portal-hardware` service with 15s startup delay, healthcheck, and correct `depends_on` chain. |
| `.env` (root) | Added `PORTAL_SESSION_COOKIE=` placeholder so docker-compose can inject it into the container. |

---

## Key Automation: Cookie Renewal + Hardware Sync

### The Problem

The SuperOps portal session cookie (JWT `authorizationtoken`) expires periodically.
When it does, all hardware queries return 401/403 and `sessionValid` becomes `false`.
Previously this required manually copying fresh cookies from DevTools every time.

### The Solution — Three Layers

#### Layer 1 — Chrome Extension Health Poller

**File:** `superops-agent/chrome-extension/background.js`

```
Alarm fires every 5 minutes
  └─ GET http://localhost:3099/health
       └─ tokenExpired: true  OR  sessionValid: false ?
            └─ refreshPortalTab()
                 └─ reloads existing portal.veganext.com tab
                    (or opens a background tab if none is open)
                    → Microsoft SSO silently issues new tokens
                    → browser sets fresh cookies on veganext.com
```

The key function:
```javascript
async function checkHealthAndRenew() {
  const health = await fetch('http://localhost:3099/health').then(r => r.json());
  if (health.tokenExpired || !health.sessionValid) {
    await refreshPortalTab();   // triggers silent SSO re-auth
  }
}
```

#### Layer 2 — Cookie Change Listener → Immediate Push

**File:** `superops-agent/chrome-extension/background.js`

The extension listens to `chrome.cookies.onChanged` for `veganext.com`.
The moment any session cookie (`uitoken`, `authorizationtoken`, `app-csrf`, etc.)
changes after the tab refresh, it debounces 2 seconds and pushes all cookies
to `portal-hardware.js`:

```javascript
chrome.cookies.onChanged.addListener(({ cookie, removed }) => {
  if (!SESSION_KEYS.includes(cookie.name)) return;
  clearTimeout(debounceTimer);
  debounceTimer = setTimeout(() => syncCookies(...), 2000);
});
```

`syncCookies()` POSTs the full cookie string to `POST /reload-cookie`.

#### Layer 3 — Hardware Sync Trigger After Valid Session

After `/reload-cookie` validates the new session:

**In the Chrome extension** (`background.js`):
```javascript
if (data.sessionValid) {
  await triggerHardwareSync();   // POST http://localhost:8084/superops/assets/sync
}
```

**In `portal-hardware.js`** (`/reload-cookie` handler):
```javascript
if (sessionValid) {
  triggerAssetSync();   // fire-and-forget POST to asset service
}
```

**In `portal-hardware.js`** (periodic `validateSession()` — every 30 min):
```javascript
if (wasInvalid) {
  triggerAssetSync();   // session just recovered from invalid state
}
```

This means hardware data is re-imported automatically every time the session
is restored — no manual action required.

---

## Docker Compose — `portal-hardware` Service

```yaml
portal-hardware:
  image: node:20-slim
  container_name: vegaops-portal-hardware
  network_mode: host          # accessible at localhost:3099 from host and other containers
  restart: unless-stopped
  working_dir: /app
  volumes:
    - ./superops-agent:/app:z # shares the same codebase as superops-agent
  environment:
    PORTAL_HW_PORT: "3099"
    VEGAOPS_ASSET_URL: "http://localhost:8084"
    PORTAL_SESSION_COOKIE: "${PORTAL_SESSION_COOKIE:-}"
  command: >
    sh -c "sleep 15 && node /app/portal-hardware.js"
  depends_on:
    superops-agent:
      condition: service_started   # webhook must be registered first
    asset-service:
      condition: service_started   # asset service must be up before sync is triggered
  healthcheck:
    test: ["CMD-SHELL", "node -e \"require('http').get('http://localhost:3099/health',...)\""]
    interval: 30s
    start_period: 30s
```

The **15-second startup delay** avoids race conditions where:
- `superops-agent` hasn't finished registering the webhook yet
- `asset-service` hasn't completed its Flyway migrations yet
- Kafka/Redis connections haven't stabilized

---

## `start.sh` — Local Dev Startup Sequence

```
t=0s    kill stale ngrok process
t=1s    ngrok http 8080 starts  → NGROK_PID
t=~6s   tunnel URL confirmed
t=6s    node portal-hardware.js starts  → HW_PID (logs → /tmp/portal-hardware.log)
t=11s   [5s gap] register-webhook.js runs
t=14s   [3s gap] node agent.js starts (foreground)

Ctrl+C → kills NGROK_PID + HW_PID + agent together
```

Time gaps prevent:
- Webhook registration hitting the agent before it's ready
- `portal-hardware` attempting an asset sync before the asset service container has accepted connections
- Log interleaving between concurrent startup messages

---

## Chrome Extension — One-Time Setup

1. Open `chrome://extensions`
2. Enable **Developer mode** (toggle top-right)
3. Click **Load unpacked**
4. Select the folder: `superops-agent/chrome-extension/`

After loading, the extension runs automatically every time Chrome is open.
No further manual steps are needed.

**Permissions used:**

| Permission | Purpose |
|-----------|---------|
| `cookies` | Read `veganext.com` session cookies |
| `storage` | Cache last-sent cookie to avoid redundant pushes |
| `alarms` | Schedule health check every 5 minutes |
| `tabs` | Reload / open portal tab for silent SSO re-auth |
| `http://localhost:3099/*` | Push cookies to portal-hardware service |
| `http://localhost:8084/*` | Trigger hardware sync on asset service |
| `https://*.veganext.com/*` | Read portal cookies and navigate portal tabs |

---

## Environment Variables

### Root `.env` (docker-compose)

```env
# SuperOps portal session cookie — injected into portal-hardware container.
# Leave blank: the Chrome extension will populate it automatically on first login.
# Or paste manually from DevTools → Application → Cookies → portal.veganext.com
PORTAL_SESSION_COOKIE=
```

### `superops-agent/.env` (local dev / portal-hardware.js)

```env
PORTAL_SESSION_COOKIE=uitoken=xxx; authorizationtoken=yyy.zzz.www; app-csrf=aaa; ...
PORTAL_HW_PORT=3099
VEGAOPS_ASSET_URL=http://localhost:8084
```

The cookie is also **persisted automatically** back to `superops-agent/.env` whenever
`/reload-cookie` is called — so restarts pick up the latest cookie without manual intervention.

---

## API Reference — `portal-hardware.js` (port 3099)

### `GET /health`

Returns session state and token expiry information.

```json
{
  "ok": true,
  "sessionValid": true,
  "cookieSet": true,
  "csrfSet": true,
  "cookieLastSynced": "2026-03-17T09:30:00.000Z",
  "lastValidatedAt": "2026-03-17T09:30:05.000Z",
  "tokenExpiry": "2026-03-17T11:00:00.000Z",
  "expiresInMinutes": 89,
  "expiresInHours": 1.5,
  "tokenExpired": false,
  "timestamp": "2026-03-17T09:31:00.000Z"
}
```

### `POST /reload-cookie`

Hot-reload cookie without restarting the service. Called automatically by the Chrome extension.

```json
// Request body
{ "cookie": "uitoken=xxx; authorizationtoken=yyy; app-csrf=aaa; ..." }

// Response
{ "ok": true, "sessionValid": true, "message": "Session active — hardware sync triggered" }
```

### `POST /sync`

Manually trigger hardware import on the asset service. Returns `503` if session is currently invalid.

```bash
curl -X POST http://localhost:3099/sync
```

### `GET /hardware/:assetId`

Fetch all hardware data for one asset (CPU + RAM + disk + GPU + drives).

```bash
curl http://localhost:3099/hardware/29028266148134912
```

---

## Normal Usage — No Manual Steps Required

Once Docker containers are running and the Chrome extension is installed:

```
docker-compose up -d         ← starts portal-hardware container automatically

# To bring up only portal-hardware if already running:
docker-compose up -d portal-hardware

# Quick health check:
curl http://localhost:3099/health

# Force a manual hardware sync:
curl -X POST http://localhost:3099/sync

# Check portal-hardware container logs:
docker logs vegaops-portal-hardware -f
```

Hardware data appears automatically on the asset detail page in the VegaOps
frontend — no page refresh or manual sync button required.