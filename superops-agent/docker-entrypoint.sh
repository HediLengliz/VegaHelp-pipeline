#!/usr/bin/env sh
# docker-entrypoint.sh
# Uses Node.js (always available in this container) to poll the ngrok API,
# register the SuperOps webhook, then start the polling agent.

echo "[agent] Waiting for ngrok tunnel..."

WEBHOOK_URL=$(node -e "
const http = require('http');
let attempts = 0;
function poll() {
  attempts++;
  http.get('http://localhost:4040/api/tunnels', res => {
    let d = '';
    res.on('data', c => d += c);
    res.on('end', () => {
      try {
        const tunnels = JSON.parse(d).tunnels || [];
        const t = tunnels.find(x => x.proto === 'https');
        if (t) { process.stdout.write(t.public_url + '/superops/webhook'); process.exit(0); }
      } catch(_) {}
      if (attempts >= 40) { process.stderr.write('Tunnel not available\\n'); process.exit(1); }
      setTimeout(poll, 2000);
    });
  }).on('error', () => {
    if (attempts >= 40) { process.stderr.write('Tunnel not available\\n'); process.exit(1); }
    setTimeout(poll, 2000);
  });
}
poll();
")

if [ -z "$WEBHOOK_URL" ]; then
  echo "[agent] ERROR: ngrok tunnel not available"
  exit 1
fi

echo "[agent] Tunnel ready: $WEBHOOK_URL"
echo "[agent] Registering SuperOps webhook..."
node /app/register-webhook.js "$WEBHOOK_URL"

echo "[agent] Starting polling agent..."
exec node /app/agent.js
