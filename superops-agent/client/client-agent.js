const si = require('systeminformation');
const http = require('http');
const https = require('https');
const os = require('os');

// Configuration
const API_URL = process.env.VEGAOPS_API_URL || 'http://localhost:8084'; // Asset Service URL
const API_KEY = process.env.VEGAOPS_API_KEY || 'optional-client-secret';

async function collectData() {
    try {
        console.log('Collecting system information...');
        
        const [cpu, mem, system, osInfo, diskLayout, graphics, networkInterfaces, uuid] = await Promise.all([
            si.cpu(),
            si.mem(),
            si.system(),
            si.osInfo(),
            si.diskLayout(),
            si.graphics(),
            si.networkInterfaces(),
            si.uuid()
        ]);

        const username = os.userInfo().username;

        const payload = {
            hostname: os.hostname(),
            serialNumber: system.serial || uuid.os || 'UNKNOWN',
            manufacturer: system.manufacturer,
            model: system.model,
            uuid: uuid.os,
            
            // User linkage
            username: username,
            domain: osInfo.fqdn,

            // Hardware Specs
            cpu: {
                manufacturer: cpu.manufacturer,
                brand: cpu.brand,
                cores: cpu.cores,
                speed: cpu.speed,
            },
            memory: {
                total: mem.total,
                free: mem.free,
                used: mem.used,
            },
            os: {
                platform: osInfo.platform,
                distro: osInfo.distro,
                release: osInfo.release,
                arch: osInfo.arch,
            },
            disks: diskLayout.map(d => ({
                device: d.device,
                type: d.type,
                name: d.name,
                size: d.size
            })),
            gpu: graphics.controllers.map(g => ({
                model: g.model,
                vram: g.vram,
            })),
            network: Array.isArray(networkInterfaces) ? networkInterfaces.map(n => ({
                iface: n.iface,
                ip4: n.ip4,
                mac: n.mac
            })) : []
        };

        return payload;
    } catch (error) {
        console.error('Error collecting data:', error);
        return null;
    }
}

function sendData(data) {
    if (!data) return;

    const url = new URL(`${API_URL}/api/local-assets/sync`);
    const lib = url.protocol === 'https:' ? https : http;
    
    const body = JSON.stringify(data);
    
    const options = {
        method: 'POST',
        headers: {
            'Content-Type': 'application/json',
            'Content-Length': Buffer.byteLength(body),
            'X-Client-Secret': API_KEY
        }
    };

    console.log(`Sending data to ${url.href}...`);

    const req = lib.request(url, (res) => {
        let responseBody = '';
        res.on('data', (chunk) => responseBody += chunk);
        res.on('end', () => {
            console.log(`Server responded with status: ${res.statusCode}`);
            if (res.statusCode >= 200 && res.statusCode < 300) {
                console.log('Sync successful:', responseBody);
            } else {
                console.error('Sync failed:', responseBody);
            }
        });
    });

    req.on('error', (e) => {
        console.error(`Problem with request: ${e.message}`);
    });

    req.write(body);
    req.end();
}

// Run immediately then exit (can be scheduled)
collectData().then(sendData);
