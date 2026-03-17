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
      queryType { fields { name description } }
      mutationType { fields { name description } }
      subscriptionType { name fields { name description } }
      types {
        name
        kind
        fields {
          name
          type { name kind ofType { name kind } }
        }
        inputFields {
          name
          type { name kind ofType { name kind } }
        }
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
    const schema = r && r.data && r.data.__schema;
    if (!schema) { console.log('Error:', JSON.stringify(r)); return; }

    console.log('=== QUERIES ===');
    (schema.queryType && schema.queryType.fields || []).forEach(f => {
      console.log(' -', f.name);
    });

    console.log('\n=== MUTATIONS ===');
    (schema.mutationType && schema.mutationType.fields || []).forEach(f => {
      console.log(' -', f.name, f.description ? '(' + f.description + ')' : '');
    });

    console.log('\n=== SUBSCRIPTIONS ===');
    if (schema.subscriptionType && schema.subscriptionType.fields) {
      schema.subscriptionType.fields.forEach(f => console.log(' -', f.name));
    } else {
      console.log(' (none)');
    }

    // Print ListInfoInput fields
    console.log('\n=== ListInfoInput fields ===');
    const listInfoType = (schema.types || []).find(t => t.name === 'ListInfoInput');
    if (listInfoType && listInfoType.inputFields) {
      listInfoType.inputFields.forEach(f => {
        const typeName = (f.type && (f.type.name || (f.type.ofType && f.type.ofType.name))) || 'unknown';
        console.log(' -', f.name, ':', typeName);
      });
    } else {
      console.log(' (not found)');
    }

    // Print TicketFilterInput if it exists
    console.log('\n=== TicketFilterInput / filter types ===');
    (schema.types || []).filter(t => t.name && t.name.toLowerCase().includes('filter')).forEach(t => {
      console.log(' Type:', t.name);
      (t.inputFields || []).forEach(f => {
        const typeName = (f.type && (f.type.name || (f.type.ofType && f.type.ofType.name))) || 'unknown';
        console.log('   -', f.name, ':', typeName);
      });
    });

    // Print webhook-related mutations/queries
    console.log('\n=== Webhook-related types ===');
    (schema.types || []).filter(t => t.name && t.name.toLowerCase().includes('webhook')).forEach(t => {
      console.log(' Type:', t.name, '| kind:', t.kind);
      (t.fields || t.inputFields || []).forEach(f => console.log('   -', f.name));
    });
  });
});
req.on('error', e => console.error('Request error:', e.message));
req.write(body);
req.end();
