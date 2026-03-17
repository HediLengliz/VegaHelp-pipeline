#!/usr/bin/env node
/**
 * Registers (or updates) a VegaOps webhook subscription in SuperOps via API.
 *
 * Usage:
 *   node register-webhook.js <public-webhook-url>
 *
 * Examples:
 *   node register-webhook.js https://abc123.ngrok.io/superops/webhook
 *   node register-webhook.js https://vegaops.company.local/superops/webhook
 *
 * What it does:
 *  1. Lists existing webhook subscriptions
 *  2. If one already points to the given URL → updates it (enables it + adds any missing events)
 *  3. If none exist for this URL → creates a new subscription
 *
 * Registered events: TICKET_CREATED, TICKET_UPDATED, TICKET_DELETED,
 *                    TICKET_REPLY_RECEIVED, TICKET_REPLY_SENT
 */

const https = require('https');
const fs    = require('fs');
const path  = require('path');

// Load .env
const envPath = path.join(__dirname, '.env');
if (fs.existsSync(envPath)) {
  fs.readFileSync(envPath, 'utf8').split('\n').forEach(line => {
    const eq = line.indexOf('='); if (eq < 1) return;
    const k = line.slice(0, eq).trim(), v = line.slice(eq + 1).trim();
    if (k && v && !process.env[k]) process.env[k] = v;
  });
}

const API_KEY   = process.env.SUPEROPS_API_KEY;
const SUBDOMAIN = process.env.SUPEROPS_SUBDOMAIN;

if (!API_KEY || !SUBDOMAIN) {
  console.error('SUPEROPS_API_KEY and SUPEROPS_SUBDOMAIN required in .env');
  process.exit(1);
}

const webhookUrl = process.argv[2];
if (!webhookUrl) {
  console.error('Usage: node register-webhook.js <public-webhook-url>');
  console.error('Example: node register-webhook.js https://tomasa-unexploded-shirley.ngrok-free.dev/superops/webhook');
  process.exit(1);
}

const TICKET_EVENTS = [
  'TICKET_CREATED',
  'TICKET_UPDATED',
  'TICKET_DELETED',
  'TICKET_REPLY_RECEIVED',
  'TICKET_REPLY_SENT',
];

function gql(query, variables) {
  return new Promise((resolve, reject) => {
    const body = JSON.stringify({ query, variables });
    const req = https.request({
      hostname: 'api.superops.ai', path: '/msp', method: 'POST',
      headers: {
        'Content-Type':      'application/json',
        'Authorization':     'Bearer ' + API_KEY,
        'CustomerSubDomain': SUBDOMAIN,
        'Content-Length':    Buffer.byteLength(body),
      }
    }, res => {
      let d = ''; res.on('data', c => d += c);
      res.on('end', () => {
        const r = JSON.parse(d);
        if (r.errors) reject(new Error(r.errors.map(e => e.message).join('; ')));
        else resolve(r.data);
      });
    });
    req.on('error', reject);
    req.write(body); req.end();
  });
}

async function main() {
  console.log('[Webhook] Target URL:', webhookUrl);
  console.log('[Webhook] Subdomain :', SUBDOMAIN);

  // 1. List existing subscriptions
  const listData = await gql(`{
    getWebhookSubscriptionList(input: { pageSize: 50 }) {
      webhookSubscriptions {
        webhookSubscriptionId
        webhookUrl
        status
        events { eventType }
      }
    }
  }`);

  const existing = (listData.getWebhookSubscriptionList.webhookSubscriptions || [])
    .find(s => s.webhookUrl === webhookUrl);

  if (existing) {
    console.log('[Webhook] Found existing subscription:', existing.webhookSubscriptionId, '(status:', existing.status + ')');
    const existingEvents = (existing.events || []).map(e => e.eventType);
    const missingEvents  = TICKET_EVENTS.filter(e => !existingEvents.includes(e));

    if (existing.status === 'ENABLED' && missingEvents.length === 0) {
      console.log('[Webhook] Already ENABLED with all required events. Nothing to do.');
      console.log('[Webhook] Events:', existingEvents.join(', '));
      return;
    }

    // Update: enable + add missing events
    const updateData = await gql(`
      mutation updateWebhookSubscription($input: UpdateWebhookSubscriptionInput!) {
        updateWebhookSubscription(input: $input) {
          webhookSubscriptionId
          status
          events { eventType }
          signingSecret
        }
      }
    `, {
      input: {
        webhookSubscriptionId: existing.webhookSubscriptionId,
        status:     'ENABLED',
        addEvents:  missingEvents.length > 0 ? missingEvents.map(e => ({ eventType: e })) : undefined,
      }
    });

    const updated = updateData.updateWebhookSubscription;
    console.log('[Webhook] Updated subscription', updated.webhookSubscriptionId);
    console.log('[Webhook] Status:', updated.status);
    console.log('[Webhook] Events:', (updated.events || []).map(e => e.eventType).join(', '));
    console.log('[Webhook] Signing secret:', updated.signingSecret || '(not shown)');
  } else {
    // 2. Create new subscription
    console.log('[Webhook] No existing subscription found — creating...');

    const createData = await gql(`
      mutation createWebhookSubscription($input: CreateWebhookSubscriptionInput!) {
        createWebhookSubscription(input: $input) {
          webhookSubscriptionId
          webhookUrl
          status
          events { eventType }
          signingSecret
        }
      }
    `, {
      input: {
        webhookUrl:  webhookUrl,
        description: 'VegaOps ticket sync webhook',
        status:      'ENABLED',
        addEvents:   TICKET_EVENTS.map(e => ({ eventType: e })),
      }
    });

    const created = createData.createWebhookSubscription;
    console.log('[Webhook] Created subscription:', created.webhookSubscriptionId);
    console.log('[Webhook] URL:', created.webhookUrl);
    console.log('[Webhook] Status:', created.status);
    console.log('[Webhook] Events:', (created.events || []).map(e => e.eventType).join(', '));
    console.log('[Webhook] Signing secret:', created.signingSecret || '(not shown)');
    console.log('\n[Webhook] Done! SuperOps will now push ticket events to your backend in real-time.');
  }
}

main().catch(err => {
  console.error('[Webhook] Error:', err.message);
  process.exit(1);
});
