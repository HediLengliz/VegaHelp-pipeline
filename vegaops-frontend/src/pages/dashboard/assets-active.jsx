import React, { useState, useEffect, useCallback, useMemo, useDeferredValue } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import { Typography, IconButton, Tooltip, Spinner, Button } from "@material-tailwind/react";
import {
    ComputerDesktopIcon, MagnifyingGlassIcon, EyeIcon, ArrowLeftIcon,
    ClockIcon, CheckIcon, ArchiveBoxIcon, PencilSquareIcon, TrashIcon, BuildingOfficeIcon,
    UserIcon, CalendarDaysIcon, XMarkIcon, PlusIcon,
} from "@heroicons/react/24/outline";
import { assetService } from "@/services/assetService";
import { companyService } from "@/services/companyService";
import { toast } from "react-hot-toast";
import { useCompany } from "@/contexts/CompanyContext";
import { useAuth } from "@/contexts/AuthContext";

const TABS = [
    { value: "all",      label: "All Assets",        Icon: ComputerDesktopIcon, color: "#207ba7" },
    { value: "active",   label: "Active",             Icon: CheckIcon,           color: "#22c55e" },
    { value: "inactive", label: "Inactive / Locked",  Icon: ArchiveBoxIcon,      color: "#3b82f6" },
];

function GlassCard({ children, className = "" }) {
    return (
        <div className={`relative overflow-hidden rounded-2xl bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-800 shadow-sm ${className}`}>
            {children}
        </div>
    );
}

function StatusBadge({ status = "" }) {
    const s = status.toLowerCase();
    let bg = "bg-gray-100 dark:bg-gray-800 text-gray-500";
    if (s.includes("active") || s.includes("deployed")) bg = "bg-green-100 dark:bg-green-900/30 text-green-700 dark:text-green-400";
    if (s.includes("stock"))  bg = "bg-blue-100 dark:bg-blue-900/30 text-blue-700 dark:text-blue-400";
    if (s.includes("maint"))  bg = "bg-amber-100 dark:bg-amber-900/30 text-amber-700 dark:text-amber-400";
    if (s.includes("retir") || s.includes("inact")) bg = "bg-red-100 dark:bg-red-900/30 text-red-600 dark:text-red-400";
    return (
        <span className={`inline-flex items-center px-2 py-0.5 rounded-full text-[11px] font-semibold whitespace-nowrap ${bg}`}>
            {status || "Unknown"}
        </span>
    );
}

export function AssetsActive() {
    const navigate = useNavigate();
    const { user } = useAuth();
    const { selectedCompany, clearCompany } = useCompany();
    const [searchParams, setSearchParams] = useSearchParams();

    const filter = searchParams.get("filter") || "all";
    const setFilter = (val) => {
        setSearchParams(val === "all" ? {} : { filter: val }, { replace: true });
        setStatusFilter("all");
    };
    const currentTab = TABS.find(t => t.value === filter) || TABS[0];
    const COLOR = currentTab.color;

    const [assets, setAssets]               = useState([]);
    const [companyUsers, setCompanyUsers]   = useState([]);
    const [loadingUsers, setLoadingUsers]   = useState(false);
    const [loading, setLoading]             = useState(true);
    const [mounted, setMounted]             = useState(false);
    const [confirmDeleteId, setConfirmDeleteId] = useState(null);
    const [deletingId, setDeletingId]       = useState(null);

    // Filters
    const [searchTerm, setSearchTerm]   = useState("");
    const [sortBy, setSortBy]           = useState("name");
    const [dateFrom, setDateFrom]       = useState("");
    const [dateTo, setDateTo]           = useState("");
    const [userFilter, setUserFilter]   = useState("");
    const [statusFilter, setStatusFilter] = useState("all");

    const deferredSearch = useDeferredValue(searchTerm);

    useEffect(() => { setMounted(true); }, []);

    const fetchAssets = useCallback(async () => {
        try {
            setLoading(true);
            const data = await assetService.getAllAssets(0, 500);
            setAssets(Array.isArray(data) ? data : (data?.content || []));
        } catch {
            toast.error("Failed to load assets");
            setAssets([]);
        } finally {
            setLoading(false);
        }
    }, []);

    useEffect(() => { fetchAssets(); }, [fetchAssets]);

    // Company switch → re-fetch + reset filters
    const prevCompanyRef = React.useRef(null);
    useEffect(() => {
        if (!selectedCompany?.id) { setCompanyUsers([]); return; }
        if (prevCompanyRef.current !== selectedCompany.id) {
            prevCompanyRef.current = selectedCompany.id;
            setSearchTerm(""); setDateFrom(""); setDateTo(""); setUserFilter(""); setStatusFilter("all");
            fetchAssets();
        }
        setLoadingUsers(true);
        companyService.getCompanyUsers(selectedCompany.id)
            .then(res => setCompanyUsers(res.data || []))
            .catch(() => setCompanyUsers([]))
            .finally(() => setLoadingUsers(false));
    }, [selectedCompany?.id, fetchAssets]);

    // Company user ID set — match by id, username, email, UPN
    const companyUserIds = useMemo(() => {
        if (!companyUsers.length) return null;
        const set = new Set();
        companyUsers.forEach(u => {
            if (u.id)                set.add(String(u.id).toLowerCase());
            if (u.username)          set.add(u.username.toLowerCase());
            if (u.email)             set.add(u.email.toLowerCase());
            if (u.userPrincipalName) set.add(u.userPrincipalName.toLowerCase());
        });
        return set;
    }, [companyUsers]);

    // Base assets scoped to company
    const companyAssets = useMemo(() => {
        if (!companyUserIds) return assets;
        return assets.filter(a => {
            const uid   = (a.assignedUserId    || "").toLowerCase();
            const name  = (a.assignedUserName  || "").toLowerCase();
            const email = (a.assignedUserEmail || "").toLowerCase();
            return companyUserIds.has(uid) || companyUserIds.has(name) || companyUserIds.has(email);
        });
    }, [assets, companyUserIds]);

    // Filter by active/inactive tab
    const tabFilteredAssets = useMemo(() => {
        if (filter === "all") return companyAssets;
        return companyAssets.filter(a => {
            const s = (a.statusDisplayName || a.status || "").toLowerCase();
            if (filter === "active")   return s.includes("deployed") || s.includes("active");
            if (filter === "inactive") return !s.includes("deployed") && !s.includes("active");
            return true;
        });
    }, [companyAssets, filter]);

    // Sub-statuses (inactive tab only)
    const availableStatuses = useMemo(() => {
        if (filter !== "inactive") return [];
        const s = new Set();
        tabFilteredAssets.forEach(a => { if (a.statusDisplayName) s.add(a.statusDisplayName); });
        return [...s].sort();
    }, [tabFilteredAssets, filter]);

    // Unique assigned users for dropdown
    const uniqueUsers = useMemo(() => {
        const s = new Set();
        tabFilteredAssets.forEach(a => { if (a.assignedUserName?.trim()) s.add(a.assignedUserName.trim()); });
        return [...s].sort();
    }, [tabFilteredAssets]);

    // Filtered + sorted table data
    const tableAssets = useMemo(() => {
        return tabFilteredAssets
            .filter(a => {
                if (statusFilter !== "all" && (a.statusDisplayName || "") !== statusFilter) return false;
                if (dateFrom) {
                    const d = a.lastSyncDate ? new Date(a.lastSyncDate) : null;
                    if (!d || d < new Date(dateFrom)) return false;
                }
                if (dateTo) {
                    const d = a.lastSyncDate ? new Date(a.lastSyncDate) : null;
                    if (!d || d > new Date(dateTo + "T23:59:59")) return false;
                }
                if (userFilter && (a.assignedUserName || "") !== userFilter) return false;
                const q = deferredSearch.toLowerCase();
                return (
                    (a.hostname         || "").toLowerCase().includes(q) ||
                    (a.assetTag         || "").toLowerCase().includes(q) ||
                    (a.assignedUserName || "").toLowerCase().includes(q) ||
                    (a.manufacturer     || "").toLowerCase().includes(q)
                );
            })
            .sort((a, b) => {
                if (sortBy === "name")   return (a.hostname || "").localeCompare(b.hostname || "");
                if (sortBy === "status") return (a.statusDisplayName || "").localeCompare(b.statusDisplayName || "");
                if (sortBy === "id")     return (a.assetTag || "").localeCompare(b.assetTag || "");
                if (sortBy === "user")   return (a.assignedUserName || "").localeCompare(b.assignedUserName || "");
                if (sortBy === "date")   return new Date(b.lastSyncDate || 0) - new Date(a.lastSyncDate || 0);
                return 0;
            });
    }, [tabFilteredAssets, statusFilter, dateFrom, dateTo, userFilter, deferredSearch, sortBy]);

    // Tab counts
    const counts = useMemo(() => {
        const active = companyAssets.filter(a => {
            const s = (a.statusDisplayName || a.status || "").toLowerCase();
            return s.includes("deployed") || s.includes("active");
        }).length;
        return { all: companyAssets.length, active, inactive: companyAssets.length - active };
    }, [companyAssets]);

    const hasFilters = searchTerm || dateFrom || dateTo || userFilter || (filter === "inactive" && statusFilter !== "all");
    const clearFilters = () => { setSearchTerm(""); setDateFrom(""); setDateTo(""); setUserFilter(""); setStatusFilter("all"); };

    const handleDelete = async (id) => {
        setDeletingId(id);
        try {
            await assetService.deleteAsset(id);
            toast.success("Asset deleted");
            setAssets(prev => prev.filter(a => a.id !== id));
        } catch { toast.error("Failed to delete asset"); }
        finally { setDeletingId(null); setConfirmDeleteId(null); }
    };

    return (
        <div className="flex flex-col gap-6 pb-8">

            {/* Company banner */}
            {selectedCompany && (
                <div className="flex items-center justify-between gap-3 px-4 py-3 rounded-xl bg-gray-50 dark:bg-gray-800/50 border border-gray-200 dark:border-gray-700">
                    <div className="flex items-center gap-2 text-sm text-gray-700 dark:text-gray-300">
                        <BuildingOfficeIcon className="h-4 w-4 shrink-0 text-gray-400" />
                        <span className="font-semibold">{selectedCompany.displayName}</span>
                        {loadingUsers
                            ? <Spinner className="h-3 w-3" />
                            : <span className="text-xs bg-gray-100 dark:bg-gray-700 px-2 py-0.5 rounded-full font-medium text-gray-500">
                                {companyAssets.length} asset{companyAssets.length !== 1 ? "s" : ""}
                              </span>
                        }
                    </div>
                    <button onClick={clearCompany} className="text-xs text-gray-400 hover:text-red-500 font-medium transition-colors">
                        Clear filter
                    </button>
                </div>
            )}

            {/* Header */}
            <div className={`flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 transition-all duration-500 ${mounted ? "opacity-100 translate-y-0" : "opacity-0 translate-y-4"}`}>
                <div className="flex items-center gap-3">
                    <button onClick={() => navigate("/dashboard/assets")}
                        className="p-2 rounded-xl hover:bg-gray-100 dark:hover:bg-gray-800 transition-colors text-gray-400 hover:text-gray-700 dark:hover:text-white">
                        <ArrowLeftIcon className="h-5 w-5" />
                    </button>
                    <div className="h-11 w-11 rounded-xl flex items-center justify-center shrink-0" style={{ background: `${COLOR}18` }}>
                        <currentTab.Icon className="h-6 w-6" style={{ color: COLOR }} />
                    </div>
                    <div>
                        <Typography variant="h4" className="font-bold text-gray-900 dark:text-white">Asset Inventory</Typography>
                        <Typography variant="small" className="text-gray-400 mt-0.5">
                            {loading ? "Loading…" : `${tableAssets.length} of ${tabFilteredAssets.length}${selectedCompany ? ` — ${selectedCompany.displayName}` : ""}`}
                        </Typography>
                    </div>
                </div>
                <Button size="sm" onClick={() => navigate("/dashboard/assets/create")}
                    className="flex items-center gap-1.5 bg-[#1a6386] hover:bg-[#165370] rounded-xl shrink-0">
                    <PlusIcon className="h-4 w-4" /> Add Asset
                </Button>
            </div>

            {/* Tab bar */}
            <div className={`flex gap-1 p-1 bg-gray-100 dark:bg-gray-800 rounded-2xl w-fit transition-all duration-500 delay-50 ${mounted ? "opacity-100" : "opacity-0"}`}>
                {TABS.map(tab => {
                    const isActive = filter === tab.value;
                    const count = tab.value === "all" ? counts.all : tab.value === "active" ? counts.active : counts.inactive;
                    return (
                        <button key={tab.value} onClick={() => setFilter(tab.value)}
                            className={`flex items-center gap-2 px-4 py-2 rounded-xl text-sm font-semibold transition-all ${
                                isActive ? "bg-white dark:bg-gray-900 shadow-sm" : "text-gray-500 dark:text-gray-400 hover:text-gray-700 dark:hover:text-white"
                            }`}
                            style={isActive ? { color: tab.color } : {}}>
                            <tab.Icon className="h-4 w-4" />
                            {tab.label}
                            <span className={`text-[11px] px-1.5 py-0.5 rounded-full font-bold min-w-[20px] text-center ${
                                isActive ? "text-white" : "bg-gray-200 dark:bg-gray-700 text-gray-500 dark:text-gray-400"
                            }`} style={isActive ? { background: tab.color } : {}}>
                                {loading ? "…" : count}
                            </span>
                        </button>
                    );
                })}
            </div>

            {/* Table card */}
            <GlassCard className={`transition-all duration-500 delay-100 ${mounted ? "opacity-100 translate-y-0" : "opacity-0 translate-y-4"}`}>

                {/* Filter bar */}
                <div className="px-6 pt-5 pb-4 border-b border-gray-100 dark:border-gray-800">
                    <div className="flex flex-wrap gap-3 items-end">
                        {/* Search */}
                        <div className="flex-1 min-w-[180px] max-w-xs relative">
                            <MagnifyingGlassIcon className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-gray-400 pointer-events-none" />
                            <input type="text" placeholder="Search hostname, tag, user…"
                                value={searchTerm} onChange={e => setSearchTerm(e.target.value)}
                                className="w-full pl-9 pr-3 py-2 text-sm rounded-xl border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800 text-gray-900 dark:text-white placeholder-gray-400 outline-none focus:border-blue-500 transition-colors" />
                        </div>
                        {/* Status sub-filter (inactive only) */}
                        {filter === "inactive" && availableStatuses.length > 0 && (
                            <select value={statusFilter} onChange={e => setStatusFilter(e.target.value)}
                                className="py-2 px-3 text-sm rounded-xl border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800 text-gray-900 dark:text-white outline-none focus:border-blue-500 transition-colors">
                                <option value="all">All statuses</option>
                                {availableStatuses.map(s => <option key={s} value={s}>{s}</option>)}
                            </select>
                        )}
                        {/* User */}
                        <div className="relative min-w-[160px]">
                            <UserIcon className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-gray-400 pointer-events-none" />
                            <select value={userFilter} onChange={e => setUserFilter(e.target.value)}
                                className="w-full pl-9 pr-8 py-2 text-sm rounded-xl border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800 text-gray-900 dark:text-white outline-none focus:border-blue-500 transition-colors appearance-none">
                                <option value="">All users</option>
                                {uniqueUsers.map(u => <option key={u} value={u}>{u}</option>)}
                            </select>
                        </div>
                        {/* Date from */}
                        <div className="relative min-w-[140px]">
                            <CalendarDaysIcon className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-gray-400 pointer-events-none" />
                            <input type="date" value={dateFrom} onChange={e => setDateFrom(e.target.value)} title="Last sync from"
                                className="w-full pl-9 pr-2 py-2 text-sm rounded-xl border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800 text-gray-900 dark:text-white outline-none focus:border-blue-500 transition-colors" />
                        </div>
                        {/* Date to */}
                        <div className="relative min-w-[140px]">
                            <CalendarDaysIcon className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-gray-400 pointer-events-none" />
                            <input type="date" value={dateTo} onChange={e => setDateTo(e.target.value)} title="Last sync to"
                                className="w-full pl-9 pr-2 py-2 text-sm rounded-xl border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800 text-gray-900 dark:text-white outline-none focus:border-blue-500 transition-colors" />
                        </div>
                        {/* Sort */}
                        <select value={sortBy} onChange={e => setSortBy(e.target.value)}
                            className="py-2 px-3 text-sm rounded-xl border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800 text-gray-900 dark:text-white outline-none focus:border-blue-500 transition-colors">
                            <option value="name">Sort: Name</option>
                            <option value="status">Sort: Status</option>
                            <option value="id">Sort: ID</option>
                            <option value="user">Sort: User</option>
                            <option value="date">Sort: Last Sync</option>
                        </select>
                        {/* Clear */}
                        {hasFilters && (
                            <button onClick={clearFilters}
                                className="flex items-center gap-1 text-xs font-semibold text-red-500 hover:text-red-700 bg-red-50 dark:bg-red-900/20 px-3 py-2 rounded-xl transition-colors">
                                <XMarkIcon className="h-3.5 w-3.5" /> Clear
                            </button>
                        )}
                    </div>
                </div>

                {/* Table */}
                <div className="overflow-x-auto">
                    <table className="w-full min-w-[760px]">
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
                                        <p className="text-sm text-gray-400">
                                            {hasFilters ? "No assets match the filters" : `No ${filter === "all" ? "" : filter + " "}assets found`}
                                        </p>
                                        {hasFilters && <button onClick={clearFilters} className="text-xs font-semibold text-blue-500 hover:underline">Clear filters</button>}
                                    </div>
                                </td></tr>
                            ) : tableAssets.map((asset, idx) => {
                                const isLast = idx === tableAssets.length - 1;
                                const td = `py-3.5 px-5 ${isLast ? "" : "border-b border-gray-100 dark:border-gray-800/60"}`;
                                const isConfirming = confirmDeleteId === asset.id;
                                const initials = (asset.assignedUserName || "U").split(" ").map(w => w[0]).join("").slice(0, 2).toUpperCase();
                                const s = (asset.statusDisplayName || asset.status || "").toLowerCase();
                                const isActiveAsset = s.includes("deployed") || s.includes("active");
                                return (
                                    <tr key={asset.id} className="hover:bg-gray-50/50 dark:hover:bg-gray-800/30 transition-colors group">
                                        <td className={td}>
                                            <span className="text-sm font-bold text-blue-600 dark:text-blue-400">{asset.assetTag || "—"}</span>
                                        </td>
                                        <td className={td}>
                                            <p className="text-sm font-semibold text-gray-900 dark:text-white">{asset.hostname || "N/A"}</p>
                                            <p className="text-[11px] text-gray-400">{[asset.manufacturer, asset.model].filter(Boolean).join(" ") || "—"}</p>
                                        </td>
                                        <td className={td}>
                                            <div className="flex items-center gap-2">
                                                <div className={`h-7 w-7 rounded-full flex items-center justify-center text-[10px] font-bold shrink-0 ${
                                                    isActiveAsset
                                                        ? "bg-green-100 dark:bg-green-900/30 text-green-700 dark:text-green-400"
                                                        : "bg-gray-100 dark:bg-gray-700 text-gray-500 dark:text-gray-300"
                                                }`}>
                                                    {initials}
                                                </div>
                                                <span className="text-sm text-gray-700 dark:text-gray-300">{asset.assignedUserName || "Unassigned"}</span>
                                            </div>
                                        </td>
                                        <td className={td}>
                                            <StatusBadge status={asset.statusDisplayName} />
                                        </td>
                                        <td className={td}>
                                            <span className="text-sm text-gray-500 dark:text-gray-400">{asset.assetTypeDisplayName || "—"}</span>
                                        </td>
                                        <td className={td}>
                                            <div className="flex items-center gap-1.5">
                                                <ClockIcon className="h-3.5 w-3.5 text-gray-300 shrink-0" />
                                                <span className="text-xs text-gray-500">{asset.lastSyncDate ? new Date(asset.lastSyncDate).toLocaleDateString() : "Never"}</span>
                                            </div>
                                        </td>
                                        <td className={td}>
                                            {isConfirming ? (
                                                <div className="flex items-center gap-1.5">
                                                    <span className="text-xs text-red-500 font-medium">Delete?</span>
                                                    <button disabled={deletingId === asset.id} onClick={() => handleDelete(asset.id)}
                                                        className="text-xs font-bold text-white bg-red-500 hover:bg-red-600 px-2 py-1 rounded-lg disabled:opacity-50">
                                                        {deletingId === asset.id ? "…" : "Yes"}
                                                    </button>
                                                    <button onClick={() => setConfirmDeleteId(null)} className="text-xs text-gray-500 px-2 py-1 rounded-lg hover:bg-gray-100 dark:hover:bg-gray-800">No</button>
                                                </div>
                                            ) : (
                                                <div className="flex items-center gap-0.5 opacity-0 group-hover:opacity-100 transition-opacity">
                                                    <Tooltip content="View">
                                                        <IconButton variant="text" size="sm" className="text-gray-400 hover:text-blue-600" onClick={() => navigate(`/dashboard/assets/${asset.id}`)}>
                                                            <EyeIcon className="h-4 w-4" />
                                                        </IconButton>
                                                    </Tooltip>
                                                    <Tooltip content="Edit">
                                                        <IconButton variant="text" size="sm" className="text-gray-400 hover:text-amber-500" onClick={() => navigate(`/dashboard/assets/${asset.id}/edit`)}>
                                                            <PencilSquareIcon className="h-4 w-4" />
                                                        </IconButton>
                                                    </Tooltip>
                                                    <Tooltip content="Delete">
                                                        <IconButton variant="text" size="sm" className="text-gray-400 hover:text-red-500" onClick={() => setConfirmDeleteId(asset.id)}>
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
                        {hasFilters && <button onClick={clearFilters} className="text-xs font-semibold text-blue-500 hover:underline">Clear filters</button>}
                    </div>
                )}
            </GlassCard>
        </div>
    );
}

export default AssetsActive;