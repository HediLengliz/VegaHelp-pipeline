const https = require('https');
const fs    = require('fs');
const path  = require('path');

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

const API_KEY   = process.env.SUPEROPS_API_KEY;
const SUBDOMAIN = process.env.SUPEROPS_SUBDOMAIN;

const body = JSON.stringify({
  query: `{
    __schema {
      types {
        name kind
        fields { name type { name kind ofType { name kind ofType { name kind } } } }
        inputFields { name type { name kind ofType { name kind ofType { name kind } } } }
        enumValues { name }
      }
    }
  }`
});

const req = https.request({
  hostname: 'api.superops.ai', path: '/msp', method: 'POST',
  headers: {
    'Content-Type':      'application/json',
    'Authorization':     'Bearer ' + API_KEY,
    'CustomerSubDomain': SUBDOMAIN,
    'Content-Length':    Buffer.byteLength(body),
  }
}, res => {
  let d = '';
  res.on('data', c => d += c);
  res.on('end', () => {
    const r = JSON.parse(d);
    const types = (r && r.data && r.data.__schema && r.data.__schema.types) || [];

    const interestingNames = [
      'SortInput', 'RuleConditionInput', 'ConditionInput',
      'WebhookSubscriptionEventType', 'WebhookSubscriptionStatus',
      'WebhookSubscriptionStatusInput', 'WebhookSubscriptionEvent',
      'WebhookSubscriptionEventInput', 'ListInfoInput',
    ];

    types.filter(t => interestingNames.includes(t.name)).forEach(t => {
      console.log('\n=== ' + t.name + ' (' + t.kind + ') ===');
      const fields = t.inputFields || t.fields || [];
      if (fields.length) {
        fields.forEach(f => {
          const type = resolveTypeName(f.type);
          console.log('  ' + f.name + ' : ' + type);
        });
      }
      if (t.enumValues && t.enumValues.length) {
        t.enumValues.forEach(v => console.log('  ENUM:', v.name));
      }
    });

    // Also show WebhookSubscription event types enum
    const eventEnum = types.find(t => t.name === 'WebhookSubscriptionEventType' || (t.name && t.name.toLowerCase().includes('eventtype') && t.kind === 'ENUM'));
    if (eventEnum) {
      console.log('\n=== Event Types (enum) ===');
      (eventEnum.enumValues || []).forEach(v => console.log(' -', v.name));
    }
  });
});

function resolveTypeName(type) {
  if (!type) return 'unknown';
  if (type.name) return type.name;
  if (type.ofType) return type.kind + '<' + resolveTypeName(type.ofType) + '>';
  return type.kind || 'unknown';
}

req.on('error', e => console.error('Request error:', e.message));
req.write(body);
req.end();
