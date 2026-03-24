#!/usr/bin/env node
/**
 * VegaOps Device Agent  v2.0
 * ─────────────────────────────────────────────────────────────────────────────
 * Runs as a background service on the user's machine.
 * Exposes a local HTTP server on http://127.0.0.1:7777 so the VegaOps
 * web app can read real-time hardware data without any browser limitations.
 *
 * Endpoints:
 *   GET  /api/status          — agent health check
 *   GET  /api/hardware        — full hardware snapshot (cached 30s)
 *   GET  /api/hardware/live   — live CPU/RAM/disk/battery/network
 *
 * On startup and every SYNC_INTERVAL_MS it POSTs data to the VegaOps backend.
 *
 * Install:
 *   Windows : install-windows.bat   (adds Windows Task Scheduler on-login task)
 *   Linux   : install-linux.sh      (installs systemd user service)
 */

'use strict';

const http    = require('http');
const https   = require('https');
const si      = require('systeminformation');
const os      = require('os');
const { exec }      = require('child_process');
const { promisify } = require('util');
const execAsync = promisify(exec);

// ── Config ────────────────────────────────────────────────────────────────────
const PORT           = parseInt(process.env.VEGAOPS_AGENT_PORT  || '7777');
const VEGAOPS_API    = process.env.VEGAOPS_API_URL               || 'http://localhost:8084';
const SYNC_INTERVAL  = parseInt(process.env.SYNC_INTERVAL_MS    || '1800000');  // 30 min
const AGENT_VERSION  = '2.0.0';

// ── Platform helpers ──────────────────────────────────────────────────────────
const isWindows = process.platform === 'win32';
const isLinux   = process.platform === 'linux';
const isMac     = process.platform === 'darwin';

// ── BitLocker (Windows only) ──────────────────────────────────────────────────
async function getBitLocker() {
  if (!isWindows) return null;
  try {
    const { stdout } = await execAsync(
      'powershell -NoProfile -NonInteractive -Command "' +
      'Get-BitLockerVolume | Select-Object MountPoint,VolumeStatus,ProtectionStatus,' +
      'EncryptionMethod,EncryptionPercentage,LockStatus | ConvertTo-Json -Depth 2"',
      { timeout: 15000 }
    );
    const raw = JSON.parse(stdout.trim());
    return Array.isArray(raw) ? raw : [raw];
  } catch (e) {
    console.warn('[bitlocker] Could not read BitLocker status:', e.message);
    return null;
  }
}

// ── Installed applications ────────────────────────────────────────────────────
async function getInstalledApps() {
  try {
    if (isWindows) {
      // Query both 64-bit and 32-bit uninstall registry keys
      const { stdout } = await execAsync(
        'powershell -NoProfile -NonInteractive -Command "' +
        '$keys = @(' +
        '\'HKLM:\\Software\\Microsoft\\Windows\\CurrentVersion\\Uninstall\\*\',' +
        '\'HKLM:\\Software\\Wow6432Node\\Microsoft\\Windows\\CurrentVersion\\Uninstall\\*\',' +
        '\'HKCU:\\Software\\Microsoft\\Windows\\CurrentVersion\\Uninstall\\*\'' +
        '); ' +
        'Get-ItemProperty $keys -ErrorAction SilentlyContinue | ' +
        'Where-Object { $_.DisplayName } | ' +
        'Select-Object DisplayName,DisplayVersion,Publisher,InstallDate | ' +
        'Sort-Object DisplayName | ' +
        'ConvertTo-Json -Depth 2"',
        { timeout: 30000 }
      );
      const raw = JSON.parse(stdout.trim());
      const apps = (Array.isArray(raw) ? raw : [raw]).filter(a => a.DisplayName);
      return apps.map(a => ({
        name:      a.DisplayName,
        version:   a.DisplayVersion  || null,
        publisher: a.Publisher       || null,
        installDate: a.InstallDate   || null,
      }));
    }

    if (isLinux) {
      try {
        // Debian/Ubuntu
        const { stdout } = await execAsync(
          'dpkg-query -W -f=\'${Package}\\t${Version}\\t${Maintainer}\\n\'',
          { timeout: 15000 }
        );
        return stdout.trim().split('\n').filter(Boolean).map(l => {
          const [name, version, publisher] = l.split('\t');
          return { name, version, publisher: publisher || null, installDate: null };
        });
      } catch {
        try {
          // RHEL/Fedora
          const { stdout } = await execAsync(
            'rpm -qa --queryformat \'%{NAME}\\t%{VERSION}\\t%{VENDOR}\\n\'',
            { timeout: 15000 }
          );
          return stdout.trim().split('\n').filter(Boolean).map(l => {
            const [name, version, publisher] = l.split('\t');
            return { name, version, publisher: publisher || null, installDate: null };
          });
        } catch { return []; }
      }
    }

    if (isMac) {
      const { stdout } = await execAsync(
        'system_profiler SPApplicationsDataType -json',
        { timeout: 30000 }
      );
      const data = JSON.parse(stdout);
      return (data.SPApplicationsDataType || []).map(a => ({
        name:      a._name,
        version:   a.version        || null,
        publisher: a.obtained_from  || null,
        installDate: null,
      }));
    }

    return [];
  } catch (e) {
    console.warn('[apps] Failed to list installed apps:', e.message);
    return [];
  }
}

// ── Windows uptime / last-boot ────────────────────────────────────────────────
async function getLastBootTime() {
  if (!isWindows) return null;
  try {
    const { stdout } = await execAsync(
      'powershell -NoProfile -NonInteractive -Command ' +
      '"(Get-CimInstance Win32_OperatingSystem).LastBootUpTime | ' +
      'Get-Date -Format \'o\'"',
      { timeout: 8000 }
    );
    return stdout.trim();
  } catch { return null; }
}

// ── CPU temperature (best-effort) ─────────────────────────────────────────────
async function getCpuTemperature() {
  try {
    const temp = await si.cpuTemperature();
    return temp.main > 0 ? temp : null;
  } catch { return null; }
}

// ── Full hardware snapshot ────────────────────────────────────────────────────
async function collectFullSnapshot() {
  console.log('[agent] Collecting full hardware snapshot...');

  const [
    cpu, cpuSpeed, cpuLoad,
    mem, osInfo,
    diskLayout, fsSize,
    graphics,
    networkIfaces,
    netStats,
    battery,
    system, uuid,
    time,
    cpuTemp,
  ] = await Promise.all([
    si.cpu(),
    si.cpuCurrentSpeed(),
    si.currentLoad(),
    si.mem(),
    si.osInfo(),
    si.diskLayout(),
    si.fsSize(),
    si.graphics(),
    si.networkInterfaces(),
    si.networkStats('*').catch(() => []),
    si.battery(),
    si.system(),
    si.uuid(),
    si.time(),
    getCpuTemperature(),
  ]);

  // Platform-specific: BitLocker + installed apps + last boot (run in parallel)
  const [bitlocker, installedApps, lastBootTime] = await Promise.all([
    getBitLocker(),
    getInstalledApps(),
    getLastBootTime(),
  ]);

  const snapshot = {
    agentVersion:  AGENT_VERSION,
    collectedAt:   new Date().toISOString(),
    hostname:      os.hostname(),
    serialNumber:  system.serial || uuid.os || 'UNKNOWN',
    manufacturer:  system.manufacturer,
    model:         system.model,
    uuid:          uuid.os,
    username:      os.userInfo().username,
    domain:        osInfo.fqdn,

    // ── CPU ───────────────────────────────────────────────────────────────────
    cpu: {
      manufacturer:  cpu.manufacturer,
      brand:         cpu.brand,
      family:        cpu.family,
      model:         cpu.model,
      stepping:      cpu.stepping,
      revision:      cpu.revision,
      socket:        cpu.socket,
      cores:         cpu.cores,
      physicalCores: cpu.physicalCores,
      processors:    cpu.processors,
      speedGHz:      cpuSpeed.avg,
      speedMin:      cpuSpeed.min,
      speedMax:      cpuSpeed.max,
      cache:         cpu.cache,          // { l1d, l1i, l2, l3 }
      temperature:   cpuTemp?.main || null,
      // Live
      loadPercent:   Math.round(cpuLoad.currentLoad * 10) / 10,
      loadUser:      Math.round(cpuLoad.currentLoadUser * 10) / 10,
      loadSystem:    Math.round(cpuLoad.currentLoadSystem * 10) / 10,
      loadIdle:      Math.round(cpuLoad.currentLoadIdle * 10) / 10,
      coreLoads:     cpuLoad.cpus?.map(c => Math.round(c.load * 10) / 10) || [],
    },

    // ── Memory ────────────────────────────────────────────────────────────────
    memory: {
      totalBytes:    mem.total,
      usedBytes:     mem.used,
      freeBytes:     mem.free,
      activeBytes:   mem.active,
      buffersBytes:  mem.buffers,
      cachedBytes:   mem.cached,
      swapTotalBytes: mem.swaptotal,
      swapUsedBytes:  mem.swapused,
      usedPercent:   Math.round((mem.used / mem.total) * 1000) / 10,
    },

    // ── OS ───────────────────────────────────────────────────────────────────
    os: {
      platform:     osInfo.platform,
      distro:       osInfo.distro,
      release:      osInfo.release,
      codename:     osInfo.codename,
      kernel:       osInfo.kernel,
      arch:         osInfo.arch,
      hostname:     osInfo.hostname,
      fqdn:         osInfo.fqdn,
      build:        osInfo.build,
      servicepack:  osInfo.servicepack,
      uefi:         osInfo.uefi,
      hypervisor:   osInfo.hypervisor,
      uptimeSeconds: time.uptime,
      lastBootTime:  lastBootTime,
    },

    // ── Physical disks ────────────────────────────────────────────────────────
    disks: diskLayout.map(d => ({
      device:        d.device,
      type:          d.type,          // SSD, HDD, NVMe
      name:          d.name,
      vendor:        d.vendor,
      sizeBytes:     d.size,
      interfaceType: d.interfaceType,
      serialNum:     d.serialNum,
      smartStatus:   d.smartStatus,
      temperature:   d.temperature,
      firmwareRevision: d.firmwareRevision,
    })),

    // ── Partitions / volumes ──────────────────────────────────────────────────
    partitions: fsSize.map(p => ({
      fs:          p.fs,
      type:        p.type,
      sizeBytes:   p.size,
      usedBytes:   p.used,
      available:   p.available,
      usedPercent: p.use,
      mount:       p.mount,
      rw:          p.rw,
    })),

    // ── GPU ───────────────────────────────────────────────────────────────────
    gpu: graphics.controllers.map(g => ({
      vendor:         g.vendor,
      model:          g.model,
      bus:            g.bus,
      vramMB:         g.vram,
      vramDynamic:    g.vramDynamic,
      driverVersion:  g.driverVersion,
      driverDate:     g.driverDate,
      currentResX:    g.currentResX,
      currentResY:    g.currentResY,
      currentRefreshRate: g.currentRefreshRate,
      temperatureC:   g.temperatureGpu || null,
      utilizationGpu: g.utilizationGpu || null,
    })),

    // ── Displays ─────────────────────────────────────────────────────────────
    displays: (graphics.displays || []).map(d => ({
      vendor:      d.vendor,
      model:       d.model,
      connection:  d.connection,
      sizeX:       d.sizeX,
      sizeY:       d.sizeY,
      resolutionX: d.resolutionX,
      resolutionY: d.resolutionY,
      refreshRate: d.currentRefreshRate,
      builtin:     d.builtin,
    })),

    // ── Network interfaces ────────────────────────────────────────────────────
    network: (Array.isArray(networkIfaces) ? networkIfaces : []).map(n => ({
      iface:     n.iface,
      ip4:       n.ip4,
      ip4subnet: n.ip4subnet,
      ip6:       n.ip6,
      mac:       n.mac,
      type:      n.type,       // wireless, wired
      duplex:    n.duplex,
      mtu:       n.mtu,
      speedMbps: n.speed,
      dhcp:      n.dhcp,
      dnsSuffix: n.dnsSuffix,
      ieee8021xAuth: n.ieee8021xAuth,
      operstate: n.operstate,
      virtual:   n.virtual,
    })).filter(n => n.ip4 || n.ip6),

    // ── Network I/O stats ─────────────────────────────────────────────────────
    networkStats: (Array.isArray(netStats) ? netStats : []).map(s => ({
      iface:       s.iface,
      rxBytes:     s.rx_bytes,
      txBytes:     s.tx_bytes,
      rxSec:       s.rx_sec,
      txSec:       s.tx_sec,
      operstate:   s.operstate,
      ms:          s.ms,
    })),

    // ── Battery ───────────────────────────────────────────────────────────────
    battery: battery.hasBattery ? {
      hasBattery:        true,
      percent:           battery.percent,
      isCharging:        battery.isCharging,
      isOnAC:            battery.acConnected,
      timeRemainingMins: battery.timeRemaining,
      cycleCount:        battery.cycleCount,
      designedCapacity:  battery.designedCapacity,
      maxCapacity:       battery.maxCapacity,
      currentCapacity:   battery.currentCapacity,
      voltage:           battery.voltage,
      manufacturer:      battery.manufacturer,
      model:             battery.model,
      type:              battery.type,
      serial:            battery.serial,
      healthPercent: (battery.maxCapacity && battery.designedCapacity && battery.designedCapacity > 0)
        ? Math.round((battery.maxCapacity / battery.designedCapacity) * 100)
        : null,
    } : { hasBattery: false },

    // ── BitLocker (Windows only) ──────────────────────────────────────────────
    bitlocker: bitlocker,

    // ── Installed applications ────────────────────────────────────────────────
    installedApps: installedApps,
  };

  console.log(
    `[agent] Snapshot complete — ` +
    `CPU: ${snapshot.cpu.loadPercent}% | ` +
    `RAM: ${snapshot.memory.usedPercent}% | ` +
    `Disks: ${snapshot.disks.length} | ` +
    `Apps: ${snapshot.installedApps.length}`
  );

  return snapshot;
}

// ── Live metrics (fast, no expensive calls) ───────────────────────────────────
async function collectLiveMetrics() {
  const [cpuLoad, mem, fsSize, netStats, battery, cpuTemp] = await Promise.all([
    si.currentLoad(),
    si.mem(),
    si.fsSize(),
    si.networkStats('*').catch(() => []),
    si.battery(),
    getCpuTemperature(),
  ]);

  return {
    collectedAt: new Date().toISOString(),
    cpu: {
      loadPercent:  Math.round(cpuLoad.currentLoad * 10) / 10,
      loadUser:     Math.round(cpuLoad.currentLoadUser * 10) / 10,
      loadSystem:   Math.round(cpuLoad.currentLoadSystem * 10) / 10,
      loadIdle:     Math.round(cpuLoad.currentLoadIdle * 10) / 10,
      coreLoads:    cpuLoad.cpus?.map(c => Math.round(c.load * 10) / 10) || [],
      temperatureC: cpuTemp?.main || null,
    },
    memory: {
      totalBytes:  mem.total,
      usedBytes:   mem.used,
      freeBytes:   mem.free,
      usedPercent: Math.round((mem.used / mem.total) * 1000) / 10,
      swapUsedBytes:  mem.swapused,
      swapTotalBytes: mem.swaptotal,
    },
    partitions: fsSize.map(p => ({
      fs:          p.fs,
      mount:       p.mount,
      sizeBytes:   p.size,
      usedBytes:   p.used,
      available:   p.available,
      usedPercent: p.use,
    })),
    network: (Array.isArray(netStats) ? netStats : []).map(s => ({
      iface:     s.iface,
      rxSec:     s.rx_sec,
      txSec:     s.tx_sec,
      operstate: s.operstate,
    })),
    battery: battery.hasBattery ? {
      percent:    battery.percent,
      isCharging: battery.isCharging,
      isOnAC:     battery.acConnected,
      timeRemainingMins: battery.timeRemaining,
    } : null,
  };
}

// ── HTTP helpers ──────────────────────────────────────────────────────────────
const CORS = {
  'Access-Control-Allow-Origin':  '*',
  'Access-Control-Allow-Methods': 'GET, OPTIONS',
  'Access-Control-Allow-Headers': 'Content-Type, Authorization',
  'Content-Type':                 'application/json',
};

function respond(res, status, body) {
  Object.entries(CORS).forEach(([k, v]) => res.setHeader(k, v));
  res.writeHead(status);
  res.end(JSON.stringify(body));
}

// ── Snapshot cache ────────────────────────────────────────────────────────────
let snapshotCache   = null;
let snapshotCacheTs = 0;
const CACHE_TTL_MS  = 30_000; // 30 seconds

// ── HTTP Server ───────────────────────────────────────────────────────────────
const server = http.createServer(async (req, res) => {
  // CORS preflight
  if (req.method === 'OPTIONS') {
    Object.entries(CORS).forEach(([k, v]) => res.setHeader(k, v));
    res.writeHead(204); res.end();
    return;
  }

  const path = new URL(req.url, `http://localhost`).pathname;

  // ── GET /api/status ───────────────────────────────────────────────────────
  if (req.method === 'GET' && path === '/api/status') {
    respond(res, 200, {
      status:       'running',
      version:      AGENT_VERSION,
      platform:     process.platform,
      hostname:     os.hostname(),
      username:     os.userInfo().username,
      snapshotAge:  snapshotCache ? Date.now() - snapshotCacheTs : null,
      uptime:       process.uptime(),
    });
    return;
  }

  // ── GET /api/hardware ─────────────────────────────────────────────────────
  if (req.method === 'GET' && path === '/api/hardware') {
    try {
      const now = Date.now();
      if (!snapshotCache || now - snapshotCacheTs > CACHE_TTL_MS) {
        snapshotCache   = await collectFullSnapshot();
        snapshotCacheTs = now;
      }
      respond(res, 200, snapshotCache);
    } catch (e) {
      console.error('[agent] /api/hardware error:', e.message);
      respond(res, 500, { error: e.message });
    }
    return;
  }

  // ── GET /api/hardware/live ────────────────────────────────────────────────
  if (req.method === 'GET' && path === '/api/hardware/live') {
    try {
      const live = await collectLiveMetrics();
      respond(res, 200, live);
    } catch (e) {
      respond(res, 500, { error: e.message });
    }
    return;
  }

  res.writeHead(404); res.end(JSON.stringify({ error: 'Not found' }));
});

// ── Backend sync ──────────────────────────────────────────────────────────────
async function syncToBackend() {
  if (!VEGAOPS_API || VEGAOPS_API === 'disabled') return;

  try {
    const data = snapshotCache && (Date.now() - snapshotCacheTs < CACHE_TTL_MS)
      ? snapshotCache
      : await collectFullSnapshot();

    if (data !== snapshotCache) {
      snapshotCache   = data;
      snapshotCacheTs = Date.now();
    }

    const body = JSON.stringify(data);
    const target = new URL(`${VEGAOPS_API}/api/local-assets/sync`);
    const lib    = target.protocol === 'https:' ? https : http;

    await new Promise((resolve, reject) => {
      const req = lib.request(target, {
        method:  'POST',
        headers: {
          'Content-Type':   'application/json',
          'Content-Length': Buffer.byteLength(body),
        },
      }, (res) => {
        let buf = '';
        res.on('data', d => buf += d);
        res.on('end', () => {
          console.log(`[sync] Backend ${target.host} responded: ${res.statusCode}`);
          resolve();
        });
      });
      req.on('error', reject);
      req.setTimeout(10000, () => { req.destroy(new Error('Timeout')); });
      req.write(body);
      req.end();
    });
  } catch (e) {
    console.warn('[sync] Backend sync failed (will retry):', e.message);
  }
}

// ── Start ──────────────────────────────────────────────────────────────────────
server.listen(PORT, '127.0.0.1', async () => {
  console.log(`╔══════════════════════════════════════════════════╗`);
  console.log(`║   VegaOps Device Agent v${AGENT_VERSION}                  ║`);
  console.log(`╠══════════════════════════════════════════════════╣`);
  console.log(`║  Listening : http://127.0.0.1:${PORT}             ║`);
  console.log(`║  Platform  : ${process.platform.padEnd(34)}║`);
  console.log(`║  Hostname  : ${os.hostname().substring(0,34).padEnd(34)}║`);
  console.log(`║  Backend   : ${VEGAOPS_API.substring(0,34).padEnd(34)}║`);
  console.log(`╚══════════════════════════════════════════════════╝`);

  // Initial sync (non-blocking)
  syncToBackend().catch(e => console.warn('[startup sync]', e.message));

  // Periodic backend sync
  setInterval(() => {
    syncToBackend().catch(e => console.warn('[periodic sync]', e.message));
  }, SYNC_INTERVAL);
});

server.on('error', (e) => {
  if (e.code === 'EADDRINUSE') {
    console.error(`[agent] Port ${PORT} is already in use. Another agent instance may be running.`);
    process.exit(1);
  }
  throw e;
});

process.on('SIGTERM', () => { server.close(); process.exit(0); });
process.on('SIGINT',  () => { server.close(); process.exit(0); });
