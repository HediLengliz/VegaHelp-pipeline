import React, { useState, useEffect, useMemo } from "react";
import {
  PieChart,
  Pie,
  Cell,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  RadialBarChart,
  RadialBar,
} from "recharts";
import {
  Typography,
  Chip,
  Button,
  Spinner,
  Input,
} from "@material-tailwind/react";
import {
  CpuChipIcon,
  ArrowPathIcon,
  ComputerDesktopIcon,
  CircleStackIcon,
  SignalIcon,
  ServerStackIcon,
  ClockIcon,
  ExclamationTriangleIcon,
  MagnifyingGlassIcon,
  WifiIcon,
  CommandLineIcon,
} from "@heroicons/react/24/outline";
import {
  CheckCircleIcon,
  XCircleIcon,
} from "@heroicons/react/24/solid";
import { useAuth } from "@/contexts/AuthContext";
import { useAssetMonitor } from "@/hooks/useAssetMonitor";

// Brand Colors
const COLORS = {
  primary: "#207ba7",
  primaryDark: "#1a6386",
  primaryLight: "#38a4d8",
  success: "#22c55e",
  warning: "#f59e0b",
  danger: "#ef4444",
  info: "#3b82f6",
  purple: "#8b5cf6",
};

const GAUGE_COLORS = {
  low: "#22c55e",
  medium: "#f59e0b",
  high: "#ef4444",
};

function getGaugeColor(percent) {
  if (percent < 60) return GAUGE_COLORS.low;
  if (percent < 85) return GAUGE_COLORS.medium;
  return GAUGE_COLORS.high;
}

// Animated Counter
function AnimatedCounter({ value, duration = 1200, suffix = "", decimals = 0 }) {
  const [count, setCount] = useState(0);
  useEffect(() => {
    const prefersReducedMotion =
      typeof window !== "undefined" &&
      window.matchMedia &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    if (prefersReducedMotion) {
      setCount(parseFloat(Number(value || 0).toFixed(decimals)));
      return;
    }

    let startTime;
    let frame;
    const animate = (ts) => {
      if (!startTime) startTime = ts;
      const progress = Math.min((ts - startTime) / duration, 1);
      const ease = 1 - Math.pow(1 - progress, 4);
      setCount(parseFloat((ease * value).toFixed(decimals)));
      if (progress < 1) frame = requestAnimationFrame(animate);
    };
    frame = requestAnimationFrame(animate);
    return () => cancelAnimationFrame(frame);
  }, [value, duration, decimals]);
  return <span>{count}{suffix}</span>;
}

// Glass Card
function GlassCard({ children, className = "", glowColor = COLORS.primary }) {
  return (
    <div
      className={`relative overflow-hidden rounded-2xl backdrop-blur-xl
        bg-white dark:bg-gray-900/60
        border border-gray-200 dark:border-white/10
        shadow-lg dark:shadow-2xl ${className}`}
      style={{ boxShadow: `0 0 40px -10px ${glowColor}15, 0 4px 6px -1px rgba(0, 0, 0, 0.1)` }}
    >
      <div
        className="absolute inset-0 opacity-10 dark:opacity-30 pointer-events-none"
        style={{ background: `linear-gradient(135deg, ${glowColor}08 0%, transparent 50%, ${glowColor}04 100%)` }}
      />
      {children}
    </div>
  );
}

// Radial Gauge Card
function GaugeCard({ title, percent, label, sublabel, icon: Icon, color }) {
  const gaugeColor = color || getGaugeColor(percent);
  const data = [{ value: percent, fill: gaugeColor }];

  return (
    <GlassCard glowColor={gaugeColor} className="p-5">
      <div className="flex items-center justify-between">
        <div className="flex-1">
          <Typography variant="small" className="font-bold text-gray-500 dark:text-gray-400 uppercase tracking-widest text-xs mb-1">
            {title}
          </Typography>
          <div className="flex items-baseline gap-1">
            <Typography className="text-2xl font-black text-gray-900 dark:text-white">
              <AnimatedCounter value={percent} suffix="%" decimals={1} />
            </Typography>
          </div>
          {label && (
            <Typography variant="small" className="text-gray-500 dark:text-gray-400 mt-1 text-xs">
              {label}
            </Typography>
          )}
          {sublabel && (
            <Typography variant="small" className="text-gray-400 dark:text-gray-500 text-xs">
              {sublabel}
            </Typography>
          )}
        </div>
        <div className="relative w-20 h-20">
          <ResponsiveContainer width="100%" height="100%">
            <RadialBarChart
              cx="50%" cy="50%" innerRadius="70%" outerRadius="100%"
              barSize={8} data={data} startAngle={90} endAngle={-270}
            >
              <RadialBar
                dataKey="value" cornerRadius={10} background={{ fill: `${gaugeColor}20` }}
                clockWise
              />
            </RadialBarChart>
          </ResponsiveContainer>
          <div className="absolute inset-0 flex items-center justify-center">
            <Icon className="w-5 h-5" style={{ color: gaugeColor }} />
          </div>
        </div>
      </div>
    </GlassCard>
  );
}

// Info Card for hardware specs
function SpecCard({ title, icon: Icon, color = COLORS.primary, items }) {
  return (
    <GlassCard glowColor={color} className="p-5">
      <div className="flex items-center gap-2 mb-3">
        <div className="p-2 rounded-lg" style={{ backgroundColor: `${color}15` }}>
          <Icon className="w-4 h-4" style={{ color }} />
        </div>
        <Typography variant="small" className="font-bold text-gray-500 dark:text-gray-400 uppercase tracking-widest text-xs">
          {title}
        </Typography>
      </div>
      <div className="space-y-2">
        {items.map((item, i) => (
          <div key={i} className="flex justify-between items-center">
            <Typography variant="small" className="text-gray-500 dark:text-gray-400 text-xs">
              {item.label}
            </Typography>
            <Typography variant="small" className="font-semibold text-gray-800 dark:text-white text-xs text-right max-w-[60%] truncate">
              {item.value || "N/A"}
            </Typography>
          </div>
        ))}
      </div>
    </GlassCard>
  );
}

// Custom Chart Tooltip
function CustomTooltip({ active, payload, label }) {
  if (!active || !payload?.length) return null;
  return (
    <div className="bg-white dark:bg-gray-800 rounded-lg shadow-xl border border-gray-200 dark:border-gray-700 p-3">
      <p className="text-xs font-bold text-gray-700 dark:text-gray-300 mb-1">{label}</p>
      {payload.map((entry, i) => (
        <p key={i} className="text-xs" style={{ color: entry.color }}>
          {entry.name}: {typeof entry.value === "number" ? entry.value.toFixed(1) : entry.value}
        </p>
      ))}
    </div>
  );
}

// Format uptime
function formatUptime(seconds) {
  if (!seconds) return "N/A";
  const d = Math.floor(seconds / 86400);
  const h = Math.floor((seconds % 86400) / 3600);
  const m = Math.floor((seconds % 3600) / 60);
  if (d > 0) return `${d}d ${h}h ${m}m`;
  if (h > 0) return `${h}h ${m}m`;
  return `${m}m`;
}

function formatBytes(bytes) {
  if (!bytes || bytes === 0) return "0 B/s";
  const k = 1024;
  const sizes = ["B/s", "KB/s", "MB/s", "GB/s"];
  const i = Math.floor(Math.log(bytes) / Math.log(k));
  return parseFloat((bytes / Math.pow(k, i)).toFixed(1)) + " " + sizes[i];
}

// ==================== MAIN COMPONENT ====================

export function MyDevice() {
  const { userAsset } = useAuth();
  const assetId = userAsset?.assetId || localStorage.getItem("userAssetId");

  const {
    asset, summary, diskDetails, liveMetrics,
    software, softwareCount, lastUpdated,
    loading, error, refresh,
  } = useAssetMonitor(assetId, 5000, { triggerLiveMetricsOnLoad: true });

  const [softwareSearch, setSoftwareSearch] = useState("");
  const [isRefreshing, setIsRefreshing] = useState(false);

  const handleRefresh = () => {
    setIsRefreshing(true);
    refresh();
    setTimeout(() => setIsRefreshing(false), 1000);
  };

  // Derived data
  const cpuPercent = liveMetrics?.cpuUsagePercent || 0;
  const ramPercent = liveMetrics?.ramUsagePercent || (summary?.memory?.memoryUsagePercent ? parseFloat(summary.memory.memoryUsagePercent) : 0);
  const ramTotalGB = liveMetrics?.ramTotalGB || 0;
  const ramUsedGB = liveMetrics?.ramUsedGB || 0;

  const primaryDisk = liveMetrics?.disks?.[0] || null;
  const diskPercent = primaryDisk?.usagePercent || 0;

  const isOnline = asset?.status === "Online" || asset?.status === "ONLINE";

  // Disk volume chart data
  const diskVolumeData = useMemo(() => {
    if (liveMetrics?.disks?.length) {
      return liveMetrics.disks.map(d => ({
        name: d.drive,
        used: d.usedGB,
        free: d.freeGB,
        usagePercent: d.usagePercent,
      }));
    }
    if (diskDetails?.length) {
      return diskDetails.map(d => ({
        name: d.drive || "Disk",
        used: d.size && d.freeSize ? parseFloat(d.size) - parseFloat(d.freeSize) : 0,
        free: d.freeSize ? parseFloat(d.freeSize) : 0,
        usagePercent: d.driveUsage ? parseFloat(d.driveUsage) : 0,
      }));
    }
    return [];
  }, [liveMetrics, diskDetails]);

  // Disk I/O chart data
  const diskIOData = useMemo(() => {
    if (liveMetrics?.disks?.length) {
      return liveMetrics.disks.map(d => ({
        name: d.drive,
        read: Math.round((d.readBytesPerSec || 0) / 1024),
        write: Math.round((d.writeBytesPerSec || 0) / 1024),
      }));
    }
    if (diskDetails?.length) {
      return diskDetails.map(d => ({
        name: d.drive || "Disk",
        read: d.readSpeed ? parseFloat(d.readSpeed) : 0,
        write: d.writeSpeed ? parseFloat(d.writeSpeed) : 0,
      }));
    }
    return [];
  }, [liveMetrics, diskDetails]);

  // Memory donut chart
  const memoryDonut = useMemo(() => {
    if (!ramTotalGB) return [];
    return [
      { name: "Used", value: ramUsedGB, fill: getGaugeColor(ramPercent) },
      { name: "Free", value: ramTotalGB - ramUsedGB, fill: "#334155" },
    ];
  }, [ramTotalGB, ramUsedGB, ramPercent]);

  // Filtered software
  const filteredSoftware = useMemo(() => {
    if (!software?.length) return [];
    if (!softwareSearch) return software;
    const q = softwareSearch.toLowerCase();
    return software.filter(s =>
      (s.name?.toLowerCase().includes(q)) ||
      (s.publisher?.toLowerCase().includes(q))
    );
  }, [software, softwareSearch]);

  // ==================== LOADING / ERROR STATES ====================

  if (!assetId) {
    return (
      <div className="flex flex-col items-center justify-center min-h-[60vh] gap-4">
        <ComputerDesktopIcon className="w-16 h-16 text-gray-400" />
        <Typography variant="h5" className="text-gray-600 dark:text-gray-400">
          No Device Found
        </Typography>
        <Typography variant="small" className="text-gray-500 dark:text-gray-500 text-center max-w-md">
          No asset is currently assigned to your account. Your device will appear here once it's linked through SuperOps.
        </Typography>
      </div>
    );
  }

  if (loading && !asset) {
    return (
      <div className="flex items-center justify-center min-h-[60vh]">
        <div className="text-center">
          <Spinner className="h-12 w-12 mx-auto mb-4" color="blue" />
          <Typography className="text-gray-500 dark:text-gray-400">Loading device data...</Typography>
        </div>
      </div>
    );
  }

  // ==================== RENDER ====================

  return (
    <div className="p-4 space-y-6">
      {/* ========== HEADER ========== */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="flex items-center gap-4">
          <div className="p-3 rounded-2xl bg-gradient-to-br from-blue-500/20 to-cyan-500/20">
            <ComputerDesktopIcon className="w-8 h-8 text-blue-500" />
          </div>
          <div>
            <div className="flex items-center gap-3">
              <Typography variant="h4" className="font-black text-gray-900 dark:text-white">
                {asset?.hostName || asset?.name || "My Device"}
              </Typography>
              <Chip
                value={isOnline ? "Online" : "Offline"}
                size="sm"
                icon={isOnline
                  ? <CheckCircleIcon className="w-3 h-3" />
                  : <XCircleIcon className="w-3 h-3" />
                }
                className="rounded-full"
                color={isOnline ? "green" : "red"}
              />
            </div>
            <div className="flex items-center gap-3 mt-1 flex-wrap">
              {asset?.platform && (
                <Typography variant="small" className="text-gray-500 dark:text-gray-400 text-xs">
                  {asset.platform} {asset.platformVersion || ""}
                </Typography>
              )}
              {asset?.manufacturer && (
                <Typography variant="small" className="text-gray-500 dark:text-gray-400 text-xs">
                  {asset.manufacturer} {asset.model || ""}
                </Typography>
              )}
              {liveMetrics?.uptimeSeconds && (
                <Typography variant="small" className="text-gray-500 dark:text-gray-400 text-xs flex items-center gap-1">
                  <ClockIcon className="w-3 h-3" /> Uptime: {formatUptime(liveMetrics.uptimeSeconds)}
                </Typography>
              )}
              {liveMetrics?.pendingRestart && (
                <Chip value="Restart Pending" size="sm" color="amber" className="rounded-full text-xs" />
              )}
            </div>
          </div>
        </div>
        <div className="flex items-center gap-2">
          {lastUpdated && (
            <Typography variant="small" className="text-gray-400 text-xs">
              Updated {new Date(lastUpdated).toLocaleTimeString()}
            </Typography>
          )}
          <Button
            size="sm"
            variant="outlined"
            className="flex items-center gap-1 rounded-full border-gray-300 dark:border-gray-600 text-gray-600 dark:text-gray-300"
            onClick={handleRefresh}
          >
            <ArrowPathIcon className={`w-4 h-4 ${isRefreshing ? "animate-spin" : ""}`} />
            Refresh
          </Button>
        </div>
      </div>

      {/* ========== PERFORMANCE GAUGES ========== */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <GaugeCard
          title="CPU Usage"
          percent={cpuPercent}
          label={summary?.cpu?.name || ""}
          sublabel={summary?.cpu?.cores ? `${summary.cpu.cores} Cores / ${summary.cpu.logicalProcessors || ""} Threads` : ""}
          icon={CpuChipIcon}
        />
        <GaugeCard
          title="Memory Usage"
          percent={ramPercent}
          label={ramTotalGB ? `${ramUsedGB.toFixed(1)} / ${ramTotalGB.toFixed(1)} GB` : (summary?.memory?.totalMemory || "")}
          sublabel={summary?.memory?.freeMemory ? `${summary.memory.freeMemory} free` : ""}
          icon={ServerStackIcon}
        />
        <GaugeCard
          title="Primary Disk"
          percent={diskPercent}
          label={primaryDisk ? `${primaryDisk.freeGB?.toFixed(1)} GB free of ${primaryDisk.totalGB?.toFixed(1)} GB` : ""}
          sublabel={primaryDisk?.drive || diskDetails?.[0]?.drive || "C:"}
          icon={CircleStackIcon}
        />
        <GaugeCard
          title="Network"
          percent={isOnline ? 100 : 0}
          label={isOnline ? "Connected" : "Disconnected"}
          sublabel={asset?.publicIp || summary?.networkInterfaces?.[0]?.ipAddress || ""}
          icon={WifiIcon}
          color={isOnline ? COLORS.success : COLORS.danger}
        />
      </div>

      {/* ========== HARDWARE SPECS ========== */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <SpecCard
          title="Processor"
          icon={CpuChipIcon}
          color={COLORS.primary}
          items={[
            { label: "Name", value: summary?.cpu?.name },
            { label: "Cores / Threads", value: summary?.cpu?.cores ? `${summary.cpu.cores} / ${summary.cpu.logicalProcessors || ""}` : null },
            { label: "Speed", value: summary?.cpu?.speed },
            { label: "Architecture", value: summary?.cpu?.architecture },
          ]}
        />
        <SpecCard
          title="Memory"
          icon={ServerStackIcon}
          color={COLORS.purple}
          items={[
            { label: "Total", value: summary?.memory?.totalMemory },
            { label: "Used", value: summary?.memory?.usedMemory },
            { label: "Free", value: summary?.memory?.freeMemory },
            { label: "Slots", value: summary?.memory?.slots?.length ? `${summary.memory.slots.length} slot(s)` : null },
          ]}
        />
        <SpecCard
          title="Storage"
          icon={CircleStackIcon}
          color={COLORS.info}
          items={[
            { label: "Volumes", value: diskVolumeData.length ? `${diskVolumeData.length} volume(s)` : null },
            { label: "Primary", value: primaryDisk?.drive || diskDetails?.[0]?.drive },
            { label: "Type", value: diskDetails?.[0]?.discType },
            { label: "File System", value: primaryDisk?.fileSystem || diskDetails?.[0]?.fileSystem },
          ]}
        />
        <SpecCard
          title="System"
          icon={ComputerDesktopIcon}
          color={COLORS.success}
          items={[
            { label: "OS", value: liveMetrics?.osVersion || `${asset?.platform || ""} ${asset?.platformVersion || ""}` },
            { label: "Domain", value: asset?.domain },
            { label: "Serial", value: asset?.serialNumber },
            { label: "Agent", value: asset?.agentVersion },
          ]}
        />
      </div>

      {/* ========== CHARTS ROW ========== */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        {/* Disk Volume Usage */}
        <GlassCard glowColor={COLORS.info} className="p-5">
          <Typography variant="small" className="font-bold text-gray-500 dark:text-gray-400 uppercase tracking-widest text-xs mb-4">
            Disk Volume Usage
          </Typography>
          {diskVolumeData.length > 0 ? (
            <ResponsiveContainer width="100%" height={200}>
              <BarChart data={diskVolumeData} layout="vertical" margin={{ left: 20 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#334155" opacity={0.3} />
                <XAxis type="number" tick={{ fill: "#94a3b8", fontSize: 11 }} unit=" GB" />
                <YAxis dataKey="name" type="category" tick={{ fill: "#94a3b8", fontSize: 11 }} width={40} />
                <Tooltip content={<CustomTooltip />} />
                <Bar dataKey="used" stackId="a" fill={COLORS.warning} name="Used (GB)" radius={[0, 0, 0, 0]} />
                <Bar dataKey="free" stackId="a" fill={COLORS.success} name="Free (GB)" radius={[0, 4, 4, 0]} />
              </BarChart>
            </ResponsiveContainer>
          ) : (
            <div className="flex items-center justify-center h-[200px] text-gray-400 text-sm">No disk data available</div>
          )}
        </GlassCard>

        {/* Memory Breakdown */}
        <GlassCard glowColor={COLORS.purple} className="p-5">
          <Typography variant="small" className="font-bold text-gray-500 dark:text-gray-400 uppercase tracking-widest text-xs mb-4">
            Memory Breakdown
          </Typography>
          {memoryDonut.length > 0 ? (
            <div className="flex items-center justify-center">
              <ResponsiveContainer width="100%" height={200}>
                <PieChart>
                  <Pie
                    data={memoryDonut}
                    cx="50%" cy="50%"
                    innerRadius={55} outerRadius={80}
                    paddingAngle={2}
                    dataKey="value"
                    strokeWidth={0}
                  >
                    {memoryDonut.map((entry, i) => (
                      <Cell key={i} fill={entry.fill} />
                    ))}
                  </Pie>
                  <Tooltip content={<CustomTooltip />} />
                </PieChart>
              </ResponsiveContainer>
              <div className="space-y-2 ml-4">
                <div className="flex items-center gap-2">
                  <div className="w-3 h-3 rounded-full" style={{ background: getGaugeColor(ramPercent) }} />
                  <Typography variant="small" className="text-gray-500 dark:text-gray-400 text-xs">
                    Used: {ramUsedGB.toFixed(1)} GB
                  </Typography>
                </div>
                <div className="flex items-center gap-2">
                  <div className="w-3 h-3 rounded-full bg-gray-600" />
                  <Typography variant="small" className="text-gray-500 dark:text-gray-400 text-xs">
                    Free: {(ramTotalGB - ramUsedGB).toFixed(1)} GB
                  </Typography>
                </div>
              </div>
            </div>
          ) : (
            <div className="flex items-center justify-center h-[200px] text-gray-400 text-sm">No memory data available</div>
          )}
        </GlassCard>
      </div>

      {/* ========== DISK I/O ========== */}
      {diskIOData.length > 0 && (
        <GlassCard glowColor={COLORS.info} className="p-5">
          <Typography variant="small" className="font-bold text-gray-500 dark:text-gray-400 uppercase tracking-widest text-xs mb-4">
            Disk I/O Performance (KB/s)
          </Typography>
          <ResponsiveContainer width="100%" height={200}>
            <BarChart data={diskIOData} margin={{ left: 10 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="#334155" opacity={0.3} />
              <XAxis dataKey="name" tick={{ fill: "#94a3b8", fontSize: 11 }} />
              <YAxis tick={{ fill: "#94a3b8", fontSize: 11 }} />
              <Tooltip content={<CustomTooltip />} />
              <Bar dataKey="read" fill={COLORS.primary} name="Read (KB/s)" radius={[4, 4, 0, 0]} />
              <Bar dataKey="write" fill={COLORS.warning} name="Write (KB/s)" radius={[4, 4, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </GlassCard>
      )}

      {/* ========== TOP PROCESSES ========== */}
      {(liveMetrics?.topProcessesByCpu?.length > 0 || liveMetrics?.topProcessesByMemory?.length > 0) && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          {/* Top CPU Processes */}
          {liveMetrics?.topProcessesByCpu?.length > 0 && (
            <GlassCard glowColor={COLORS.primary} className="p-5">
              <div className="flex items-center gap-2 mb-3">
                <CpuChipIcon className="w-4 h-4 text-blue-400" />
                <Typography variant="small" className="font-bold text-gray-500 dark:text-gray-400 uppercase tracking-widest text-xs">
                  Top Processes by CPU
                </Typography>
              </div>
              <div className="overflow-x-auto">
                <table className="w-full text-xs">
                  <thead>
                    <tr className="border-b border-gray-200 dark:border-gray-700">
                      <th className="text-left py-2 text-gray-500 dark:text-gray-400 font-medium">Process</th>
                      <th className="text-right py-2 text-gray-500 dark:text-gray-400 font-medium">PID</th>
                      <th className="text-right py-2 text-gray-500 dark:text-gray-400 font-medium">CPU (s)</th>
                      <th className="text-right py-2 text-gray-500 dark:text-gray-400 font-medium">Memory</th>
                    </tr>
                  </thead>
                  <tbody>
                    {liveMetrics.topProcessesByCpu.map((p, i) => (
                      <tr key={i} className="border-b border-gray-100 dark:border-gray-800">
                        <td className="py-2 text-gray-800 dark:text-gray-200 font-medium truncate max-w-[120px]">{p.name}</td>
                        <td className="py-2 text-right text-gray-500 dark:text-gray-400">{p.pid}</td>
                        <td className="py-2 text-right text-gray-800 dark:text-gray-200">{p.cpuSeconds?.toFixed(1)}</td>
                        <td className="py-2 text-right text-gray-500 dark:text-gray-400">{p.memoryMB?.toFixed(0)} MB</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </GlassCard>
          )}

          {/* Top Memory Processes */}
          {liveMetrics?.topProcessesByMemory?.length > 0 && (
            <GlassCard glowColor={COLORS.purple} className="p-5">
              <div className="flex items-center gap-2 mb-3">
                <ServerStackIcon className="w-4 h-4 text-purple-400" />
                <Typography variant="small" className="font-bold text-gray-500 dark:text-gray-400 uppercase tracking-widest text-xs">
                  Top Processes by Memory
                </Typography>
              </div>
              <div className="overflow-x-auto">
                <table className="w-full text-xs">
                  <thead>
                    <tr className="border-b border-gray-200 dark:border-gray-700">
                      <th className="text-left py-2 text-gray-500 dark:text-gray-400 font-medium">Process</th>
                      <th className="text-right py-2 text-gray-500 dark:text-gray-400 font-medium">PID</th>
                      <th className="text-right py-2 text-gray-500 dark:text-gray-400 font-medium">Memory</th>
                      <th className="text-right py-2 text-gray-500 dark:text-gray-400 font-medium">CPU (s)</th>
                    </tr>
                  </thead>
                  <tbody>
                    {liveMetrics.topProcessesByMemory.map((p, i) => (
                      <tr key={i} className="border-b border-gray-100 dark:border-gray-800">
                        <td className="py-2 text-gray-800 dark:text-gray-200 font-medium truncate max-w-[120px]">{p.name}</td>
                        <td className="py-2 text-right text-gray-500 dark:text-gray-400">{p.pid}</td>
                        <td className="py-2 text-right text-gray-800 dark:text-gray-200">{p.memoryMB?.toFixed(0)} MB</td>
                        <td className="py-2 text-right text-gray-500 dark:text-gray-400">{p.cpuSeconds?.toFixed(1)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </GlassCard>
          )}
        </div>
      )}

      {/* ========== NETWORK INTERFACES ========== */}
      {(summary?.networkInterfaces?.length > 0 || liveMetrics?.network?.length > 0) && (
        <GlassCard glowColor={COLORS.success} className="p-5">
          <div className="flex items-center gap-2 mb-4">
            <SignalIcon className="w-4 h-4 text-green-400" />
            <Typography variant="small" className="font-bold text-gray-500 dark:text-gray-400 uppercase tracking-widest text-xs">
              Network Interfaces
            </Typography>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
            {(liveMetrics?.network || summary?.networkInterfaces || []).map((nic, i) => (
              <div key={i} className="p-3 rounded-xl bg-gray-50 dark:bg-gray-800/50 border border-gray-200 dark:border-gray-700/50">
                <Typography variant="small" className="font-semibold text-gray-800 dark:text-white text-xs truncate mb-2">
                  {nic.name || nic.adapterType || `Adapter ${i + 1}`}
                </Typography>
                <div className="space-y-1 text-xs text-gray-500 dark:text-gray-400">
                  <div className="flex justify-between">
                    <span>IP</span>
                    <span className="text-gray-700 dark:text-gray-300">{nic.ipAddress || "N/A"}</span>
                  </div>
                  <div className="flex justify-between">
                    <span>MAC</span>
                    <span className="text-gray-700 dark:text-gray-300">{nic.macAddress || "N/A"}</span>
                  </div>
                  <div className="flex justify-between">
                    <span>Gateway</span>
                    <span className="text-gray-700 dark:text-gray-300">{nic.gateway || nic.defaultGateway || "N/A"}</span>
                  </div>
                  {nic.speed && (
                    <div className="flex justify-between">
                      <span>Speed</span>
                      <span className="text-gray-700 dark:text-gray-300">{nic.speed}</span>
                    </div>
                  )}
                  {(nic.bytesSentPerSec !== undefined) && (
                    <div className="flex justify-between mt-1 pt-1 border-t border-gray-200 dark:border-gray-700">
                      <span className="text-green-500">{formatBytes(nic.bytesSentPerSec)}</span>
                      <span className="text-blue-500">{formatBytes(nic.bytesRecvPerSec)}</span>
                    </div>
                  )}
                </div>
              </div>
            ))}
          </div>
        </GlassCard>
      )}

      {/* ========== SOFTWARE INVENTORY ========== */}
      <GlassCard glowColor={COLORS.primary} className="p-5">
        <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 mb-4">
          <div className="flex items-center gap-2">
            <CommandLineIcon className="w-4 h-4 text-blue-400" />
            <Typography variant="small" className="font-bold text-gray-500 dark:text-gray-400 uppercase tracking-widest text-xs">
              Installed Software
            </Typography>
            {softwareCount > 0 && (
              <Chip value={`${softwareCount}`} size="sm" className="rounded-full bg-blue-500/20 text-blue-400 text-xs" />
            )}
          </div>
          <div className="w-full sm:w-64">
            <Input
              size="md"
              placeholder="Search software..."
              icon={<MagnifyingGlassIcon className="w-4 h-4" />}
              value={softwareSearch}
              onChange={(e) => setSoftwareSearch(e.target.value)}
              className="!border-gray-300 dark:!border-gray-600 text-gray-800 dark:text-white"
              labelProps={{ className: "hidden" }}
              containerProps={{ className: "min-w-0" }}
            />
          </div>
        </div>
        <div className="overflow-x-auto max-h-[400px] overflow-y-auto">
          <table className="w-full text-xs">
            <thead className="sticky top-0 bg-white dark:bg-gray-900/90 z-10">
              <tr className="border-b border-gray-200 dark:border-gray-700">
                <th className="text-left py-2 px-2 text-gray-500 dark:text-gray-400 font-medium">Name</th>
                <th className="text-left py-2 px-2 text-gray-500 dark:text-gray-400 font-medium">Version</th>
                <th className="text-left py-2 px-2 text-gray-500 dark:text-gray-400 font-medium hidden md:table-cell">Publisher</th>
                <th className="text-left py-2 px-2 text-gray-500 dark:text-gray-400 font-medium hidden lg:table-cell">Install Date</th>
                <th className="text-right py-2 px-2 text-gray-500 dark:text-gray-400 font-medium hidden lg:table-cell">Size</th>
              </tr>
            </thead>
            <tbody>
              {filteredSoftware.length > 0 ? (
                filteredSoftware.map((sw, i) => (
                  <tr key={i} className="border-b border-gray-100 dark:border-gray-800 hover:bg-gray-50 dark:hover:bg-gray-800/50">
                    <td className="py-2 px-2 text-gray-800 dark:text-gray-200 font-medium truncate max-w-[200px]">{sw.name}</td>
                    <td className="py-2 px-2 text-gray-500 dark:text-gray-400 truncate max-w-[100px]">{sw.version || "-"}</td>
                    <td className="py-2 px-2 text-gray-500 dark:text-gray-400 truncate max-w-[150px] hidden md:table-cell">{sw.publisher || "-"}</td>
                    <td className="py-2 px-2 text-gray-500 dark:text-gray-400 hidden lg:table-cell">{sw.installDate || "-"}</td>
                    <td className="py-2 px-2 text-right text-gray-500 dark:text-gray-400 hidden lg:table-cell">{sw.size || "-"}</td>
                  </tr>
                ))
              ) : (
                <tr>
                  <td colSpan={5} className="py-8 text-center text-gray-400">
                    {software?.length ? "No matching software" : "No software data available"}
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </GlassCard>
    </div>
  );
}

export default MyDevice;
