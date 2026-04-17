#!/usr/bin/env bash
# ──────────────────────────────────────────────────────────────────────────────
# refresh-rmm-cookies.sh
#
# Updates SuperOps RMM portal cookies in the project .env file.
# Run this when cookies expire or are about to expire.
#
# Usage:
#   ./scripts/refresh-rmm-cookies.sh
#   ./scripts/refresh-rmm-cookies.sh --check    # only check expiry status
#
# How to get new cookies:
#   1. Log in to https://portal.veganext.com in your browser
#   2. Open DevTools → Application → Cookies → portal.veganext.com
#   3. Copy values for: app-token, app-csrf
#   4. Run this script and paste when prompted
# ──────────────────────────────────────────────────────────────────────────────

set -euo pipefail

ENV_FILE="${PROJECT_ROOT:-.}/.env"
# Walk up to find .env if running from scripts/ dir
if [[ ! -f "$ENV_FILE" ]]; then
    ENV_FILE="$(cd "$(dirname "$0")/.." && pwd)/../.env"
fi
if [[ ! -f "$ENV_FILE" ]]; then
    echo "ERROR: .env file not found. Run from project root or set PROJECT_ROOT."
    exit 1
fi

# ─── Check mode ───────────────────────────────────────────────────────────────
check_expiry() {
    local expiry
    expiry=$(grep -oP 'SUPEROPS_RMM_COOKIE_EXPIRY=\K.*' "$ENV_FILE" 2>/dev/null || echo "")

    if [[ -z "$expiry" ]]; then
        echo "WARNING: No SUPEROPS_RMM_COOKIE_EXPIRY set in .env"
        return 1
    fi

    local expiry_epoch today_epoch days_left
    expiry_epoch=$(date -d "$expiry" +%s 2>/dev/null || echo 0)
    today_epoch=$(date +%s)
    days_left=$(( (expiry_epoch - today_epoch) / 86400 ))

    if (( days_left < 0 )); then
        echo "EXPIRED: Cookies expired $((days_left * -1)) days ago ($expiry)"
        echo "Run: $0  (without --check) to update cookies"
        return 2
    elif (( days_left <= 30 )); then
        echo "EXPIRING SOON: Cookies expire in $days_left days ($expiry)"
        echo "Consider running: $0  (without --check) to refresh"
        return 0
    else
        echo "OK: Cookies valid for $days_left more days (expires $expiry)"
        return 0
    fi
}

if [[ "${1:-}" == "--check" ]]; then
    check_expiry
    exit $?
fi

# ─── Interactive refresh ─────────────────────────────────────────────────────
echo "=== SuperOps RMM Cookie Refresh ==="
echo ""
echo "Get these from: DevTools → Application → Cookies → portal.veganext.com"
echo ""

read -rp "app-token value: " APP_TOKEN
if [[ -z "$APP_TOKEN" ]]; then
    echo "ERROR: app-token cannot be empty"
    exit 1
fi

read -rp "app-csrf value: " CSRF_TOKEN
if [[ -z "$CSRF_TOKEN" ]]; then
    echo "ERROR: app-csrf cannot be empty"
    exit 1
fi

read -rp "Cookie expiry date (YYYY-MM-DD, default: 1 year from now): " EXPIRY_DATE
if [[ -z "$EXPIRY_DATE" ]]; then
    EXPIRY_DATE=$(date -d "+1 year" +%Y-%m-%d)
fi

# Validate date format
if ! date -d "$EXPIRY_DATE" &>/dev/null; then
    echo "ERROR: Invalid date format. Use YYYY-MM-DD"
    exit 1
fi

# Update .env file
sed -i "s|^SUPEROPS_RMM_APP_TOKEN=.*|SUPEROPS_RMM_APP_TOKEN=$APP_TOKEN|" "$ENV_FILE"
sed -i "s|^SUPEROPS_RMM_CSRF_TOKEN=.*|SUPEROPS_RMM_CSRF_TOKEN=$CSRF_TOKEN|" "$ENV_FILE"

if grep -q "^SUPEROPS_RMM_COOKIE_EXPIRY=" "$ENV_FILE"; then
    sed -i "s|^SUPEROPS_RMM_COOKIE_EXPIRY=.*|SUPEROPS_RMM_COOKIE_EXPIRY=$EXPIRY_DATE|" "$ENV_FILE"
else
    sed -i "/^SUPEROPS_RMM_CSRF_TOKEN=/a SUPEROPS_RMM_COOKIE_EXPIRY=$EXPIRY_DATE" "$ENV_FILE"
fi

echo ""
echo "Updated .env:"
echo "  SUPEROPS_RMM_APP_TOKEN=$APP_TOKEN"
echo "  SUPEROPS_RMM_CSRF_TOKEN=$CSRF_TOKEN"
echo "  SUPEROPS_RMM_COOKIE_EXPIRY=$EXPIRY_DATE"
echo ""
echo "Restart the BitLocker service to pick up the new cookies:"
echo "  docker compose up -d --no-cache --build bitlocker-service"
