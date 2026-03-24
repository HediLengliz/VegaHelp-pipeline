#!/usr/bin/env bash
# VegaOps Device Agent — Linux Installer
# Installs as a systemd user service that starts on login (no root needed).

set -euo pipefail

AGENT_DIR="$(cd "$(dirname "$0")" && pwd)"
VEGAOPS_API="${VEGAOPS_API_URL:-http://localhost:8084}"
SERVICE_NAME="vegaops-device-agent"
SERVICE_DIR="$HOME/.config/systemd/user"

echo "============================================================"
echo "  VegaOps Device Agent — Linux Setup"
echo "============================================================"

# Check Node.js
if ! command -v node &>/dev/null; then
    echo "[ERROR] Node.js not found. Install via: https://nodejs.org/"
    exit 1
fi
echo "[ok] Node.js $(node --version)"

# Install npm deps
echo "[1/3] Installing npm dependencies..."
cd "$AGENT_DIR"
npm install --omit=dev

# Prompt for backend URL
read -rp "Enter VegaOps backend URL [default: $VEGAOPS_API]: " input
[[ -n "$input" ]] && VEGAOPS_API="$input"

# Create systemd user service
echo "[2/3] Creating systemd user service..."
mkdir -p "$SERVICE_DIR"

cat > "$SERVICE_DIR/${SERVICE_NAME}.service" <<EOF
[Unit]
Description=VegaOps Device Agent
After=network-online.target
Wants=network-online.target

[Service]
Type=simple
WorkingDirectory=${AGENT_DIR}
ExecStartPre=/bin/sleep 10
ExecStart=$(command -v node) ${AGENT_DIR}/agent.js
Restart=on-failure
RestartSec=30
Environment="VEGAOPS_API_URL=${VEGAOPS_API}"
Environment="NODE_ENV=production"
StandardOutput=journal
StandardError=journal
SyslogIdentifier=vegaops-agent

[Install]
WantedBy=default.target
EOF

echo "[3/3] Enabling and starting service..."
systemctl --user daemon-reload
systemctl --user enable "$SERVICE_NAME"
systemctl --user start  "$SERVICE_NAME"

echo ""
echo "============================================================"
echo "  Installation complete!"
echo "  Status : systemctl --user status ${SERVICE_NAME}"
echo "  Logs   : journalctl --user -u ${SERVICE_NAME} -f"
echo "  Running: http://127.0.0.1:7777"
echo "============================================================"
