#!/usr/bin/env bash
# VegaOps ordered startup script
# Usage:
#   ./vegaops-start.sh            — start all services in order
#   ./vegaops-start.sh infra      — infrastructure only (postgres, redis, kafka, keycloak)
#   ./vegaops-start.sh build      — build all service images then start everything
#   ./vegaops-start.sh restart <svc>  — rebuild + restart a single service

set -euo pipefail
cd "$(dirname "$0")"

# ── colours ────────────────────────────────────────────────────────────────────
GREEN='\033[0;32m'; YELLOW='\033[1;33m'; RED='\033[0;31m'; NC='\033[0m'
log()  { echo -e "${GREEN}[vegaops]${NC} $*"; }
warn() { echo -e "${YELLOW}[vegaops]${NC} $*"; }
err()  { echo -e "${RED}[vegaops]${NC} $*"; exit 1; }

# ── wait_healthy: poll until a container reports healthy (or timeout) ──────────
wait_healthy() {
  local service="$1"
  local max_wait="${2:-120}"   # seconds
  local interval=5
  local elapsed=0

  log "Waiting for $service to be healthy..."
  while true; do
    status=$(docker compose ps --format json "$service" 2>/dev/null \
             | python3 -c "import sys,json; d=json.load(sys.stdin); print(d.get('Health',''))" 2>/dev/null || echo "")

    if [[ "$status" == "healthy" ]]; then
      log "$service is healthy ✓"
      return 0
    fi

    if [[ $elapsed -ge $max_wait ]]; then
      warn "$service did not become healthy within ${max_wait}s — continuing anyway"
      return 0
    fi

    sleep $interval
    elapsed=$((elapsed + interval))
    echo -ne "  waiting... ${elapsed}s / ${max_wait}s\r"
  done
}

# ── up: start one or more services ────────────────────────────────────────────
up() { docker compose up -d "$@"; }

# ── build_and_up: rebuild image then start ────────────────────────────────────
build_and_up() {
  local svc="$1"
  log "Building $svc..."
  docker compose build "$svc"
  up "$svc"
}

# ═══════════════════════════════════════════════════════════════════════════════
# COMMANDS
# ═══════════════════════════════════════════════════════════════════════════════

cmd="${1:-start}"

# ── restart a single service ──────────────────────────────────────────────────
if [[ "$cmd" == "restart" ]]; then
  svc="${2:-}" ; [[ -z "$svc" ]] && err "Usage: $0 restart <service-name>"
  log "Rebuilding and restarting $svc..."
  docker compose build "$svc"
  docker compose up -d "$svc"
  log "Done — $svc restarted"
  exit 0
fi

# ── build all images ──────────────────────────────────────────────────────────
if [[ "$cmd" == "build" ]]; then
  log "Building all service images..."
  docker compose build \
    config gateway \
    identity-service user-service ticket-service asset-service \
    audit-service ai-service notification-service
  log "Build complete — run './vegaops-start.sh' to start"
  exit 0
fi

# ── LAYER 1 — Infrastructure ──────────────────────────────────────────────────
log "=== Layer 1: Infrastructure ==="
up postgres redis zookeeper kafka keycloak maildev

wait_healthy postgres 60
wait_healthy redis 30
wait_healthy zookeeper 30
wait_healthy kafka 60
wait_healthy keycloak 120

if [[ "$cmd" == "infra" ]]; then
  log "Infrastructure is up. Stopping here (infra mode)."
  exit 0
fi

# Optional extras (non-blocking — start but don't wait)
up elasticsearch kibana kafka-ui pgadmin 2>/dev/null || true

# ── LAYER 2 — Config + Discovery ─────────────────────────────────────────────
log "=== Layer 2: Config Server + Eureka ==="
up config
wait_healthy config 90

up discovery
wait_healthy discovery 90

# ── LAYER 3 — Business services ──────────────────────────────────────────────
log "=== Layer 3: Business services ==="
up identity-service user-service ticket-service asset-service \
   bitlocker-service audit-service ai-service notification-service

# Give them a moment to register with Eureka before gateway starts
sleep 10

# ── LAYER 4 — Gateway + Nginx ────────────────────────────────────────────────
log "=== Layer 4: Gateway + Nginx ==="
up gateway
wait_healthy gateway 90
up nginx

# ── LAYER 5 — Agents ─────────────────────────────────────────────────────────
log "=== Layer 5: Agents ==="
up ngrok superops-agent 2>/dev/null || true

log ""
log "✓ VegaOps is up!"
log "  Frontend  : https://localhost:3000  (run: cd vegaops-frontend && npm run dev)"
log "  Gateway   : https://localhost"
log "  Eureka    : http://localhost:8761"
log "  Config    : http://localhost:8888"
log "  PgAdmin   : http://localhost:5050"
log "  Kafka UI  : http://localhost:8090"
