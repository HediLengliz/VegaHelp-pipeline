'use strict';

const HW_SERVICE      = 'http://localhost:3099';
// /sync/portal-hardware fetches CPU/RAM/disk/GPU from the portal session cookie.
// /sync (without portal-hardware) only fetches GraphQL API fields — NOT hardware data.
const ASSET_SYNC_URL  = 'http://localhost:8084/superops/assets/sync/portal-hardware?limit=1500';
const PORTAL_DOMAIN   = 'veganext.com';
const PORTAL_URL      = 'https://portal.veganext.com';

// Key cookies that make up a valid session
const SESSION_KEYS = [
  'uitoken', 'authorizationtoken', 'app-csrf', 'app-token',
  'bm-key', 'so-marketplace-token', 'so-marketplace-csrf', 'ingress_cookie',
];

// Health check alarm — fires every 5 minutes
const HEALTH_ALARM_NAME    = 'vegaops-health-check';
const HEALTH_ALARM_PERIOD  = 5; // minutes

// Debounce — wait 2s after last cookie change before syncing
// (login sets many cookies in rapid succession)
let debounceTimer = null;

// ── Hardware sync trigger ────────────────────────────────────────────────────
async function triggerHardwareSync() {
  try {
    const res = await fetch(ASSET_SYNC_URL, { method: 'POST' });
    console.log(`[VegaOps] Hardware sync triggered — HTTP ${res.status}`);
  } catch (e) {
    console.warn('[VegaOps] Could not trigger hardware sync (asset service down?):', e.message);
  }
}

// ── Cookie sync + hardware sync after valid session ──────────────────────────
async function syncCookies(reason) {
  const all = await chrome.cookies.getAll({ domain: PORTAL_DOMAIN });

  const uitoken   = all.find(c => c.name === 'uitoken');
  const authToken = all.find(c => c.name === 'authorizationtoken');

  if (!uitoken || !authToken) {
    console.log(`[VegaOps] ${reason} — no active session yet`);
    return;
  }

  // Build cookie header string (keep SESSION_KEYS order, append any extras)
  const ordered = SESSION_KEYS
    .map(k => all.find(c => c.name === k))
    .filter(Boolean);
  const extras = all.filter(c => !SESSION_KEYS.includes(c.name));
  const cookieStr = [...ordered, ...extras]
    .map(c => `${c.name}=${c.value}`)
    .join('; ');

  // Compare with last sent cookie to avoid redundant POSTs
  const { lastCookie } = await chrome.storage.local.get('lastCookie');
  if (cookieStr === lastCookie) {
    console.log('[VegaOps] Cookie unchanged — skipping sync');
    return;
  }

  console.log(`[VegaOps] ${reason} — pushing fresh session to portal-hardware service...`);

  try {
    const res = await fetch(`${HW_SERVICE}/reload-cookie`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ cookie: cookieStr }),
    });

    if (res.ok) {
      const data = await res.json();
      await chrome.storage.local.set({ lastCookie: cookieStr });
      console.log(`[VegaOps] Cookie synced ✓ — session ${data.sessionValid ? 'VALID' : 'invalid'}`);

      // Session just became valid — trigger full hardware import
      if (data.sessionValid) {
        console.log('[VegaOps] Session valid after cookie renewal — triggering hardware sync...');
        await triggerHardwareSync();
      }
    } else {
      console.warn('[VegaOps] Service returned', res.status);
    }
  } catch (e) {
    // Service not running yet — silently ignore
    console.warn('[VegaOps] portal-hardware.js not reachable:', e.message);
  }
}

// ── Portal tab refresh (forces silent SSO re-auth) ───────────────────────────
async function refreshPortalTab() {
  const tabs = await chrome.tabs.query({ url: `https://*.${PORTAL_DOMAIN}/*` });
  if (tabs.length > 0) {
    await chrome.tabs.reload(tabs[0].id);
    console.log('[VegaOps] Refreshed existing portal tab to renew session');
  } else {
    await chrome.tabs.create({ url: PORTAL_URL, active: false });
    console.log('[VegaOps] Opened background portal tab to renew session');
  }
}

// ── Health-check + auto-renew ────────────────────────────────────────────────
async function checkHealthAndRenew() {
  try {
    const res = await fetch(`${HW_SERVICE}/health`);
    if (!res.ok) return;
    const health = await res.json();

    const needsRenew = health.tokenExpired || !health.sessionValid;

    if (needsRenew) {
      console.log(
        `[VegaOps] Health check: sessionValid=${health.sessionValid}, ` +
        `tokenExpired=${health.tokenExpired}, expiresInMinutes=${health.expiresInMinutes} ` +
        `— auto-renewing session...`
      );
      await refreshPortalTab();
      // The onChanged listener will catch the new cookies and call syncCookies
    } else {
      console.log(
        `[VegaOps] Health check OK — session valid, token expires in ` +
        `${health.expiresInHours}h (${health.expiresInMinutes} min)`
      );
    }
  } catch (e) {
    // portal-hardware.js not running — ignore
    console.warn('[VegaOps] Health check failed (service down?):', e.message);
  }
}

// ── Alarm setup ──────────────────────────────────────────────────────────────
chrome.runtime.onInstalled.addListener(() => {
  chrome.alarms.create(HEALTH_ALARM_NAME, {
    delayInMinutes: 1,
    periodInMinutes: HEALTH_ALARM_PERIOD,
  });
  console.log('[VegaOps] Health-check alarm registered (every 5 min)');
});

// Re-create alarm on service worker restart (MV3 background workers can restart)
chrome.alarms.get(HEALTH_ALARM_NAME, (existing) => {
  if (!existing) {
    chrome.alarms.create(HEALTH_ALARM_NAME, {
      delayInMinutes: 1,
      periodInMinutes: HEALTH_ALARM_PERIOD,
    });
  }
});

chrome.alarms.onAlarm.addListener((alarm) => {
  if (alarm.name === HEALTH_ALARM_NAME) {
    checkHealthAndRenew();
  }
});

// ── Cookie change listener ───────────────────────────────────────────────────
// Triggered immediately when any cookie on veganext.com changes
chrome.cookies.onChanged.addListener(({ cookie, removed }) => {
  if (!cookie.domain.includes(PORTAL_DOMAIN)) return;
  if (removed) return;

  // Only care about the key session cookies
  if (!SESSION_KEYS.includes(cookie.name)) return;

  clearTimeout(debounceTimer);
  debounceTimer = setTimeout(() => {
    syncCookies(`Cookie "${cookie.name}" changed`);
  }, 2000);
});

// Also try on extension startup / Chrome restart (session may already be valid)
syncCookies('Extension startup');
// And run an immediate health check
checkHealthAndRenew();