import React, { useState, useEffect, useCallback, useMemo, useDeferredValue } from "react";
import { useNavigate } from "react-router-dom";
import {
    Typography, Chip, Avatar, Input, Button, IconButton,
    Tooltip, Dialog, DialogHeader, DialogBody, Spinner,
} from "@material-tailwind/react";
import {
    ComputerDesktopIcon, MagnifyingGlassIcon, EyeIcon,
    ArrowLeftIcon, ClockIcon, ArrowPathIcon, XMarkIcon,
    BuildingOfficeIcon, ShieldCheckIcon, LockClosedIcon,
    LockOpenIcon, QuestionMarkCircleIcon, CommandLineIcon,
    ShieldExclamationIcon,
} from "@heroicons/react/24/outline";
import { assetService } from "@/services/assetService";
import { companyService } from "@/services/companyService";
import { toast } from "react-hot-toast";
import { useCompany } from "@/contexts/CompanyContext";
import { useAuth } from "@/contexts/AuthContext";
import {
    PieChart, Pie, Cell, ResponsiveContainer,
} from "recharts";

const COLORS = {
    warning: "#f59e0b",
    success: "#22c55e",
    danger: "#ef4444",
    gray: "#6b7280",
    primary: "#207ba7",
};

function GlassCard({ children, className = "" }) {
    return (
        <div className={`relative overflow-hidden rounded-2xl
            bg-white dark:bg-gray-900
            border border-gray-200 dark:border-white/10
            shadow-lg ${className}`}>
            {children}
        </div>
    );
}

function BitlockerBadge({ status }) {
    const s = (status || "").toUpperCase();
    if (s === "ENABLED" || s === "FULLY_ENCRYPTED") {
        return (
            <div className="flex items-center gap-1.5">
                <LockClosedIcon className="h-4 w-4 text-green-500" />
                <span className="text-xs font-semibold text-green-600 dark:text-green-400">Enabled</span>
            </div>
        );
    }
    if (s === "DISABLED" || s === "NOT_ENCRYPTED") {
        return (
            <div className="flex items-center gap-1.5">
                <LockOpenIcon className="h-4 w-4 text-red-500" />
                <span className="text-xs font-semibold text-red-600 dark:text-red-400">Disabled</span>
            </div>
        );
    }
    if (s === "ENCRYPTING" || s === "PARTIALLY_ENCRYPTED") {
        return (
            <div className="flex items-center gap-1.5">
                <ShieldExclamationIcon className="h-4 w-4 text-amber-500" />
                <span className="text-xs font-semibold text-amber-600 dark:text-amber-400">Encrypting</span>
            </div>
        );
    }
    return (
        <div className="flex items-center gap-1.5">
            <QuestionMarkCircleIcon className="h-4 w-4 text-gray-400" />
            <span className="text-xs font-semibold text-gray-500">Unknown</span>
        </div>
    );
}

function isEnabled(status) {
    const s = (status || "").toUpperCase();
    return s === "ENABLED" || s === "FULLY_ENCRYPTED";
}

function isDisabled(status) {
    const s = (status || "").toUpperCase();
    return s === "DISABLED" || s === "NOT_ENCRYPTED";
}

function AnimatedCounter({ value, duration = 1200 }) {
    const [count, setCount] = useState(0);
    useEffect(() => {
        let startTime;
        let frame;
        const animate = (ts) => {
            if (!startTime) startTime = ts;
            const progress = Math.min((ts - startTime) / duration, 1);
            setCount(Math.floor((1 - Math.pow(1 - progress, 4)) * value));
            if (progress < 1) frame = requestAnimationFrame(animate);
        };
        frame = requestAnimationFrame(animate);
        return () => cancelAnimationFrame(frame);
    }, [value, duration]);
    return <span>{count}</span>;
}

export function AssetsBitlockerStatus() {
    const navigate = useNavigate();
    const { user } = useAuth();
    const { selectedCompany, clearCompany } = useCompany();

    const [assets, setAssets] = useState([]);
    const [companyUsers, setCompanyUsers] = useState([]);
    const [loadingCompanyUsers, setLoadingCompanyUsers] = useState(false);
    const [loading, setLoading] = useState(true);
    const [refreshing, setRefreshing] = useState(false);
    const [searchTerm, setSearchTerm] = useState("");
    const [bitlockerFilter, setBitlockerFilter] = useState("all"); // all | enabled | disabled
    const [sortBy, setSortBy] = useState("bitlocker");
    const [mounted, setMounted] = useState(false);

    // Detail modal
    const [isDetailOpen, setIsDetailOpen] = useState(false);
    const [selectedAsset, setSelectedAsset] = useState(null);
    const [detailAsset, setDetailAsset] = useState(null);
    const [loadingDetail, setLoadingDetail] = useState(false);
    const [runningScript, setRunningScript] = useState(false);

    useEffect(() => { setMounted(true); }, []);

    const fetchAssets = useCallback(async (showRefreshing = false) => {
        if (showRefreshing) setRefreshing(true);
        try {
            setLoading(true);
            const data = await assetService.getAllAssets(0, 500);
            const list = Array.isArray(data) ? data : (data?.content || []);
            setAssets(list);
        } catch {
            toast.error("Failed to load assets");
            setAssets([]);
        } finally {
            setLoading(false);
            if (showRefreshing) setRefreshing(false);
        }
    }, []);

    useEffect(() => { fetchAssets(); }, [fetchAssets]);

    useEffect(() => {
        if (!selectedCompany?.id) { setCompanyUsers([]); return; }
        setLoadingCompanyUsers(true);
        companyService.getCompanyUsers(selectedCompany.id)
            .then(res => setCompanyUsers(res.data || []))
            .catch(() => setCompanyUsers([]))
            .finally(() => setLoadingCompanyUsers(false));
    }, [selectedCompany?.id]);

    const companyUserIdentifiers = useMemo(() => {
        if (companyUsers.length === 0) return null;
        return new Set(companyUsers.flatMap(u => [u.username, u.email].filter(Boolean).map(s => s.toLowerCase())));
    }, [companyUsers]);

    const deferredSearch = useDeferredValue(searchTerm);

    // All assets scoped to company
    const companyAssets = useMemo(() => {
        if (!companyUserIdentifiers) return assets;
        return assets.filter(a => {
            const name = (a.assignedUserName || "").toLowerCase();
            const email = (a.assignedUserEmail || "").toLowerCase();
            return companyUserIdentifiers.has(name) || companyUserIdentifiers.has(email);
        });
    }, [assets, companyUserIdentifiers]);

    // Stats
    const enabledCount = useMemo(() => companyAssets.filter(a => isEnabled(a.bitlockerStatus)).length, [companyAssets]);
    const disabledCount = useMemo(() => companyAssets.filter(a => isDisabled(a.bitlockerStatus)).length, [companyAssets]);
    const unknownCount = useMemo(() => companyAssets.filter(a => !isEnabled(a.bitlockerStatus) && !isDisabled(a.bitlockerStatus)).length, [companyAssets]);
    const pieData = [
        { name: "Enabled", value: enabledCount, color: COLORS.success },
        { name: "Disabled", value: disabledCount, color: COLORS.danger },
        { name: "Unknown", value: unknownCount, color: COLORS.gray },
    ].filter(d => d.value > 0);

    const filteredAssets = useMemo(() => {
        return companyAssets
            .filter(asset => {
                if (bitlockerFilter === "enabled" && !isEnabled(asset.bitlockerStatus)) return false;
                if (bitlockerFilter === "disabled" && !isDisabled(asset.bitlockerStatus)) return false;
                return (
                    (asset.hostname || "").toLowerCase().includes(deferredSearch.toLowerCase()) ||
                    (asset.assetTag || "").toLowerCase().includes(deferredSearch.toLowerCase()) ||
                    (asset.assignedUserName || "").toLowerCase().includes(deferredSearch.toLowerCase())
                );
            })
            .sort((a, b) => {
                if (sortBy === "bitlocker") {
                    // Enabled first, then disabled, then unknown
                    const order = (s) => isEnabled(s) ? 0 : isDisabled(s) ? 1 : 2;
                    return order(a.bitlockerStatus) - order(b.bitlockerStatus);
                }
                if (sortBy === "name") return (a.hostname || "").localeCompare(b.hostname || "");
                if (sortBy === "id") return (a.assetTag || "").localeCompare(b.assetTag || "");
                if (sortBy === "user") return (a.assignedUserName || "").localeCompare(b.assignedUserName || "");
                return 0;
            });
    }, [companyAssets, deferredSearch, bitlockerFilter, sortBy]);

    const handleViewDetails = async (asset) => {
        setSelectedAsset(asset);
        setIsDetailOpen(true);
        setLoadingDetail(true);
        try {
            if (asset.superOpsAssetId) {
                const details = await assetService.getSuperOpsAssetDetail(asset.superOpsAssetId);
                setDetailAsset(details || {});
            } else {
                setDetailAsset({});
            }
        } catch {
            toast.error("Failed to fetch asset details");
            setDetailAsset({});
        } finally {
            setLoadingDetail(false);
        }
    };

    const handleRunDiagnostics = async () => {
        if (!selectedAsset?.superOpsAssetId) { toast.error("Not linked to SuperOps"); return; }
        try {
            setRunningScript(true);
            await assetService.runSuperOpsScript(selectedAsset.superOpsAssetId, "2151310020693352448", {});
            toast.success("Diagnostic job started!");
        } catch { toast.error("Failed to trigger diagnostics"); }
        finally { setRunningScript(false); }
    };

    if (user?.role === 'IT_SUPPORT' && !selectedCompany) {
        return (
            <div className="flex flex-col items-center justify-center min-h-[60vh] gap-6 text-center px-4">
                <div className="w-20 h-20 rounded-full bg-amber-50 dark:bg-amber-900/20 flex items-center justify-center">
                    <ShieldCheckIcon className="h-10 w-10 text-amber-500" />
                </div>
                <Typography variant="h5" className="font-bold text-gray-800 dark:text-white">Select a Company First</Typography>
                <Button variant="outlined" size="sm" className="flex items-center gap-2" onClick={() => navigate("/dashboard/assets")}>
                    <ArrowLeftIcon className="h-4 w-4" /> Back to Assets
                </Button>
            </div>
        );
    }

    return (
        <div className="flex flex-col gap-6 pb-8 min-h-screen">
            {/* Company Banner */}
            {selectedCompany && (
                <div className="flex items-center justify-between gap-3 px-4 py-3 rounded-xl bg-amber-50 dark:bg-amber-900/10 border border-amber-200 dark:border-amber-800">
                    <div className="flex items-center gap-2 text-sm text-amber-800 dark:text-amber-300">
                        <ShieldCheckIcon className="h-4 w-4 shrink-0" />
                        <span className="font-semibold">{selectedCompany.displayName}</span>
                        {loadingCompanyUsers
                            ? <Spinner className="h-3 w-3" />
                            : <span className="text-xs bg-amber-100 dark:bg-amber-800/50 px-2 py-0.5 rounded-full font-medium">{companyAssets.length} asset{companyAssets.length !== 1 ? 's' : ''}</span>
                        }
                    </div>
                    <button onClick={clearCompany} className="text-xs text-amber-600 hover:text-red-500 font-medium transition-colors px-2 py-1 rounded">
                        Clear filter
                    </button>
                </div>
            )}

            {/* Header */}
            <div className={`flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 transition-all duration-700 ${mounted ? "opacity-100 translate-y-0" : "opacity-0 translate-y-4"}`}>
                <div className="flex items-center gap-3">
                    <Button variant="text" size="sm" className="flex items-center gap-1 text-gray-500 dark:text-gray-400 p-1" onClick={() => navigate("/dashboard/assets")}>
                        <ArrowLeftIcon className="h-4 w-4" />
                    </Button>
                    <div className="flex items-center gap-3">
                        <div className="h-10 w-10 rounded-xl flex items-center justify-center" style={{ backgroundColor: `${COLORS.warning}15` }}>
                            <ShieldCheckIcon className="h-6 w-6" style={{ color: COLORS.warning }} />
                        </div>
                        <div>
                            <Typography variant="h4" className="font-bold text-gray-900 dark:text-white">BitLocker Status</Typography>
                            <Typography variant="small" className="text-gray-500 dark:text-gray-400">
                                Encryption status across all assets
                                {selectedCompany && <span className="ml-1">— {selectedCompany.displayName}</span>}
                            </Typography>
                        </div>
                    </div>
                </div>
                <Button variant="outlined" size="sm" className="flex items-center gap-2 border-gray-300 dark:border-white/20 text-gray-600 dark:text-gray-300 rounded-xl"
                    onClick={() => fetchAssets(true)}>
                    <ArrowPathIcon className={`h-4 w-4 ${refreshing ? 'animate-spin' : ''}`} />
                    Refresh
                </Button>
            </div>

            {/* Stats row */}
            {!loading && (
                <div className={`grid grid-cols-1 md:grid-cols-3 gap-4 transition-all duration-700 delay-100 ${mounted ? "opacity-100 translate-y-0" : "opacity-0 translate-y-4"}`}>
                    {/* Enabled */}
                    <button
                        onClick={() => setBitlockerFilter(bitlockerFilter === "enabled" ? "all" : "enabled")}
                        className={`text-left p-5 rounded-2xl border transition-all hover:scale-[1.02] ${bitlockerFilter === "enabled" ? "border-green-400 dark:border-green-600 ring-2 ring-green-300 dark:ring-green-700" : "border-gray-200 dark:border-white/10"} bg-white dark:bg-gray-900 shadow-md`}
                    >
                        <div className="flex items-center justify-between">
                            <div>
                                <Typography variant="small" className="font-bold text-gray-500 dark:text-gray-400 uppercase text-xs tracking-wider mb-1">Enabled</Typography>
                                <Typography variant="h3" className="font-bold text-gray-900 dark:text-white"><AnimatedCounter value={enabledCount} /></Typography>
                                <Typography variant="small" className="text-green-600 dark:text-green-400">Protected assets</Typography>
                            </div>
                            <div className="h-12 w-12 rounded-xl flex items-center justify-center bg-green-50 dark:bg-green-900/30">
                                <LockClosedIcon className="h-6 w-6 text-green-500" />
                            </div>
                        </div>
                    </button>

                    {/* Disabled */}
                    <button
                        onClick={() => setBitlockerFilter(bitlockerFilter === "disabled" ? "all" : "disabled")}
                        className={`text-left p-5 rounded-2xl border transition-all hover:scale-[1.02] ${bitlockerFilter === "disabled" ? "border-red-400 dark:border-red-600 ring-2 ring-red-300 dark:ring-red-700" : "border-gray-200 dark:border-white/10"} bg-white dark:bg-gray-900 shadow-md`}
                    >
                        <div className="flex items-center justify-between">
                            <div>
                                <Typography variant="small" className="font-bold text-gray-500 dark:text-gray-400 uppercase text-xs tracking-wider mb-1">Disabled</Typography>
                                <Typography variant="h3" className="font-bold text-gray-900 dark:text-white"><AnimatedCounter value={disabledCount} /></Typography>
                                <Typography variant="small" className="text-red-600 dark:text-red-400">Unprotected assets</Typography>
                            </div>
                            <div className="h-12 w-12 rounded-xl flex items-center justify-center bg-red-50 dark:bg-red-900/30">
                                <LockOpenIcon className="h-6 w-6 text-red-500" />
                            </div>
                        </div>
                    </button>

                    {/* Chart */}
                    <GlassCard className="p-5 flex items-center gap-4">
                        <div className="w-20 h-20 shrink-0">
                            <ResponsiveContainer width="100%" height="100%">
                                <PieChart>
                                    <Pie data={pieData.length ? pieData : [{ name: "No data", value: 1, color: "#e5e7eb" }]}
                                        cx="50%" cy="50%" innerRadius={24} outerRadius={36}
                                        paddingAngle={2} dataKey="value" stroke="none">
                                        {(pieData.length ? pieData : [{ color: "#e5e7eb" }]).map((entry, i) => (
                                            <Cell key={i} fill={entry.color} />
                                        ))}
                                    </Pie>
                                </PieChart>
                            </ResponsiveContainer>
                        </div>
                        <div className="flex flex-col gap-1.5">
                            {pieData.map(d => (
                                <div key={d.name} className="flex items-center gap-2">
                                    <div className="w-2 h-2 rounded-full" style={{ backgroundColor: d.color }} />
                                    <Typography variant="small" className="text-xs text-gray-600 dark:text-gray-400">
                                        {d.name}: <span className="font-bold text-gray-900 dark:text-white">{d.value}</span>
                                    </Typography>
                                </div>
                            ))}
                        </div>
                    </GlassCard>
                </div>
            )}

            {/* Table */}
            <GlassCard className={`transition-all duration-700 delay-300 ${mounted ? "opacity-100 translate-y-0" : "opacity-0 translate-y-4"}`}>
                <div className="p-6 border-b border-gray-200 dark:border-white/10 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
                    <div className="flex items-center gap-3">
                        <div className="p-2 rounded-lg" style={{ backgroundColor: `${COLORS.warning}15` }}>
                            <ShieldCheckIcon className="h-5 w-5" style={{ color: COLORS.warning }} />
                        </div>
                        <div>
                            <Typography variant="h6" className="font-bold text-gray-900 dark:text-white">
                                {bitlockerFilter === "enabled" ? "BitLocker Enabled" : bitlockerFilter === "disabled" ? "BitLocker Disabled" : "All Assets — BitLocker"}
                            </Typography>
                            <Typography variant="small" className="text-gray-500 dark:text-gray-400">
                                {loading ? "Loading..." : `${filteredAssets.length} record${filteredAssets.length !== 1 ? 's' : ''}`}
                            </Typography>
                        </div>
                    </div>
                    <div className="flex items-center gap-3 w-full sm:w-auto flex-wrap">
                        {/* BitLocker filter buttons */}
                        <div className="flex rounded-xl border border-gray-200 dark:border-gray-700 overflow-hidden text-xs font-bold">
                            {[
                                { value: "all", label: "All" },
                                { value: "enabled", label: "Enabled" },
                                { value: "disabled", label: "Disabled" },
                            ].map(opt => (
                                <button key={opt.value}
                                    onClick={() => setBitlockerFilter(opt.value)}
                                    className={`px-4 py-2 transition-all ${bitlockerFilter === opt.value
                                        ? "bg-amber-500 text-white"
                                        : "bg-white dark:bg-gray-800 text-gray-600 dark:text-gray-300 hover:bg-gray-50 dark:hover:bg-gray-700"}`}>
                                    {opt.label}
                                </button>
                            ))}
                        </div>
                        <select
                            className="text-xs font-bold border border-gray-200 dark:border-gray-700 rounded-lg p-2 bg-white dark:bg-gray-800 dark:text-white outline-none"
                            value={sortBy}
                            onChange={e => setSortBy(e.target.value)}
                        >
                            <option value="bitlocker">Sort by BitLocker</option>
                            <option value="name">Sort by Name</option>
                            <option value="id">Sort by ID</option>
                            <option value="user">Sort by User</option>
                        </select>
                        <div className="w-full sm:w-72">
                            <Input label="Search assets..." icon={<MagnifyingGlassIcon className="h-5 w-5" />}
                                value={searchTerm} onChange={e => setSearchTerm(e.target.value)} className="dark:text-white" />
                        </div>
                    </div>
                </div>
                <div className="overflow-x-auto">
                    <table className="w-full min-w-[750px]">
                        <thead>
                            <tr className="bg-gray-50/50 dark:bg-gray-800/50">
                                {["Asset ID", "Model / Name", "Assigned To", "BitLocker Status", "Key Stored", "Last Sync", "Actions"].map(h => (
                                    <th key={h} className="border-b border-gray-200 dark:border-white/10 py-3 px-6 text-left">
                                        <Typography variant="small" className="text-[10px] font-bold uppercase text-gray-400 dark:text-gray-500">{h}</Typography>
                                    </th>
                                ))}
                            </tr>
                        </thead>
                        <tbody>
                            {loading ? (
                                <tr><td colSpan="7" className="py-12 text-center">
                                    <div className="flex flex-col items-center gap-2">
                                        <div className="h-8 w-8 border-4 border-amber-500/30 border-t-amber-500 rounded-full animate-spin" />
                                        <Typography variant="small" className="text-gray-400">Loading BitLocker data...</Typography>
                                    </div>
                                </td></tr>
                            ) : filteredAssets.length === 0 ? (
                                <tr><td colSpan="7" className="py-12 text-center">
                                    <Typography variant="small" className="text-gray-400">No assets found</Typography>
                                </td></tr>
                            ) : filteredAssets.map((asset, idx) => {
                                const cl = `py-4 px-6 ${idx === filteredAssets.length - 1 ? "" : "border-b border-gray-200 dark:border-white/10"}`;
                                return (
                                    <tr key={asset.id} className="hover:bg-gray-50/50 dark:hover:bg-gray-800/20 transition-colors group">
                                        <td className={cl}>
                                            <Typography variant="small" className="font-bold text-blue-600 dark:text-blue-400">{asset.assetTag}</Typography>
                                        </td>
                                        <td className={cl}>
                                            <div className="flex flex-col">
                                                <Typography variant="small" className="font-bold dark:text-white">{asset.hostname || 'N/A'}</Typography>
                                                <Typography className="text-[10px] text-gray-400">{asset.manufacturer || ''} {asset.model || ''}</Typography>
                                            </div>
                                        </td>
                                        <td className={cl}>
                                            <div className="flex items-center gap-2">
                                                <Avatar src={`https://ui-avatars.com/api/?name=${asset.assignedUserName || 'Unassigned'}&background=random`} size="xs" variant="circular" />
                                                <Typography variant="small" className="font-medium dark:text-gray-300">{asset.assignedUserName || 'Unassigned'}</Typography>
                                            </div>
                                        </td>
                                        <td className={cl}>
                                            <BitlockerBadge status={asset.bitlockerStatus} />
                                        </td>
                                        <td className={cl}>
                                            {asset.hasBitlockerKey ? (
                                                <span className="inline-flex items-center gap-1 text-xs font-semibold text-green-600 dark:text-green-400">
                                                    <ShieldCheckIcon className="h-3.5 w-3.5" /> Yes
                                                </span>
                                            ) : (
                                                <span className="text-xs text-gray-400">—</span>
                                            )}
                                        </td>
                                        <td className={cl}>
                                            <div className="flex items-center gap-2">
                                                <ClockIcon className="h-3.5 w-3.5 text-gray-300" />
                                                <Typography variant="small" className="text-xs text-gray-500">
                                                    {asset.lastSyncDate ? new Date(asset.lastSyncDate).toLocaleDateString() : 'Never'}
                                                </Typography>
                                            </div>
                                        </td>
                                        <td className={cl}>
                                            <div className="flex items-center gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                                                <Tooltip content="View Details">
                                                    <IconButton variant="text" size="sm" className="dark:text-gray-400" onClick={() => handleViewDetails(asset)}>
                                                        <EyeIcon className="h-4 w-4" />
                                                    </IconButton>
                                                </Tooltip>
                                            </div>
                                        </td>
                                    </tr>
                                );
                            })}
                        </tbody>
                    </table>
                </div>
            </GlassCard>

            {/* Detail Modal */}
            <Dialog open={isDetailOpen} handler={() => setIsDetailOpen(false)} size="xl" className="dark:bg-black dark:border dark:border-white/10">
                <DialogHeader className="p-0">
                    <div className="w-full bg-white dark:bg-gray-900 border-b border-gray-100 dark:border-white/10 px-6 py-4 flex justify-between items-center">
                        <div className="flex items-center gap-4">
                            <div className="p-2 bg-amber-50 dark:bg-amber-900/30 rounded-lg">
                                <ShieldCheckIcon className="h-6 w-6 text-amber-600 dark:text-amber-400" />
                            </div>
                            <div>
                                <Typography variant="h6" className="dark:text-white">{selectedAsset?.hostname}</Typography>
                                <div className="flex items-center gap-2">
                                    <Typography variant="small" className="text-gray-500">{selectedAsset?.manufacturer}</Typography>
                                    <BitlockerBadge status={selectedAsset?.bitlockerStatus} />
                                </div>
                            </div>
                        </div>
                        <IconButton variant="text" onClick={() => setIsDetailOpen(false)}>
                            <XMarkIcon className="h-5 w-5 dark:text-white" />
                        </IconButton>
                    </div>
                </DialogHeader>
                <DialogBody className="p-0 max-h-[80vh] overflow-y-auto bg-gray-50 dark:bg-black">
                    {loadingDetail ? (
                        <div className="flex h-96 items-center justify-center"><Spinner className="h-12 w-12" /></div>
                    ) : (
                        <div className="p-6 space-y-6">
                            {/* BitLocker specific info */}
                            <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                                {[
                                    { label: "Asset Tag", value: selectedAsset?.assetTag },
                                    { label: "Serial Number", value: selectedAsset?.serialNumber },
                                    { label: "BitLocker Status", value: selectedAsset?.bitlockerStatus },
                                    { label: "Key Stored", value: selectedAsset?.hasBitlockerKey ? "Yes" : "No" },
                                    { label: "OS", value: selectedAsset?.osName },
                                    { label: "IP Address", value: selectedAsset?.ipAddress },
                                    { label: "Assigned To", value: selectedAsset?.assignedUserName },
                                    { label: "Department", value: selectedAsset?.department },
                                ].map(({ label, value }) => value ? (
                                    <div key={label} className="bg-white dark:bg-gray-900 rounded-xl p-4 border border-gray-100 dark:border-white/10">
                                        <Typography variant="small" className="text-gray-400 text-xs uppercase font-bold mb-1">{label}</Typography>
                                        <Typography variant="small" className="dark:text-white font-medium">{value}</Typography>
                                    </div>
                                ) : null)}
                            </div>
                            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                                {[
                                    { label: "CPU Usage", value: `${detailAsset?.cpuUsage || 0}%` },
                                    { label: "Memory", value: `${detailAsset?.memoryUsage || 0}%` },
                                    { label: "Disk", value: `${detailAsset?.diskUsage || 0}%` },
                                ].map(({ label, value }) => (
                                    <div key={label} className="bg-white dark:bg-gray-900 border border-gray-100 dark:border-white/10 rounded-xl p-4 text-center">
                                        <Typography variant="small" className="font-bold text-gray-400 uppercase text-xs">{label}</Typography>
                                        <Typography variant="h4" className="dark:text-white mt-2">{value}</Typography>
                                    </div>
                                ))}
                            </div>
                            <div className="flex justify-end">
                                <Button variant="outlined" color="blue" className="flex items-center gap-2" onClick={handleRunDiagnostics} disabled={runningScript}>
                                    {runningScript ? <Spinner className="h-4 w-4" /> : <CommandLineIcon className="h-4 w-4" />}
                                    Run Diagnostics
                                </Button>
                            </div>
                        </div>
                    )}
                </DialogBody>
            </Dialog>
        </div>
    );
}

export default AssetsBitlockerStatus;