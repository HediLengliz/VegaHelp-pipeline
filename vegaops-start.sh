#!/usr/bin/env bash
# VegaOps ordered startup script
#
# Usage:
#   ./vegaops-start.sh                    — start full stack (lazy services excluded)
#   ./vegaops-start.sh infra              — infrastructure only (postgres · redis · kafka · keycloak)
#   ./vegaops-start.sh build              — build all custom images then start
#   ./vegaops-start.sh build <svc>        — rebuild + restart one service
#   ./vegaops-start.sh restart <svc>      — rebuild + restart one service
#   ./vegaops-start.sh wake <svc|group>   — start a sleeping/lazy service or group
#   ./vegaops-start.sh sleep <svc|group>  — stop a service to free RAM (data kept)
#   ./vegaops-start.sh status             — show running / sleeping / lazy state
#
# Lazy groups:  audit  (elasticsearch · kibana · elasticsearch-head · audit-service)
#               ai     (ai-service)
#               tools  (kafka-ui · pgadmin)
#               all    (everything lazy)

set -euo pipefail
cd "$(dirname "$0")"

# ── colours ───────────────────────────────────────────────────────────────────
GREEN='\033[0;32m'; YELLOW='\033[1;33m'; RED='\033[0;31m'; CYAN='\033[0;36m'; NC='\033[0m'
log()  { echo -e "${GREEN}[vegaops]${NC} $*"; }
warn() { echo -e "${YELLOW}[vegaops]${NC} $*"; }
err()  { echo -e "${RED}[vegaops]${NC} $*"; exit 1; }
info() { echo -e "${CYAN}[vegaops]${NC} $*"; }

# ── lazy services — not started by default to save RAM ────────────────────────
# Elasticsearch alone uses ~512 MB; JVM services each use ~256–512 MB.
# Wake them on demand:  ./vegaops-start.sh wake <group|service>
LAZY_SERVICES=(elasticsearch elasticsearch-head kibana audit-service ai-service kafka-ui pgadmin)

# ── lazy groups ───────────────────────────────────────────────────────────────
declare -A LAZY_GROUPS=(
  [audit]="elasticsearch elasticsearch-head kibana audit-service"
  [ai]="ai-service"
  [tools]="kafka-ui pgadmin"
  [all]="elasticsearch elasticsearch-head kibana audit-service ai-service kafka-ui pgadmin"
)

# ── helpers ───────────────────────────────────────────────────────────────────
up() { docker compose up -d "$@"; }

wait_healthy() {
  local service="$1" max_wait="${2:-120}" interval=5 elapsed=0
  log "Waiting for ${service}..."
  while true; do
    local cid="" status=""
    cid=$(docker compose ps -q "$service" 2>/dev/null | head -1)
    if [[ -n "$cid" ]]; then
      status=$(docker inspect \
        --format='{{if .State.Health}}{{.State.Health.Status}}{{else}}{{.State.Status}}{{end}}' \
        "$cid" 2>/dev/null || echo "")
    fi
    case "$status" in
      healthy) log "${service} is healthy ✓"; return 0 ;;
      running) log "${service} is running ✓"; return 0 ;;
    esac
    if [[ $elapsed -ge $max_wait ]]; then
      warn "${service} not ready after ${max_wait}s (state: ${status:-unknown}) — continuing anyway"
      return 0
    fi
    sleep $interval; elapsed=$((elapsed + interval))
    echo -ne "  ${service}: ${elapsed}s / ${max_wait}s\r"
  done
}

is_lazy() {
  local svc="$1"
  for lazy in "${LAZY_SERVICES[@]}"; do
    [[ "$lazy" == "$svc" ]] && return 0
  done
  return 1
}

# ── status ─────────────────────────────────────────────────────────────────────
cmd_status() {
  echo ""
  info "=== VegaOps Service Status ==="
  printf "%-30s %-14s %s\n" "SERVICE" "STATE" "NOTE"
  printf "%-30s %-14s %s\n" "──────────────────────────────" "──────────────" "────"

  local all_services=(
    postgres redis zookeeper maildev
    kafka keycloak
    discovery config gateway nginx
    identity-service user-service
    ticket-service asset-service bitlocker-service notification-service
    ai-service
    audit-service elasticsearch elasticsearch-head kibana
    kafka-ui pgadmin
    ngrok superops-agent portal-hardware
  )

  for svc in "${all_services[@]}"; do
    local cid="" state="" health="" note=""
    is_lazy "$svc" && note="(lazy)"

    cid=$(docker compose ps -q "$svc" 2>/dev/null | head -1)
    if [[ -z "$cid" ]]; then
      printf "%-30s ${YELLOW}%-14s${NC} %s\n" "$svc" "not started" "$note"
      continue
    fi

    state=$(docker inspect --format='{{.State.Status}}' "$cid" 2>/dev/null || echo "unknown")
    health=$(docker inspect --format='{{if .State.Health}}{{.State.Health.Status}}{{end}}' "$cid" 2>/dev/null || echo "")

    case "$state" in
      running)
        if   [[ "$health" == "healthy"   ]]; then printf "%-30s ${GREEN}%-14s${NC} %s\n"  "$svc" "healthy"   "$note"
        elif [[ "$health" == "unhealthy" ]]; then printf "%-30s ${RED}%-14s${NC} %s\n"    "$svc" "unhealthy" "$note"
        elif [[ "$health" == "starting"  ]]; then printf "%-30s ${YELLOW}%-14s${NC} %s\n" "$svc" "starting"  "$note"
        else                                      printf "%-30s ${GREEN}%-14s${NC} %s\n"  "$svc" "running"   "$note"
        fi ;;
      exited|stopped)
        printf "%-30s ${YELLOW}%-14s${NC} wake: $0 wake %s\n" "$svc" "sleeping" "$svc" ;;
      *)
        printf "%-30s ${YELLOW}%-14s${NC}\n" "$svc" "$state" ;;
    esac
  done
  echo ""
}

# ── wake: start a lazy/sleeping service or group ──────────────────────────────
cmd_wake() {
  local target="${1:-}"
  [[ -z "$target" ]] && err "Usage: $0 wake <service|group>   groups: audit · ai · tools · all"

  if [[ -n "${LAZY_GROUPS[$target]+_}" ]]; then
    log "Waking group '${target}'..."
    case "$target" in
      audit)
        up elasticsearch
        wait_healthy elasticsearch 90
        up elasticsearch-head kibana audit-service
        wait_healthy kibana        120
        wait_healthy audit-service 120
        ;;
      ai)
        up ai-service
        wait_healthy ai-service 120
        ;;
      tools)
        up kafka-ui pgadmin
        ;;
      all)
        cmd_wake audit
        cmd_wake ai
        cmd_wake tools
        ;;
    esac
  else
    log "Waking '${target}'..."
    up "$target"
    wait_healthy "$target" 120
  fi
  log "Done — ${target} is awake ✓"
}

# ── sleep: stop a service/group to free RAM (data is preserved) ───────────────
cmd_sleep() {
  local target="${1:-}"
  [[ -z "$target" ]] && err "Usage: $0 sleep <service|group>   groups: audit · ai · tools · all"

  if [[ -n "${LAZY_GROUPS[$target]+_}" ]]; then
    log "Sleeping group '${target}'..."
    local -a svcs
    read -ra svcs <<< "${LAZY_GROUPS[$target]}"
    # stop in reverse order for graceful shutdown
    for (( i=${#svcs[@]}-1; i>=0; i-- )); do
      log "  stopping ${svcs[$i]}..."
      docker compose stop "${svcs[$i]}" 2>/dev/null || true
    done
  else
    log "Sleeping '${target}'..."
    docker compose stop "$target"
  fi
  log "Done — ${target} is sleeping. Data preserved. Wake with:  $0 wake ${target}"
}

# ═════════════════════════════════════════════════════════════════════════════
# COMMAND DISPATCH
# ═════════════════════════════════════════════════════════════════════════════
cmd="${1:-start}"

case "$cmd" in
  status) cmd_status; exit 0 ;;
  wake)   cmd_wake  "${2:-}"; exit 0 ;;
  sleep)  cmd_sleep "${2:-}"; exit 0 ;;

  restart)
    svc="${2:-}"; [[ -z "$svc" ]] && err "Usage: $0 restart <service>"
    log "Rebuilding and restarting ${svc}..."
    docker compose build "$svc"
    docker compose up -d "$svc"
    log "Done — ${svc} restarted ✓"
    exit 0 ;;

  build)
    if [[ -n "${2:-}" ]]; then
      log "Building and restarting ${2}..."
      docker compose build "$2"
      docker compose up -d "$2"
      log "Done — ${2} rebuilt and restarted ✓"
    else
      log "Building all custom service images..."
      docker compose build \
        discovery config gateway nginx \
        identity-service user-service ticket-service asset-service \
        bitlocker-service audit-service ai-service notification-service
      log "Build complete — run './vegaops-start.sh' to start"
    fi
    exit 0 ;;

  start) ;;  # fall through to ordered startup
  *) err "Unknown command '${cmd}'. Run with no args or see the header for usage." ;;
esac

# ═════════════════════════════════════════════════════════════════════════════
# ORDERED STARTUP  (dependency-ordered, lazy services excluded by default)
# ═════════════════════════════════════════════════════════════════════════════
log "Starting VegaOps stack..."
log "Skipping lazy services (start on demand): ${LAZY_SERVICES[*]}"
log ""

# ── TIER 1 — Foundation ───────────────────────────────────────────────────────
# No external dependencies. All others block on at least one of these.
log "=== Tier 1: Foundation — postgres · redis · zookeeper · maildev ==="
up postgres redis zookeeper maildev
wait_healthy postgres  60
wait_healthy redis     30
wait_healthy zookeeper 30
wait_healthy maildev   30

# ── TIER 2 — Messaging + Auth ────────────────────────────────────────────────
# kafka   → zookeeper (healthy)
# keycloak → postgres (healthy)
# Start both in parallel — they don't depend on each other.
log "=== Tier 2: Kafka + Keycloak ==="
up kafka keycloak
wait_healthy kafka    90
wait_healthy keycloak 180   # Keycloak JVM cold-start is slow

[[ "$cmd" == "infra" ]] && { log ""; log "Infrastructure is up. Stopping here (infra mode)."; exit 0; }

# ── TIER 3 — Service Mesh ────────────────────────────────────────────────────
# discovery first — no compose deps, but every Spring Boot service registers with it.
# config → discovery (healthy)
log "=== Tier 3: Discovery → Config ==="
up discovery
wait_healthy discovery 60
up config
wait_healthy config    90

# ── TIER 4 — Gateway ─────────────────────────────────────────────────────────
# depends on: config (healthy) · keycloak (healthy) · kafka (healthy) · discovery (healthy)
log "=== Tier 4: Gateway ==="
up gateway
wait_healthy gateway 120

# ── TIER 5 — Core: Identity + User ───────────────────────────────────────────
# identity-service: config + postgres + keycloak  (network_mode: host — uses localhost ports)
# user-service:     config + postgres + redis + keycloak + maildev
# Both are needed by downstream services, so wait for them fully.
log "=== Tier 5: Identity + User services ==="
up identity-service user-service
wait_healthy identity-service 120
wait_healthy user-service     90

# ── TIER 6 — Business services ───────────────────────────────────────────────
# bitlocker: config + postgres             — lightest deps, start first
# ticket:    config + postgres + kafka + keycloak + discovery
# asset:     config + postgres + kafka + keycloak + redis
# notification: config + postgres + kafka + redis + maildev
log "=== Tier 6: Business services ==="
up bitlocker-service
up ticket-service asset-service notification-service
wait_healthy bitlocker-service    90
wait_healthy ticket-service       120
wait_healthy asset-service        120
wait_healthy notification-service 90

# ── TIER 7 — Nginx ───────────────────────────────────────────────────────────
# depends on gateway (healthy)
log "=== Tier 7: Nginx SSL terminator ==="
up nginx

# ── TIER 8 — External agents ─────────────────────────────────────────────────
# ngrok first (public tunnel must exist before agent registers the webhook URL)
# superops-agent: needs ngrok (started) + gateway (healthy)
# portal-hardware: needs superops-agent (started) + asset-service (started)
log "=== Tier 8: Agents ==="
up ngrok 2>/dev/null || true
sleep 5   # give ngrok time to establish the tunnel before the agent registers
up superops-agent 2>/dev/null || true
up portal-hardware 2>/dev/null || true

# ── Done ─────────────────────────────────────────────────────────────────────
log ""
log "✓ VegaOps core stack is up!"
log ""
log "  Frontend    : https://localhost:3000  (cd vegaops-frontend && npm run dev)"
log "  Gateway     : https://localhost"
log "  Eureka      : http://localhost:8761"
log "  Config      : http://localhost:8889"
log "  Keycloak    : http://localhost:8180"
log "  Maildev UI  : http://localhost:1080"
log ""
log "  On-demand lazy services:"
log "    $0 wake audit   → Elasticsearch · Kibana · Audit service  (~700 MB)"
log "    $0 wake ai      → AI service                              (~400 MB)"
log "    $0 wake tools   → Kafka UI · PgAdmin"
log "    $0 wake all     → everything"
log ""
log "  Free RAM when done:"
log "    $0 sleep audit  → stop Elasticsearch stack"
log "    $0 sleep ai     → stop AI service"
log "    $0 sleep <svc>  → stop any individual service"
log ""
log "  $0 status   → full service state overview"
