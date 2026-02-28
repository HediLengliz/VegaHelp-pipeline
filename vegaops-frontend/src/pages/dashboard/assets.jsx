import React, { useState, useEffect, useCallback, useMemo, useDeferredValue } from "react";
import { useNavigate, useSearchParams, useLocation } from "react-router-dom";
import {
    Typography, Chip, Input, Button, IconButton, Tooltip, Spinner,
} from "@material-tailwind/react";
import {
    ComputerDesktopIcon, PlusIcon, ClockIcon, MagnifyingGlassIcon, EyeIcon,
    ArchiveBoxIcon, LockClosedIcon, CheckIcon, BuildingOfficeIcon,
    PencilSquareIcon, TrashIcon, XMarkIcon, UserIcon, CalendarDaysIcon,
} from "@heroicons/react/24/outline";
import { assetService } from "@/services/assetService";
import { companyService } from "@/services/companyService";
import { toast } from "react-hot-toast";
import { useCompany } from "@/contexts/CompanyContext";
import { useAuth } from "@/contexts/AuthContext";
import {
    PieChart, Pie, Cell, ResponsiveContainer, BarChart, Bar, XAxis, YAxis,
    CartesianGrid, Tooltip as RechartsTooltip, Legend,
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

export function Assets() {
    const navigate = useNavigate();
    const location = useLocation();
    const { user } = useAuth();
    const { selectedCompany, clearCompany } = useCompany();

    // ── Data state ────────────────────────────────────────────────────────────
    const [assets, setAssets]               = useState([]);
    const [globalStats, setGlobalStats]     = useState(null);
    const [companyUsers, setCompanyUsers]   = useState([]);
    const [loading, setLoading]             = useState(true);
    const [loadingUsers, setLoadingUsers]   = useState(false);
    const [mounted, setMounted]             = useState(false);
    const [confirmDeleteId, setConfirmDeleteId] = useState(null);
    const [deletingId, setDeletingId]       = useState(null);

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

    const deferredSearch = useDeferredValue(searchTerm);

    useEffect(() => { setMounted(true); }, []);

    // ── Fetch ─────────────────────────────────────────────────────────────────
    const fetchAssets = useCallback(async () => {
        try {
            setLoading(true);
            const [data, statsData] = await Promise.all([
                assetService.getAllAssets(0, 500),
                assetService.getStats(),
            ]);
            const list = Array.isArray(data) ? data : (data?.content || []);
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
            setSearchTerm(""); setDateFrom(""); setDateTo(""); setUserFilter("");
            fetchAssets();
        }
        setLoadingUsers(true);
        companyService.getCompanyUsers(selectedCompany.id)
            .then(res => setCompanyUsers(res.data || []))
            .catch(() => setCompanyUsers([]))
            .finally(() => setLoadingUsers(false));
    }, [selectedCompany?.id, fetchAssets, setSearchParams]);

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
        if (companyUserIds) {
            const active   = companyAssets.filter(a => { const s = (a.statusDisplayName || a.status || "").toLowerCase(); return s.includes("deployed") || s.includes("active"); }).length;
            const inactive = companyAssets.filter(a => { const s = (a.statusDisplayName || a.status || "").toLowerCase(); return !s.includes("deployed") && !s.includes("active"); }).length;
            const bitlocker = companyAssets.filter(a => a.bitlockerStatus === "ENABLED").length;
            return { total: companyAssets.length, active, inactive, bitlocker };
        }
        return {
            total:    globalStats?.totalAssets || 0,
            active:   (globalStats?.activeAssets || 0) + (globalStats?.deployedAssets || 0),
            inactive: (globalStats?.inStockAssets || 0) + (globalStats?.maintenanceAssets || 0),
            bitlocker: globalStats?.bitlockerEnabledAssets || 0,
        };
    }, [companyAssets, companyUserIds, globalStats]);

    // ── Unique users for dropdown ─────────────────────────────────────────────
    const uniqueUsers = useMemo(() => {
        const s = new Set();
        companyAssets.forEach(a => { if (a.assignedUserName?.trim()) s.add(a.assignedUserName.trim()); });
        return [...s].sort();
    }, [companyAssets]);

    // ── Table filtered assets ─────────────────────────────────────────────────
    const tableAssets = useMemo(() => {
        return companyAssets
            .filter(asset => {
                const s = (asset.statusDisplayName || asset.status || "").toLowerCase();
                if (filterTab === "active"   && !s.includes("deployed") && !s.includes("active")) return false;
                if (filterTab === "inactive" && (s.includes("deployed") || s.includes("active"))) return false;
                if (filterTab === "bitlocker" && asset.bitlockerStatus !== "ENABLED") return false;
                if (dateFrom) {
                    const d = asset.lastSyncDate ? new Date(asset.lastSyncDate) : null;
                    if (!d || d < new Date(dateFrom)) return false;
                }
                if (dateTo) {
                    const d = asset.lastSyncDate ? new Date(asset.lastSyncDate) : null;
                    if (!d || d > new Date(dateTo + "T23:59:59")) return false;
                }
                if (userFilter && (asset.assignedUserName || "") !== userFilter) return false;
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
                if (sortBy === "date")   return new Date(b.lastSyncDate || 0) - new Date(a.lastSyncDate || 0);
                return 0;
            });
    }, [companyAssets, filterTab, dateFrom, dateTo, userFilter, deferredSearch, sortBy]);

    const hasFilters = filterTab !== "all" || searchTerm || dateFrom || dateTo || userFilter;
    const clearFilters = () => {
        setSearchParams({}, { replace: true });
        setSearchTerm(""); setDateFrom(""); setDateTo(""); setUserFilter("");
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
    const statusData = [
        { name: "Active / Deployed", value: stats.active,   color: COLORS.success },
        { name: "In Stock / Inactive", value: stats.inactive, color: COLORS.info },
    ].filter(i => i.value > 0);

    const typeData = useMemo(() => [
        { name: "Laptops",  value: companyAssets.filter(a => a.assetTypeDisplayName?.toLowerCase().includes("laptop")).length,  color: COLORS.primary },
        { name: "Desktops", value: companyAssets.filter(a => a.assetTypeDisplayName?.toLowerCase().includes("desktop")).length, color: COLORS.purple },
        { name: "Servers",  value: companyAssets.filter(a => a.assetTypeDisplayName?.toLowerCase().includes("server")).length,  color: COLORS.danger },
        { name: "Mobile",   value: companyAssets.filter(a => a.assetTypeDisplayName?.toLowerCase().includes("mobile")).length,  color: COLORS.warning },
    ].filter(i => i.value > 0), [companyAssets]);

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
                    <div className="flex items-start justify-between">
                        <div>
                            <p className="text-[10px] font-bold uppercase tracking-wider text-gray-400 dark:text-gray-500 mb-1">
                                {selectedCompany ? "Company Assets" : "Total Assets"}
                            </p>
                            <p className="text-3xl font-extrabold text-gray-900 dark:text-white">
                                {loading ? "—" : <AnimatedCounter value={stats.total} />}
                            </p>
                            <p className="text-xs text-gray-400 mt-0.5">All hardware items</p>
                        </div>
                        <div className="h-12 w-12 rounded-xl flex items-center justify-center shrink-0" style={{ background: `${COLORS.primary}15` }}>
                            <ArchiveBoxIcon className="h-6 w-6" style={{ color: COLORS.primary }} />
                        </div>
                    </div>
                    <div className="absolute bottom-0 left-0 h-0.5 w-full" style={{ background: `linear-gradient(90deg, ${COLORS.primary}, transparent)` }} />
                </GlassCard>

                {/* Active */}
                <GlassCard glowColor={COLORS.success} className="p-5 cursor-pointer group hover:shadow-md transition-all"
                    onClick={() => navigate("/dashboard/assets/active")}>
                    <div className="flex items-start justify-between">
                        <div>
                            <p className="text-[10px] font-bold uppercase tracking-wider text-gray-400 dark:text-gray-500 mb-1">Active Assets</p>
                            <p className="text-3xl font-extrabold text-gray-900 dark:text-white">
                                {loading ? "—" : <AnimatedCounter value={stats.active} />}
                            </p>
                            <p className="text-xs font-semibold group-hover:underline mt-0.5" style={{ color: COLORS.success }}>View active →</p>
                        </div>
                        <div className="h-12 w-12 rounded-xl flex items-center justify-center shrink-0 transition-transform group-hover:scale-105" style={{ background: `${COLORS.success}15` }}>
                            <CheckIcon className="h-6 w-6" style={{ color: COLORS.success }} />
                        </div>
                    </div>
                    <div className="absolute bottom-0 left-0 h-0.5 w-full" style={{ background: `linear-gradient(90deg, ${COLORS.success}, transparent)` }} />
                </GlassCard>

                {/* Inactive */}
                <GlassCard glowColor={COLORS.info} className="p-5 cursor-pointer group hover:shadow-md transition-all"
                    onClick={() => navigate("/dashboard/assets/inactive")}>
                    <div className="flex items-start justify-between">
                        <div>
                            <p className="text-[10px] font-bold uppercase tracking-wider text-gray-400 dark:text-gray-500 mb-1">Inactive / Locked</p>
                            <p className="text-3xl font-extrabold text-gray-900 dark:text-white">
                                {loading ? "—" : <AnimatedCounter value={stats.inactive} />}
                            </p>
                            <p className="text-xs font-semibold group-hover:underline mt-0.5" style={{ color: COLORS.info }}>View inactive →</p>
                        </div>
                        <div className="h-12 w-12 rounded-xl flex items-center justify-center shrink-0 transition-transform group-hover:scale-105" style={{ background: `${COLORS.info}15` }}>
                            <ArchiveBoxIcon className="h-6 w-6" style={{ color: COLORS.info }} />
                        </div>
                    </div>
                    <div className="absolute bottom-0 left-0 h-0.5 w-full" style={{ background: `linear-gradient(90deg, ${COLORS.info}, transparent)` }} />
                </GlassCard>

                {/* BitLocker */}
                <GlassCard glowColor={COLORS.warning} className="p-5 cursor-pointer group hover:shadow-md transition-all"
                    onClick={() => setFilterTab("bitlocker")}>
                    <div className="flex items-start justify-between">
                        <div>
                            <p className="text-[10px] font-bold uppercase tracking-wider text-gray-400 dark:text-gray-500 mb-1">BitLocker</p>
                            <p className="text-3xl font-extrabold text-gray-900 dark:text-white">
                                {loading ? "—" : <AnimatedCounter value={stats.bitlocker} />}
                            </p>
                            <p className="text-xs font-semibold group-hover:underline mt-0.5" style={{ color: COLORS.warning }}>View encrypted →</p>
                        </div>
                        <div className="h-12 w-12 rounded-xl flex items-center justify-center shrink-0 transition-transform group-hover:scale-105" style={{ background: `${COLORS.warning}15` }}>
                            <LockClosedIcon className="h-6 w-6" style={{ color: COLORS.warning }} />
                        </div>
                    </div>
                    <div className="absolute bottom-0 left-0 h-0.5 w-full" style={{ background: `linear-gradient(90deg, ${COLORS.warning}, transparent)` }} />
                </GlassCard>
            </div>

            {/* Charts */}
            <div className={`grid grid-cols-1 lg:grid-cols-2 gap-6 transition-all duration-500 delay-200 ${mounted ? "opacity-100 translate-y-0" : "opacity-0 translate-y-4"}`}>
                <GlassCard glowColor={COLORS.primary} className="p-6">
                    <div className="flex items-center gap-2 mb-5">
                        <span className="w-1 h-5 rounded-full inline-block" style={{ background: COLORS.primary }} />
                        <Typography variant="h6" className="font-bold text-gray-900 dark:text-white">Status Distribution</Typography>
                        {selectedCompany && <span className="text-xs text-gray-400 ml-1">— {selectedCompany.displayName}</span>}
                    </div>
                    <div className="h-[220px]">
                        {statusData.length > 0 ? (
                            <ResponsiveContainer width="100%" height="100%">
                                <PieChart>
                                    <Pie data={statusData} cx="50%" cy="50%" innerRadius={55} outerRadius={85} paddingAngle={4} dataKey="value">
                                        {statusData.map((e, i) => <Cell key={i} fill={e.color} strokeWidth={0} />)}
                                    </Pie>
                                    <RechartsTooltip content={<ChartTip />} />
                                    <Legend verticalAlign="bottom" height={32} iconType="circle"
                                        formatter={v => <span className="text-xs text-gray-500 dark:text-gray-400">{v}</span>} />
                                </PieChart>
                            </ResponsiveContainer>
                        ) : (
                            <div className="h-full flex items-center justify-center text-gray-400 text-sm">No data</div>
                        )}
                    </div>
                </GlassCard>

                <GlassCard glowColor={COLORS.purple} className="p-6">
                    <div className="flex items-center gap-2 mb-5">
                        <span className="w-1 h-5 rounded-full inline-block" style={{ background: COLORS.purple }} />
                        <Typography variant="h6" className="font-bold text-gray-900 dark:text-white">Assets by Type</Typography>
                        {selectedCompany && <span className="text-xs text-gray-400 ml-1">— {selectedCompany.displayName}</span>}
                    </div>
                    <div className="h-[220px]">
                        {typeData.length > 0 ? (
                            <ResponsiveContainer width="100%" height="100%">
                                <BarChart data={typeData} barSize={36}>
                                    <CartesianGrid strokeDasharray="3 3" stroke="rgba(148,163,184,0.15)" vertical={false} />
                                    <XAxis dataKey="name" stroke="#94a3b8" fontSize={12} tickLine={false} axisLine={false} />
                                    <YAxis stroke="#94a3b8" fontSize={11} tickLine={false} axisLine={false} allowDecimals={false} />
                                    <RechartsTooltip content={<ChartTip />} />
                                    <Bar dataKey="value" name="Count" radius={[6, 6, 0, 0]}>
                                        {typeData.map((e, i) => <Cell key={i} fill={e.color} />)}
                                    </Bar>
                                </BarChart>
                            </ResponsiveContainer>
                        ) : (
                            <div className="h-full flex items-center justify-center text-gray-400 text-sm">No data</div>
                        )}
                    </div>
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

                    {/* Activity tabs */}
                    <div className="flex gap-2 flex-wrap mb-4">
                        {[
                            { value: "all",       label: `All (${stats.total})` },
                            { value: "active",    label: `Active (${stats.active})` },
                            { value: "inactive",  label: `Inactive (${stats.inactive})` },
                            { value: "bitlocker", label: `BitLocker (${stats.bitlocker})` },
                        ].map(tab => (
                            <button key={tab.value}
                                onClick={() => {
                                    setSearchParams(tab.value === "all" ? {} : { filter: tab.value }, { replace: true });
                                }}
                                className={`px-3 py-1.5 rounded-xl text-xs font-semibold transition-all ${
                                    filterTab === tab.value
                                        ? "bg-[#207ba7] text-white shadow-sm"
                                        : "bg-gray-100 dark:bg-gray-800 text-gray-500 dark:text-gray-400 hover:bg-gray-200 dark:hover:bg-gray-700"
                                }`}>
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