const https = require('https');
const fs = require('fs'), path = require('path');
const envPath = path.join(__dirname, '.env');
if (fs.existsSync(envPath)) {
  fs.readFileSync(envPath, 'utf8').split('\n').forEach(line => {
    const eq = line.indexOf('='); if (eq < 1) return;
    const k = line.slice(0, eq).trim(), v = line.slice(eq + 1).trim();
    if (k && v && !process.env[k]) process.env[k] = v;
  });
}

const body = JSON.stringify({
  query: `query getTicketList($input: ListInfoInput!) {
    getTicketList(input: $input) {
      tickets { ticketId displayId subject status updatedTime }
      listInfo { totalCount }
    }
  }`,
  variables: {
    input: {
      pageSize: 5,
      sort: [{ attribute: 'updatedTime', order: 'DESC' }]
    }
  }
});

const req = https.request({
  hostname: 'api.superops.ai', path: '/msp', method: 'POST',
  headers: {
    'Content-Type': 'application/json',
    'Authorization': 'Bearer ' + process.env.SUPEROPS_API_KEY,
    'CustomerSubDomain': process.env.SUPEROPS_SUBDOMAIN,
    'Content-Length': Buffer.byteLength(body)
  }
}, res => {
  let d = ''; res.on('data', c => d += c); res.on('end', () => {
    const r = JSON.parse(d);
    if (r.errors) { console.log('ERRORS:', JSON.stringify(r.errors)); return; }
    const t = r.data.getTicketList;
    console.log('Total tickets in SuperOps:', t.listInfo.totalCount);
    console.log('Most recently updated tickets:');
    t.tickets.forEach(tk => console.log(' ', tk.displayId, tk.status, tk.updatedTime, '-', tk.subject));
  });
});
req.write(body); req.end();
