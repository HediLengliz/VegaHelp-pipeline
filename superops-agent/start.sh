#!/usr/bin/env bash
# start.sh — Starts ngrok, portal-hardware service, registers the SuperOps webhook,
#             then runs the polling agent.
# Startup order (with gaps to avoid init conflicts):
#   1. ngrok tunnel
#   2. portal-hardware.js  (5s gap)
#   3. SuperOps webhook registration  (3s gap)
#   4. polling agent.js (foreground)
#
# Usage:  ./start.sh
# Stop:   Ctrl+C  (kills ngrok + portal-hardware + agent together)

set -e
SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
cd "$SCRIPT_DIR"

# ── Config ───────────────────────────────────────────────────────────────────
BACKEND_PORT=8080          # port your VegaOps backend listens on
NGROK_API="http://127.0.0.1:4040/api/tunnels"
HW_PID=""

# ── Cleanup on exit ──────────────────────────────────────────────────────────
cleanup() {
  echo ""
  echo "[start] Shutting down all services..."
  [ -n "$NGROK_PID" ]  && kill "$NGROK_PID"  2>/dev/null || true
  [ -n "$HW_PID"    ]  && kill "$HW_PID"     2>/dev/null || true
  exit 0
}
trap cleanup INT TERM

# ── 1. Kill any leftover ngrok ───────────────────────────────────────────────
pkill -x ngrok 2>/dev/null || true
sleep 1

# ── 2. Start ngrok in the background ────────────────────────────────────────
echo "[start] Starting ngrok tunnel → localhost:${BACKEND_PORT} ..."
ngrok http "$BACKEND_PORT" --log=stdout > /tmp/ngrok.log 2>&1 &
NGROK_PID=$!

# ── 3. Wait until ngrok is ready (polls the local REST API) ─────────────────
echo -n "[start] Waiting for ngrok tunnel"
WEBHOOK_URL=""
for i in $(seq 1 20); do
  sleep 1
  TUNNEL_DATA=$(curl -s "$NGROK_API" 2>/dev/null) || true
  WEBHOOK_URL=$(echo "$TUNNEL_DATA" | node -e "
    let d='';
    process.stdin.on('data',c=>d+=c);
    process.stdin.on('end',()=>{
      try {
        const t = JSON.parse(d).tunnels || [];
        const https = t.find(x => x.proto === 'https');
        if (https) process.stdout.write(https.public_url + '/superops/webhook');
      } catch(_){}
    });
  " 2>/dev/null) || true

  if [ -n "$WEBHOOK_URL" ]; then
    echo ""
    echo "[start] Tunnel ready: $WEBHOOK_URL"
    break
  fi
  echo -n "."
done

if [ -z "$WEBHOOK_URL" ]; then
  echo ""
  echo "[start] ERROR: ngrok did not start in time. Check /tmp/ngrok.log"
  kill "$NGROK_PID" 2>/dev/null || true
  exit 1
fi

# ── 4. Start portal-hardware.js in the background ───────────────────────────
echo "[start] Starting portal-hardware service on port 3099 ..."
node portal-hardware.js >> /tmp/portal-hardware.log 2>&1 &
HW_PID=$!
echo "[start] portal-hardware started (PID ${HW_PID}) — waiting 5s to initialize..."
sleep 5

# Verify it's still alive
if ! kill -0 "$HW_PID" 2>/dev/null; then
  echo "[start] ERROR: portal-hardware.js crashed. Check /tmp/portal-hardware.log"
  kill "$NGROK_PID" 2>/dev/null || true
  exit 1
fi
echo "[start] portal-hardware ready ✓"

# ── 5. Register / update the SuperOps webhook ───────────────────────────────
echo "[start] Registering webhook with SuperOps ..."
node register-webhook.js "$WEBHOOK_URL"

# ── 6. Short pause before starting the polling agent ────────────────────────
echo "[start] Waiting 3s before starting polling agent..."
sleep 3

# ── 7. Run the polling agent (foreground — Ctrl+C stops everything) ──────────
echo ""
echo "[start] Starting polling agent ..."
echo "[start] Logs: ngrok → /tmp/ngrok.log | portal-hardware → /tmp/portal-hardware.log"
echo ""
node agent.js