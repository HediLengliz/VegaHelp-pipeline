#!/usr/bin/env bash
# Usage: ./scripts/rebuild-service.sh <service-name>
# Example: ./scripts/rebuild-service.sh ticket-service
#
# Rebuilds a Docker service with --no-cache to avoid stale layers,
# then recreates and restarts the container.

set -euo pipefail

SERVICE="${1:?Usage: $0 <service-name>  (e.g. ticket-service, asset-service, user-service)}"
COMPOSE_DIR="$(cd "$(dirname "$0")/.." && pwd)"

echo "==> Rebuilding ${SERVICE} (--no-cache)..."
docker compose -f "${COMPOSE_DIR}/docker-compose.yml" build --no-cache "${SERVICE}"

echo "==> Restarting ${SERVICE}..."
docker compose -f "${COMPOSE_DIR}/docker-compose.yml" up -d "${SERVICE}"

echo "==> Waiting for ${SERVICE} to be healthy..."
CONTAINER=$(docker compose -f "${COMPOSE_DIR}/docker-compose.yml" ps -q "${SERVICE}")
for i in $(seq 1 60); do
    STATUS=$(docker inspect --format='{{.State.Health.Status}}' "$CONTAINER" 2>/dev/null || echo "starting")
    if [ "$STATUS" = "healthy" ]; then
        echo "==> ${SERVICE} is healthy!"
        break
    fi
    if [ "$i" -eq 60 ]; then
        echo "==> Warning: ${SERVICE} not healthy after 60s — check logs with: docker logs vegaops-${SERVICE##*-}"
        exit 1
    fi
    sleep 1
done

echo "==> Done. ${SERVICE} rebuilt and running."
