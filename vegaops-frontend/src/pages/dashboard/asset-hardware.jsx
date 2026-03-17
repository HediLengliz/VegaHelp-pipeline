import React, { useState, useEffect, useCallback, useRef } from "react";
import { useParams, useNavigate, useSearchParams } from "react-router-dom";
import { Typography, Spinner } from "@material-tailwind/react";
import {
    ArrowLeftIcon,
    CpuChipIcon,
    CircleStackIcon,
    ArchiveBoxIcon,
    ComputerDesktopIcon,
    WifiIcon,
    BoltIcon,
    ServerIcon,
    ArrowPathIcon,
    CheckCircleIcon,
    ExclamationCircleIcon,
} from "@heroicons/react/24/outline";
import { assetService } from "@/services/assetService";

/* ─── CSS injection ──────────────────────────────────────────────────────── */
const S_ID = "hw-dash-styles";
if (!document.getElementById(S_ID)) {
    const s = document.createElement("style");
    s.id = S_ID;
    s.textContent = `
        @keyframes hwFadeIn {
            from { opacity:0; transform:translateY(6px) }
            to   { opacity:1; transform:translateY(0) }
        }
        .hw-fade { animation: hwFadeIn 0.25s ease-out forwards; }
        @keyframes barGrow { from { width:0 } }
        .bar-grow { animation: barGrow 0.8s cubic-bezier(.22,.68,0,1) forwards; }
        @keyframes countUp { from { opacity:0; transform:scale(0.8) } to { opacity:1; transform:scale(1) } }
        .count-in { animation: countUp 0.4s cubic-bezier(.34,1.56,.64,1) forwards; }
    `;
    document.head.appendChild(s);
}

/* ─── Sidebar tabs ───────────────────────────────────────────────────────── */
const TABS = [
    { key: "overview",  label: "Overview",     Icon: ServerIcon,          color: "#207ba7" },
    { key: "cpu",       label: "CPU",           Icon: CpuChipIcon,         color: "#8b5cf6" },
    { key: "memory",    label: "Memory",        Icon: CircleStackIcon,     color: "#06b6d4" },
    { key: "disk",      label: "Disk Storage",  Icon: ArchiveBoxIcon,      color: "#f59e0b" },
    { key: "gpu",       label: "GPU",           Icon: ComputerDesktopIcon, color: "#ec4899" },
    { key: "network",   label: "Network",       Icon: WifiIcon,            color: "#22c55e" },
    { key: "battery",   label: "Battery",       Icon: BoltIcon,            color: "#f97316" },
];

/* ─── Helpers ────────────────────────────────────────────────────────────── */
function fmtBytes(bytes) {
    if (!bytes) return null;
    const b = Number(bytes);
    if (b >= 1e12) return `${(b / 1e12).toFixed(2)} TB`;
    if (b >= 1e9)  return `${(b / 1e9).toFixed(2)} GB`;
    if (b >= 1e6)  return `${(b / 1e6).toFixed(2)} MB`;
    return `${b} B`;
}
function fmtMB(mb) {
    if (!mb) return null;
    const n = Number(mb);
    if (n >= 1024) return `${(n / 1024).toFixed(2)} GB`;
    return `${n} MB`;
}
function fmtCache(kb) {
    if (!kb) return null;
    const n = Number(kb);
    if (n >= 1024 * 1024) return `${(n / 1024 / 1024).toFixed(0)} GB`;
    if (n >= 1024) return `${(n / 1024).toFixed(0)} MB`;
    return `${n} KB`;
}
function val(obj, ...keys) {
    if (!obj) return undefined;
    for (const k of keys) {
        const v = obj[k];
        if (v !== undefined && v !== null && v !== "" && v !== "NA") return v;
    }
    return undefined;
}
function pct(used, total) {
    if (!used || !total) return null;
    return ((Number(used) / Number(total)) * 100).toFixed(1);
}

/* ─── Reusable UI atoms ──────────────────────────────────────────────────── */
function MetricCard({ label, value, sub, color = "#207ba7", large }) {
    if (value === undefined || value === null || value === "") return null;
    return (
        <div className="relative overflow-hidden bg-white dark:bg-gray-900 rounded-2xl border border-gray-200 dark:border-gray-800 p-4 flex flex-col gap-1">
            <div className="absolute top-0 left-0 right-0 h-0.5" style={{ background: color }} />
            <span className="text-[10px] font-bold uppercase tracking-wider text-gray-400">{label}</span>
            <span className={`font-bold text-gray-800 dark:text-white count-in ${large ? "text-2xl" : "text-lg"}`}>
                {String(value)}
            </span>
            {sub && <span className="text-[11px] text-gray-400">{sub}</span>}
        </div>
    );
}

function HWField({ label, value, mono }) {
    if (value === undefined || value === null || value === "" || value === "NA") return null;
    return (
        <div className="flex flex-col gap-0.5">
            <span className="text-[10px] font-bold text-gray-400 dark:text-gray-500 uppercase tracking-wider">{label}</span>
            <span className={`text-sm font-medium text-gray-800 dark:text-gray-200 ${mono ? "font-mono text-xs" : ""}`}>{String(value)}</span>
        </div>
    );
}

function UsageBar({ label, used, total, usedLabel, freeLabel, color = "#207ba7" }) {
    const p = pct(used, total);
    if (!p) return null;
    const pNum = Number(p);
    const barColor = pNum > 85 ? "#ef4444" : pNum > 65 ? "#f59e0b" : color;
    return (
        <div>
            {label && <p className="text-xs font-bold text-gray-400 uppercase tracking-wider mb-2">{label}</p>}
            <div className="flex items-center justify-between text-[11px] text-gray-500 mb-1">
                <span>{usedLabel}</span>
                <span>{freeLabel} • {p}%</span>
            </div>
            <div className="w-full h-2.5 rounded-full bg-gray-100 dark:bg-gray-800 overflow-hidden">
                <div
                    className="h-full rounded-full bar-grow"
                    style={{ width: `${Math.min(pNum, 100)}%`, background: barColor }}
                />
            </div>
        </div>
    );
}

function SectionHeader({ Icon, title, color }) {
    return (
        <div className="flex items-center gap-3 mb-5">
            <div className="h-9 w-9 rounded-xl flex items-center justify-center" style={{ background: `${color}15` }}>
                <Icon className="h-5 w-5" style={{ color }} />
            </div>
            <Typography variant="h6" className="font-bold text-gray-800 dark:text-white">{title}</Typography>
        </div>
    );
}

function Card({ children, className = "" }) {
    return (
        <div className={`bg-white dark:bg-gray-900 rounded-2xl border border-gray-200 dark:border-gray-800 p-5 ${className}`}>
            {children}
        </div>
    );
}

function EmptySection({ label }) {
    return (
        <Card>
            <div className="flex flex-col items-center justify-center py-10 text-center">
                <ExclamationCircleIcon className="h-10 w-10 text-gray-300 dark:text-gray-600 mb-3" />
                <p className="text-sm text-gray-500 dark:text-gray-400">No {label} data available from SuperOps RMM</p>
                <p className="text-xs text-gray-400 dark:text-gray-500 mt-1">Data syncs every 15 minutes via the SuperOps agent</p>
            </div>
        </Card>
    );
}

/* ─── Section components ──────────────────────────────────────────────────── */

function OverviewSection({ hw, asset }) {
    // portal sub-objects: hw.memory, hw.disk (array), hw.network (array), hw.cpu (timeseries)
    const mem = hw?.memory || {};
    const disks = hw?.disk || asset?.storageDevices || [];
    const adapters = hw?.network || [];
    const cpuDataPoints = hw?.cpu?.metricSeries?.[0]?.data || [];
    const latestCpuUsage = cpuDataPoints.length > 0 ? cpuDataPoints[cpuDataPoints.length - 1] : null;

    const cpuName = asset?.cpuName;
    const totalRamMB = val(mem, "totalMemory");
    const totalRamGB = totalRamMB ? fmtMB(Number(totalRamMB)) : (asset?.totalMemoryGB ? `${asset.totalMemoryGB} GB` : null);
    const totalDiskRaw = disks.reduce((s, d) => s + (Number(d.size || 0)), 0);
    const totalStorageGB = totalDiskRaw ? fmtDiskSize(totalDiskRaw) : (asset?.totalStorageGB ? `${asset.totalStorageGB} GB` : null);
    const activeAdapters = adapters.filter(a => {
        const s = val(a, "status");
        return s && (s.toLowerCase() === "active" || s.toLowerCase() === "up");
    });

    return (
        <div className="flex flex-col gap-4 hw-fade">
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-4">
                {cpuName && (
                    <div className="sm:col-span-2">
                        <MetricCard label="Processor" value={cpuName} color="#8b5cf6" />
                    </div>
                )}
                {latestCpuUsage != null && <MetricCard label="CPU Usage" value={`${Number(latestCpuUsage).toFixed(1)} %`} color="#8b5cf6" />}
                {totalRamGB && <MetricCard label="Total RAM" value={totalRamGB} color="#06b6d4" />}
                {val(mem, "memUsage") != null && <MetricCard label="RAM Usage" value={`${Number(val(mem, "memUsage")).toFixed(1)} %`} color="#06b6d4" />}
                {totalStorageGB && <MetricCard label="Total Storage" value={totalStorageGB} color="#f59e0b" />}
                {adapters.length > 0 && (
                    <MetricCard label="Network Adapters" value={adapters.length} sub={activeAdapters.length > 0 ? `${activeAdapters.length} active` : undefined} color="#22c55e" />
                )}
                {disks.length > 0 && <MetricCard label="Disks" value={disks.length} color="#f97316" />}
                {asset?.superOpsPatchStatus && (
                    <MetricCard label="Patch Status" value={asset.superOpsPatchStatus} color={asset.superOpsPatchStatus === "Fully Patched" ? "#22c55e" : "#f59e0b"} />
                )}
            </div>
            {asset?.superOpsLoggedInUser && (
                <Card>
                    <div className="grid grid-cols-2 sm:grid-cols-3 gap-4">
                        <HWField label="Last Logged In User" value={asset.superOpsLoggedInUser} />
                        <HWField label="Agent Version" value={asset.superOpsAgentVersion} mono />
                        <HWField label="Uptime" value={asset.superOpsUptime} />
                        <HWField label="Client" value={asset.superOpsClientName} />
                        <HWField label="Site" value={asset.superOpsSiteName} />
                        <HWField label="Device Category" value={asset.superOpsDeviceCategory} />
                    </div>
                </Card>
            )}
        </div>
    );
}

function CpuSection({ hw, asset }) {
    // portal-hardware.js returns hw.cpu from getTimeseriesData (metricId 2012 = CPU %)
    // hw.cpu = { time: [...], metricSeries: [{ metricId, data: [n, n, ...], name }], meta: [...] }
    const cpuTimeseries = hw?.cpu;
    const dataPoints = cpuTimeseries?.metricSeries?.[0]?.data || [];
    const latestUsage = dataPoints.length > 0 ? dataPoints[dataPoints.length - 1] : null;
    const avgUsage = dataPoints.length > 0
        ? (dataPoints.reduce((s, v) => s + Number(v), 0) / dataPoints.length).toFixed(1)
        : null;
    const peakUsage = dataPoints.length > 0 ? Math.max(...dataPoints.map(Number)).toFixed(1) : null;

    // Processor specs come from local DB (not in portal timeseries)
    const cpuName = asset?.cpuName;
    const cores = asset?.cpuCores;
    const speedGHz = asset?.cpuSpeedGHz ? `${asset.cpuSpeedGHz} GHz` : null;

    const hasData = cpuName || latestUsage != null || cores;
    if (!hasData) return <EmptySection label="CPU" />;

    return (
        <div className="flex flex-col gap-4 hw-fade">
            {/* Hero card */}
            <div className="relative overflow-hidden rounded-2xl p-5 text-white" style={{ background: "linear-gradient(135deg,#8b5cf6,#6d28d9)" }}>
                <div className="absolute -right-6 -top-6 h-24 w-24 rounded-full bg-white/10" />
                <div className="absolute -right-2 -bottom-8 h-32 w-32 rounded-full bg-white/5" />
                <div className="flex items-center gap-3 mb-1">
                    <CpuChipIcon className="h-5 w-5 opacity-70" />
                    <span className="text-xs font-bold uppercase tracking-wider opacity-70">Processor</span>
                </div>
                <p className="font-bold text-base sm:text-lg leading-snug">{cpuName || "Unknown CPU"}</p>
                {speedGHz && <p className="text-sm opacity-70 mt-0.5">{speedGHz}{cores ? ` · ${cores} cores` : ""}</p>}
            </div>

            {/* Live usage from portal timeseries */}
            {latestUsage != null && (
                <Card>
                    <p className="text-[10px] font-bold uppercase tracking-wider text-gray-400 mb-3">Live Usage (Last 24h avg 15-min intervals)</p>
                    <div className="flex items-end gap-1 h-16 mb-3">
                        {dataPoints.slice(-48).map((v, i) => {
                            const h = Math.max(4, (Number(v) / 100) * 64);
                            const color = Number(v) > 80 ? "#ef4444" : Number(v) > 60 ? "#f59e0b" : "#8b5cf6";
                            return <div key={i} className="flex-1 rounded-sm" style={{ height: `${h}px`, background: color, opacity: 0.7 }} />;
                        })}
                    </div>
                    <div className="flex items-center gap-3">
                        <UsageBar
                            used={latestUsage}
                            total={100}
                            usedLabel={`${Number(latestUsage).toFixed(1)}% current`}
                            freeLabel={`${avgUsage}% avg`}
                            color="#8b5cf6"
                        />
                    </div>
                </Card>
            )}

            {/* Metrics */}
            {(latestUsage != null || avgUsage || peakUsage || speedGHz) && (
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                    {latestUsage != null && <MetricCard label="Current Usage" value={`${Number(latestUsage).toFixed(1)} %`} color="#8b5cf6" large />}
                    {avgUsage && <MetricCard label="24h Average" value={`${avgUsage} %`} color="#6d28d9" large />}
                    {peakUsage && <MetricCard label="24h Peak" value={`${peakUsage} %`} color={Number(peakUsage) > 80 ? "#ef4444" : "#f59e0b"} large />}
                    {speedGHz && <MetricCard label="Clock Speed" value={speedGHz} color="#22c55e" large />}
                </div>
            )}

            {/* Specs from local DB */}
            {(cpuName || cores) && (
                <Card>
                    <p className="text-[10px] font-bold uppercase tracking-wider text-gray-400 mb-4">Specifications</p>
                    <div className="grid grid-cols-2 sm:grid-cols-3 gap-5">
                        <HWField label="Physical Cores" value={cores} />
                        <HWField label="Clock Speed" value={speedGHz} />
                        <HWField label="Data Points" value={dataPoints.length > 0 ? `${dataPoints.length} samples` : null} />
                    </div>
                </Card>
            )}
        </div>
    );
}

function MemorySection({ hw, asset }) {
    // portal-hardware.js returns hw.memory from getAssetMemoryDetailsV2
    const mem = hw?.memory || {};
    const totalMB = val(mem, "totalMemory") || (asset?.totalMemoryGB ? asset.totalMemoryGB * 1024 : null);
    const usedMB = val(mem, "usedMemory");
    const availMB = val(mem, "availableMemory");
    const usagePct = val(mem, "memUsage")
        ?? (usedMB && totalMB ? ((Number(usedMB) / Number(totalMB)) * 100).toFixed(2) : null);
    const swapTotal = val(mem, "swapTotalMem");
    const swapUsed = val(mem, "swapUsedMem");
    const swapAvail = val(mem, "swapAvailableMem");
    const slots = val(mem, "totalRamSlots");
    const usedSlots = val(mem, "usedRamSlots");

    const hasData = totalMB;
    if (!hasData) return <EmptySection label="memory" />;

    const totalGBLabel = fmtMB(Number(totalMB));
    const usedGBLabel = usedMB ? fmtMB(Number(usedMB)) : null;
    const availGBLabel = availMB ? fmtMB(Number(availMB)) : null;

    return (
        <div className="flex flex-col gap-4 hw-fade">
            {/* Usage card */}
            <Card>
                <div className="flex items-center justify-between mb-4">
                    <div>
                        <p className="text-[10px] font-bold uppercase tracking-wider text-gray-400 mb-1">Memory Usage</p>
                        <p className="text-3xl font-bold text-gray-800 dark:text-white count-in">
                            {usedGBLabel || totalGBLabel}
                            {usagePct && <span className="text-sm font-normal text-gray-400 ml-2">({Number(usagePct).toFixed(1)}%)</span>}
                        </p>
                        {totalGBLabel && usedGBLabel && (
                            <p className="text-xs text-gray-400 mt-0.5">{availGBLabel} available of {totalGBLabel} total</p>
                        )}
                    </div>
                    <CircleStackIcon className="h-10 w-10 text-cyan-400/30" />
                </div>
                {usagePct && (
                    <UsageBar
                        used={usedMB}
                        total={totalMB}
                        usedLabel={usedGBLabel ? `${usedGBLabel} used` : "Used"}
                        freeLabel={availGBLabel ? `${availGBLabel} free` : "Free"}
                        color="#06b6d4"
                    />
                )}
            </Card>

            {/* Metrics */}
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
                {totalGBLabel && <MetricCard label="Total Memory" value={totalGBLabel} color="#06b6d4" />}
                {usedGBLabel && <MetricCard label="Used Memory" value={usedGBLabel} color="#ef4444" />}
                {availGBLabel && <MetricCard label="Available Memory" value={availGBLabel} color="#22c55e" />}
                {usagePct && <MetricCard label="Memory Usage" value={`${Number(usagePct).toFixed(2)} %`} color="#8b5cf6" />}
                {swapTotal && <MetricCard label="Swap Total" value={fmtMB(swapTotal)} color="#6b7280" />}
                {swapAvail && <MetricCard label="Swap Available" value={fmtMB(swapAvail)} color="#6b7280" />}
                {swapUsed && <MetricCard label="Swap Used" value={fmtMB(swapUsed)} color="#f59e0b" />}
                {slots && <MetricCard label="No. of Slots" value={slots} color="#207ba7" />}
                {usedSlots != null && <MetricCard label="Used Slots" value={usedSlots} color="#207ba7" />}
                {slots && usedSlots != null && <MetricCard label="Available Slots" value={Number(slots) - Number(usedSlots)} color="#22c55e" />}
            </div>
        </div>
    );
}

function fmtDiskSize(n) {
    if (n === undefined || n === null || n === "") return null;
    const num = Number(n);
    if (isNaN(num)) return String(n);
    // portal returns GB values (e.g. 512.0); large numbers are bytes
    if (num > 1e9) return fmtBytes(num);
    if (num > 1024) return `${(num / 1024).toFixed(1)} TB`;
    return `${num.toFixed(0)} GB`;
}

function DiskSection({ hw, asset }) {
    // portal-hardware.js returns hw.disk from getAssetDiskDetailsV2
    const disks = hw?.disk || asset?.storageDevices || [];

    if (!disks.length) return <EmptySection label="disk" />;

    return (
        <div className="flex flex-col gap-4 hw-fade">
            {disks.map((disk, i) => {
                // portal fields: drive, discType, fileSystem, size, freeSize, driveUsage, discTypeEnum
                const name = val(disk, "drive", "model", "name", "deviceName") || `Disk ${i + 1}`;
                const device = val(disk, "drive", "device", "deviceId");
                const conn = disk.discTypeEnum?.value || val(disk, "discType", "connection", "connectionType", "interfaceType");
                const fs = val(disk, "fileSystem");
                const sizeRaw = val(disk, "size", "diskSize", "totalSize");
                const freeRaw = val(disk, "freeSize", "freeSpace");
                const driveUsagePct = val(disk, "driveUsage");   // pre-computed % from portal
                const sizeLabel = fmtDiskSize(sizeRaw);
                const freeLabel = fmtDiskSize(freeRaw);
                const usedLabel = (sizeRaw && freeRaw) ? fmtDiskSize(Number(sizeRaw) - Number(freeRaw)) : null;
                const health = val(disk, "healthStatus", "health", "status");

                return (
                    <Card key={i}>
                        <div className="flex items-start gap-3 mb-4">
                            <div className="h-10 w-10 rounded-xl bg-amber-50 dark:bg-amber-900/20 flex items-center justify-center shrink-0">
                                <ArchiveBoxIcon className="h-5 w-5 text-amber-500" />
                            </div>
                            <div className="flex-1">
                                <p className="font-bold text-gray-800 dark:text-white">{name}</p>
                                <div className="flex flex-wrap items-center gap-2 mt-0.5">
                                    {fs && <span className="text-[11px] text-gray-400 font-mono">{fs}</span>}
                                    {conn && (
                                        <span className="text-[10px] bg-gray-100 dark:bg-gray-800 text-gray-600 dark:text-gray-300 px-2 py-0.5 rounded-full font-semibold uppercase">
                                            {conn}
                                        </span>
                                    )}
                                    {health && (
                                        <span className="text-[10px] bg-green-100 dark:bg-green-900/30 text-green-700 dark:text-green-400 px-2 py-0.5 rounded-full font-semibold">
                                            {health}
                                        </span>
                                    )}
                                </div>
                            </div>
                            {sizeLabel && (
                                <span className="text-sm font-bold text-gray-700 dark:text-gray-200 shrink-0">{sizeLabel}</span>
                            )}
                        </div>
                        {driveUsagePct != null ? (
                            <div>
                                <div className="flex items-center justify-between text-[11px] text-gray-500 mb-1">
                                    <span>{usedLabel ? `${usedLabel} used` : "Used"}</span>
                                    <span>{freeLabel ? `${freeLabel} free` : "Free"} • {Number(driveUsagePct).toFixed(1)}%</span>
                                </div>
                                <div className="w-full h-2.5 rounded-full bg-gray-100 dark:bg-gray-800 overflow-hidden">
                                    <div
                                        className="h-full rounded-full bar-grow"
                                        style={{ width: `${Math.min(Number(driveUsagePct), 100)}%`, background: Number(driveUsagePct) > 85 ? "#ef4444" : Number(driveUsagePct) > 65 ? "#f59e0b" : "#f59e0b" }}
                                    />
                                </div>
                            </div>
                        ) : (sizeRaw && freeRaw) ? (
                            <UsageBar
                                used={Number(sizeRaw) - Number(freeRaw)}
                                total={sizeRaw}
                                usedLabel={usedLabel ? `${usedLabel} used` : "Used"}
                                freeLabel={freeLabel ? `${freeLabel} free` : "Free"}
                                color="#f59e0b"
                            />
                        ) : null}
                    </Card>
                );
            })}
        </div>
    );
}

function GpuSection({ hw, asset }) {
    const gpu = hw?.gpu;
    const gpuName = asset?.gpuName;

    if (!gpu && !gpuName) return <EmptySection label="GPU" />;

    const gpuObj = typeof gpu === "object" && gpu !== null ? gpu : {};
    const name = val(gpuObj, "name", "model", "gpuName") || gpuName;
    const vram = val(gpuObj, "vram", "videoRam", "adapterRam");

    return (
        <div className="flex flex-col gap-4 hw-fade">
            <div className="relative overflow-hidden rounded-2xl p-5 text-white" style={{ background: "linear-gradient(135deg,#ec4899,#be185d)" }}>
                <div className="flex items-center gap-3 mb-1">
                    <ComputerDesktopIcon className="h-5 w-5 opacity-70" />
                    <span className="text-xs font-bold uppercase tracking-wider opacity-70">Graphics</span>
                </div>
                <p className="font-bold text-lg">{name || "Unknown GPU"}</p>
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
                {vram && <MetricCard label="VRAM" value={fmtMB(Number(vram)) || `${vram} MB`} color="#ec4899" />}
                {val(gpuObj, "driverVersion") && <MetricCard label="Driver Version" value={val(gpuObj, "driverVersion")} color="#be185d" />}
                {val(gpuObj, "status") && <MetricCard label="Status" value={val(gpuObj, "status")} color="#22c55e" />}
            </div>
        </div>
    );
}

function NetworkSection({ hw, asset }) {
    // portal-hardware.js returns hw.network from getAssetNetworkDetails*
    const adapters = hw?.network || [];

    if (!adapters.length) {
        // Fallback: show basic info from local DB
        const hasLocal = asset?.publicIp || asset?.macAddress || asset?.gateway;
        if (!hasLocal) return <EmptySection label="network" />;
        return (
            <div className="hw-fade">
                <Card>
                    <SectionHeader Icon={WifiIcon} title="Network Info" color="#22c55e" />
                    <div className="grid grid-cols-2 sm:grid-cols-3 gap-4">
                        <HWField label="Public IP" value={asset.publicIp} mono />
                        <HWField label="MAC Address" value={asset.macAddress} mono />
                        <HWField label="Gateway" value={asset.gateway} mono />
                        <HWField label="Domain" value={asset.domainName} mono />
                    </div>
                </Card>
            </div>
        );
    }

    return (
        <div className="flex flex-col gap-4 hw-fade">
            {adapters.map((adapter, i) => {
                const name = val(adapter, "name", "adapterName") || `Adapter ${i + 1}`;
                const connType = val(adapter, "connectType", "connectionType", "type", "adapterType");
                const mac = val(adapter, "mac", "macAddress");
                const ipv4 = val(adapter, "ipv4Address", "ipAddress", "ip");
                const ipv6 = val(adapter, "ipv6Address");
                const dataIn = val(adapter, "dataInPerSec", "dataInPerSecond", "bytesReceivedPerSec");
                const dataOut = val(adapter, "dataOutPerSec", "dataOutPerSecond", "bytesSentPerSec");
                const status = val(adapter, "status");
                const mtu = val(adapter, "mtu");
                const infIndex = val(adapter, "infIndex", "interfaceIndex", "index");
                const isActive = status && (status.toLowerCase() === "active" || status.toLowerCase() === "up");

                return (
                    <Card key={i}>
                        <div className="flex items-center gap-3 mb-4">
                            <div className="h-9 w-9 rounded-xl bg-green-50 dark:bg-green-900/20 flex items-center justify-center shrink-0">
                                <WifiIcon className="h-4 w-4 text-green-500" />
                            </div>
                            <div className="flex-1 min-w-0">
                                <p className="font-bold text-gray-800 dark:text-white text-sm">{name}</p>
                                {connType && <p className="text-xs text-gray-400">{connType}</p>}
                            </div>
                            {status && (
                                <span className={`text-[10px] font-bold px-2.5 py-1 rounded-full ${
                                    isActive ? "bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-400"
                                             : "bg-gray-100 text-gray-500 dark:bg-gray-800 dark:text-gray-400"
                                }`}>
                                    {isActive && <span className="inline-block h-1.5 w-1.5 rounded-full bg-green-500 mr-1" />}
                                    {status}
                                </span>
                            )}
                        </div>

                        <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 mb-3">
                            <HWField label="MAC" value={mac} mono />
                            <HWField label="IPv4 Address" value={ipv4 !== "NA" ? ipv4 : null} mono />
                            <HWField label="IPv6 Address" value={ipv6 !== "NA" ? ipv6 : null} mono />
                            <HWField label="INF Index" value={infIndex} />
                            <HWField label="MTU" value={mtu} />
                        </div>

                        {(dataIn || dataOut) && (
                            <div className="grid grid-cols-2 gap-3 pt-3 border-t border-gray-100 dark:border-gray-800">
                                {dataIn && dataIn !== "0 bps" && (
                                    <div className="bg-green-50 dark:bg-green-900/20 rounded-xl px-3 py-2">
                                        <p className="text-[10px] font-bold uppercase tracking-wider text-green-600 dark:text-green-400">Data In / sec</p>
                                        <p className="text-sm font-bold text-green-700 dark:text-green-300 mt-0.5">{dataIn}</p>
                                    </div>
                                )}
                                {dataOut && dataOut !== "0 bps" && (
                                    <div className="bg-blue-50 dark:bg-blue-900/20 rounded-xl px-3 py-2">
                                        <p className="text-[10px] font-bold uppercase tracking-wider text-blue-600 dark:text-blue-400">Data Out / sec</p>
                                        <p className="text-sm font-bold text-blue-700 dark:text-blue-300 mt-0.5">{dataOut}</p>
                                    </div>
                                )}
                            </div>
                        )}
                    </Card>
                );
            })}
        </div>
    );
}

function BatterySection({ hw, asset }) {
    const bat = hw?.battery || asset?.battery;

    if (!bat) return <EmptySection label="battery" />;

    const batObj = typeof bat === "object" && bat !== null ? bat : {};
    const health = val(batObj, "healthPercentage", "health", "batteryHealth");
    const status = val(batObj, "healthStatus", "status");
    const cycles = val(batObj, "cycleCount", "cycles");
    const isCharging = val(batObj, "isCharging", "charging");
    const capacity = val(batObj, "designCapacity", "fullCapacity", "capacity");
    const current = val(batObj, "currentCapacity");

    const hasData = health || status || cycles;
    if (!hasData) return <EmptySection label="battery" />;

    const healthNum = health ? Number(health) : null;
    const barColor = healthNum !== null ? (healthNum >= 80 ? "#22c55e" : healthNum >= 50 ? "#f59e0b" : "#ef4444") : "#207ba7";

    return (
        <div className="flex flex-col gap-4 hw-fade">
            <div className="relative overflow-hidden rounded-2xl p-5 text-white" style={{ background: `linear-gradient(135deg,${barColor},${barColor}aa)` }}>
                <div className="flex items-center gap-3 mb-2">
                    <BoltIcon className="h-5 w-5 opacity-80" />
                    <span className="text-xs font-bold uppercase tracking-wider opacity-70">Battery</span>
                    {isCharging && <span className="ml-auto text-xs bg-white/20 px-2 py-0.5 rounded-full">Charging</span>}
                </div>
                {healthNum !== null && (
                    <p className="text-4xl font-bold">{healthNum}%<span className="text-base font-normal opacity-70 ml-2">health</span></p>
                )}
                {status && <p className="text-sm opacity-70 mt-1">{status}</p>}
            </div>

            {healthNum !== null && (
                <Card>
                    <div className="flex items-center justify-between mb-2">
                        <p className="text-xs font-bold uppercase tracking-wider text-gray-400">Battery Health</p>
                        <span className="text-sm font-bold" style={{ color: barColor }}>{healthNum}%</span>
                    </div>
                    <div className="w-full h-3 rounded-full bg-gray-100 dark:bg-gray-800 overflow-hidden">
                        <div className="h-full rounded-full bar-grow" style={{ width: `${healthNum}%`, background: barColor }} />
                    </div>
                </Card>
            )}

            <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
                {cycles && <MetricCard label="Cycle Count" value={cycles} color="#f97316" />}
                {capacity && <MetricCard label="Design Capacity" value={`${capacity} mWh`} color="#207ba7" />}
                {current && <MetricCard label="Current Capacity" value={`${current} mWh`} color="#22c55e" />}
            </div>
        </div>
    );
}

/* ─── Main page component ─────────────────────────────────────────────────── */

export function AssetHardware() {
    const { id } = useParams();
    const navigate = useNavigate();
    const [searchParams, setSearchParams] = useSearchParams();
    const activeTab = searchParams.get("section") || "cpu";

    const [asset, setAsset] = useState(null);
    const [hwData, setHwData] = useState(null);
    const [loading, setLoading] = useState(true);
    const [refreshing, setRefreshing] = useState(false);
    const [lastUpdated, setLastUpdated] = useState(null);
    const [countdown, setCountdown] = useState(30);
    const countdownRef = useRef(null);

    /* Load local asset */
    useEffect(() => {
        assetService.getAssetById(id)
            .then(setAsset)
            .catch(() => navigate("/dashboard/assets"));
    }, [id, navigate]);

    /* Fetch hardware from portal-hardware.js Puppeteer proxy */
    const fetchHW = useCallback(async (quiet = false) => {
        if (!asset?.superOpsId) {
            setLoading(false);
            return;
        }
        if (!quiet) setRefreshing(true);
        try {
            const resp = await assetService.getPortalHardware(asset.superOpsId, 'all');
            // resp = { ok: true, data: { memory, disk, cpu, network, userLog, ... } }
            setHwData(resp?.data || resp || {});
            setLastUpdated(new Date());
        } catch {
            // Silently ignore — local asset data will be used as fallback
        } finally {
            setLoading(false);
            setRefreshing(false);
        }
    }, [asset?.superOpsId]);

    useEffect(() => { fetchHW(); }, [fetchHW]);

    /* Auto-refresh every 30s */
    useEffect(() => {
        if (!asset?.superOpsId) return;
        const interval = setInterval(() => fetchHW(true), 30000);
        return () => clearInterval(interval);
    }, [fetchHW, asset?.superOpsId]);

    /* Countdown timer */
    useEffect(() => {
        clearInterval(countdownRef.current);
        if (!asset?.superOpsId) return;
        setCountdown(30);
        countdownRef.current = setInterval(() => {
            setCountdown((c) => {
                if (c <= 1) { return 30; }
                return c - 1;
            });
        }, 1000);
        return () => clearInterval(countdownRef.current);
    }, [lastUpdated, asset?.superOpsId]);

    const currentTab = TABS.find(t => t.key === activeTab) || TABS[1];

    const renderContent = () => {
        const props = { hw: hwData, asset };
        switch (activeTab) {
            case "overview": return <OverviewSection {...props} />;
            case "cpu":      return <CpuSection {...props} />;
            case "memory":   return <MemorySection {...props} />;
            case "disk":     return <DiskSection {...props} />;
            case "gpu":      return <GpuSection {...props} />;
            case "network":  return <NetworkSection {...props} />;
            case "battery":  return <BatterySection {...props} />;
            default:         return <CpuSection {...props} />;
        }
    };

    if (!asset && loading) {
        return <div className="flex h-64 items-center justify-center"><Spinner className="h-12 w-12" /></div>;
    }

    return (
        <div className="flex flex-col gap-4 pb-12">
            {/* Page header */}
            <div className="flex items-center justify-between gap-4">
                <div className="flex items-center gap-3">
                    <button
                        onClick={() => navigate(`/dashboard/assets/${id}`)}
                        className="p-2 rounded-xl border border-gray-200 dark:border-white/10 hover:bg-gray-100 dark:hover:bg-white/5 transition-colors"
                    >
                        <ArrowLeftIcon className="h-4 w-4 text-gray-500 dark:text-gray-400" />
                    </button>
                    <div>
                        <Typography variant="h5" className="font-bold text-gray-900 dark:text-white leading-tight">
                            {asset?.hostname || asset?.assetTag || "Asset"} — Hardware
                        </Typography>
                        <p className="text-xs text-gray-400 font-mono mt-0.5">{asset?.assetTag}</p>
                    </div>
                </div>

                {/* Refresh controls */}
                <div className="flex items-center gap-2">
                    {lastUpdated && (
                        <div className="hidden sm:flex items-center gap-1.5 text-xs text-gray-400">
                            <CheckCircleIcon className="h-3.5 w-3.5 text-green-500" />
                            <span>Updated {lastUpdated.toLocaleTimeString()}</span>
                            <span className="text-gray-300 dark:text-gray-600">•</span>
                            <span>Refresh in {countdown}s</span>
                        </div>
                    )}
                    <button
                        onClick={() => fetchHW()}
                        disabled={refreshing}
                        className="flex items-center gap-1.5 px-3 py-2 rounded-xl bg-gray-100 dark:bg-gray-800 hover:bg-gray-200 dark:hover:bg-gray-700 text-gray-600 dark:text-gray-300 text-xs font-medium transition-all disabled:opacity-50"
                    >
                        <ArrowPathIcon className={`h-3.5 w-3.5 ${refreshing ? "animate-spin" : ""}`} />
                        {refreshing ? "Syncing..." : "Refresh"}
                    </button>
                </div>
            </div>

            {/* Main layout */}
            <div className="flex gap-5 items-start">
                {/* Sidebar */}
                <div className="w-48 shrink-0 bg-white dark:bg-gray-900 rounded-2xl border border-gray-200 dark:border-gray-800 overflow-hidden">
                    {/* Asset meta */}
                    <div className="px-4 py-4 border-b border-gray-100 dark:border-gray-800 bg-gradient-to-br from-[#1a6386]/5 to-transparent">
                        <div className="flex items-center gap-2.5">
                            <div className="h-8 w-8 rounded-lg bg-[#1a6386]/10 flex items-center justify-center shrink-0">
                                <ComputerDesktopIcon className="h-4 w-4 text-[#1a6386]" />
                            </div>
                            <div className="min-w-0">
                                <p className="font-bold text-gray-800 dark:text-white text-xs leading-tight truncate">
                                    {asset?.hostname || asset?.assetTag || "Loading..."}
                                </p>
                                <p className="text-[10px] text-gray-400 font-mono truncate">{asset?.assetTag}</p>
                            </div>
                        </div>
                        {asset?.superOpsId && (
                            <div className="mt-2 flex items-center gap-1">
                                <span className="h-1.5 w-1.5 rounded-full bg-green-500" />
                                <span className="text-[10px] text-gray-400">SuperOps connected</span>
                            </div>
                        )}
                    </div>

                    {/* Nav */}
                    <div className="p-2 flex flex-col gap-0.5">
                        {TABS.map((tab) => {
                            const isActive = tab.key === activeTab;
                            return (
                                <button
                                    key={tab.key}
                                    onClick={() => setSearchParams({ section: tab.key })}
                                    className={`w-full flex items-center gap-2.5 px-3 py-2.5 rounded-xl text-sm font-medium transition-all duration-150 ${
                                        isActive
                                            ? "text-white shadow-sm"
                                            : "text-gray-600 dark:text-gray-400 hover:bg-gray-100 dark:hover:bg-gray-800 hover:text-gray-800 dark:hover:text-gray-200"
                                    }`}
                                    style={isActive ? { background: tab.color } : {}}
                                >
                                    <tab.Icon className="h-4 w-4 shrink-0" />
                                    <span className="text-xs">{tab.label}</span>
                                </button>
                            );
                        })}
                    </div>
                </div>

                {/* Content */}
                <div className="flex-1 min-w-0">
                    {/* Section header */}
                    <div className="flex items-center gap-2.5 mb-4">
                        <div className="h-7 w-7 rounded-lg flex items-center justify-center" style={{ background: `${currentTab.color}20` }}>
                            <currentTab.Icon className="h-4 w-4" style={{ color: currentTab.color }} />
                        </div>
                        <Typography variant="h6" className="font-bold text-gray-800 dark:text-white">{currentTab.label}</Typography>
                        {refreshing && <Spinner className="h-4 w-4 ml-1 text-gray-400" />}
                    </div>

                    {loading ? (
                        <div className="flex h-48 items-center justify-center">
                            <Spinner className="h-8 w-8" />
                        </div>
                    ) : (
                        renderContent()
                    )}
                </div>
            </div>
        </div>
    );
}

export default AssetHardware;
