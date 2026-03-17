import React, { useState, useEffect, useCallback, useMemo, useDeferredValue } from "react";
import { useNavigate, useSearchParams, useLocation } from "react-router-dom";
import {
    Typography, Chip, Input, Button, IconButton, Tooltip, Spinner,
} from "@material-tailwind/react";
import {
    ComputerDesktopIcon, PlusIcon, ClockIcon, MagnifyingGlassIcon, EyeIcon,
    ArchiveBoxIcon, LockClosedIcon, CheckIcon, BuildingOfficeIcon,
    PencilSquareIcon, TrashIcon, XMarkIcon, UserIcon, CalendarDaysIcon,
    ExclamationTriangleIcon, CpuChipIcon,
} from "@heroicons/react/24/outline";

const HW_ORANGE = "#f97316";
import { assetService } from "@/services/assetService";
import { companyService } from "@/services/companyService";
import { toast } from "react-hot-toast";
import { useCompany } from "@/contexts/CompanyContext";
import { useAuth } from "@/contexts/AuthContext";
import {
    Cell, ResponsiveContainer, BarChart, Bar, XAxis, YAxis,
    CartesianGrid, Tooltip as RechartsTooltip,
} from "recharts";

const COLORS = {
    primary: "#207ba7",
    success: "#22c55e",
    warning: "#f59e0b",
    danger:  "#ef4444",
    info:    "#3b82f6",
    purple:  "#8b5cf6",
};

// ── Animated Counter ──────────────────────────────────────────────────────────
function AnimatedCounter({ value = 0, duration = 1200 }) {
    const [count, setCount] = useState(0);
    useEffect(() => {
        if (!value) { setCount(0); return; }
        let start;
        let raf;
        const step = (ts) => {
            if (!start) start = ts;
            const p = Math.min((ts - start) / duration, 1);
            const ease = 1 - Math.pow(1 - p, 4);
            setCount(Math.floor(ease * value));
            if (p < 1) raf = requestAnimationFrame(step);
        };
        raf = requestAnimationFrame(step);
        return () => cancelAnimationFrame(raf);
    }, [value, duration]);
    return <span>{count}</span>;
}

// ── Glass Card ────────────────────────────────────────────────────────────────
function GlassCard({ children, className = "", glowColor = COLORS.primary, onClick, id }) {
    return (
        <div
            id={id}
            onClick={onClick}
            className={`relative overflow-hidden rounded-2xl bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-800 shadow-sm ${className}`}
            style={{ boxShadow: `0 0 0 1px ${glowColor}10` }}
        >
            {children}
        </div>
    );
}

// ── Chart Tooltip ─────────────────────────────────────────────────────────────
function ChartTip({ active, payload, label }) {
    if (!active || !payload?.length) return null;
    return (
        <div className="bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-700 rounded-xl shadow-xl p-3 text-sm">
            {label && <p className="text-gray-500 dark:text-gray-400 text-xs mb-1">{label}</p>}
            {payload.map((e, i) => (
                <div key={i} className="flex items-center gap-2">
                    <div className="w-2 h-2 rounded-full" style={{ background: e.color }} />
                    <span className="text-gray-900 dark:text-white font-semibold">{e.name}: {e.value}</span>
                </div>
            ))}
        </div>
    );
}

// ── Status Chip ───────────────────────────────────────────────────────────────
function StatusBadge({ status = "" }) {
    const s = status.toLowerCase();
    let bg = "bg-gray-100 dark:bg-gray-800 text-gray-500 dark:text-gray-400";
    if (s.includes("deployed") || s.includes("active"))   bg = "bg-green-100 dark:bg-green-900/30 text-green-700 dark:text-green-400";
    else if (s.includes("stock"))  bg = "bg-blue-100 dark:bg-blue-900/30 text-blue-700 dark:text-blue-400";
    else if (s.includes("maint"))  bg = "bg-amber-100 dark:bg-amber-900/30 text-amber-700 dark:text-amber-400";
    else if (s.includes("retir") || s.includes("inact")) bg = "bg-red-100 dark:bg-red-900/30 text-red-600 dark:text-red-400";
    return (
        <span className={`inline-flex items-center px-2 py-0.5 rounded-full text-[11px] font-semibold whitespace-nowrap ${bg}`}>
            {status || "Unknown"}
        </span>
    );
}

// ── Asset Health Card — mirrors SecurityScoreCard design ──────────────────────
function AssetHealthCard({ stats, statusData, mounted, onStatusClick, activeFilter }) {
    const [hovered, setHovered] = useState(null);
    const total = Math.max(stats.total, 1);
    const healthPct = Math.round((stats.active / total) * 100);

    const healthColor = healthPct >= 85 ? "#22c55e"
        : healthPct >= 65 ? "#f59e0b"
        : healthPct >= 40 ? "#f97316"
        : "#ef4444";
    const healthLabel = healthPct >= 85 ? "Healthy" : healthPct >= 65 ? "Good" : healthPct >= 40 ? "Fair" : "Critical";

    return (
        <GlassCard glowColor={healthColor} className="overflow-visible">
            <div className="absolute top-0 left-0 right-0 h-1 rounded-t-2xl"
                style={{ background: `linear-gradient(90deg, ${healthColor}cc, ${healthColor}44)` }} />

            <div className="px-6 pt-5 pb-3 flex items-center justify-between">
                <div>
                    <div className="flex items-center gap-2">
                        <ComputerDesktopIcon className="w-4 h-4" style={{ color: healthColor }} />
                        <Typography variant="h6" className="font-bold text-gray-900 dark:text-white">Asset Health</Typography>
                    </div>
                    <Typography variant="small" className="text-gray-400 text-xs mt-0.5 ml-6">
                        {stats.total} total devices
                    </Typography>
                </div>
                <span className="text-xs font-bold px-2.5 py-1 rounded-full"
                    style={{ backgroundColor: `${healthColor}18`, color: healthColor, border: `1px solid ${healthColor}40` }}>
                    {healthLabel}
                </span>
            </div>

            <div className="px-5 pb-5">
                {/* Big score + bar */}
                <div className="flex items-center gap-4 mb-4">
                    <div className="shrink-0 w-16 h-16 rounded-2xl flex flex-col items-center justify-center"
                        style={{ backgroundColor: `${healthColor}15`, border: `2px solid ${healthColor}30` }}>
                        <span className="text-2xl font-black leading-none tabular-nums" style={{ color: healthColor }}>
                            <AnimatedCounter value={mounted ? healthPct : 0} />
                        </span>
                        <span className="text-[9px] font-bold text-gray-400 uppercase tracking-wider mt-0.5">% active</span>
                    </div>
                    <div className="flex-1 min-w-0">
                        <div className="flex justify-between text-[9px] font-semibold mb-1 px-0.5">
                            <span style={{ color: "#ef4444" }}>Critical</span>
                            <span style={{ color: "#f97316" }}>Fair</span>
                            <span style={{ color: "#f59e0b" }}>Good</span>
                            <span style={{ color: "#22c55e" }}>Healthy</span>
                        </div>
                        <div className="relative h-3 rounded-full overflow-hidden bg-gray-100 dark:bg-gray-800">
                            <div className="absolute inset-0 flex">
                                <div className="h-full" style={{ width: '40%', background: '#ef444418' }} />
                                <div className="h-full" style={{ width: '25%', background: '#f9731618' }} />
                                <div className="h-full" style={{ width: '20%', background: '#f59e0b18' }} />
                                <div className="h-full" style={{ width: '15%', background: '#22c55e18' }} />
                            </div>
                            <div className="absolute left-0 top-0 h-full rounded-full transition-all duration-1000 ease-out"
                                style={{
                                    width: mounted ? `${healthPct}%` : '0%',
                                    background: `linear-gradient(90deg, #ef4444, ${healthColor})`,
                                    boxShadow: `0 0 8px ${healthColor}60`,
                                    transitionDelay: '200ms',
                                }} />
                            {[40, 65, 85].map(t => (
                                <div key={t} className="absolute top-0 bottom-0 w-px"
                                    style={{ left: `${t}%`, backgroundColor: 'rgba(255,255,255,0.4)' }} />
                            ))}
                        </div>
                        <div className="relative h-3 mt-0.5 px-0.5">
                            {[0, 40, 65, 85, 100].map(t => (
                                <span key={t} className="absolute text-[9px] text-gray-400 dark:text-gray-600"
                                    style={{ left: `${t}%`, transform: 'translateX(-50%)' }}>{t}</span>
                            ))}
                        </div>
                    </div>
                </div>

                {/* Summary hint */}
                <div className="mb-3 rounded-xl px-3 py-2 text-xs flex items-center justify-between"
                    style={{ backgroundColor: `${healthColor}0d`, border: `1px solid ${healthColor}25` }}>
                    <span className="text-gray-500 dark:text-gray-400">{stats.active} active · {stats.inactive} inactive</span>
                    <span className="font-bold" style={{ color: healthColor }}>
                        {healthPct >= 85 ? 'Fleet healthy ✓' : `${stats.inactive} device${stats.inactive !== 1 ? 's' : ''} need attention`}
                    </span>
                </div>

                {/* Per-status interactive rows */}
                <div className="space-y-1.5">
                    {statusData.map((item, i) => {
                        const pct = Math.round((item.value / total) * 100);
                        const isHov = hovered === i;
                        const sk = item.statusKey || "";
                        const isFiltered =
                            (activeFilter === "active"   && (sk === "ACTIVE" || sk === "DEPLOYED")) ||
                            (activeFilter === "inactive" && sk !== "ACTIVE" && sk !== "DEPLOYED");
                        return (
                            <div key={i}
                                className="rounded-xl px-3 py-2.5 cursor-pointer select-none transition-all duration-200"
                                style={{
                                    backgroundColor: isHov || isFiltered ? `${item.color}12` : 'transparent',
                                    border: `1px solid ${isHov || isFiltered ? item.color + '40' : 'transparent'}`,
                                    transform: isHov ? 'translateX(2px)' : 'none',
                                }}
                                onMouseEnter={() => setHovered(i)}
                                onMouseLeave={() => setHovered(null)}
                                onClick={() => onStatusClick?.(item)}
                            >
                                <div className="flex items-center justify-between mb-1.5">
                                    <div className="flex items-center gap-2">
                                        <div className="w-2 h-2 rounded-full shrink-0" style={{ backgroundColor: item.color }} />
                                        <span className="text-xs font-bold text-gray-800 dark:text-gray-200">{item.name}</span>
                                    </div>
                                    <div className="flex items-center gap-2 shrink-0">
                                        <span className="text-[10px] text-gray-400">{item.value}</span>
                                        <span className="text-xs font-extrabold tabular-nums min-w-[32px] text-right"
                                            style={{ color: item.color }}>{pct}%</span>
                                    </div>
                                </div>
                                <div className="h-1.5 rounded-full overflow-hidden" style={{ backgroundColor: `${item.color}18` }}>
                                    <div className="h-full rounded-full transition-all duration-700 ease-out"
                                        style={{
                                            width: mounted ? `${pct}%` : '0%',
                                            background: `linear-gradient(90deg, ${item.color}80, ${item.color})`,
                                            transitionDelay: `${i * 80 + 300}ms`,
                                            boxShadow: isHov ? `0 0 8px ${item.color}50` : 'none',
                                        }} />
                                </div>
                            </div>
                        );
                    })}
                </div>
            </div>
        </GlassCard>
    );
}

export function Assets() {
    const navigate = useNavigate();
    const location = useLocation();
    const { user } = useAuth();
    const { selectedCompany, clearCompany } = useCompany();

    // ── Data state ────────────────────────────────────────────────────────────
    const [assets, setAssets]               = useState([]);
    const [superOpsAssets, setSuperOpsAssets] = useState([]);
    const [globalStats, setGlobalStats]     = useState(null);
    const [companyUsers, setCompanyUsers]   = useState([]);
    const [loading, setLoading]             = useState(true);
    const [loadingSuperOps, setLoadingSuperOps] = useState(false);
    const [loadingUsers, setLoadingUsers]   = useState(false);
    const [mounted, setMounted]             = useState(false);
    const [confirmDeleteId, setConfirmDeleteId] = useState(null);
    const [deletingId, setDeletingId]       = useState(null);

    // ── SuperOps company mapping state ────────────────────────────────────────
    const [companyMapping, setCompanyMapping]   = useState(null);  // null=loading, false=not linked
    const [superOpsClients, setSuperOpsClients] = useState([]);
    const [showLinkPanel, setShowLinkPanel]     = useState(false);
    const [selectedSoClient, setSelectedSoClient] = useState("");
    const [savingLink, setSavingLink]           = useState(false);

    // ── Filter state ──────────────────────────────────────────────────────────
    const [searchParams, setSearchParams] = useSearchParams();
    const filterTab = searchParams.get("filter") || "all";
    const setFilterTab = useCallback((val) => {
        setSearchParams(val === "all" ? {} : { filter: val }, { replace: true });
        document.getElementById("asset-table-section")?.scrollIntoView({ behavior: "smooth" });
    }, [setSearchParams]);

    const [searchTerm, setSearchTerm] = useState("");
    const [sortBy, setSortBy]         = useState("id");
    const [dateFrom, setDateFrom]     = useState("");
    const [dateTo, setDateTo]         = useState("");
    const [userFilter, setUserFilter] = useState("");
    const [typeFilter, setTypeFilter] = useState("");

    const deferredSearch = useDeferredValue(searchTerm);

    useEffect(() => { setMounted(true); }, []);

    // ── Fetch ─────────────────────────────────────────────────────────────────
    const fetchAssets = useCallback(async () => {
        try {
            setLoading(true);
            const [list, statsData] = await Promise.all([
                assetService.fetchAllAssets(),
                assetService.getStats(),
            ]);
            setAssets(list);
            setGlobalStats(statsData || {});
        } catch {
            toast.error("Failed to load assets");
        } finally {
            setLoading(false);
        }
    }, []);

    useEffect(() => { fetchAssets(); }, [fetchAssets]);
    useEffect(() => {
        const t = setInterval(fetchAssets, 30000);
        return () => clearInterval(t);
    }, [fetchAssets]);

    // ── Company users — reset filters + re-fetch on company switch ───────────
    const prevCompanyRef = React.useRef(null);
    useEffect(() => {
        if (!selectedCompany?.id) {
            setCompanyUsers([]);
            return;
        }
        // Company switched — reset all filters and refresh asset data
        if (prevCompanyRef.current !== selectedCompany.id) {
            prevCompanyRef.current = selectedCompany.id;
            setSearchParams({}, { replace: true });
            setSearchTerm(""); setDateFrom(""); setDateTo(""); setUserFilter(""); setTypeFilter("");
            fetchAssets();
        }
        setLoadingUsers(true);
        companyService.getCompanyUsers(selectedCompany.id)
            .then(res => setCompanyUsers(res.data || []))
            .catch(() => setCompanyUsers([]))
            .finally(() => setLoadingUsers(false));
    }, [selectedCompany?.id, fetchAssets, setSearchParams]);

    // ── SuperOps company mapping + asset pull ────────────────────────────────
    useEffect(() => {
        if (!selectedCompany?.id) {
            setCompanyMapping(null);
            setSuperOpsAssets([]);
            setShowLinkPanel(false);
            return;
        }

        // 1. Look up the SuperOps clientId for this company
        setCompanyMapping(null); // loading
        assetService.getCompanyMapping(selectedCompany.id)
            .then(mapping => {
                setCompanyMapping(mapping);
                if (mapping?.mapped && mapping.superOpsClientId) {
                    // 2. Fetch SuperOps assets for this client
                    setLoadingSuperOps(true);
                    return assetService.getSuperOpsAssetsByClient(mapping.superOpsClientId)
                        .then(res => setSuperOpsAssets(res?.assets || []))
                        .catch(() => setSuperOpsAssets([]))
                        .finally(() => setLoadingSuperOps(false));
                } else {
                    setSuperOpsAssets([]);
                    // Pre-load SuperOps client list so the link picker is instant
                    assetService.getSuperOpsClients()
                        .then(res => setSuperOpsClients(res || []))
                        .catch(() => {});
                }
            })
            .catch(() => {
                setCompanyMapping(false);
                setSuperOpsAssets([]);
            });
    }, [selectedCompany?.id]);

    const handleSaveLink = async () => {
        if (!selectedSoClient || !selectedCompany) return;
        setSavingLink(true);
        try {
            const client = superOpsClients.find(c => c.clientId === selectedSoClient || c.accountId === selectedSoClient);
            await assetService.saveCompanyMapping({
                vegaOpsCompanyId:   selectedCompany.id,
                vegaOpsCompanyName: selectedCompany.displayName,
                superOpsClientId:   selectedSoClient,
                superOpsClientName: client?.clientName || client?.name || selectedSoClient,
            });
            toast.success(`Linked ${selectedCompany.displayName} → SuperOps`);
            setShowLinkPanel(false);
            // Reload
            setLoadingSuperOps(true);
            const res = await assetService.getSuperOpsAssetsByClient(selectedSoClient);
            setSuperOpsAssets(res?.assets || []);
            setCompanyMapping({ mapped: true, superOpsClientId: selectedSoClient });
        } catch {
            toast.error("Failed to save SuperOps link");
        } finally {
            setSavingLink(false);
            setLoadingSuperOps(false);
        }
    };

    // ── Scroll to table when landing with a filter from external navigation ───
    useEffect(() => {
        if (filterTab !== "all") {
            setTimeout(() => {
                document.getElementById("asset-table-section")?.scrollIntoView({ behavior: "smooth" });
            }, 400);
        }
    }, []); // only on mount

    const companyUserIds = useMemo(() => {
        if (!companyUsers.length) return null;
        const set = new Set();
        companyUsers.forEach(u => {
            if (u.id)                 set.add(String(u.id).toLowerCase());
            if (u.username)           set.add(u.username.toLowerCase());
            if (u.email)              set.add(u.email.toLowerCase());
            if (u.userPrincipalName)  set.add(u.userPrincipalName.toLowerCase());
        });
        return set;
    }, [companyUsers]);

    // ── Company-scoped assets (for stats + dropdowns) ─────────────────────────
    const companyAssets = useMemo(() => {
        if (!companyUserIds) return assets;
        return assets.filter(a => {
            const uid   = (a.assignedUserId    || "").toLowerCase();
            const name  = (a.assignedUserName  || "").toLowerCase();
            const email = (a.assignedUserEmail || "").toLowerCase();
            return companyUserIds.has(uid) || companyUserIds.has(name) || companyUserIds.has(email);
        });
    }, [assets, companyUserIds]);

    // ── Stats (always company-scoped when company selected) ───────────────────
    const stats = useMemo(() => {
        const noHw  = a => a.superOpsId && !a.cpuName && !a.totalMemoryGB && !a.totalStorageGB;
        const hasHw = a => !!(a.cpuName || a.totalMemoryGB || a.totalStorageGB);
        if (companyUserIds) {
            const active   = companyAssets.filter(a => { const s = (a.status || "").toUpperCase(); return s === "ACTIVE" || s === "DEPLOYED"; }).length;
            const inactive = companyAssets.filter(a => { const s = (a.status || "").toUpperCase(); return s !== "ACTIVE" && s !== "DEPLOYED"; }).length;
            const bitlocker = companyAssets.filter(a => a.bitlockerStatus === "ENABLED").length;
            const noHardware  = companyAssets.filter(noHw).length;
            const hasHardware = companyAssets.filter(hasHw).length;
            return { total: companyAssets.length, active, inactive, bitlocker, noHardware, hasHardware };
        }
        const total  = globalStats?.totalAssets  || 0;
        const active = (globalStats?.activeAssets || 0) + (globalStats?.deployedAssets || 0);
        const noHardware  = assets.filter(noHw).length;
        const hasHardware = assets.filter(hasHw).length;
        return {
            total,
            active,
            inactive:  total - active,
            bitlocker: globalStats?.bitlockerEnabledAssets || 0,
            noHardware,
            hasHardware,
        };
    }, [companyAssets, companyUserIds, globalStats, assets]);

    // ── Unique users for dropdown ─────────────────────────────────────────────
    const uniqueUsers = useMemo(() => {
        const s = new Set();
        companyAssets.forEach(a => { if (a.assignedUserName?.trim()) s.add(a.assignedUserName.trim()); });
        return [...s].sort();
    }, [companyAssets]);

    // ── Unique asset types for dropdown ──────────────────────────────────────
    const uniqueTypes = useMemo(() => {
        const s = new Set();
        companyAssets.forEach(a => { if (a.assetTypeDisplayName?.trim()) s.add(a.assetTypeDisplayName.trim()); });
        return [...s].sort();
    }, [companyAssets]);

    // ── Table filtered assets ─────────────────────────────────────────────────
    const tableAssets = useMemo(() => {
        return companyAssets
            .filter(asset => {
                const s = (asset.status || "").toUpperCase();
                const isActive = s === "ACTIVE" || s === "DEPLOYED";
                if (filterTab === "active"   && !isActive) return false;
                if (filterTab === "inactive" && isActive)  return false;
                if (filterTab === "bitlocker" && asset.bitlockerStatus !== "ENABLED") return false;
                if (filterTab === "no-hardware" && !(asset.superOpsId && !asset.cpuName && !asset.totalMemoryGB && !asset.totalStorageGB)) return false;
                if (filterTab === "has-hardware" && !(asset.cpuName || asset.totalMemoryGB || asset.totalStorageGB)) return false;
                if (dateFrom) {
                    const d = asset.lastSyncDate ? new Date(asset.lastSyncDate) : null;
                    if (!d || d < new Date(dateFrom)) return false;
                }
                if (dateTo) {
                    const d = asset.lastSyncDate ? new Date(asset.lastSyncDate) : null;
                    if (!d || d > new Date(dateTo + "T23:59:59")) return false;
                }
                if (userFilter && (asset.assignedUserName || "") !== userFilter) return false;
                if (typeFilter && (asset.assetTypeDisplayName || "") !== typeFilter) return false;
                const q = deferredSearch.toLowerCase();
                return (
                    (asset.hostname       || "").toLowerCase().includes(q) ||
                    (asset.assetTag       || "").toLowerCase().includes(q) ||
                    (asset.assignedUserName || "").toLowerCase().includes(q) ||
                    (asset.manufacturer   || "").toLowerCase().includes(q)
                );
            })
            .sort((a, b) => {
                if (sortBy === "id")     return (a.assetTag || "").localeCompare(b.assetTag || "");
                if (sortBy === "name")   return (a.hostname  || "").localeCompare(b.hostname  || "");
                if (sortBy === "status") return (a.statusDisplayName || "").localeCompare(b.statusDisplayName || "");
                if (sortBy === "user")   return (a.assignedUserName  || "").localeCompare(b.assignedUserName  || "");
                if (sortBy === "type")   return (a.assetTypeDisplayName || "").localeCompare(b.assetTypeDisplayName || "");
                if (sortBy === "date")   return new Date(b.lastSyncDate || 0) - new Date(a.lastSyncDate || 0);
                return 0;
            });
    }, [companyAssets, filterTab, dateFrom, dateTo, userFilter, typeFilter, deferredSearch, sortBy]);

    const hasFilters = filterTab !== "all" || searchTerm || dateFrom || dateTo || userFilter || typeFilter;
    const clearFilters = () => {
        setSearchParams({}, { replace: true });
        setSearchTerm(""); setDateFrom(""); setDateTo(""); setUserFilter(""); setTypeFilter("");
    };

    const handleDelete = async (id) => {
        setDeletingId(id);
        try {
            await assetService.deleteAsset(id);
            toast.success("Asset deleted");
            setAssets(prev => prev.filter(a => a.id !== id));
        } catch { toast.error("Failed to delete asset"); }
        finally { setDeletingId(null); setConfirmDeleteId(null); }
    };

    // ── Charts ────────────────────────────────────────────────────────────────
    const STATUS_META = {
        ACTIVE:      { label: "Active",      color: "#22c55e" },
        DEPLOYED:    { label: "Deployed",    color: "#16a34a" },
        IN_STOCK:    { label: "In Stock",    color: "#3b82f6" },
        MAINTENANCE: { label: "Maintenance", color: "#f59e0b" },
        INACTIVE:    { label: "Inactive",    color: "#ef4444" },
        RETIRED:     { label: "Retired",     color: "#6b7280" },
        REPAIR:      { label: "Repair",      color: "#8b5cf6" },
    };

    // Per-status counts built from actual asset list (accurate, company-scoped)
    const statusData = useMemo(() => {
        if (companyAssets.length === 0) {
            // Fallback to globalStats buckets while assets are loading
            return [
                { name: "Active",      value: globalStats?.activeAssets      || 0, color: "#22c55e" },
                { name: "Deployed",    value: globalStats?.deployedAssets    || 0, color: "#16a34a" },
                { name: "In Stock",    value: globalStats?.inStockAssets     || 0, color: "#3b82f6" },
                { name: "Maintenance", value: globalStats?.maintenanceAssets || 0, color: "#f59e0b" },
            ].filter(i => i.value > 0);
        }
        const counts = {};
        companyAssets.forEach(a => {
            const key = (a.status || "UNKNOWN").toUpperCase();
            counts[key] = (counts[key] || 0) + 1;
        });
        return Object.entries(counts)
            .map(([key, value]) => {
                const meta = STATUS_META[key] || { label: key, color: COLORS.primary };
                return { name: meta.label, value, color: meta.color, statusKey: key };
            })
            .sort((a, b) => b.value - a.value)
            .filter(i => i.value > 0);
    }, [companyAssets, globalStats]);

    const typeData = useMemo(() => {
        const counts = {};
        companyAssets.forEach(a => {
            const t = a.assetTypeDisplayName?.trim();
            if (t) counts[t] = (counts[t] || 0) + 1;
        });
        const palette = [COLORS.primary, COLORS.purple, COLORS.danger, COLORS.warning, COLORS.info, COLORS.success];
        return Object.entries(counts)
            .sort((a, b) => b[1] - a[1])
            .map(([name, value], i) => ({ name, value, color: palette[i % palette.length] }));
    }, [companyAssets]);

    // ── Guard ─────────────────────────────────────────────────────────────────
    if (user?.role === "IT_SUPPORT" && !selectedCompany) {
        return (
            <div className="flex flex-col items-center justify-center min-h-[60vh] gap-6 text-center px-4">
                <div className="w-20 h-20 rounded-full bg-cyan-50 dark:bg-cyan-900/20 flex items-center justify-center">
                    <BuildingOfficeIcon className="h-10 w-10 text-cyan-500" />
                </div>
                <div>
                    <Typography variant="h5" className="font-bold text-gray-800 dark:text-white mb-2">Select a Company First</Typography>
                    <Typography variant="small" className="text-gray-500 dark:text-gray-400 max-w-sm">
                        Use the company switcher in the navbar to select a client company.
                    </Typography>
                </div>
            </div>
        );
    }

    // ── Render ────────────────────────────────────────────────────────────────
    return (
        <div className="flex flex-col gap-6 pb-8">

            {/* Company banner */}
            {selectedCompany && (
                <div className="flex items-center justify-between gap-3 px-4 py-3 rounded-xl bg-cyan-50 dark:bg-cyan-900/20 border border-cyan-200 dark:border-cyan-800">
                    <div className="flex items-center gap-2 text-sm text-cyan-800 dark:text-cyan-300">
                        <ComputerDesktopIcon className="h-4 w-4 shrink-0" />
                        <span className="font-semibold">{selectedCompany.displayName}</span>
                        {selectedCompany.domain && <span className="text-xs opacity-70">({selectedCompany.domain})</span>}
                        {loadingUsers
                            ? <Spinner className="h-3 w-3" />
                            : <span className="text-xs bg-cyan-100 dark:bg-cyan-800/50 px-2 py-0.5 rounded-full font-medium">{stats.total} asset{stats.total !== 1 ? "s" : ""}</span>
                        }
                    </div>
                    <button onClick={clearCompany} className="text-xs text-cyan-600 dark:text-cyan-400 hover:text-red-500 font-medium transition-colors px-2 py-1 rounded hover:bg-red-50 dark:hover:bg-red-900/10">
                        Clear filter
                    </button>
                </div>
            )}

            {/* SuperOps Panel — shown only when a company is selected */}
            {selectedCompany && (
                <div className={`rounded-2xl border transition-all duration-300 ${
                    companyMapping?.mapped
                        ? "bg-gradient-to-r from-violet-50 to-indigo-50 dark:from-violet-900/10 dark:to-indigo-900/10 border-violet-200 dark:border-violet-800"
                        : "bg-amber-50 dark:bg-amber-900/10 border-amber-200 dark:border-amber-800"
                } p-4`}>
                    {/* Mapped: SuperOps live data header */}
                    {companyMapping?.mapped ? (
                        <div className="flex items-center justify-between gap-3 flex-wrap">
                            <div className="flex items-center gap-3">
                                <div className="p-2 rounded-xl bg-violet-100 dark:bg-violet-900/30">
                                    <ComputerDesktopIcon className="h-4 w-4 text-violet-600 dark:text-violet-400" />
                                </div>
                                <div>
                                    <div className="flex items-center gap-2">
                                        <Typography className="text-sm font-bold text-violet-800 dark:text-violet-300">
                                            SuperOps RMM — {companyMapping.superOpsClientName || selectedCompany.displayName}
                                        </Typography>
                                        {loadingSuperOps && <div className="h-3 w-3 border-2 border-violet-400 border-t-transparent rounded-full animate-spin" />}
                                    </div>
                                    <Typography className="text-xs text-violet-600 dark:text-violet-400">
                                        {loadingSuperOps ? "Fetching live assets…" : `${superOpsAssets.length} device${superOpsAssets.length !== 1 ? "s" : ""} in RMM`}
                                    </Typography>
                                </div>
                            </div>
                            <div className="flex items-center gap-2">
                                <button
                                    onClick={() => {
                                        setLoadingSuperOps(true);
                                        assetService.getSuperOpsAssetsByClient(companyMapping.superOpsClientId)
                                            .then(res => setSuperOpsAssets(res?.assets || []))
                                            .catch(() => {})
                                            .finally(() => setLoadingSuperOps(false));
                                    }}
                                    className="text-xs font-semibold text-violet-600 dark:text-violet-400 hover:underline px-2 py-1 rounded-lg hover:bg-violet-100 dark:hover:bg-violet-900/20 transition-colors"
                                >
                                    Refresh
                                </button>
                                <button
                                    onClick={() => setShowLinkPanel(p => !p)}
                                    className="text-xs text-violet-400 hover:text-violet-600 px-2 py-1 rounded-lg hover:bg-violet-100 dark:hover:bg-violet-900/20 transition-colors"
                                >
                                    Change link
                                </button>
                            </div>
                        </div>
                    ) : companyMapping === null ? (
                        /* Loading state */
                        <div className="flex items-center gap-3">
                            <div className="h-4 w-4 border-2 border-amber-400 border-t-transparent rounded-full animate-spin" />
                            <Typography className="text-sm text-amber-700 dark:text-amber-400">Checking SuperOps link…</Typography>
                        </div>
                    ) : (
                        /* Not linked */
                        <div className="flex items-center justify-between gap-3 flex-wrap">
                            <div className="flex items-center gap-3">
                                <div className="p-2 rounded-xl bg-amber-100 dark:bg-amber-900/30">
                                    <ComputerDesktopIcon className="h-4 w-4 text-amber-600 dark:text-amber-400" />
                                </div>
                                <div>
                                    <Typography className="text-sm font-bold text-amber-800 dark:text-amber-300">
                                        Not linked to SuperOps RMM
                                    </Typography>
                                    <Typography className="text-xs text-amber-600 dark:text-amber-400">
                                        Link this company to a SuperOps client to pull live device inventory
                                    </Typography>
                                </div>
                            </div>
                            <button
                                onClick={() => setShowLinkPanel(p => !p)}
                                className="flex items-center gap-2 px-4 py-2 rounded-xl bg-amber-500 hover:bg-amber-600 text-white text-xs font-bold transition-colors shadow-sm"
                            >
                                <PlusIcon className="h-3.5 w-3.5" />
                                Link to SuperOps
                            </button>
                        </div>
                    )}

                    {/* Link Picker */}
                    {showLinkPanel && (
                        <div className="mt-4 pt-4 border-t border-amber-200 dark:border-amber-800/50">
                            <Typography className="text-xs font-bold text-gray-600 dark:text-gray-400 uppercase tracking-wider mb-3">
                                Select SuperOps Client
                            </Typography>
                            {superOpsClients.length === 0 ? (
                                <Typography className="text-sm text-gray-500">Loading SuperOps clients…</Typography>
                            ) : (
                                <div className="flex items-center gap-3 flex-wrap">
                                    <select
                                        value={selectedSoClient}
                                        onChange={e => setSelectedSoClient(e.target.value)}
                                        className="flex-1 min-w-[200px] px-3 py-2 text-sm rounded-xl border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800 text-gray-900 dark:text-white outline-none focus:border-violet-400"
                                    >
                                        <option value="">— Pick a SuperOps client —</option>
                                        {superOpsClients.map(c => (
                                            <option key={c.clientId || c.accountId} value={c.clientId || c.accountId}>
                                                {c.clientName || c.name} ({c.clientId || c.accountId})
                                            </option>
                                        ))}
                                    </select>
                                    <button
                                        onClick={handleSaveLink}
                                        disabled={!selectedSoClient || savingLink}
                                        className="px-4 py-2 rounded-xl bg-violet-600 hover:bg-violet-700 text-white text-sm font-bold disabled:opacity-50 transition-colors flex items-center gap-2"
                                    >
                                        {savingLink && <div className="h-3 w-3 border-2 border-white border-t-transparent rounded-full animate-spin" />}
                                        {savingLink ? "Saving…" : "Save Link"}
                                    </button>
                                    <button onClick={() => setShowLinkPanel(false)} className="text-sm text-gray-400 hover:text-gray-600">Cancel</button>
                                </div>
                            )}
                        </div>
                    )}
                </div>
            )}

            {/* SuperOps Live Devices Table — shown when mapped and has data */}
            {selectedCompany && companyMapping?.mapped && superOpsAssets.length > 0 && (
                <GlassCard glowColor="#8b5cf6" className={`transition-all duration-500 ${mounted ? "opacity-100 translate-y-0" : "opacity-0 translate-y-4"}`}>
                    <div className="px-6 pt-5 pb-4 border-b border-gray-100 dark:border-gray-800">
                        <div className="flex items-center gap-3">
                            <div className="p-2 rounded-lg bg-violet-50 dark:bg-violet-900/20">
                                <ComputerDesktopIcon className="h-5 w-5 text-violet-600 dark:text-violet-400" />
                            </div>
                            <div>
                                <Typography variant="h6" className="font-bold text-gray-900 dark:text-white">
                                    SuperOps Live Inventory
                                </Typography>
                                <Typography variant="small" className="text-gray-400">
                                    {superOpsAssets.length} device{superOpsAssets.length !== 1 ? "s" : ""} · real-time from RMM
                                </Typography>
                            </div>
                        </div>
                    </div>
                    <div className="overflow-x-auto">
                        <table className="w-full min-w-[700px]">
                            <thead>
                                <tr className="bg-violet-50/60 dark:bg-violet-900/10">
                                    {["Device Name", "Type", "OS", "IP Address", "Assigned To", "Status", "Last Seen"].map(h => (
                                        <th key={h} className="border-b border-gray-200 dark:border-gray-800 py-3 px-5 text-left">
                                            <span className="text-[10px] font-bold uppercase tracking-wider text-gray-400">{h}</span>
                                        </th>
                                    ))}
                                </tr>
                            </thead>
                            <tbody>
                                {superOpsAssets.map((asset, idx) => {
                                    const isLast = idx === superOpsAssets.length - 1;
                                    const td = `py-3.5 px-5 ${isLast ? "" : "border-b border-gray-100 dark:border-gray-800/60"}`;
                                    const initials = (asset.assignedUser || "?").split(" ").map(w => w[0]).join("").slice(0, 2).toUpperCase();
                                    return (
                                        <tr key={asset.superOpsId || idx} className="hover:bg-violet-50/30 dark:hover:bg-violet-900/10 transition-colors">
                                            <td className={td}>
                                                <div>
                                                    <p className="text-sm font-semibold text-gray-900 dark:text-white">{asset.name || "—"}</p>
                                                    <p className="text-[11px] text-gray-400">{[asset.manufacturer, asset.model].filter(Boolean).join(" ") || "—"}</p>
                                                </div>
                                            </td>
                                            <td className={td}>
                                                <span className="text-xs font-semibold px-2 py-0.5 rounded-full bg-violet-100 dark:bg-violet-900/30 text-violet-700 dark:text-violet-400">
                                                    {asset.assetTypeDisplayName || asset.assetType || "—"}
                                                </span>
                                            </td>
                                            <td className={td}>
                                                <span className="text-sm text-gray-600 dark:text-gray-400">{asset.os || "—"}</span>
                                            </td>
                                            <td className={td}>
                                                <span className="text-sm font-mono text-gray-500">{asset.ipAddress || "—"}</span>
                                            </td>
                                            <td className={td}>
                                                <div className="flex items-center gap-2">
                                                    <div className="h-7 w-7 rounded-full bg-violet-100 dark:bg-violet-800/50 flex items-center justify-center text-[10px] font-bold text-violet-600 dark:text-violet-300">
                                                        {initials}
                                                    </div>
                                                    <span className="text-sm text-gray-700 dark:text-gray-300">{asset.assignedUser || "Unassigned"}</span>
                                                </div>
                                            </td>
                                            <td className={td}>
                                                <StatusBadge status={asset.statusDisplayName || asset.status} />
                                            </td>
                                            <td className={td}>
                                                <span className="text-xs text-gray-500">
                                                    {asset.lastSeen ? new Date(asset.lastSeen).toLocaleDateString() : "Unknown"}
                                                </span>
                                            </td>
                                        </tr>
                                    );
                                })}
                            </tbody>
                        </table>
                    </div>
                </GlassCard>
            )}

            {/* Header */}
            <div className={`flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 transition-all duration-500 ${mounted ? "opacity-100 translate-y-0" : "opacity-0 translate-y-4"}`}>
                <div>
                    <Typography variant="h4" className="font-bold text-gray-900 dark:text-white">
                        {selectedCompany ? `${selectedCompany.displayName} — Assets` : "IT Assets"}
                    </Typography>
                    <Typography variant="small" className="text-gray-500 dark:text-gray-400 mt-0.5">
                        {loading ? "Loading…" : `${stats.total} total · ${stats.active} active · ${stats.inactive} inactive`}
                    </Typography>
                </div>
                <Button
                    size="sm"
                    className="flex items-center gap-2 bg-[#1a6386] hover:bg-[#165370] rounded-xl"
                    onClick={() => navigate("/dashboard/assets/create")}
                >
                    <PlusIcon className="h-4 w-4" /> Add Asset
                </Button>
            </div>

            {/* Stat cards */}
            <div className={`grid grid-cols-2 lg:grid-cols-4 gap-4 transition-all duration-500 delay-100 ${mounted ? "opacity-100 translate-y-0" : "opacity-0 translate-y-4"}`}>
                {/* Total */}
                <GlassCard glowColor={COLORS.primary} className="p-5">
                    <div className="absolute top-0 left-0 right-0 h-0.5 rounded-t-2xl"
                        style={{ background: `linear-gradient(90deg, ${COLORS.primary}cc, transparent)` }} />
                    <div className="flex items-start justify-between mb-3">
                        <div>
                            <p className="text-[10px] font-bold uppercase tracking-wider text-gray-400 dark:text-gray-500 mb-1">
                                {selectedCompany ? "Company Assets" : "Total Assets"}
                            </p>
                            <p className="text-3xl font-extrabold text-gray-900 dark:text-white">
                                {loading ? "—" : <AnimatedCounter value={stats.total} />}
                            </p>
                        </div>
                        <div className="h-10 w-10 rounded-xl flex items-center justify-center shrink-0" style={{ background: `${COLORS.primary}15` }}>
                            <ArchiveBoxIcon className="h-5 w-5" style={{ color: COLORS.primary }} />
                        </div>
                    </div>
                    {/* Active/inactive stacked bar */}
                    {!loading && stats.total > 0 && (
                        <div className="h-1.5 rounded-full overflow-hidden bg-gray-100 dark:bg-gray-800 flex">
                            <div className="h-full transition-all duration-700" title={`Active: ${stats.active}`}
                                style={{ width: `${Math.round(stats.active / stats.total * 100)}%`, background: COLORS.success }} />
                            <div className="h-full transition-all duration-700" title={`Inactive: ${stats.inactive}`}
                                style={{ width: `${Math.round(stats.inactive / stats.total * 100)}%`, background: COLORS.info }} />
                        </div>
                    )}
                    <p className="text-[10px] text-gray-400 mt-1.5">
                        {!loading && stats.total > 0 ? `${Math.round(stats.active/stats.total*100)}% active` : "All hardware items"}
                    </p>
                </GlassCard>

                {/* Active */}
                <GlassCard glowColor={COLORS.success} className="p-5 cursor-pointer group hover:shadow-md transition-all"
                    onClick={() => navigate("/dashboard/assets/active")}>
                    <div className="absolute top-0 left-0 right-0 h-0.5 rounded-t-2xl"
                        style={{ background: `linear-gradient(90deg, ${COLORS.success}cc, transparent)` }} />
                    <div className="flex items-start justify-between mb-3">
                        <div>
                            <p className="text-[10px] font-bold uppercase tracking-wider text-gray-400 dark:text-gray-500 mb-1">Active Assets</p>
                            <p className="text-3xl font-extrabold text-gray-900 dark:text-white">
                                {loading ? "—" : <AnimatedCounter value={stats.active} />}
                            </p>
                        </div>
                        <div className="h-10 w-10 rounded-xl flex items-center justify-center shrink-0 transition-transform group-hover:scale-105" style={{ background: `${COLORS.success}15` }}>
                            <CheckIcon className="h-5 w-5" style={{ color: COLORS.success }} />
                        </div>
                    </div>
                    {!loading && stats.total > 0 && (
                        <div className="h-1.5 rounded-full overflow-hidden bg-gray-100 dark:bg-gray-800">
                            <div className="h-full rounded-full transition-all duration-700 ease-out"
                                style={{
                                    width: mounted ? `${Math.round(stats.active / stats.total * 100)}%` : '0%',
                                    background: `linear-gradient(90deg, ${COLORS.success}80, ${COLORS.success})`,
                                    boxShadow: `0 0 6px ${COLORS.success}50`,
                                }} />
                        </div>
                    )}
                    <p className="text-[10px] font-semibold group-hover:underline mt-1.5" style={{ color: COLORS.success }}>View active →</p>
                </GlassCard>

                {/* Inactive */}
                <GlassCard glowColor={COLORS.danger} className="p-5 cursor-pointer group hover:shadow-md transition-all"
                    onClick={() => navigate("/dashboard/assets/inactive")}>
                    <div className="absolute top-0 left-0 right-0 h-0.5 rounded-t-2xl"
                        style={{ background: `linear-gradient(90deg, ${COLORS.danger}cc, transparent)` }} />
                    <div className="flex items-start justify-between mb-3">
                        <div>
                            <p className="text-[10px] font-bold uppercase tracking-wider text-gray-400 dark:text-gray-500 mb-1">Inactive / Offline</p>
                            <p className="text-3xl font-extrabold text-gray-900 dark:text-white">
                                {loading ? "—" : <AnimatedCounter value={stats.inactive} />}
                            </p>
                        </div>
                        <div className="h-10 w-10 rounded-xl flex items-center justify-center shrink-0 transition-transform group-hover:scale-105" style={{ background: `${COLORS.danger}15` }}>
                            <ArchiveBoxIcon className="h-5 w-5" style={{ color: COLORS.danger }} />
                        </div>
                    </div>
                    {!loading && stats.total > 0 && (
                        <div className="h-1.5 rounded-full overflow-hidden bg-gray-100 dark:bg-gray-800">
                            <div className="h-full rounded-full transition-all duration-700 ease-out"
                                style={{
                                    width: mounted ? `${Math.round(stats.inactive / stats.total * 100)}%` : '0%',
                                    background: `linear-gradient(90deg, ${COLORS.danger}80, ${COLORS.danger})`,
                                    boxShadow: `0 0 6px ${COLORS.danger}50`,
                                }} />
                        </div>
                    )}
                    <p className="text-[10px] font-semibold group-hover:underline mt-1.5" style={{ color: COLORS.danger }}>View inactive →</p>
                </GlassCard>

                {/* BitLocker */}
                <GlassCard glowColor={COLORS.warning} className="p-5 cursor-pointer group hover:shadow-md transition-all"
                    onClick={() => setFilterTab("bitlocker")}>
                    <div className="absolute top-0 left-0 right-0 h-0.5 rounded-t-2xl"
                        style={{ background: `linear-gradient(90deg, ${COLORS.warning}cc, transparent)` }} />
                    <div className="flex items-start justify-between mb-3">
                        <div>
                            <p className="text-[10px] font-bold uppercase tracking-wider text-gray-400 dark:text-gray-500 mb-1">BitLocker</p>
                            <p className="text-3xl font-extrabold text-gray-900 dark:text-white">
                                {loading ? "—" : <AnimatedCounter value={stats.bitlocker} />}
                            </p>
                        </div>
                        <div className="h-10 w-10 rounded-xl flex items-center justify-center shrink-0 transition-transform group-hover:scale-105" style={{ background: `${COLORS.warning}15` }}>
                            <LockClosedIcon className="h-5 w-5" style={{ color: COLORS.warning }} />
                        </div>
                    </div>
                    {!loading && stats.total > 0 && (
                        <div className="h-1.5 rounded-full overflow-hidden bg-gray-100 dark:bg-gray-800">
                            <div className="h-full rounded-full transition-all duration-700 ease-out"
                                style={{
                                    width: mounted ? `${Math.round(stats.bitlocker / stats.total * 100)}%` : '0%',
                                    background: `linear-gradient(90deg, ${COLORS.warning}80, ${COLORS.warning})`,
                                    boxShadow: `0 0 6px ${COLORS.warning}50`,
                                }} />
                        </div>
                    )}
                    <p className="text-[10px] font-semibold group-hover:underline mt-1.5" style={{ color: COLORS.warning }}>View encrypted →</p>
                </GlassCard>

                {/* No Hardware Data */}
                {stats.noHardware > 0 && (
                    <GlassCard glowColor={HW_ORANGE} className={`p-5 cursor-pointer group hover:shadow-md transition-all ${filterTab === "no-hardware" ? "ring-2 ring-orange-400/50" : ""}`}
                        onClick={() => setFilterTab(filterTab === "no-hardware" ? "all" : "no-hardware")}>
                        <div className="absolute top-0 left-0 right-0 h-0.5 rounded-t-2xl"
                            style={{ background: `linear-gradient(90deg, ${HW_ORANGE}cc, transparent)` }} />
                        <div className="flex items-start justify-between mb-3">
                            <div>
                                <p className="text-[10px] font-bold uppercase tracking-wider text-gray-400 dark:text-gray-500 mb-1">No Hardware Data</p>
                                <p className="text-3xl font-extrabold text-gray-900 dark:text-white">
                                    {loading ? "—" : <AnimatedCounter value={stats.noHardware} />}
                                </p>
                            </div>
                            <div className="h-10 w-10 rounded-xl flex items-center justify-center shrink-0 transition-transform group-hover:scale-105" style={{ background: `${HW_ORANGE}15` }}>
                                <ExclamationTriangleIcon className="h-5 w-5" style={{ color: HW_ORANGE }} />
                            </div>
                        </div>
                        {!loading && stats.total > 0 && (
                            <div className="h-1.5 rounded-full overflow-hidden bg-gray-100 dark:bg-gray-800">
                                <div className="h-full rounded-full transition-all duration-700 ease-out"
                                    style={{
                                        width: mounted ? `${Math.round(stats.noHardware / stats.total * 100)}%` : '0%',
                                        background: `linear-gradient(90deg, ${HW_ORANGE}80, ${HW_ORANGE})`,
                                        boxShadow: `0 0 6px ${HW_ORANGE}50`,
                                    }} />
                            </div>
                        )}
                        <p className="text-[10px] font-semibold group-hover:underline mt-1.5" style={{ color: HW_ORANGE }}>
                            {filterTab === "no-hardware" ? "Clear filter ×" : "View missing →"}
                        </p>
                    </GlassCard>
                )}

                {/* With Hardware Data */}
                {stats.hasHardware > 0 && (
                    <GlassCard glowColor={COLORS.success} className={`p-5 cursor-pointer group hover:shadow-md transition-all ${filterTab === "has-hardware" ? "ring-2 ring-green-400/50" : ""}`}
                        onClick={() => setFilterTab(filterTab === "has-hardware" ? "all" : "has-hardware")}>
                        <div className="absolute top-0 left-0 right-0 h-0.5 rounded-t-2xl"
                            style={{ background: `linear-gradient(90deg, ${COLORS.success}cc, transparent)` }} />
                        <div className="flex items-start justify-between mb-3">
                            <div>
                                <p className="text-[10px] font-bold uppercase tracking-wider text-gray-400 dark:text-gray-500 mb-1">With Hardware</p>
                                <p className="text-3xl font-extrabold text-gray-900 dark:text-white">
                                    {loading ? "—" : <AnimatedCounter value={stats.hasHardware} />}
                                </p>
                            </div>
                            <div className="h-10 w-10 rounded-xl flex items-center justify-center shrink-0 transition-transform group-hover:scale-105" style={{ background: `${COLORS.success}15` }}>
                                <CpuChipIcon className="h-5 w-5" style={{ color: COLORS.success }} />
                            </div>
                        </div>
                        {!loading && stats.total > 0 && (
                            <div className="h-1.5 rounded-full overflow-hidden bg-gray-100 dark:bg-gray-800">
                                <div className="h-full rounded-full transition-all duration-700 ease-out"
                                    style={{
                                        width: mounted ? `${Math.round(stats.hasHardware / stats.total * 100)}%` : '0%',
                                        background: `linear-gradient(90deg, ${COLORS.success}80, ${COLORS.success})`,
                                        boxShadow: `0 0 6px ${COLORS.success}50`,
                                    }} />
                            </div>
                        )}
                        <p className="text-[10px] font-semibold group-hover:underline mt-1.5" style={{ color: COLORS.success }}>
                            {filterTab === "has-hardware" ? "Clear filter ×" : "View with hardware →"}
                        </p>
                    </GlassCard>
                )}
            </div>

            {/* Status breakdown strip */}
            {!loading && statusData.length > 1 && (
                <div className={`transition-all duration-500 delay-150 ${mounted ? "opacity-100 translate-y-0" : "opacity-0 translate-y-4"}`}>
                    <GlassCard glowColor={COLORS.primary} className="px-5 py-4">
                        <div className="flex items-center justify-between mb-3">
                            <p className="text-[10px] font-bold uppercase tracking-wider text-gray-400 dark:text-gray-500">Status Breakdown</p>
                            <p className="text-[10px] text-gray-400">{stats.total} total devices</p>
                        </div>
                        {/* Stacked bar */}
                        <div className="h-3 rounded-full overflow-hidden flex gap-px mb-3">
                            {statusData.map((item, i) => {
                                const pct = Math.round(item.value / Math.max(stats.total, 1) * 100);
                                return pct > 0 ? (
                                    <div key={i} className="h-full transition-all duration-700 first:rounded-l-full last:rounded-r-full"
                                        title={`${item.name}: ${item.value} (${pct}%)`}
                                        style={{ width: `${pct}%`, background: item.color, transitionDelay: `${i * 60}ms` }} />
                                ) : null;
                            })}
                        </div>
                        {/* Legend */}
                        <div className="flex flex-wrap gap-x-4 gap-y-1.5">
                            {statusData.map((item, i) => {
                                const pct = Math.round(item.value / Math.max(stats.total, 1) * 100);
                                return (
                                    <button key={i}
                                        className="flex items-center gap-1.5 transition-opacity"
                                        style={{ opacity: filterTab !== "all" && filterTab !== item.statusKey?.toLowerCase() ? 0.4 : 1 }}
                                        onClick={() => {
                                            const key = item.statusKey?.toLowerCase();
                                            if (key === "active" || key === "deployed") setFilterTab("active");
                                            else setFilterTab("inactive");
                                            document.getElementById("asset-table-section")?.scrollIntoView({ behavior: "smooth" });
                                        }}
                                    >
                                        <div className="w-2 h-2 rounded-full shrink-0" style={{ backgroundColor: item.color }} />
                                        <span className="text-[11px] font-semibold text-gray-600 dark:text-gray-400">{item.name}</span>
                                        <span className="text-[11px] text-gray-400">{item.value}</span>
                                        <span className="text-[10px] font-bold" style={{ color: item.color }}>{pct}%</span>
                                    </button>
                                );
                            })}
                        </div>
                    </GlassCard>
                </div>
            )}

            {/* Charts */}
            <div className={`grid grid-cols-1 lg:grid-cols-2 gap-6 transition-all duration-500 delay-200 ${mounted ? "opacity-100 translate-y-0" : "opacity-0 translate-y-4"}`}>
                {/* Asset Health Card — mirrors SecurityScore design */}
                <AssetHealthCard
                    stats={stats}
                    statusData={statusData}
                    mounted={mounted}
                    activeFilter={filterTab}
                    onStatusClick={(item) => {
                        const key = (item.statusKey || "").toLowerCase();
                        if (key === "active" || key === "deployed") setFilterTab("active");
                        else setFilterTab("inactive");
                        document.getElementById("asset-table-section")?.scrollIntoView({ behavior: "smooth" });
                    }}
                />

                <GlassCard glowColor={COLORS.purple} className="p-6">
                    <div className="absolute top-0 left-0 right-0 h-1 rounded-t-2xl"
                        style={{ background: `linear-gradient(90deg, ${COLORS.purple}cc, ${COLORS.purple}44)` }} />
                    <div className="flex items-center gap-2 mb-5 pt-1">
                        <span className="w-1 h-5 rounded-full inline-block" style={{ background: COLORS.purple }} />
                        <Typography variant="h6" className="font-bold text-gray-900 dark:text-white">Assets by Type</Typography>
                        {selectedCompany && <span className="text-xs text-gray-400 ml-1">— {selectedCompany.displayName}</span>}
                        {typeFilter ? (
                            <button onClick={() => setTypeFilter("")}
                                className="ml-auto flex items-center gap-1 text-xs font-semibold text-purple-600 bg-purple-50 dark:bg-purple-900/20 px-2 py-0.5 rounded-full hover:bg-purple-100 transition-colors">
                                {typeFilter} <XMarkIcon className="h-3 w-3" />
                            </button>
                        ) : (
                            <span className="ml-auto text-[10px] text-gray-400">Click bar to filter</span>
                        )}
                    </div>
                    <div className="h-[220px]">
                        {typeData.length > 0 ? (
                            <ResponsiveContainer width="100%" height="100%">
                                <BarChart data={typeData} barSize={32}
                                    onClick={(data) => {
                                        if (data?.activePayload?.[0]) {
                                            const t = data.activePayload[0].payload.name;
                                            setTypeFilter(prev => prev === t ? "" : t);
                                            document.getElementById("asset-table-section")?.scrollIntoView({ behavior: "smooth" });
                                        }
                                    }}
                                    style={{ cursor: "pointer" }}>
                                    <CartesianGrid strokeDasharray="3 3" stroke="rgba(148,163,184,0.12)" vertical={false} />
                                    <XAxis dataKey="name" stroke="#94a3b8" fontSize={11} tickLine={false} axisLine={false} />
                                    <YAxis stroke="#94a3b8" fontSize={11} tickLine={false} axisLine={false} allowDecimals={false} />
                                    <RechartsTooltip content={<ChartTip />} />
                                    <Bar dataKey="value" name="Count" radius={[6, 6, 0, 0]}>
                                        {typeData.map((e, i) => (
                                            <Cell key={i} fill={e.color}
                                                opacity={typeFilter && typeFilter !== e.name ? 0.25 : 1} />
                                        ))}
                                    </Bar>
                                </BarChart>
                            </ResponsiveContainer>
                        ) : (
                            <div className="h-full flex items-center justify-center text-gray-400 text-sm">No data</div>
                        )}
                    </div>
                    {/* Type legend with counts */}
                    {typeData.length > 0 && (
                        <div className="flex flex-wrap gap-x-3 gap-y-1 mt-3 pt-3 border-t border-gray-100 dark:border-gray-800">
                            {typeData.map((item, i) => (
                                <button key={i} onClick={() => {
                                    setTypeFilter(prev => prev === item.name ? "" : item.name);
                                    document.getElementById("asset-table-section")?.scrollIntoView({ behavior: "smooth" });
                                }}
                                    className="flex items-center gap-1.5 transition-opacity"
                                    style={{ opacity: typeFilter && typeFilter !== item.name ? 0.35 : 1 }}>
                                    <div className="w-2 h-2 rounded-full shrink-0" style={{ backgroundColor: item.color }} />
                                    <span className="text-[11px] font-semibold text-gray-600 dark:text-gray-400">{item.name}</span>
                                    <span className="text-[11px] font-bold" style={{ color: item.color }}>{item.value}</span>
                                </button>
                            ))}
                        </div>
                    )}
                </GlassCard>
            </div>

            {/* Inventory Table */}
            <GlassCard id="asset-table-section" glowColor={COLORS.primary}
                className={`transition-all duration-500 delay-300 ${mounted ? "opacity-100 translate-y-0" : "opacity-0 translate-y-4"}`}>

                {/* Table header */}
                <div className="px-6 pt-5 pb-4 border-b border-gray-100 dark:border-gray-800">
                    <div className="flex items-center justify-between mb-4">
                        <div className="flex items-center gap-3">
                            <div className="p-2 rounded-lg" style={{ background: `${COLORS.primary}15` }}>
                                <ComputerDesktopIcon className="h-5 w-5" style={{ color: COLORS.primary }} />
                            </div>
                            <div>
                                <Typography variant="h6" className="font-bold text-gray-900 dark:text-white">Hardware Inventory</Typography>
                                <Typography variant="small" className="text-gray-400 dark:text-gray-500">
                                    {loading ? "Loading…" : `${tableAssets.length} of ${stats.total} asset${stats.total !== 1 ? "s" : ""}${selectedCompany ? ` — ${selectedCompany.displayName}` : ""}`}
                                </Typography>
                            </div>
                        </div>
                        {hasFilters && (
                            <button onClick={clearFilters}
                                className="flex items-center gap-1 text-xs font-semibold text-red-500 hover:text-red-700 bg-red-50 dark:bg-red-900/20 hover:bg-red-100 dark:hover:bg-red-900/40 px-3 py-1.5 rounded-xl transition-colors">
                                <XMarkIcon className="h-3.5 w-3.5" /> Clear filters
                            </button>
                        )}
                    </div>
                    {filterTab === "no-hardware" && (
                        <div className="flex items-center gap-2 px-3 py-2 rounded-xl mb-1" style={{ background: `${HW_ORANGE}12`, border: `1px solid ${HW_ORANGE}30` }}>
                            <ExclamationTriangleIcon className="h-4 w-4 shrink-0" style={{ color: HW_ORANGE }} />
                            <span className="text-xs text-orange-700 dark:text-orange-300">
                                Showing SuperOps-monitored assets with no CPU, RAM or storage data in the portal
                            </span>
                        </div>
                    )}
                    {filterTab === "has-hardware" && (
                        <div className="flex items-center gap-2 px-3 py-2 rounded-xl mb-1" style={{ background: `${COLORS.success}12`, border: `1px solid ${COLORS.success}30` }}>
                            <CpuChipIcon className="h-4 w-4 shrink-0" style={{ color: COLORS.success }} />
                            <span className="text-xs text-green-700 dark:text-green-300">
                                Showing assets with CPU, RAM or storage hardware data synced from SuperOps RMM
                            </span>
                        </div>
                    )}

                    {/* Activity tabs */}
                    <div className="flex gap-2 flex-wrap mb-4">
                        {[
                            { value: "all",          label: `All (${stats.total})` },
                            { value: "active",       label: `Active (${stats.active})` },
                            { value: "inactive",     label: `Inactive (${stats.inactive})` },
                            { value: "bitlocker",    label: `BitLocker (${stats.bitlocker})` },
                            ...(stats.hasHardware > 0 ? [{ value: "has-hardware", label: `With Hardware (${stats.hasHardware})`, color: COLORS.success }] : []),
                        ].map(tab => (
                            <button key={tab.value}
                                onClick={() => {
                                    setSearchParams(tab.value === "all" ? {} : { filter: tab.value }, { replace: true });
                                }}
                                className={`px-3 py-1.5 rounded-xl text-xs font-semibold transition-all ${
                                    filterTab === tab.value
                                        ? "text-white shadow-sm"
                                        : "bg-gray-100 dark:bg-gray-800 text-gray-500 dark:text-gray-400 hover:bg-gray-200 dark:hover:bg-gray-700"
                                }`}
                                style={filterTab === tab.value
                                    ? { backgroundColor: tab.color || "#207ba7" }
                                    : {}
                                }>
                                {tab.label}
                            </button>
                        ))}
                    </div>

                    {/* Advanced filter row */}
                    <div className="flex flex-wrap gap-3 items-end">
                        {/* Search */}
                        <div className="flex-1 min-w-[180px] max-w-xs">
                            <div className="relative">
                                <MagnifyingGlassIcon className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-gray-400 pointer-events-none" />
                                <input
                                    type="text"
                                    placeholder="Search hostname, tag, user…"
                                    value={searchTerm}
                                    onChange={e => setSearchTerm(e.target.value)}
                                    className="w-full pl-9 pr-3 py-2 text-sm rounded-xl border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800 text-gray-900 dark:text-white placeholder-gray-400 outline-none focus:border-[#207ba7] transition-colors"
                                />
                            </div>
                        </div>

                        {/* Type filter */}
                        <div className="relative min-w-[160px]">
                            <ComputerDesktopIcon className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-gray-400 pointer-events-none" />
                            <select
                                value={typeFilter}
                                onChange={e => setTypeFilter(e.target.value)}
                                className={`w-full pl-9 pr-8 py-2 text-sm rounded-xl border bg-white dark:bg-gray-800 text-gray-900 dark:text-white outline-none focus:border-[#207ba7] transition-colors appearance-none ${
                                    typeFilter
                                        ? "border-purple-400 dark:border-purple-500 ring-1 ring-purple-300"
                                        : "border-gray-200 dark:border-gray-700"
                                }`}
                            >
                                <option value="">All types</option>
                                {uniqueTypes.map(t => <option key={t} value={t}>{t}</option>)}
                            </select>
                        </div>

                        {/* User filter */}
                        <div className="relative min-w-[160px]">
                            <UserIcon className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-gray-400 pointer-events-none" />
                            <select
                                value={userFilter}
                                onChange={e => setUserFilter(e.target.value)}
                                className="w-full pl-9 pr-8 py-2 text-sm rounded-xl border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800 text-gray-900 dark:text-white outline-none focus:border-[#207ba7] transition-colors appearance-none"
                            >
                                <option value="">All users</option>
                                {uniqueUsers.map(u => <option key={u} value={u}>{u}</option>)}
                            </select>
                        </div>

                        {/* Date from */}
                        <div className="relative min-w-[140px]">
                            <CalendarDaysIcon className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-gray-400 pointer-events-none" />
                            <input
                                type="date"
                                value={dateFrom}
                                onChange={e => setDateFrom(e.target.value)}
                                title="Last sync — from"
                                className="w-full pl-9 pr-2 py-2 text-sm rounded-xl border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800 text-gray-900 dark:text-white outline-none focus:border-[#207ba7] transition-colors"
                            />
                        </div>

                        {/* Date to */}
                        <div className="relative min-w-[140px]">
                            <CalendarDaysIcon className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-gray-400 pointer-events-none" />
                            <input
                                type="date"
                                value={dateTo}
                                onChange={e => setDateTo(e.target.value)}
                                title="Last sync — to"
                                className="w-full pl-9 pr-2 py-2 text-sm rounded-xl border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800 text-gray-900 dark:text-white outline-none focus:border-[#207ba7] transition-colors"
                            />
                        </div>

                        {/* Sort */}
                        <select
                            value={sortBy}
                            onChange={e => setSortBy(e.target.value)}
                            className="py-2 px-3 text-sm rounded-xl border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800 text-gray-900 dark:text-white outline-none focus:border-[#207ba7] transition-colors"
                        >
                            <option value="id">Sort: ID</option>
                            <option value="name">Sort: Name</option>
                            <option value="type">Sort: Type</option>
                            <option value="status">Sort: Status</option>
                            <option value="user">Sort: User</option>
                            <option value="date">Sort: Last Sync</option>
                        </select>
                    </div>
                </div>

                {/* Table */}
                <div className="overflow-x-auto">
                    <table className="w-full min-w-[820px]">
                        <thead>
                            <tr className="bg-gray-50/60 dark:bg-gray-800/50">
                                {["Asset ID", "Model / Name", "Assigned To", "Status", "Type", "Last Sync", "Actions"].map(h => (
                                    <th key={h} className="border-b border-gray-200 dark:border-gray-800 py-3 px-5 text-left">
                                        <span className="text-[10px] font-bold uppercase tracking-wider text-gray-400 dark:text-gray-500">{h}</span>
                                    </th>
                                ))}
                            </tr>
                        </thead>
                        <tbody>
                            {loading ? (
                                <tr><td colSpan="7" className="py-14 text-center">
                                    <div className="flex flex-col items-center gap-2">
                                        <div className="h-8 w-8 border-4 border-blue-300 border-t-blue-600 rounded-full animate-spin" />
                                        <span className="text-sm text-gray-400">Loading assets…</span>
                                    </div>
                                </td></tr>
                            ) : tableAssets.length === 0 ? (
                                <tr><td colSpan="7" className="py-14 text-center">
                                    <div className="flex flex-col items-center gap-3">
                                        <ComputerDesktopIcon className="h-10 w-10 text-gray-200 dark:text-gray-700" />
                                        <p className="text-sm text-gray-400">No assets match the current filters</p>
                                        {hasFilters && (
                                            <button onClick={clearFilters} className="text-xs font-semibold text-blue-500 hover:underline">Clear filters</button>
                                        )}
                                    </div>
                                </td></tr>
                            ) : tableAssets.map((asset, idx) => {
                                const { id, assetTag, hostname, manufacturer, model, assetTypeDisplayName, assignedUserName, statusDisplayName, lastSyncDate } = asset;
                                const isLast = idx === tableAssets.length - 1;
                                const td = `py-3.5 px-5 ${isLast ? "" : "border-b border-gray-100 dark:border-gray-800/60"}`;
                                const isConfirming = confirmDeleteId === id;
                                const initials = (assignedUserName || "U").split(" ").map(w => w[0]).join("").slice(0, 2).toUpperCase();
                                return (
                                    <tr key={id} className="hover:bg-gray-50/50 dark:hover:bg-gray-800/30 transition-colors group">
                                        <td className={td}>
                                            <span className="text-sm font-bold text-blue-600 dark:text-blue-400">{assetTag || "—"}</span>
                                        </td>
                                        <td className={td}>
                                            <p className="text-sm font-semibold text-gray-900 dark:text-white">{hostname || "N/A"}</p>
                                            <p className="text-[11px] text-gray-400">{[manufacturer, model].filter(Boolean).join(" ") || "—"}</p>
                                        </td>
                                        <td className={td}>
                                            <div className="flex items-center gap-2">
                                                <div className="h-7 w-7 rounded-full bg-gray-100 dark:bg-gray-700 flex items-center justify-center text-[10px] font-bold text-gray-500 dark:text-gray-300 shrink-0">
                                                    {initials}
                                                </div>
                                                <span className="text-sm text-gray-700 dark:text-gray-300">{assignedUserName || "Unassigned"}</span>
                                            </div>
                                        </td>
                                        <td className={td}>
                                            <StatusBadge status={statusDisplayName} />
                                        </td>
                                        <td className={td}>
                                            <span className="text-sm text-gray-500 dark:text-gray-400">{assetTypeDisplayName || "—"}</span>
                                        </td>
                                        <td className={td}>
                                            <div className="flex items-center gap-1.5">
                                                <ClockIcon className="h-3.5 w-3.5 text-gray-300 shrink-0" />
                                                <span className="text-xs text-gray-500">
                                                    {lastSyncDate ? new Date(lastSyncDate).toLocaleDateString() : "Never"}
                                                </span>
                                            </div>
                                        </td>
                                        <td className={td}>
                                            {isConfirming ? (
                                                <div className="flex items-center gap-1.5">
                                                    <span className="text-xs text-red-500 font-medium">Delete?</span>
                                                    <button disabled={deletingId === id} onClick={() => handleDelete(id)}
                                                        className="text-xs font-bold text-white bg-red-500 hover:bg-red-600 px-2 py-1 rounded-lg disabled:opacity-50">
                                                        {deletingId === id ? "…" : "Yes"}
                                                    </button>
                                                    <button onClick={() => setConfirmDeleteId(null)}
                                                        className="text-xs text-gray-500 hover:bg-gray-100 dark:hover:bg-gray-800 px-2 py-1 rounded-lg">
                                                        No
                                                    </button>
                                                </div>
                                            ) : (
                                                <div className="flex items-center gap-0.5 opacity-0 group-hover:opacity-100 transition-opacity">
                                                    <Tooltip content="View">
                                                        <IconButton variant="text" size="sm" className="text-gray-400 hover:text-blue-600"
                                                            onClick={() => navigate(`/dashboard/assets/${id}`)}>
                                                            <EyeIcon className="h-4 w-4" />
                                                        </IconButton>
                                                    </Tooltip>
                                                    <Tooltip content="Edit">
                                                        <IconButton variant="text" size="sm" className="text-gray-400 hover:text-amber-500"
                                                            onClick={() => navigate(`/dashboard/assets/${id}/edit`)}>
                                                            <PencilSquareIcon className="h-4 w-4" />
                                                        </IconButton>
                                                    </Tooltip>
                                                    <Tooltip content="Delete">
                                                        <IconButton variant="text" size="sm" className="text-gray-400 hover:text-red-500"
                                                            onClick={() => setConfirmDeleteId(id)}>
                                                            <TrashIcon className="h-4 w-4" />
                                                        </IconButton>
                                                    </Tooltip>
                                                </div>
                                            )}
                                        </td>
                                    </tr>
                                );
                            })}
                        </tbody>
                    </table>
                </div>

                {/* Footer */}
                {!loading && tableAssets.length > 0 && (
                    <div className="px-5 py-3 border-t border-gray-100 dark:border-gray-800 flex items-center justify-between">
                        <span className="text-xs text-gray-400">
                            Showing <span className="font-semibold text-gray-600 dark:text-gray-300">{tableAssets.length}</span> asset{tableAssets.length !== 1 ? "s" : ""}
                        </span>
                        {hasFilters && (
                            <button onClick={clearFilters} className="text-xs font-semibold text-blue-500 hover:underline">
                                Clear all filters
                            </button>
                        )}
                    </div>
                )}
            </GlassCard>
        </div>
    );
}

export default Assets;