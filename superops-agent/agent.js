#!/usr/bin/env node
/**
 * SuperOps Polling Agent
 *
 * What this agent does (within SuperOps API limits):
 *  1. Detects NEW tickets by tracking the totalCount — fires a manual sync
 *     on the backend when the count increases.
 *  2. Detects UPDATES to the 100 oldest tickets (API hard-cap) by comparing
 *     their updatedTime on every poll.
 *
 * ⚠ IMPORTANT — API limitation:
 *   SuperOps returns only 100 tickets per request with no sort/pagination
 *   support. This means tickets above ~displayId 176366 cannot be fetched
 *   by polling. For full real-time coverage use SuperOps native webhooks:
 *
 *   1. Run:   ngrok http 8080
 *   2. Copy the ngrok URL, e.g. https://abc123.ngrok.io
 *   3. SuperOps portal → Settings → Webhooks → Add:
 *        URL:    https://abc123.ngrok.io/superops/webhook
 *        Events: Ticket Created, Ticket Updated, Ticket Resolved, Ticket Closed
 *   4. Done — every event fires instantly to your backend.
 *
 * Configuration via .env file (copied from .env.example):
 *   SUPEROPS_API_KEY       — required
 *   SUPEROPS_SUBDOMAIN     — required (e.g. veganext)
 *   SUPEROPS_API_URL       — default: https://api.superops.ai/msp
 *   VEGAOPS_BASE_URL       — default: http://localhost:8080
 *   POLL_INTERVAL_MS       — default: 30000 (30 seconds)
 *   STATE_FILE             — default: ./agent-state.json
 *
 * Usage:
 *   node agent.js
 */

const fs    = require('fs');
const path  = require('path');
const https = require('https');
const http  = require('http');

// ── Config ──────────────────────────────────────────────────────────────────

const envPath = path.join(__dirname, '.env');
if (fs.existsSync(envPath)) {
  fs.readFileSync(envPath, 'utf8').split('\n').forEach(line => {
    const eqIdx = line.indexOf('=');
    if (eqIdx < 1) return;
    const key = line.slice(0, eqIdx).trim();
    const val = line.slice(eqIdx + 1).trim();
    if (key && val && !process.env[key]) process.env[key] = val;
  });
}

const API_KEY      = process.env.SUPEROPS_API_KEY   || '';
const SUBDOMAIN    = process.env.SUPEROPS_SUBDOMAIN  || '';
const API_URL      = process.env.SUPEROPS_API_URL    || 'https://api.superops.ai/msp';
const BASE_URL     = process.env.VEGAOPS_BASE_URL    || 'http://localhost:8080';
const POLL_MS      = parseInt(process.env.POLL_INTERVAL_MS || '30000', 10);
const STATE_FILE   = process.env.STATE_FILE          || path.join(__dirname, 'agent-state.json');
// API hard-cap is 100 — no point requesting more
const PAGE_SIZE    = 100;

if (!API_KEY || !SUBDOMAIN) {
  console.error('[Agent] SUPEROPS_API_KEY and SUPEROPS_SUBDOMAIN are required. Copy .env.example to .env and fill in values.');
  process.exit(1);
}

// ── State ────────────────────────────────────────────────────────────────────

function loadState() {
  try {
    if (fs.existsSync(STATE_FILE)) {
      return JSON.parse(fs.readFileSync(STATE_FILE, 'utf8'));
    }
  } catch (_) {}
  return {
    lastKnownTotal: 0,
    // Map of displayId → updatedTime string (for the 100 oldest tickets we can see)
    ticketUpdatedTimes: {},
  };
}

function saveState(state) {
  fs.writeFileSync(STATE_FILE, JSON.stringify(state, null, 2));
}

// ── HTTP helpers ─────────────────────────────────────────────────────────────

function request(urlStr, method, body, extraHeaders = {}) {
  return new Promise((resolve, reject) => {
    const url = new URL(urlStr);
    const lib = url.protocol === 'https:' ? https : http;
    const bodyBuf = body ? Buffer.from(JSON.stringify(body)) : null;
    const opts = {
      hostname: url.hostname,
      port:     url.port || (url.protocol === 'https:' ? 443 : 80),
      path:     url.pathname + url.search,
      method,
      headers: {
        'Content-Type': 'application/json',
        ...(bodyBuf ? { 'Content-Length': bodyBuf.length } : {}),
        ...extraHeaders,
      },
    };
    const req = lib.request(opts, res => {
      let data = '';
      res.on('data', c => data += c);
      res.on('end', () => resolve({ status: res.statusCode, body: data }));
    });
    req.on('error', reject);
    if (bodyBuf) req.write(bodyBuf);
    req.end();
  });
}

async function superOpsGraphQL(query, variables) {
  const res = await request(API_URL, 'POST', { query, variables }, {
    'Authorization':     `Bearer ${API_KEY}`,
    'CustomerSubDomain': SUBDOMAIN,
  });
  const json = JSON.parse(res.body);
  if (json.errors) throw new Error(json.errors.map(e => e.message).join('; '));
  return json;
}

async function vegaOpsPost(path, body) {
  return request(`${BASE_URL}${path}`, 'POST', body);
}

// ── Poll ──────────────────────────────────────────────────────────────────────

async function poll(state) {
  const newState = { ...state };
  let result;

  try {
    result = await superOpsGraphQL(`
      query getTicketList($input: ListInfoInput!) {
        getTicketList(input: $input) {
          tickets {
            ticketId
            displayId
            subject
            status
            priority
            updatedTime
          }
          listInfo { totalCount }
        }
      }
    `, {
      input: {
        pageSize: PAGE_SIZE,
        sort: [{ attribute: 'updatedTime', order: 'DESC' }],
      }
    });
  } catch (err) {
    console.error(`[Agent] SuperOps API error: ${err.message}`);
    return state;
  }

  const data        = result?.data?.getTicketList;
  const tickets     = data?.tickets || [];
  const totalCount  = data?.listInfo?.totalCount || 0;

  // ── 1. Detect new tickets by count increase ───────────────────────────────
  if (totalCount > state.lastKnownTotal && state.lastKnownTotal > 0) {
    const newCount = totalCount - state.lastKnownTotal;
    console.log(`\n[Agent] ${newCount} new ticket(s) detected (total: ${totalCount}). Triggering backend sync...`);

    try {
      const res = await vegaOpsPost('/superops/tickets/sync', {});
      if (res.status === 200) {
        console.log('[Agent]   ✓ Backend sync triggered successfully');
      } else {
        console.warn(`[Agent]   ✗ Backend sync returned ${res.status}: ${res.body}`);
      }
    } catch (err) {
      console.error(`[Agent]   ✗ Could not reach backend: ${err.message}`);
    }
  }
  newState.lastKnownTotal = totalCount;

  // ── 2. Detect updates to the 100 tickets we can see ───────────────────────
  const newTicketUpdatedTimes = { ...state.ticketUpdatedTimes };
  let changedCount = 0;

  for (const ticket of tickets) {
    const key  = ticket.displayId || ticket.ticketId;
    const prev = state.ticketUpdatedTimes[key];

    if (!prev) {
      // First time seeing this ticket — record it, don't push
      newTicketUpdatedTimes[key] = ticket.updatedTime;
      continue;
    }

    if (prev !== ticket.updatedTime) {
      // updatedTime changed → push webhook event to backend
      console.log(`\n[Agent] Update detected: #${ticket.displayId} "${ticket.subject}" (${prev} → ${ticket.updatedTime})`);
      newTicketUpdatedTimes[key] = ticket.updatedTime;

      try {
        const webhookPayload = {
          eventType: 'TICKET_UPDATED',
          source:    'superops-agent',
          ticketId:  ticket.ticketId,
          ticket: {
            ticketId:    ticket.ticketId,
            displayId:   ticket.displayId,
            subject:     ticket.subject,
            status:      ticket.status,
            priority:    ticket.priority,
            updatedTime: ticket.updatedTime,
          },
        };
        const res = await vegaOpsPost('/superops/webhook', webhookPayload);
        if (res.status === 200 || res.status === 202) {
          console.log(`[Agent]   ✓ #${ticket.displayId} webhook accepted`);
          changedCount++;
        } else {
          console.warn(`[Agent]   ✗ #${ticket.displayId} webhook returned ${res.status}`);
        }
      } catch (err) {
        console.error(`[Agent]   ✗ #${ticket.displayId} webhook failed: ${err.message}`);
      }
    }
  }

  newState.ticketUpdatedTimes = newTicketUpdatedTimes;

  // Quiet heartbeat when nothing changed
  if (changedCount === 0 && totalCount === state.lastKnownTotal) {
    process.stdout.write('.');
  }

  return newState;
}

// ── Main ─────────────────────────────────────────────────────────────────────

async function main() {
  console.log('[Agent] SuperOps polling agent started');
  console.log(`[Agent]   SuperOps API  : ${API_URL} (subdomain: ${SUBDOMAIN})`);
  console.log(`[Agent]   VegaOps       : ${BASE_URL}`);
  console.log(`[Agent]   Poll interval : ${POLL_MS / 1000}s`);
  console.log('[Agent]   NOTE: For full real-time coverage configure SuperOps webhooks');
  console.log(`[Agent]         → ngrok http 8080 → SuperOps Settings → Webhooks → ${BASE_URL}/superops/webhook`);

  let state = loadState();

  state = await poll(state);
  saveState(state);
  console.log(`\n[Agent] Tracking ${Object.keys(state.ticketUpdatedTimes).length} tickets | total in SuperOps: ${state.lastKnownTotal}`);

  setInterval(async () => {
    state = await poll(state);
    saveState(state);
  }, POLL_MS);
}

main().catch(err => {
  console.error('[Agent] Fatal:', err.message);
  process.exit(1);
});
