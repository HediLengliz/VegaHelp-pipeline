/**
 * superops-agent/portal-hardware.js
 *
 * SuperOps portal hardware fetcher using a session cookie.
 * No browser automation — you log in once manually and paste the cookie into .env.
 *
 * Endpoints:
 *   GET  /health                     → status
 *   GET  /hardware/:assetId          → CPU, RAM, disk, GPU, physical drives
 *   GET  /hardware/:assetId/memory   → memory details
 *   GET  /hardware/:assetId/disk     → disk drive usage per partition
 *   GET  /hardware/:assetId/cpu      → CPU specs + usage
 *   GET  /hardware/:assetId/gpu      → GPU / video controller
 *   GET  /hardware/:assetId/drives   → physical hard drives
 *
 * Setup:
 *   1. Open https://portal.veganext.com in Chrome
 *   2. Login as technician with your Microsoft account
 *   3. Open DevTools → Application → Cookies → portal.veganext.com
 *   4. Copy all cookie key=value pairs
 *   5. Add to .env:  PORTAL_SESSION_COOKIE=uitoken=xxx; authorizationtoken=yyy.zzz.www; ...
 */

'use strict';

const http  = require('http');
const https = require('https');
const fs    = require('fs');
const path  = require('path');

// ─── Load .env ────────────────────────────────────────────────────────────────
const envPath = path.join(__dirname, '.env');
if (fs.existsSync(envPath)) {
  fs.readFileSync(envPath, 'utf8').split('\n').forEach(line => {
    const eq = line.indexOf('=');
    if (eq < 1) return;
    const k = line.slice(0, eq).trim();
    const v = line.slice(eq + 1).trim();
    if (k && !k.startsWith('#') && v && !process.env[k]) process.env[k] = v;
  });
}

let   SESSION_COOKIE   = process.env.PORTAL_SESSION_COOKIE || '';
const PORTAL_HOST      = 'portal.veganext.com';
const PORT             = parseInt(process.env.PORTAL_HW_PORT || '3099', 10);
const VEGAOPS_ASSET_URL = process.env.VEGAOPS_ASSET_URL || 'http://localhost:8084';

// Parse app-csrf from the cookie string automatically
function parseCsrfFromCookie(cookieStr) {
  const match = cookieStr.match(/app-csrf=([^;]+)/);
  return match ? match[1].trim() : (process.env.PORTAL_CSRF_TOKEN || '');
}

let   CSRF_TOKEN = parseCsrfFromCookie(SESSION_COOKIE);

// Parse exp from authorizationtoken JWT (returns ISO string or null)
function parseTokenExpiry(cookieStr) {
  const match = cookieStr.match(/authorizationtoken=([^;]+)/);
  if (!match) return null;
  try {
    const payload = match[1].split('.')[1];
    const decoded = JSON.parse(Buffer.from(payload, 'base64url').toString('utf8'));
    return decoded.exp ? new Date(decoded.exp * 1000).toISOString() : null;
  } catch { return null; }
}

let cookieLastSynced = SESSION_COOKIE ? new Date().toISOString() : null;

// ─── Portal internal GraphQL request ─────────────────────────────────────────
function portalRequest(query, variables) {
  return new Promise((resolve, reject) => {
    const body = JSON.stringify({ query, variables: variables || {} });
    const opts = {
      hostname: PORTAL_HOST,
      path:     '/rmm-web/rmm/api',
      method:   'POST',
      headers:  {
        'Content-Type':      'application/json',
        'Accept':            'application/json',
        'CustomerSubDomain': PORTAL_HOST,
        'Origin':            `https://${PORTAL_HOST}`,
        'Referer':           `https://${PORTAL_HOST}/`,
        'Cookie':            SESSION_COOKIE,
        'X-CSRF-Token':      CSRF_TOKEN,
        'app-csrf':          CSRF_TOKEN,
        'Content-Length':    Buffer.byteLength(body),
      },
    };
    const req = https.request(opts, (res) => {
      let data = '';
      res.on('data', c => { data += c; });
      res.on('end', () => {
        if (res.statusCode === 401 || res.statusCode === 403 || res.statusCode === 570) {
          return resolve({ error: 'Session expired — update PORTAL_SESSION_COOKIE in .env', status: res.statusCode });
        }
        try { resolve(JSON.parse(data)); }
        catch { resolve({ error: 'Invalid JSON', raw: data.slice(0, 200) }); }
      });
    });
    req.on('error', reject);
    req.write(body);
    req.end();
  });
}

// ─── Hardware queries ─────────────────────────────────────────────────────────

// Note: totalMemory, usedMemory, etc. are JSON scalar fields — no sub-selection
async function getMemory(assetId) {
  const r = await portalRequest(`
    query { getAssetMemoryDetailsV2(assetId: "${assetId}") {
      totalMemory usedMemory availableMemory cachedMemory
      totalRamSlots usedRamSlots
    } }`);
  return r?.data?.getAssetMemoryDetailsV2 || null;
}

// Note: size, freeSize, driveUsage are JSON scalar fields
async function getDiskUsage(assetId) {
  const r = await portalRequest(`
    query { getAssetDiskDetailsV2(assetId: "${assetId}") {
      drive discType fileSystem size freeSize driveUsage
    } }`);
  return r?.data?.getAssetDiskDetailsV2 || null;
}

// Note: currentSpeed, maxSpeed, cpuUsage are JSON scalar fields
async function getCpu(assetId) {
  const r = await portalRequest(`
    query { getAssetCPUDetailsV2(assetId: "${assetId}") {
      cpuName currentSpeed maxSpeed physicalCore logicalCore architecture cpuUsage cpuCount
    } }`);
  return r?.data?.getAssetCPUDetailsV2 || null;
}

// Note: driveSize and memory are JSON scalar fields
async function getHardware(assetId) {
  const r = await portalRequest(`
    query { getHardwareAndMiscV2(assetId: "${assetId}") {
      hardDriveInfo {
        model manufacturer mediaType serialNumber driveInterface driveSize status
      }
      videoController {
        processor memory compatibility driverVersion resolution
      }
      biosInfo { biosVersion }
    } }`);
  return r?.data?.getHardwareAndMiscV2 || null;
}

async function getAllHardware(assetId) {
  const [cpu, memory, disk, hardware] = await Promise.allSettled([
    getCpu(assetId),
    getMemory(assetId),
    getDiskUsage(assetId),
    getHardware(assetId),
  ]);

  const cpuData     = cpu.status     === 'fulfilled' ? cpu.value     : null;
  const memData     = memory.status  === 'fulfilled' ? memory.value  : null;
  const diskData    = disk.status    === 'fulfilled' ? disk.value    : null;
  const hwData      = hardware.status === 'fulfilled' ? hardware.value : null;

  const sessionValid = !(cpuData?.error || memData?.error);

  return {
    assetId,
    cpu:          cpuData,
    memory:       memData,
    disk:         diskData,
    drives:       hwData?.hardDriveInfo  || null,
    gpu:          hwData?.videoController || null,
    bios:         hwData?.biosInfo        || null,
    sessionValid,
    fetchedAt: new Date().toISOString(),
  };
}

// ─── HTTP server ──────────────────────────────────────────────────────────────
function sendJson(res, status, obj) {
  const body = JSON.stringify(obj, null, 2);
  res.writeHead(status, { 'Content-Type': 'application/json', 'Access-Control-Allow-Origin': '*' });
  res.end(body);
}

let sessionValid     = false;
let lastValidatedAt  = null;

// ─── Persist updated cookie to .env so restarts pick it up ───────────────────
function persistCookieToEnv(cookie) {
  try {
    let env = fs.readFileSync(envPath, 'utf8');
    if (env.includes('PORTAL_SESSION_COOKIE=')) {
      env = env.replace(/PORTAL_SESSION_COOKIE=.+/, `PORTAL_SESSION_COOKIE=${cookie}`);
    } else {
      env += `\nPORTAL_SESSION_COOKIE=${cookie}`;
    }
    fs.writeFileSync(envPath, env);
  } catch (e) {
    console.warn('[hw] Could not persist cookie to .env:', e.message);
  }
}

// ─── Trigger hardware sync on VegaOps Asset Service ──────────────────────────
// NOTE: must call /sync/portal-hardware (not /sync) — the plain /sync endpoint
// only fetches GraphQL API fields (name, serial, status). Portal hardware data
// (CPU, RAM, drives, GPU) is fetched by the separate portal-hardware enrichment.
function triggerAssetSync() {
  const url = new URL('/superops/assets/sync/portal-hardware?limit=1500', VEGAOPS_ASSET_URL);
  const mod  = url.protocol === 'https:' ? https : http;
  const req  = mod.request(
    { hostname: url.hostname, port: url.port || (url.protocol === 'https:' ? 443 : 80),
      path: url.pathname, method: 'POST',
      headers: { 'Content-Type': 'application/json', 'Content-Length': 0 } },
    (r) => {
      console.log(`[hw] Asset hardware sync triggered — HTTP ${r.statusCode}`);
      r.resume();
    }
  );
  req.on('error', (e) => console.warn('[hw] Could not trigger asset sync:', e.message));
  req.end();
}

const server = http.createServer(async (req, res) => {
  const u     = new URL(req.url, `http://localhost:${PORT}`);
  const parts = u.pathname.split('/').filter(Boolean);

  if (req.method === 'OPTIONS') {
    res.writeHead(204, { 'Access-Control-Allow-Origin': '*', 'Access-Control-Allow-Methods': 'GET, POST', 'Access-Control-Allow-Headers': 'Content-Type' });
    return res.end();
  }

  if (req.method === 'GET' && parts[0] === 'health') {
    const tokenExpiry   = parseTokenExpiry(SESSION_COOKIE);
    const expiresAt     = tokenExpiry ? new Date(tokenExpiry) : null;
    const minutesLeft   = expiresAt ? Math.round((expiresAt - Date.now()) / 60000) : null;
    const hoursLeft     = minutesLeft !== null ? (minutesLeft / 60).toFixed(1) : null;
    const expired       = minutesLeft !== null && minutesLeft <= 0;
    return sendJson(res, 200, {
      ok: true,
      sessionValid,
      cookieSet:       !!SESSION_COOKIE,
      csrfSet:         !!CSRF_TOKEN,
      cookieLastSynced,
      lastValidatedAt,
      nextValidationIn: '30 min interval',
      tokenExpiry,
      expiresInMinutes: minutesLeft,
      expiresInHours:   hoursLeft ? parseFloat(hoursLeft) : null,
      tokenExpired:     expired,
      timestamp:        new Date().toISOString(),
    });
  }

  // ── Hot-reload cookie (called by Chrome extension on login) ──────────────
  if (req.method === 'POST' && parts[0] === 'reload-cookie') {
    let body = '';
    req.on('data', chunk => { body += chunk; });
    req.on('end', async () => {
      try {
        const { cookie } = JSON.parse(body);
        if (!cookie) return sendJson(res, 400, { ok: false, error: 'cookie required' });

        SESSION_COOKIE   = cookie;
        CSRF_TOKEN       = parseCsrfFromCookie(cookie);
        cookieLastSynced = new Date().toISOString();
        sessionValid     = false;

        persistCookieToEnv(cookie);

        // Test the new session immediately
        const test = await getCpu('29028266148134912').catch(() => null);
        sessionValid = !!(test && test.cpuName);
        console.log(`[hw] Cookie hot-reloaded by Chrome extension — session ${sessionValid ? 'VALID ✓' : 'INVALID ✗'}`);

        // Session valid after renewal → trigger full hardware import automatically
        if (sessionValid) {
          console.log('[hw] Session restored — triggering hardware sync on asset service...');
          triggerAssetSync();
        }

        return sendJson(res, 200, { ok: true, sessionValid, message: sessionValid ? 'Session active — hardware sync triggered' : 'Cookie accepted but session test failed — may need fresh login' });
      } catch (e) {
        return sendJson(res, 400, { ok: false, error: e.message });
      }
    });
    return;
  }

  if (req.method === 'GET' && parts[0] === 'hardware' && parts[1]) {
    const assetId = parts[1];
    const section = parts[2] || 'all';
    try {
      let data;
      if      (section === 'memory') data = await getMemory(assetId);
      else if (section === 'disk')   data = await getDiskUsage(assetId);
      else if (section === 'cpu')    data = await getCpu(assetId);
      else if (section === 'gpu')    data = (await getHardware(assetId))?.videoController;
      else if (section === 'drives') data = (await getHardware(assetId))?.hardDriveInfo;
      else                           data = await getAllHardware(assetId);
      return sendJson(res, 200, { ok: true, data });
    } catch (err) {
      return sendJson(res, 500, { ok: false, error: err.message });
    }
  }

  // ── Manual sync trigger ──────────────────────────────────────────────────
  if (req.method === 'POST' && parts[0] === 'sync') {
    if (!sessionValid) {
      return sendJson(res, 503, { ok: false, error: 'Session invalid — cannot sync. Renew cookie first.' });
    }
    triggerAssetSync();
    return sendJson(res, 202, { ok: true, message: 'Hardware sync dispatched to asset service' });
  }

  sendJson(res, 404, { error: 'Not found' });
});

// ─── Session validator (runs on startup + every 30 min) ───────────────────────
async function validateSession() {
  if (!SESSION_COOKIE) return;
  console.log('[hw] Validating portal session...');
  const test = await getCpu('29028266148134912').catch(e => ({ error: e.message }));
  lastValidatedAt = new Date().toISOString();
  if (test && test.cpuName) {
    const wasInvalid = !sessionValid;
    sessionValid = true;
    console.log(`[hw] Portal session: VALID ✓ — CPU: ${test.cpuName} — next check in 30 min`);
    // If session just recovered from invalid state, trigger hardware sync
    if (wasInvalid) {
      console.log('[hw] Session recovered — triggering hardware sync...');
      triggerAssetSync();
    }
  } else {
    sessionValid = false;
    console.warn('[hw] Portal session: INVALID ✗ —', test?.error || 'no cpuName returned');
    console.warn('[hw] Chrome extension will auto-refresh portal.veganext.com to renew session');
  }
}

server.listen(PORT, '0.0.0.0', async () => {
  console.log(`[hw] Hardware service listening on http://0.0.0.0:${PORT}`);

  if (!SESSION_COOKIE) {
    console.warn('[hw] PORTAL_SESSION_COOKIE not set in .env — copy cookies from DevTools');
    return;
  }

  if (!CSRF_TOKEN) {
    console.warn('[hw] Could not parse app-csrf from PORTAL_SESSION_COOKIE — set PORTAL_CSRF_TOKEN in .env');
  } else {
    console.log(`[hw] CSRF token: ${CSRF_TOKEN.substring(0, 8)}...`);
  }

  // Test session on startup
  await validateSession();

  // Re-validate every 30 minutes in the background
  setInterval(validateSession, 30 * 60 * 1000);
});

server.on('error', err => {
  console.error('[hw] Server error:', err.message);
  process.exit(1);
});