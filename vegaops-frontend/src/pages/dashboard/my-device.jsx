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
import { CheckCircleIcon, XCircleIcon } from "@heroicons/react/24/solid";
import { useAuth } from "@/contexts/AuthContext";
import { useAssetMonitor } from "@/hooks/useAssetMonitor";
import { useLocalAgent } from "@/hooks/useLocalAgent";
import {
  BoltIcon,
  ShieldCheckIcon as ShieldSolidIcon,
  ShieldExclamationIcon,
  Battery100Icon,
  Battery50Icon,
  Battery0Icon,
  ArrowDownTrayIcon,
  CpuChipIcon as CpuOutlineIcon,
} from "@heroicons/react/24/solid";
import { InformationCircleIcon } from "@heroicons/react/24/outline";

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
function AnimatedCounter({
  value,
  duration = 1200,
  suffix = "",
  decimals = 0,
}) {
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
  return (
    <span>
      {count}
      {suffix}
    </span>
  );
}

// Glass Card
function GlassCard({ children, className = "", glowColor = COLORS.primary }) {
  return (
    <div
      className={`relative overflow-hidden rounded-2xl border
        border-gray-200 bg-white
        shadow-lg backdrop-blur-xl dark:border-white/10
        dark:bg-gray-900/60 dark:shadow-2xl ${className}`}
      style={{
        boxShadow: `0 0 40px -10px ${glowColor}15, 0 4px 6px -1px rgba(0, 0, 0, 0.1)`,
      }}
    >
      <div
        className="pointer-events-none absolute inset-0 opacity-10 dark:opacity-30"
        style={{
          background: `linear-gradient(135deg, ${glowColor}08 0%, transparent 50%, ${glowColor}04 100%)`,
        }}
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
          <Typography
            variant="small"
            className="mb-1 text-xs font-bold uppercase tracking-widest text-gray-500 dark:text-gray-400"
          >
            {title}
          </Typography>
          <div className="flex items-baseline gap-1">
            <Typography className="text-2xl font-black text-gray-900 dark:text-white">
              <AnimatedCounter value={percent} suffix="%" decimals={1} />
            </Typography>
          </div>
          {label && (
            <Typography
              variant="small"
              className="mt-1 text-xs text-gray-500 dark:text-gray-400"
            >
              {label}
            </Typography>
          )}
          {sublabel && (
            <Typography
              variant="small"
              className="text-xs text-gray-400 dark:text-gray-500"
            >
              {sublabel}
            </Typography>
          )}
        </div>
        <div className="relative h-20 w-20">
          <ResponsiveContainer width="100%" height="100%">
            <RadialBarChart
              cx="50%"
              cy="50%"
              innerRadius="70%"
              outerRadius="100%"
              barSize={8}
              data={data}
              startAngle={90}
              endAngle={-270}
            >
              <RadialBar
                dataKey="value"
                cornerRadius={10}
                background={{ fill: `${gaugeColor}20` }}
                clockWise
              />
            </RadialBarChart>
          </ResponsiveContainer>
          <div className="absolute inset-0 flex items-center justify-center">
            <Icon className="h-5 w-5" style={{ color: gaugeColor }} />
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
      <div className="mb-3 flex items-center gap-2">
        <div
          className="rounded-lg p-2"
          style={{ backgroundColor: `${color}15` }}
        >
          <Icon className="h-4 w-4" style={{ color }} />
        </div>
        <Typography
          variant="small"
          className="text-xs font-bold uppercase tracking-widest text-gray-500 dark:text-gray-400"
        >
          {title}
        </Typography>
      </div>
      <div className="space-y-2">
        {items.map((item, i) => (
          <div key={i} className="flex items-center justify-between">
            <Typography
              variant="small"
              className="text-xs text-gray-500 dark:text-gray-400"
            >
              {item.label}
            </Typography>
            <Typography
              variant="small"
              className="max-w-[60%] truncate text-right text-xs font-semibold text-gray-800 dark:text-white"
            >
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
    <div className="rounded-lg border border-gray-200 bg-white p-3 shadow-xl dark:border-gray-700 dark:bg-gray-800">
      <p className="mb-1 text-xs font-bold text-gray-700 dark:text-gray-300">
        {label}
      </p>
      {payload.map((entry, i) => (
        <p key={i} className="text-xs" style={{ color: entry.color }}>
          {entry.name}:{" "}
          {typeof entry.value === "number"
            ? entry.value.toFixed(1)
            : entry.value}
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

// ── Byte formatting helpers ───────────────────────────────────────────────────
const bToGB = (bytes) =>
  bytes ? Math.round((bytes / 1_073_741_824) * 10) / 10 : 0;
const bToMB = (bytes) =>
  bytes ? Math.round((bytes / 1_048_576) * 10) / 10 : 0;

export function MyDevice() {
  const { userAsset, user } = useAuth();
  const assetId = userAsset?.assetId || localStorage.getItem("userAssetId");

  // ── SuperOps / remote asset data ──────────────────────────────────────────
  const {
    asset,
    summary,
    diskDetails,
    liveMetrics,
    software,
    softwareCount,
    lastUpdated,
    loading,
    error,
    refresh,
  } = useAssetMonitor(assetId, 5000, { triggerLiveMetricsOnLoad: true });

  // ── Local device agent (runs on user's machine at 127.0.0.1:7777) ────────
  const {
    agentStatus,
    hardware: agentHW,
    live: agentLive,
    refetch: agentRefetch,
  } = useLocalAgent({
    syncToBackend: true,
    username: user?.username || user?.preferred_username,
  });

  const [softwareSearch, setSoftwareSearch] = useState("");
  const [isRefreshing, setIsRefreshing] = useState(false);

  const handleRefresh = () => {
    setIsRefreshing(true);
    refresh();
    agentRefetch();
    setTimeout(() => setIsRefreshing(false), 1000);
  };

  // ── Merged live metrics (agent takes priority over SuperOps) ─────────────
  const cpuPercent =
    agentLive?.cpu?.loadPercent ?? liveMetrics?.cpuUsagePercent ?? 0;
  const ramPercent =
    agentLive?.memory?.usedPercent ??
    (summary?.memory?.memoryUsagePercent
      ? parseFloat(summary.memory.memoryUsagePercent)
      : 0);
  const ramTotalGB = agentLive?.memory?.totalBytes
    ? bToGB(agentLive.memory.totalBytes)
    : liveMetrics?.ramTotalGB || 0;
  const ramUsedGB = agentLive?.memory?.usedBytes
    ? bToGB(agentLive.memory.usedBytes)
    : liveMetrics?.ramUsedGB || 0;

  // Primary disk from agent partitions or SuperOps
  const agentPrimaryPartition =
    agentLive?.partitions?.find(
      (p) => p.mount === "/" || p.mount?.match(/^[A-Z]:\\?$/i),
    ) || agentLive?.partitions?.[0];
  const primaryDisk = liveMetrics?.disks?.[0] || null;
  const diskPercent = agentPrimaryPartition
    ? agentPrimaryPartition.usedPercent
    : primaryDisk?.usagePercent || 0;

  const isOnline =
    agentStatus === "online" ||
    asset?.status === "Online" ||
    asset?.status === "ONLINE";

  // Disk volume chart — agent partitions first, then SuperOps, then diskDetails
  const diskVolumeData = useMemo(() => {
    const agentParts = (agentLive?.partitions || agentHW?.partitions || [])
      .filter((p) => p.sizeBytes > 0)
      .map((p) => ({
        name: p.mount || p.fs,
        used: bToGB(p.usedBytes),
        free: bToGB(p.available),
        usagePercent: p.usedPercent,
      }));
    if (agentParts.length) return agentParts;
    if (liveMetrics?.disks?.length) {
      return liveMetrics.disks.map((d) => ({
        name: d.drive,
        used: d.usedGB,
        free: d.freeGB,
        usagePercent: d.usagePercent,
      }));
    }
    if (diskDetails?.length) {
      return diskDetails.map((d) => ({
        name: d.drive || "Disk",
        used:
          d.size && d.freeSize
            ? parseFloat(d.size) - parseFloat(d.freeSize)
            : 0,
        free: d.freeSize ? parseFloat(d.freeSize) : 0,
        usagePercent: d.driveUsage ? parseFloat(d.driveUsage) : 0,
      }));
    }
    return [];
  }, [agentLive, agentHW, liveMetrics, diskDetails]);

  // Disk I/O chart data
  const diskIOData = useMemo(() => {
    if (liveMetrics?.disks?.length) {
      return liveMetrics.disks.map((d) => ({
        name: d.drive,
        read: Math.round((d.readBytesPerSec || 0) / 1024),
        write: Math.round((d.writeBytesPerSec || 0) / 1024),
      }));
    }
    if (diskDetails?.length) {
      return diskDetails.map((d) => ({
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

  // Software list — prefer agent (real-time from OS) over SuperOps
  const combinedSoftware = useMemo(() => {
    if (agentHW?.installedApps?.length) return agentHW.installedApps;
    return software || [];
  }, [agentHW, software]);

  const filteredSoftware = useMemo(() => {
    if (!combinedSoftware.length) return [];
    if (!softwareSearch) return combinedSoftware;
    const q = softwareSearch.toLowerCase();
    return combinedSoftware.filter(
      (s) =>
        s.name?.toLowerCase().includes(q) ||
        s.publisher?.toLowerCase().includes(q),
    );
  }, [combinedSoftware, softwareSearch]);

  // ==================== LOADING / ERROR STATES ====================

  // Still checking if agent is reachable — don't flash "no device" yet
  if (!assetId && agentStatus === "checking") {
    return (
      <div className="flex min-h-[60vh] items-center justify-center">
        <div className="text-center">
          <Spinner className="mx-auto mb-4 h-12 w-12" color="blue" />
          <Typography className="text-gray-500 dark:text-gray-400">
            Connecting to device agent...
          </Typography>
        </div>
      </div>
    );
  }

  // No SuperOps asset AND local agent is offline — nothing to show
  if (!assetId && agentStatus === "offline" && !agentHW) {
    return (
      <div className="flex min-h-[60vh] flex-col items-center justify-center gap-4">
        <ComputerDesktopIcon className="h-16 w-16 text-gray-400" />
        <Typography variant="h5" className="text-gray-600 dark:text-gray-400">
          No Device Found
        </Typography>
        <Typography
          variant="small"
          className="max-w-md text-center text-gray-500 dark:text-gray-500"
        >
          No asset is currently assigned to your account. Install the VegaOps
          Device Agent or link your device through SuperOps.
        </Typography>
      </div>
    );
  }

  if (loading && !asset) {
    return (
      <div className="flex min-h-[60vh] items-center justify-center">
        <div className="text-center">
          <Spinner className="mx-auto mb-4 h-12 w-12" color="blue" />
          <Typography className="text-gray-500 dark:text-gray-400">
            Loading device data...
          </Typography>
        </div>
      </div>
    );
  }

  // ==================== RENDER ====================

  return (
    <div className="space-y-6 p-4">
      {/* ========== HEADER ========== */}
      <div className="flex flex-col justify-between gap-4 md:flex-row md:items-center">
        <div className="flex items-center gap-4">
          <div className="rounded-2xl bg-gradient-to-br from-blue-500/20 to-cyan-500/20 p-3">
            <ComputerDesktopIcon className="h-8 w-8 text-blue-500" />
          </div>
          <div>
            <div className="flex items-center gap-3">
              <Typography
                variant="h4"
                className="font-black text-gray-900 dark:text-white"
              >
                {asset?.hostName ||
                  asset?.name ||
                  agentHW?.hostname ||
                  "My Device"}
              </Typography>
              <Chip
                value={isOnline ? "Online" : "Offline"}
                size="sm"
                icon={
                  isOnline ? (
                    <CheckCircleIcon className="h-3 w-3" />
                  ) : (
                    <XCircleIcon className="h-3 w-3" />
                  )
                }
                className="rounded-full"
                color={isOnline ? "green" : "red"}
              />
            </div>
            <div className="mt-1 flex flex-wrap items-center gap-3">
              {asset?.platform && (
                <Typography
                  variant="small"
                  className="text-xs text-gray-500 dark:text-gray-400"
                >
                  {asset.platform} {asset.platformVersion || ""}
                </Typography>
              )}
              {asset?.manufacturer && (
                <Typography
                  variant="small"
                  className="text-xs text-gray-500 dark:text-gray-400"
                >
                  {asset.manufacturer} {asset.model || ""}
                </Typography>
              )}
              {liveMetrics?.uptimeSeconds && (
                <Typography
                  variant="small"
                  className="flex items-center gap-1 text-xs text-gray-500 dark:text-gray-400"
                >
                  <ClockIcon className="h-3 w-3" /> Uptime:{" "}
                  {formatUptime(liveMetrics.uptimeSeconds)}
                </Typography>
              )}
              {liveMetrics?.pendingRestart && (
                <Chip
                  value="Restart Pending"
                  size="sm"
                  color="amber"
                  className="rounded-full text-xs"
                />
              )}
            </div>
          </div>
        </div>
        <div className="flex items-center gap-2">
          {lastUpdated && (
            <Typography variant="small" className="text-xs text-gray-400">
              Updated {new Date(lastUpdated).toLocaleTimeString()}
            </Typography>
          )}
          <Button
            size="sm"
            variant="outlined"
            className="flex items-center gap-1 rounded-full border-gray-300 text-gray-600 dark:border-gray-600 dark:text-gray-300"
            onClick={handleRefresh}
          >
            <ArrowPathIcon
              className={`h-4 w-4 ${isRefreshing ? "animate-spin" : ""}`}
            />
            Refresh
          </Button>
        </div>
      </div>

      {/* ========== AGENT STATUS BANNER ========== */}
      {agentStatus === "offline" && (
        <GlassCard glowColor={COLORS.warning} className="p-4">
          <div className="flex flex-col items-start gap-3 sm:flex-row sm:items-center">
            <div className="flex flex-1 items-center gap-2">
              <InformationCircleIcon className="h-5 w-5 shrink-0 text-amber-500" />
              <div>
                <Typography
                  variant="small"
                  className="text-sm font-bold text-gray-800 dark:text-white"
                >
                  VegaOps Device Agent not running
                </Typography>
                <Typography
                  variant="small"
                  className="mt-0.5 text-xs text-gray-500 dark:text-gray-400"
                >
                  Install the lightweight agent to get real-time CPU, RAM, disk,
                  battery, BitLocker status and installed apps directly from
                  your machine — no SuperOps dependency needed.
                </Typography>
              </div>
            </div>
            <div className="flex shrink-0 gap-2">
              <a
                href="/vegaops-device-agent/install-windows.bat"
                download
                className="flex items-center gap-1 rounded-lg bg-blue-500 px-3 py-1.5 text-xs font-semibold text-white hover:bg-blue-600"
              >
                <ArrowDownTrayIcon className="h-3.5 w-3.5" /> Windows
              </a>
              <a
                href="/vegaops-device-agent/install-linux.sh"
                download
                className="flex items-center gap-1 rounded-lg bg-gray-700 px-3 py-1.5 text-xs font-semibold text-white hover:bg-gray-600"
              >
                <ArrowDownTrayIcon className="h-3.5 w-3.5" /> Linux
              </a>
            </div>
          </div>
        </GlassCard>
      )}
      {agentStatus === "online" && (
        <div className="flex items-center gap-2 px-1">
          <div className="bg-emerald-500 h-2 w-2 animate-pulse rounded-full" />
          <Typography
            variant="small"
            className="text-emerald-500 dark:text-emerald-400 text-xs font-medium"
          >
            Device Agent connected — live data refreshing every 3s
          </Typography>
        </div>
      )}

      {/* ========== PERFORMANCE GAUGES ========== */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <GaugeCard
          title="CPU Usage"
          percent={cpuPercent}
          label={summary?.cpu?.name || agentHW?.cpu?.brand || ""}
          sublabel={
            summary?.cpu?.cores
              ? `${summary.cpu.cores} Cores / ${summary.cpu.logicalProcessors || ""} Threads`
              : agentHW?.cpu?.cores
                ? `${agentHW.cpu.physicalCores || agentHW.cpu.cores} Cores / ${agentHW.cpu.cores} Threads`
                : ""
          }
          icon={CpuChipIcon}
        />
        <GaugeCard
          title="Memory Usage"
          percent={ramPercent}
          label={
            ramTotalGB
              ? `${ramUsedGB.toFixed(1)} / ${ramTotalGB.toFixed(1)} GB`
              : summary?.memory?.totalMemory || ""
          }
          sublabel={
            summary?.memory?.freeMemory
              ? `${summary.memory.freeMemory} free`
              : ""
          }
          icon={ServerStackIcon}
        />
        <GaugeCard
          title="Primary Disk"
          percent={diskPercent}
          label={
            primaryDisk
              ? `${primaryDisk.freeGB?.toFixed(1)} GB free of ${primaryDisk.totalGB?.toFixed(1)} GB`
              : ""
          }
          sublabel={primaryDisk?.drive || diskDetails?.[0]?.drive || "C:"}
          icon={CircleStackIcon}
        />
        <GaugeCard
          title="Network"
          percent={isOnline ? 100 : 0}
          label={isOnline ? "Connected" : "Disconnected"}
          sublabel={
            asset?.publicIp || summary?.networkInterfaces?.[0]?.ipAddress || ""
          }
          icon={WifiIcon}
          color={isOnline ? COLORS.success : COLORS.danger}
        />
      </div>

      {/* ========== HARDWARE SPECS ========== */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <SpecCard
          title="Processor"
          icon={CpuChipIcon}
          color={COLORS.primary}
          items={[
            { label: "Name", value: summary?.cpu?.name || agentHW?.cpu?.brand },
            {
              label: "Cores / Threads",
              value: summary?.cpu?.cores
                ? `${summary.cpu.cores} / ${summary.cpu.logicalProcessors || ""}`
                : agentHW?.cpu?.cores
                  ? `${agentHW.cpu.physicalCores || agentHW.cpu.cores} / ${agentHW.cpu.cores}`
                  : null,
            },
            {
              label: "Speed",
              value:
                summary?.cpu?.speed ||
                (agentHW?.cpu?.speedGHz ? `${agentHW.cpu.speedGHz} GHz` : null),
            },
            {
              label: "Architecture",
              value: summary?.cpu?.architecture || agentHW?.os?.arch,
            },
          ]}
        />
        <SpecCard
          title="Memory"
          icon={ServerStackIcon}
          color={COLORS.purple}
          items={[
            {
              label: "Total",
              value:
                summary?.memory?.totalMemory ||
                (agentHW?.memory?.totalBytes
                  ? `${bToGB(agentHW.memory.totalBytes)} GB`
                  : null),
            },
            {
              label: "Used",
              value:
                summary?.memory?.usedMemory ||
                (agentLive?.memory?.usedBytes
                  ? `${bToGB(agentLive.memory.usedBytes)} GB`
                  : null),
            },
            {
              label: "Free",
              value:
                summary?.memory?.freeMemory ||
                (agentLive?.memory?.freeBytes
                  ? `${bToGB(agentLive.memory.freeBytes)} GB`
                  : null),
            },
            {
              label: "Slots",
              value: summary?.memory?.slots?.length
                ? `${summary.memory.slots.length} slot(s)`
                : null,
            },
          ]}
        />
        <SpecCard
          title="Storage"
          icon={CircleStackIcon}
          color={COLORS.info}
          items={[
            {
              label: "Volumes",
              value: diskVolumeData.length
                ? `${diskVolumeData.length} volume(s)`
                : null,
            },
            {
              label: "Primary",
              value:
                primaryDisk?.drive ||
                diskDetails?.[0]?.drive ||
                agentHW?.disks?.[0]?.name,
            },
            {
              label: "Type",
              value: diskDetails?.[0]?.discType || agentHW?.disks?.[0]?.type,
            },
            {
              label: "File System",
              value:
                primaryDisk?.fileSystem ||
                diskDetails?.[0]?.fileSystem ||
                agentHW?.partitions?.[0]?.fs,
            },
          ]}
        />
        <SpecCard
          title="System"
          icon={ComputerDesktopIcon}
          color={COLORS.success}
          items={[
            {
              label: "OS",
              value:
                liveMetrics?.osVersion ||
                (agentHW?.os
                  ? `${agentHW.os.distro || ""} ${agentHW.os.release || ""}`.trim()
                  : null) ||
                `${asset?.platform || ""} ${asset?.platformVersion || ""}`.trim() ||
                null,
            },
            { label: "Domain", value: asset?.domain || agentHW?.domain },
            {
              label: "Serial",
              value: asset?.serialNumber || agentHW?.serialNumber,
            },
            {
              label: "Agent",
              value: asset?.agentVersion || agentHW?.agentVersion,
            },
          ]}
        />
      </div>

      {/* ========== CHARTS ROW ========== */}
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        {/* Disk Volume Usage */}
        <GlassCard glowColor={COLORS.info} className="p-5">
          <Typography
            variant="small"
            className="mb-4 text-xs font-bold uppercase tracking-widest text-gray-500 dark:text-gray-400"
          >
            Disk Volume Usage
          </Typography>
          {diskVolumeData.length > 0 ? (
            <ResponsiveContainer width="100%" height={200}>
              <BarChart
                data={diskVolumeData}
                layout="vertical"
                margin={{ left: 20 }}
              >
                <CartesianGrid
                  strokeDasharray="3 3"
                  stroke="#334155"
                  opacity={0.3}
                />
                <XAxis
                  type="number"
                  tick={{ fill: "#94a3b8", fontSize: 11 }}
                  unit=" GB"
                />
                <YAxis
                  dataKey="name"
                  type="category"
                  tick={{ fill: "#94a3b8", fontSize: 11 }}
                  width={40}
                />
                <Tooltip content={<CustomTooltip />} />
                <Bar
                  dataKey="used"
                  stackId="a"
                  fill={COLORS.warning}
                  name="Used (GB)"
                  radius={[0, 0, 0, 0]}
                />
                <Bar
                  dataKey="free"
                  stackId="a"
                  fill={COLORS.success}
                  name="Free (GB)"
                  radius={[0, 4, 4, 0]}
                />
              </BarChart>
            </ResponsiveContainer>
          ) : (
            <div className="flex h-[200px] items-center justify-center text-sm text-gray-400">
              No disk data available
            </div>
          )}
        </GlassCard>

        {/* Memory Breakdown */}
        <GlassCard glowColor={COLORS.purple} className="p-5">
          <Typography
            variant="small"
            className="mb-4 text-xs font-bold uppercase tracking-widest text-gray-500 dark:text-gray-400"
          >
            Memory Breakdown
          </Typography>
          {memoryDonut.length > 0 ? (
            <div className="flex items-center justify-center">
              <ResponsiveContainer width="100%" height={200}>
                <PieChart>
                  <Pie
                    data={memoryDonut}
                    cx="50%"
                    cy="50%"
                    innerRadius={55}
                    outerRadius={80}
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
              <div className="ml-4 space-y-2">
                <div className="flex items-center gap-2">
                  <div
                    className="h-3 w-3 rounded-full"
                    style={{ background: getGaugeColor(ramPercent) }}
                  />
                  <Typography
                    variant="small"
                    className="text-xs text-gray-500 dark:text-gray-400"
                  >
                    Used: {ramUsedGB.toFixed(1)} GB
                  </Typography>
                </div>
                <div className="flex items-center gap-2">
                  <div className="h-3 w-3 rounded-full bg-gray-600" />
                  <Typography
                    variant="small"
                    className="text-xs text-gray-500 dark:text-gray-400"
                  >
                    Free: {(ramTotalGB - ramUsedGB).toFixed(1)} GB
                  </Typography>
                </div>
              </div>
            </div>
          ) : (
            <div className="flex h-[200px] items-center justify-center text-sm text-gray-400">
              No memory data available
            </div>
          )}
        </GlassCard>
      </div>

      {/* ========== DISK I/O ========== */}
      {diskIOData.length > 0 && (
        <GlassCard glowColor={COLORS.info} className="p-5">
          <Typography
            variant="small"
            className="mb-4 text-xs font-bold uppercase tracking-widest text-gray-500 dark:text-gray-400"
          >
            Disk I/O Performance (KB/s)
          </Typography>
          <ResponsiveContainer width="100%" height={200}>
            <BarChart data={diskIOData} margin={{ left: 10 }}>
              <CartesianGrid
                strokeDasharray="3 3"
                stroke="#334155"
                opacity={0.3}
              />
              <XAxis dataKey="name" tick={{ fill: "#94a3b8", fontSize: 11 }} />
              <YAxis tick={{ fill: "#94a3b8", fontSize: 11 }} />
              <Tooltip content={<CustomTooltip />} />
              <Bar
                dataKey="read"
                fill={COLORS.primary}
                name="Read (KB/s)"
                radius={[4, 4, 0, 0]}
              />
              <Bar
                dataKey="write"
                fill={COLORS.warning}
                name="Write (KB/s)"
                radius={[4, 4, 0, 0]}
              />
            </BarChart>
          </ResponsiveContainer>
        </GlassCard>
      )}

      {/* ========== TOP PROCESSES ========== */}
      {(liveMetrics?.topProcessesByCpu?.length > 0 ||
        liveMetrics?.topProcessesByMemory?.length > 0) && (
        <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
          {/* Top CPU Processes */}
          {liveMetrics?.topProcessesByCpu?.length > 0 && (
            <GlassCard glowColor={COLORS.primary} className="p-5">
              <div className="mb-3 flex items-center gap-2">
                <CpuChipIcon className="h-4 w-4 text-blue-400" />
                <Typography
                  variant="small"
                  className="text-xs font-bold uppercase tracking-widest text-gray-500 dark:text-gray-400"
                >
                  Top Processes by CPU
                </Typography>
              </div>
              <div className="overflow-x-auto">
                <table className="w-full text-xs">
                  <thead>
                    <tr className="border-b border-gray-200 dark:border-gray-700">
                      <th className="py-2 text-left font-medium text-gray-500 dark:text-gray-400">
                        Process
                      </th>
                      <th className="py-2 text-right font-medium text-gray-500 dark:text-gray-400">
                        PID
                      </th>
                      <th className="py-2 text-right font-medium text-gray-500 dark:text-gray-400">
                        CPU (s)
                      </th>
                      <th className="py-2 text-right font-medium text-gray-500 dark:text-gray-400">
                        Memory
                      </th>
                    </tr>
                  </thead>
                  <tbody>
                    {liveMetrics.topProcessesByCpu.map((p, i) => (
                      <tr
                        key={i}
                        className="border-b border-gray-100 dark:border-gray-800"
                      >
                        <td className="max-w-[120px] truncate py-2 font-medium text-gray-800 dark:text-gray-200">
                          {p.name}
                        </td>
                        <td className="py-2 text-right text-gray-500 dark:text-gray-400">
                          {p.pid}
                        </td>
                        <td className="py-2 text-right text-gray-800 dark:text-gray-200">
                          {p.cpuSeconds?.toFixed(1)}
                        </td>
                        <td className="py-2 text-right text-gray-500 dark:text-gray-400">
                          {p.memoryMB?.toFixed(0)} MB
                        </td>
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
              <div className="mb-3 flex items-center gap-2">
                <ServerStackIcon className="h-4 w-4 text-purple-400" />
                <Typography
                  variant="small"
                  className="text-xs font-bold uppercase tracking-widest text-gray-500 dark:text-gray-400"
                >
                  Top Processes by Memory
                </Typography>
              </div>
              <div className="overflow-x-auto">
                <table className="w-full text-xs">
                  <thead>
                    <tr className="border-b border-gray-200 dark:border-gray-700">
                      <th className="py-2 text-left font-medium text-gray-500 dark:text-gray-400">
                        Process
                      </th>
                      <th className="py-2 text-right font-medium text-gray-500 dark:text-gray-400">
                        PID
                      </th>
                      <th className="py-2 text-right font-medium text-gray-500 dark:text-gray-400">
                        Memory
                      </th>
                      <th className="py-2 text-right font-medium text-gray-500 dark:text-gray-400">
                        CPU (s)
                      </th>
                    </tr>
                  </thead>
                  <tbody>
                    {liveMetrics.topProcessesByMemory.map((p, i) => (
                      <tr
                        key={i}
                        className="border-b border-gray-100 dark:border-gray-800"
                      >
                        <td className="max-w-[120px] truncate py-2 font-medium text-gray-800 dark:text-gray-200">
                          {p.name}
                        </td>
                        <td className="py-2 text-right text-gray-500 dark:text-gray-400">
                          {p.pid}
                        </td>
                        <td className="py-2 text-right text-gray-800 dark:text-gray-200">
                          {p.memoryMB?.toFixed(0)} MB
                        </td>
                        <td className="py-2 text-right text-gray-500 dark:text-gray-400">
                          {p.cpuSeconds?.toFixed(1)}
                        </td>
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
      {(() => {
        // Prefer agent network data (richest), then SuperOps
        const agentNics = agentHW?.network || [];
        const agentStats = (agentLive?.network || []).reduce((m, s) => {
          m[s.iface] = s;
          return m;
        }, {});
        const superopsNics =
          liveMetrics?.network || summary?.networkInterfaces || [];
        const nics = agentNics.length ? agentNics : superopsNics;
        if (!nics.length) return null;
        return (
          <GlassCard glowColor={COLORS.success} className="p-5">
            <div className="mb-4 flex items-center gap-2">
              <SignalIcon className="h-4 w-4 text-green-400" />
              <Typography
                variant="small"
                className="text-xs font-bold uppercase tracking-widest text-gray-500 dark:text-gray-400"
              >
                Network Interfaces
              </Typography>
            </div>
            <div className="grid grid-cols-1 gap-3 md:grid-cols-2 lg:grid-cols-3">
              {nics.map((nic, i) => {
                const stats = agentStats[nic.iface] || {};
                const online =
                  nic.operstate === "up" || nic.operstate === "unknown";
                return (
                  <div
                    key={i}
                    className="rounded-xl border border-gray-200 bg-gray-50 p-3 dark:border-gray-700/50 dark:bg-gray-800/50"
                  >
                    <div className="mb-2 flex items-center gap-2">
                      <div
                        className={`h-2 w-2 shrink-0 rounded-full ${online ? "bg-emerald-500" : "bg-gray-400"}`}
                      />
                      <Typography
                        variant="small"
                        className="truncate text-xs font-semibold text-gray-800 dark:text-white"
                      >
                        {nic.iface ||
                          nic.name ||
                          nic.adapterType ||
                          `Adapter ${i + 1}`}
                        {nic.type ? ` (${nic.type})` : ""}
                      </Typography>
                    </div>
                    <div className="space-y-1 text-xs text-gray-500 dark:text-gray-400">
                      <div className="flex justify-between">
                        <span>IPv4</span>
                        <span className="font-mono text-gray-700 dark:text-gray-300">
                          {nic.ip4 || nic.ipAddress || "—"}
                        </span>
                      </div>
                      {nic.ip6 && (
                        <div className="flex justify-between">
                          <span>IPv6</span>
                          <span className="font-mono max-w-[120px] truncate text-gray-700 dark:text-gray-300">
                            {nic.ip6}
                          </span>
                        </div>
                      )}
                      <div className="flex justify-between">
                        <span>MAC</span>
                        <span className="font-mono text-gray-700 dark:text-gray-300">
                          {nic.mac || nic.macAddress || "—"}
                        </span>
                      </div>
                      {nic.speedMbps > 0 && (
                        <div className="flex justify-between">
                          <span>Speed</span>
                          <span className="text-gray-700 dark:text-gray-300">
                            {nic.speedMbps} Mbps
                          </span>
                        </div>
                      )}
                      {nic.dhcp != null && (
                        <div className="flex justify-between">
                          <span>DHCP</span>
                          <span className="text-gray-700 dark:text-gray-300">
                            {nic.dhcp ? "Yes" : "No"}
                          </span>
                        </div>
                      )}
                      {stats.rxSec != null && (
                        <div className="mt-1 flex justify-between border-t border-gray-200 pt-1 dark:border-gray-700">
                          <span className="text-blue-400">
                            ↓ {formatBytes(stats.rxSec)}
                          </span>
                          <span className="text-emerald-400">
                            ↑ {formatBytes(stats.txSec)}
                          </span>
                        </div>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          </GlassCard>
        );
      })()}

      {/* ========== CPU CORE LOADS (agent only) ========== */}
      {agentLive?.cpu?.coreLoads?.length > 0 && (
        <GlassCard glowColor={COLORS.primary} className="p-5">
          <div className="mb-4 flex items-center gap-2">
            <CpuOutlineIcon className="h-4 w-4 text-cyan-400" />
            <Typography
              variant="small"
              className="text-xs font-bold uppercase tracking-widest text-gray-500 dark:text-gray-400"
            >
              CPU Core Loads
            </Typography>
            {agentHW?.cpu?.brand && (
              <Typography
                variant="small"
                className="ml-2 text-xs text-gray-400 dark:text-gray-500"
              >
                {agentHW.cpu.brand} — {agentHW.cpu.physicalCores}C /{" "}
                {agentHW.cpu.cores}T
                {agentHW.cpu.speedGHz
                  ? ` @ ${agentHW.cpu.speedGHz.toFixed(2)} GHz`
                  : ""}
                {agentLive.cpu.temperatureC
                  ? ` · ${agentLive.cpu.temperatureC.toFixed(0)}°C`
                  : ""}
              </Typography>
            )}
          </div>
          <div className="grid grid-cols-4 gap-2 sm:grid-cols-6 lg:grid-cols-8">
            {agentLive.cpu.coreLoads.map((load, i) => {
              const color = getGaugeColor(load);
              return (
                <div key={i} className="flex flex-col items-center gap-1">
                  <div
                    className="flex h-16 w-full flex-col-reverse overflow-hidden rounded-lg"
                    style={{ background: `${color}18` }}
                  >
                    <div
                      className="w-full rounded-b-lg transition-all duration-300"
                      style={{ height: `${load}%`, background: color }}
                    />
                  </div>
                  <Typography
                    variant="small"
                    className="text-[10px] text-gray-400"
                  >
                    C{i}
                  </Typography>
                  <Typography
                    variant="small"
                    className="text-xs font-bold"
                    style={{ color }}
                  >
                    {load.toFixed(0)}%
                  </Typography>
                </div>
              );
            })}
          </div>
        </GlassCard>
      )}

      {/* ========== BATTERY + BITLOCKER ROW ========== */}
      {(agentHW?.battery?.hasBattery || agentHW?.bitlocker?.length > 0) && (
        <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
          {/* Battery */}
          {agentHW?.battery?.hasBattery &&
            (() => {
              const bat = agentLive?.battery || agentHW.battery;
              const health = agentHW.battery.healthPercent;
              const isCharging = bat.isCharging;
              const pct = bat.percent ?? 0;
              const BatIcon =
                pct > 60
                  ? Battery100Icon
                  : pct > 20
                    ? Battery50Icon
                    : Battery0Icon;
              const batColor = isCharging
                ? COLORS.success
                : getGaugeColor(100 - pct);
              return (
                <GlassCard glowColor={batColor} className="p-5">
                  <div className="mb-4 flex items-center gap-2">
                    <BatIcon className="h-4 w-4" style={{ color: batColor }} />
                    <Typography
                      variant="small"
                      className="text-xs font-bold uppercase tracking-widest text-gray-500 dark:text-gray-400"
                    >
                      Battery
                    </Typography>
                    {isCharging && (
                      <Chip
                        value="Charging"
                        size="sm"
                        color="green"
                        className="rounded-full text-xs"
                      />
                    )}
                    {bat.isOnAC && !isCharging && (
                      <Chip
                        value="On AC"
                        size="sm"
                        color="blue"
                        className="rounded-full text-xs"
                      />
                    )}
                  </div>
                  {/* Charge bar */}
                  <div className="mb-4">
                    <div className="mb-1 flex justify-between">
                      <Typography
                        variant="small"
                        className="text-xs text-gray-500 dark:text-gray-400"
                      >
                        Charge Level
                      </Typography>
                      <Typography
                        variant="small"
                        className="text-xs font-bold"
                        style={{ color: batColor }}
                      >
                        {pct.toFixed(0)}%
                        {bat.timeRemainingMins > 0 &&
                          ` · ${Math.floor(bat.timeRemainingMins / 60)}h ${bat.timeRemainingMins % 60}m remaining`}
                      </Typography>
                    </div>
                    <div className="h-3 overflow-hidden rounded-full bg-gray-200 dark:bg-gray-700">
                      <div
                        className="h-full rounded-full transition-all"
                        style={{ width: `${pct}%`, background: batColor }}
                      />
                    </div>
                  </div>
                  {/* Health + details */}
                  <div className="space-y-1.5">
                    {health != null && (
                      <div className="flex justify-between">
                        <Typography
                          variant="small"
                          className="text-xs text-gray-500 dark:text-gray-400"
                        >
                          Health
                        </Typography>
                        <Typography
                          variant="small"
                          className="text-xs font-semibold"
                          style={{
                            color:
                              health >= 80
                                ? COLORS.success
                                : health >= 50
                                  ? COLORS.warning
                                  : COLORS.danger,
                          }}
                        >
                          {health}%
                          {health >= 80
                            ? " Good"
                            : health >= 50
                              ? " Degraded"
                              : " Replace Soon"}
                        </Typography>
                      </div>
                    )}
                    {agentHW.battery.cycleCount != null && (
                      <div className="flex justify-between">
                        <Typography
                          variant="small"
                          className="text-xs text-gray-500 dark:text-gray-400"
                        >
                          Cycle Count
                        </Typography>
                        <Typography
                          variant="small"
                          className="text-xs font-semibold text-gray-800 dark:text-white"
                        >
                          {agentHW.battery.cycleCount}
                        </Typography>
                      </div>
                    )}
                    {agentHW.battery.maxCapacity &&
                      agentHW.battery.designedCapacity && (
                        <div className="flex justify-between">
                          <Typography
                            variant="small"
                            className="text-xs text-gray-500 dark:text-gray-400"
                          >
                            Capacity (max / design)
                          </Typography>
                          <Typography
                            variant="small"
                            className="text-xs font-semibold text-gray-800 dark:text-white"
                          >
                            {agentHW.battery.maxCapacity} /{" "}
                            {agentHW.battery.designedCapacity} mWh
                          </Typography>
                        </div>
                      )}
                    {agentHW.battery.manufacturer && (
                      <div className="flex justify-between">
                        <Typography
                          variant="small"
                          className="text-xs text-gray-500 dark:text-gray-400"
                        >
                          Manufacturer
                        </Typography>
                        <Typography
                          variant="small"
                          className="text-xs font-semibold text-gray-800 dark:text-white"
                        >
                          {agentHW.battery.manufacturer}
                        </Typography>
                      </div>
                    )}
                  </div>
                </GlassCard>
              );
            })()}

          {/* BitLocker */}
          {agentHW?.bitlocker?.length > 0 && (
            <GlassCard glowColor={COLORS.info} className="p-5">
              <div className="mb-4 flex items-center gap-2">
                <ShieldSolidIcon className="h-4 w-4 text-blue-400" />
                <Typography
                  variant="small"
                  className="text-xs font-bold uppercase tracking-widest text-gray-500 dark:text-gray-400"
                >
                  BitLocker Status
                </Typography>
              </div>
              <div className="space-y-3">
                {agentHW.bitlocker.map((vol, i) => {
                  const isOn =
                    vol.protectionStatus === "On" ||
                    vol.volumeStatus === "FullyEncrypted";
                  const isOff =
                    vol.protectionStatus === "Off" ||
                    vol.volumeStatus === "FullyDecrypted";
                  const isPart = vol.volumeStatus === "EncryptionInProgress";
                  const color = isOn
                    ? COLORS.success
                    : isOff
                      ? COLORS.danger
                      : COLORS.warning;
                  return (
                    <div
                      key={i}
                      className="flex items-center gap-3 rounded-xl border border-gray-200 bg-gray-50 p-3 dark:border-gray-700/50 dark:bg-gray-800/50"
                    >
                      {isOn ? (
                        <ShieldSolidIcon className="text-emerald-500 h-8 w-8 shrink-0" />
                      ) : (
                        <ShieldExclamationIcon className="h-8 w-8 shrink-0 text-red-500" />
                      )}
                      <div className="min-w-0 flex-1">
                        <div className="mb-1 flex items-center gap-2">
                          <Typography
                            variant="small"
                            className="text-sm font-bold text-gray-800 dark:text-white"
                          >
                            {vol.mountPoint || `Volume ${i + 1}`}
                          </Typography>
                          <Chip
                            value={
                              isOn
                                ? "Encrypted"
                                : isOff
                                  ? "Not Encrypted"
                                  : isPart
                                    ? "In Progress"
                                    : vol.protectionStatus
                            }
                            size="sm"
                            className="rounded-full text-xs"
                            color={isOn ? "green" : isOff ? "red" : "amber"}
                          />
                        </div>
                        <div className="space-y-0.5 text-xs text-gray-500 dark:text-gray-400">
                          {vol.encryptionMethod && (
                            <div>Method: {vol.encryptionMethod}</div>
                          )}
                          {vol.encryptionPercentage != null && !isOn && (
                            <div>
                              <div className="mt-1 h-1.5 overflow-hidden rounded-full bg-gray-200 dark:bg-gray-700">
                                <div
                                  className="h-full rounded-full"
                                  style={{
                                    width: `${vol.encryptionPercentage}%`,
                                    background: color,
                                  }}
                                />
                              </div>
                              {vol.encryptionPercentage}% complete
                            </div>
                          )}
                          {vol.lockStatus && <div>Lock: {vol.lockStatus}</div>}
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            </GlassCard>
          )}
        </div>
      )}

      {/* ========== GPU DETAILS (agent only) ========== */}
      {agentHW?.gpu?.length > 0 && (
        <GlassCard glowColor={COLORS.purple} className="p-5">
          <div className="mb-4 flex items-center gap-2">
            <BoltIcon className="h-4 w-4 text-purple-400" />
            <Typography
              variant="small"
              className="text-xs font-bold uppercase tracking-widest text-gray-500 dark:text-gray-400"
            >
              GPU / Display
            </Typography>
          </div>
          <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
            {agentHW.gpu.map((g, i) => (
              <div
                key={i}
                className="space-y-1.5 rounded-xl border border-gray-200 bg-gray-50 p-3 dark:border-gray-700/50 dark:bg-gray-800/50"
              >
                <Typography
                  variant="small"
                  className="truncate text-sm font-bold text-gray-800 dark:text-white"
                >
                  {g.model}
                </Typography>
                <div className="space-y-1 text-xs text-gray-500 dark:text-gray-400">
                  {g.vendor && (
                    <div className="flex justify-between">
                      <span>Vendor</span>
                      <span className="font-medium text-gray-700 dark:text-gray-300">
                        {g.vendor}
                      </span>
                    </div>
                  )}
                  {g.vramMB > 0 && (
                    <div className="flex justify-between">
                      <span>VRAM</span>
                      <span className="font-medium text-gray-700 dark:text-gray-300">
                        {g.vramMB >= 1024
                          ? `${(g.vramMB / 1024).toFixed(1)} GB`
                          : `${g.vramMB} MB`}
                      </span>
                    </div>
                  )}
                  {g.driverVersion && (
                    <div className="flex justify-between">
                      <span>Driver</span>
                      <span className="font-medium text-gray-700 dark:text-gray-300">
                        {g.driverVersion}
                      </span>
                    </div>
                  )}
                  {g.currentResX && (
                    <div className="flex justify-between">
                      <span>Resolution</span>
                      <span className="font-medium text-gray-700 dark:text-gray-300">
                        {g.currentResX}×{g.currentResY} @ {g.currentRefreshRate}
                        Hz
                      </span>
                    </div>
                  )}
                  {g.temperatureC && (
                    <div className="flex justify-between">
                      <span>Temp</span>
                      <span
                        className="font-medium"
                        style={{ color: getGaugeColor(g.temperatureC) }}
                      >
                        {g.temperatureC.toFixed(0)}°C
                      </span>
                    </div>
                  )}
                  {g.utilizationGpu != null && (
                    <div className="flex justify-between">
                      <span>Utilization</span>
                      <span className="font-medium text-gray-700 dark:text-gray-300">
                        {g.utilizationGpu.toFixed(0)}%
                      </span>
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
        <div className="mb-4 flex flex-col items-start justify-between gap-3 sm:flex-row sm:items-center">
          <div className="flex items-center gap-2">
            <CommandLineIcon className="h-4 w-4 text-blue-400" />
            <Typography
              variant="small"
              className="text-xs font-bold uppercase tracking-widest text-gray-500 dark:text-gray-400"
            >
              Installed Software
            </Typography>
            {combinedSoftware.length > 0 && (
              <Chip
                value={`${combinedSoftware.length}`}
                size="sm"
                className="rounded-full bg-blue-500/20 text-xs text-blue-400"
              />
            )}
            {agentHW?.installedApps?.length > 0 && (
              <Chip
                value="Live from device"
                size="sm"
                color="green"
                className="rounded-full text-xs"
              />
            )}
          </div>
          <div className="w-full sm:w-64">
            <Input
              size="md"
              placeholder="Search software..."
              icon={<MagnifyingGlassIcon className="h-4 w-4" />}
              value={softwareSearch}
              onChange={(e) => setSoftwareSearch(e.target.value)}
              className="!border-gray-300 text-gray-800 dark:!border-gray-600 dark:text-white"
              labelProps={{ className: "hidden" }}
              containerProps={{ className: "min-w-0" }}
            />
          </div>
        </div>
        <div className="max-h-[400px] overflow-x-auto overflow-y-auto">
          <table className="w-full text-xs">
            <thead className="sticky top-0 z-10 bg-white dark:bg-gray-900/90">
              <tr className="border-b border-gray-200 dark:border-gray-700">
                <th className="px-2 py-2 text-left font-medium text-gray-500 dark:text-gray-400">
                  Name
                </th>
                <th className="px-2 py-2 text-left font-medium text-gray-500 dark:text-gray-400">
                  Version
                </th>
                <th className="hidden px-2 py-2 text-left font-medium text-gray-500 dark:text-gray-400 md:table-cell">
                  Publisher
                </th>
                <th className="hidden px-2 py-2 text-left font-medium text-gray-500 dark:text-gray-400 lg:table-cell">
                  Install Date
                </th>
                <th className="hidden px-2 py-2 text-right font-medium text-gray-500 dark:text-gray-400 lg:table-cell">
                  Size
                </th>
              </tr>
            </thead>
            <tbody>
              {filteredSoftware.length > 0 ? (
                filteredSoftware.map((sw, i) => (
                  <tr
                    key={i}
                    className="border-b border-gray-100 hover:bg-gray-50 dark:border-gray-800 dark:hover:bg-gray-800/50"
                  >
                    <td className="max-w-[200px] truncate px-2 py-2 font-medium text-gray-800 dark:text-gray-200">
                      {sw.name || sw.displayName || "-"}
                    </td>
                    <td className="max-w-[100px] truncate px-2 py-2 text-gray-500 dark:text-gray-400">
                      {sw.version || sw.displayVersion || "-"}
                    </td>
                    <td className="hidden max-w-[150px] truncate px-2 py-2 text-gray-500 dark:text-gray-400 md:table-cell">
                      {sw.publisher || "-"}
                    </td>
                    <td className="hidden px-2 py-2 text-gray-500 dark:text-gray-400 lg:table-cell">
                      {sw.installDate || "-"}
                    </td>
                    <td className="hidden px-2 py-2 text-right text-gray-500 dark:text-gray-400 lg:table-cell">
                      {sw.size || "-"}
                    </td>
                  </tr>
                ))
              ) : (
                <tr>
                  <td colSpan={5} className="py-8 text-center text-gray-400">
                    {combinedSoftware.length
                      ? "No matching software"
                      : agentStatus === "offline"
                        ? "Install the device agent to see installed applications"
                        : "No software data available"}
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
