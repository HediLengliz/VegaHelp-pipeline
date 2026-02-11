import React, { useState, useEffect, useCallback } from "react";
import {
    Typography,
    Card,
    CardHeader,
    CardBody,
    Chip,
    Avatar,
    Input,
    Button,
    IconButton,
    Tooltip,
    Dialog,
    DialogHeader,
    DialogBody,
    DialogFooter,
    Tabs,
    TabsHeader,
    TabsBody,
    Tab,
    TabPanel,
    Progress,
    Spinner,
} from "@material-tailwind/react";
import {
    ComputerDesktopIcon,
    DevicePhoneMobileIcon,
    ServerIcon,
    PlusIcon,
    ClockIcon,
    MagnifyingGlassIcon,
    PencilIcon,
    TrashIcon,
    EyeIcon,
    ShieldCheckIcon,
    ArchiveBoxIcon,
    DocumentTextIcon,
    CommandLineIcon,
    TicketIcon,
    BellIcon,
    ArrowPathIcon,
    LockClosedIcon,
    XMarkIcon,
    ShieldExclamationIcon,
    CheckIcon,
    CloudArrowDownIcon,
    ChartPieIcon,
} from "@heroicons/react/24/outline";
import { motion, AnimatePresence } from "framer-motion";
import { assetService } from "@/services/assetService";
import { toast } from "react-hot-toast";
import {
    PieChart, Pie, Cell, ResponsiveContainer, BarChart, Bar, XAxis, YAxis,
    CartesianGrid, Tooltip as RechartsTooltip, Legend, AreaChart, Area
} from "recharts";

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

// Animated Counter Component
function AnimatedCounter({ value, duration = 1500 }) {
    const [count, setCount] = useState(0);
    useEffect(() => {
        let startTime;
        let animationFrame;
        const animate = (timestamp) => {
            if (!startTime) startTime = timestamp;
            const progress = Math.min((timestamp - startTime) / duration, 1);
            const easeOutQuart = 1 - Math.pow(1 - progress, 4);
            setCount(Math.floor(easeOutQuart * value));
            if (progress < 1) animationFrame = requestAnimationFrame(animate);
        };
        animationFrame = requestAnimationFrame(animate);
        return () => cancelAnimationFrame(animationFrame);
    }, [value, duration]);
    return <span>{count}</span>;
}

// Glass Card Component
function GlassCard({ children, className = "", glowColor = COLORS.primary }) {
    return (
        <div className={`relative overflow-hidden rounded-2xl backdrop-blur-xl 
            bg-white dark:bg-gray-900/60 
            border border-gray-200 dark:border-white/10 
            shadow-lg dark:shadow-2xl ${className}`}
            style={{ boxShadow: `0 0 40px -10px ${glowColor}15, 0 4px 6px -1px rgba(0, 0, 0, 0.1)` }}>
            <div className="absolute inset-0 opacity-10 dark:opacity-30 pointer-events-none"
                style={{ background: `linear-gradient(135deg, ${glowColor}08 0%, transparent 50%, ${glowColor}04 100%)` }} />
            {children}
        </div>
    );
}

// Custom Tooltip for charts
function CustomTooltip({ active, payload, label }) {
    if (active && payload && payload.length) {
        return (
            <div className="backdrop-blur-xl bg-white dark:bg-gray-900/90 border border-gray-200 dark:border-white/10 rounded-lg p-3 shadow-xl">
                {label && <Typography variant="small" className="text-gray-500 dark:text-gray-400 mb-1">{label}</Typography>}
                {payload.map((entry, index) => (
                    <div key={index} className="flex items-center gap-2">
                        <div className="w-2 h-2 rounded-full" style={{ backgroundColor: entry.color }} />
                        <Typography variant="small" className="text-gray-800 dark:text-white font-medium">
                            {entry.name}: {entry.value}
                        </Typography>
                    </div>
                ))}
            </div>
        );
    }
    return null;
}

export function Assets() {
    const [assets, setAssets] = useState([]);
    const [loading, setLoading] = useState(true);
    const [refreshing, setRefreshing] = useState(false);
    const [syncing, setSyncing] = useState(false);
    const [stats, setStats] = useState(null);
    const [searchTerm, setSearchTerm] = useState("");
    const [isModalOpen, setIsModalOpen] = useState(false);
    const [isDetailModalOpen, setIsDetailModalOpen] = useState(false);
    const [selectedAsset, setSelectedAsset] = useState(null);
    const [detailAsset, setDetailAsset] = useState(null);
    const [loadingDetail, setLoadingDetail] = useState(false);
    const [activeDetailTab, setActiveDetailTab] = useState("summary");
    const [formData, setFormData] = useState({ name: "", type: "", user: "", status: "In Stock", health: "Healthy" });
    const [searchingUser, setSearchingUser] = useState(false);
    const [lookupError, setLookupError] = useState("");
    const [runningScript, setRunningScript] = useState(false);
    const [sortBy, setSortBy] = useState("id");
    const [mounted, setMounted] = useState(false);

    useEffect(() => {
        setMounted(true);
    }, []);

    const fetchAssets = useCallback(async (showRefreshing = false) => {
        if (showRefreshing) setRefreshing(true);
        try {
            setLoading(true);
            const [data, statsData] = await Promise.all([
                assetService.getAllAssets(0, 50),
                assetService.getStats()
            ]);
            setAssets(data.content || []);
            setStats(statsData);
        } catch (error) {
            console.error("Failed to fetch assets:", error);
            toast.error("Failed to load assets data");
        } finally {
            setLoading(false);
            if (showRefreshing) setRefreshing(false);
        }
    }, []);

    useEffect(() => {
        fetchAssets();
    }, [fetchAssets]);

    const handleSync = async () => {
        try {
            setSyncing(true);
            toast.loading("Syncing with SuperOps...");
            const result = await assetService.syncSuperOpsAssets();
            toast.success(result.message || "Sync completed");
            fetchAssets();
        } catch (error) {
            console.error("Sync failed:", error);
            toast.error("SuperOps synchronization failed");
        } finally {
            setSyncing(false);
        }
    };

    const filteredAssets = assets
        .filter(asset =>
            (asset.hostname || "").toLowerCase().includes(searchTerm.toLowerCase()) ||
            (asset.assetTag || "").toLowerCase().includes(searchTerm.toLowerCase()) ||
            (asset.assignedUserName || "").toLowerCase().includes(searchTerm.toLowerCase())
        )
        .sort((a, b) => {
            if (sortBy === "id") return (a.assetTag || "").localeCompare(b.assetTag || "");
            if (sortBy === "name") return (a.hostname || "").localeCompare(b.hostname || "");
            if (sortBy === "status") return (a.statusDisplayName || "").localeCompare(b.statusDisplayName || "");
            return 0;
        });

    const handleViewDetails = async (asset) => {
        setSelectedAsset(asset);
        setIsDetailModalOpen(true);
        setLoadingDetail(true);
        try {
            if (asset.superOpsAssetId) {
                const details = await assetService.getSuperOpsAssetDetail(asset.superOpsAssetId);
                setDetailAsset(details || {});
            } else {
                setDetailAsset({});
                toast.warning("This asset is not linked to SuperOps.");
            }
        } catch (error) {
            console.error("Failed to fetch asset details:", error);
            toast.error("Failed to fetch asset details");
            setDetailAsset({});
        } finally {
            setLoadingDetail(false);
        }
    };

    const handleOpenModal = (asset = null) => {
        setSelectedAsset(asset);
        setFormData(asset || { name: "", type: "", user: "", status: "In Stock", health: "Healthy" });
        setIsModalOpen(true);
    };

    const handleDelete = (id) => {
        setAssets(assets.filter(a => a.id !== id));
        toast.success("Asset deleted");
    };

    const handleSave = () => {
        if (selectedAsset) {
            setAssets(assets.map(a => a.id === selectedAsset.id ? { ...a, ...formData } : a));
            toast.success("Asset updated");
        } else {
            const newId = `AST-${String(assets.length + 1).padStart(3, '0')}`;
            setAssets([...assets, { ...formData, id: newId, date: new Date().toLocaleDateString() }]);
            toast.success("Asset created");
        }
        setIsModalOpen(false);
    };

    const handleLookupUser = async () => {
        if (!formData.user) {
            toast.warn("Please enter a username");
            return;
        }
        try {
            setSearchingUser(true);
            setLookupError("");
            const superOpsAsset = await assetService.lookupAssetByUser(formData.user);
            if (superOpsAsset) {
                toast.success("Asset found in SuperOps!");
                setFormData({
                    ...formData,
                    name: superOpsAsset.hostName || superOpsAsset.name || formData.name,
                    type: superOpsAsset.assetClassName || formData.type,
                    user: superOpsAsset.loggedInUser || formData.user
                });
            } else {
                setLookupError("No asset found for this user");
                toast.error("No asset found");
            }
        } catch (error) {
            console.error("Lookup failed:", error);
            setLookupError("Lookup failed");
            toast.error("Lookup failed");
        } finally {
            setSearchingUser(false);
        }
    };

    const handleRunDiagnostics = async () => {
        if (!selectedAsset?.superOpsAssetId) {
            toast.error("This asset is not linked to SuperOps");
            return;
        }
        try {
            setRunningScript(true);
            toast.loading("Running diagnostics...");
            await assetService.runSuperOpsScript(selectedAsset.superOpsAssetId, "2151310020693352448", {});
            toast.success("Diagnostic job started!");
        } catch (error) {
            console.error("Failed to run script:", error);
            toast.error("Failed to trigger diagnostics");
        } finally {
            setRunningScript(false);
        }
    };

    // Calculate real stats
    const totalAssets = stats?.totalAssets || 0;
    const deployedAssets = stats?.deployedAssets || 0;
    const inStockAssets = stats?.inStockAssets || 0;
    const maintenanceAssets = stats?.maintenanceAssets || 0;
    const warrantyHealth = totalAssets > 0 ? Math.round(((stats?.assetsUnderWarranty || 0) / totalAssets) * 100) : 0;

    // Chart data
    const statusData = [
        { name: "Deployed", value: deployedAssets, color: COLORS.success },
        { name: "In Stock", value: inStockAssets, color: COLORS.info },
        { name: "Maintenance", value: maintenanceAssets, color: COLORS.warning },
    ].filter(item => item.value > 0);

    const typeData = [
        { name: "Laptops", value: assets.filter(a => a.assetTypeDisplayName?.toLowerCase().includes('laptop')).length, color: COLORS.primary },
        { name: "Desktops", value: assets.filter(a => a.assetTypeDisplayName?.toLowerCase().includes('desktop')).length, color: COLORS.purple },
        { name: "Servers", value: assets.filter(a => a.assetTypeDisplayName?.toLowerCase().includes('server')).length, color: COLORS.danger },
        { name: "Mobile", value: assets.filter(a => a.assetTypeDisplayName?.toLowerCase().includes('mobile')).length, color: COLORS.warning },
    ].filter(item => item.value > 0);

    return (
        <div className="flex flex-col gap-8 pb-8 min-h-screen">
            {/* Header Section */}
            <div className={`flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 transition-all duration-700 ${mounted ? "opacity-100 translate-y-0" : "opacity-0 translate-y-4"}`}>
                <div>
                    <Typography variant="h4" className="font-bold text-gray-900 dark:text-white">
                        IT Assets
                    </Typography>
                    <Typography variant="small" className="text-gray-500 dark:text-gray-400 mt-1">
                        Track and manage your organization's hardware inventory
                    </Typography>
                </div>
                <div className="flex gap-2">
                    <Button
                        variant="outlined"
                        size="sm"
                        className="flex items-center gap-2 border-gray-300 dark:border-white/20 text-gray-600 dark:text-gray-300 hover:bg-gray-50 dark:hover:bg-white/5 transition-all rounded-xl"
                        onClick={() => fetchAssets(true)}
                    >
                        <ArrowPathIcon className={`h-4 w-4 ${refreshing ? 'animate-spin' : ''}`} />
                        Refresh
                    </Button>
                    <Button
                        variant="outlined"
                        size="sm"
                        className="flex items-center gap-2 border-blue-500 text-blue-600 hover:bg-blue-50 transition-all rounded-xl"
                        onClick={handleSync}
                        disabled={syncing}
                    >
                        <CloudArrowDownIcon className={`h-4 w-4 ${syncing ? 'animate-spin' : ''}`} />
                        {syncing ? "Syncing..." : "Sync SuperOps"}
                    </Button>
                    <Button
                        variant="filled"
                        size="sm"
                        className="flex items-center gap-2 bg-[#1a6386] hover:bg-[#165370] transition-all rounded-xl"
                        onClick={() => handleOpenModal()}
                    >
                        <PlusIcon className="h-4 w-4" />
                        Add Asset
                    </Button>
                </div>
            </div>

            {/* Statistics Cards Grid */}
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
                {/* Total Assets */}
                <GlassCard glowColor={COLORS.primary} className={`p-6 transition-all duration-700 delay-100 ${mounted ? "opacity-100 translate-y-0" : "opacity-0 translate-y-4"}`}>
                    <div className="flex items-center justify-between">
                        <div>
                            <Typography variant="small" className="font-bold text-gray-500 dark:text-gray-400 uppercase tracking-wider text-xs mb-2">
                                Total Assets
                            </Typography>
                            <Typography variant="h3" className="font-bold text-gray-900 dark:text-white">
                                <AnimatedCounter value={totalAssets} />
                            </Typography>
                            <Typography variant="small" className="text-gray-500 dark:text-gray-500">
                                All hardware items
                            </Typography>
                        </div>
                        <div className="relative w-20 h-20">
                            <ResponsiveContainer width="100%" height="100%">
                                <PieChart>
                                    <Pie data={[{ value: 70, fill: COLORS.primary }, { value: 30, fill: `${COLORS.primary}20` }]}
                                        cx="50%" cy="50%" innerRadius={28} outerRadius={36} startAngle={90} endAngle={-270} dataKey="value" stroke="none">
                                        <Cell fill={COLORS.primary} />
                                        <Cell fill={`${COLORS.primary}20`} />
                                    </Pie>
                                </PieChart>
                            </ResponsiveContainer>
                            <div className="absolute inset-0 flex items-center justify-center">
                                <ArchiveBoxIcon className="w-6 h-6" style={{ color: COLORS.primary }} />
                            </div>
                        </div>
                    </div>
                </GlassCard>

                {/* Deployed */}
                <GlassCard glowColor={COLORS.success} className={`p-6 transition-all duration-700 delay-200 ${mounted ? "opacity-100 translate-y-0" : "opacity-0 translate-y-4"}`}>
                    <div className="flex items-center justify-between">
                        <div>
                            <Typography variant="small" className="font-bold text-gray-500 dark:text-gray-400 uppercase tracking-wider text-xs mb-2">
                                Deployed
                            </Typography>
                            <Typography variant="h3" className="font-bold text-gray-900 dark:text-white">
                                <AnimatedCounter value={deployedAssets} />
                            </Typography>
                            <Typography variant="small" className="text-gray-500 dark:text-gray-500">
                                In active use
                            </Typography>
                        </div>
                        <div className="h-14 w-14 rounded-xl flex items-center justify-center" style={{ backgroundColor: `${COLORS.success}15` }}>
                            <CheckIcon className="h-7 w-7" style={{ color: COLORS.success }} />
                        </div>
                    </div>
                </GlassCard>

                {/* In Stock */}
                <GlassCard glowColor={COLORS.info} className={`p-6 transition-all duration-700 delay-300 ${mounted ? "opacity-100 translate-y-0" : "opacity-0 translate-y-4"}`}>
                    <div className="flex items-center justify-between">
                        <div>
                            <Typography variant="small" className="font-bold text-gray-500 dark:text-gray-400 uppercase tracking-wider text-xs mb-2">
                                In Stock
                            </Typography>
                            <Typography variant="h3" className="font-bold text-gray-900 dark:text-white">
                                <AnimatedCounter value={inStockAssets} />
                            </Typography>
                            <Typography variant="small" className="text-gray-500 dark:text-gray-500">
                                Available for assignment
                            </Typography>
                        </div>
                        <div className="h-14 w-14 rounded-xl flex items-center justify-center" style={{ backgroundColor: `${COLORS.info}15` }}>
                            <ArchiveBoxIcon className="h-7 w-7" style={{ color: COLORS.info }} />
                        </div>
                    </div>
                </GlassCard>

                {/* Warranty Health */}
                <GlassCard glowColor={COLORS.warning} className={`p-6 transition-all duration-700 delay-400 ${mounted ? "opacity-100 translate-y-0" : "opacity-0 translate-y-4"}`}>
                    <div className="flex items-center justify-between">
                        <div>
                            <Typography variant="small" className="font-bold text-gray-500 dark:text-gray-400 uppercase tracking-wider text-xs mb-2">
                                Warranty Health
                            </Typography>
                            <Typography variant="h3" className="font-bold text-gray-900 dark:text-white">
                                <AnimatedCounter value={warrantyHealth} />%
                            </Typography>
                            <Typography variant="small" className="text-gray-500 dark:text-gray-500">
                                Assets under warranty
                            </Typography>
                        </div>
                        <div className="relative w-20 h-20">
                            <ResponsiveContainer width="100%" height="100%">
                                <PieChart>
                                    <Pie data={[{ value: warrantyHealth, fill: COLORS.warning }, { value: 100 - warrantyHealth, fill: `${COLORS.warning}20` }]}
                                        cx="50%" cy="50%" innerRadius={28} outerRadius={36} startAngle={90} endAngle={-270} dataKey="value" stroke="none">
                                        <Cell fill={COLORS.warning} />
                                        <Cell fill={`${COLORS.warning}20`} />
                                    </Pie>
                                </PieChart>
                            </ResponsiveContainer>
                            <div className="absolute inset-0 flex items-center justify-center">
                                <ShieldCheckIcon className="w-6 h-6" style={{ color: COLORS.warning }} />
                            </div>
                        </div>
                    </div>
                </GlassCard>
            </div>

            {/* Charts Section */}
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                {/* Asset Status Distribution */}
                <GlassCard glowColor={COLORS.primary} className={`p-6 transition-all duration-700 delay-500 ${mounted ? "opacity-100 translate-y-0" : "opacity-0 translate-y-4"}`}>
                    <div className="flex items-center gap-2 mb-6">
                        <div className="w-1 h-5 rounded-full" style={{ backgroundColor: COLORS.primary }} />
                        <Typography variant="h6" className="font-bold text-gray-900 dark:text-white">
                            Asset Status Distribution
                        </Typography>
                    </div>
                    <div className="h-[250px]">
                        <ResponsiveContainer width="100%" height="100%">
                            <PieChart>
                                <Pie data={statusData} cx="50%" cy="50%" innerRadius={60} outerRadius={90} paddingAngle={3} dataKey="value">
                                    {statusData.map((entry, index) => (
                                        <Cell key={`cell-${index}`} fill={entry.color} stroke="rgba(255,255,255,0.1)" strokeWidth={2} />
                                    ))}
                                </Pie>
                                <RechartsTooltip content={<CustomTooltip />} />
                                <Legend verticalAlign="bottom" height={36} iconType="circle"
                                    formatter={(value) => <span className="text-gray-600 dark:text-gray-400 text-xs">{value}</span>} />
                            </PieChart>
                        </ResponsiveContainer>
                    </div>
                </GlassCard>

                {/* Assets by Type */}
                <GlassCard glowColor={COLORS.purple} className={`p-6 transition-all duration-700 delay-600 ${mounted ? "opacity-100 translate-y-0" : "opacity-0 translate-y-4"}`}>
                    <div className="flex items-center gap-2 mb-6">
                        <div className="w-1 h-5 rounded-full" style={{ backgroundColor: COLORS.purple }} />
                        <Typography variant="h6" className="font-bold text-gray-900 dark:text-white">
                            Assets by Type
                        </Typography>
                    </div>
                    <div className="h-[250px]">
                        <ResponsiveContainer width="100%" height="100%">
                            <BarChart data={typeData}>
                                <CartesianGrid strokeDasharray="3 3" stroke="rgba(148, 163, 184, 0.2)" />
                                <XAxis dataKey="name" stroke="rgba(100, 116, 139, 0.6)" fontSize={12} tickLine={false} />
                                <YAxis stroke="rgba(100, 116, 139, 0.6)" fontSize={12} tickLine={false} axisLine={false} />
                                <RechartsTooltip content={<CustomTooltip />} />
                                <Bar dataKey="value" name="Count" radius={[4, 4, 0, 0]}>
                                    {typeData.map((entry, index) => (
                                        <Cell key={`cell-${index}`} fill={entry.color} />
                                    ))}
                                </Bar>
                            </BarChart>
                        </ResponsiveContainer>
                    </div>
                </GlassCard>
            </div>

            {/* Inventory Table */}
            <GlassCard glowColor={COLORS.primary} className={`transition-all duration-700 delay-700 ${mounted ? "opacity-100 translate-y-0" : "opacity-0 translate-y-4"}`}>
                <div className="p-6 border-b border-gray-200 dark:border-white/10 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
                    <div className="flex items-center gap-3">
                        <div className="p-2 rounded-lg" style={{ backgroundColor: `${COLORS.primary}15` }}>
                            <ComputerDesktopIcon className="h-6 w-6" style={{ color: COLORS.primary }} />
                        </div>
                        <div>
                            <Typography variant="h6" className="font-bold text-gray-900 dark:text-white">
                                Hardware Inventory
                            </Typography>
                            <Typography variant="small" className="text-gray-500 dark:text-gray-400">
                                {filteredAssets.length} total records
                            </Typography>
                        </div>
                    </div>
                    <div className="flex items-center gap-3 w-full sm:w-auto">
                        <select
                            className="text-xs font-bold border border-gray-200 dark:border-gray-700 rounded-lg p-2 bg-white dark:bg-gray-800 dark:text-white outline-none focus:border-blue-500 transition-all"
                            value={sortBy}
                            onChange={(e) => setSortBy(e.target.value)}
                        >
                            <option value="id">Sort by ID</option>
                            <option value="name">Sort by Name</option>
                            <option value="status">Sort by Status</option>
                        </select>
                        <div className="w-full sm:w-72">
                            <Input
                                label="Search assets..."
                                icon={<MagnifyingGlassIcon className="h-5 w-5" />}
                                value={searchTerm}
                                onChange={(e) => setSearchTerm(e.target.value)}
                                className="dark:text-white"
                            />
                        </div>
                    </div>
                </div>
                <div className="overflow-x-auto">
                    <table className="w-full min-w-[800px]">
                        <thead>
                            <tr className="bg-gray-50/50 dark:bg-gray-800/50">
                                {["Asset ID", "Model/Name", "Assigned To", "Status", "Health", "Last Sync", "Actions"].map((el) => (
                                    <th key={el} className="border-b border-gray-200 dark:border-white/10 py-3 px-6 text-left">
                                        <Typography variant="small" className="text-[10px] font-bold uppercase text-gray-400 dark:text-gray-500">
                                            {el}
                                        </Typography>
                                    </th>
                                ))}
                            </tr>
                        </thead>
                        <tbody>
                            {loading ? (
                                <tr>
                                    <td colSpan="7" className="py-10 text-center">
                                        <div className="flex flex-col items-center gap-2">
                                            <div className="h-8 w-8 border-4 border-blue-500/30 border-t-blue-500 rounded-full animate-spin" />
                                            <Typography variant="small" className="font-medium text-gray-400">Loading assets...</Typography>
                                        </div>
                                    </td>
                                </tr>
                            ) : filteredAssets.length === 0 ? (
                                <tr>
                                    <td colSpan="7" className="py-10 text-center">
                                        <Typography variant="small" className="font-medium text-gray-400">No assets found</Typography>
                                    </td>
                                </tr>
                            ) : (
                                filteredAssets.map((asset, key) => {
                                    const { id, assetTag, hostname, manufacturer, model, assetTypeDisplayName, assignedUserName, statusDisplayName, battery, lastSyncDate } = asset;
                                    const className = `py-4 px-6 ${key === filteredAssets.length - 1 ? "" : "border-b border-gray-200 dark:border-white/10"}`;
                                    return (
                                        <tr key={id} className="hover:bg-gray-50/50 dark:hover:bg-gray-800/20 transition-colors group">
                                            <td className={className}>
                                                <Typography variant="small" className="font-bold text-blue-600 dark:text-blue-400">{assetTag}</Typography>
                                            </td>
                                            <td className={className}>
                                                <div className="flex flex-col">
                                                    <Typography variant="small" className="font-bold dark:text-white">{hostname || 'N/A'}</Typography>
                                                    <Typography className="text-[10px] text-gray-400">{manufacturer || ''} {model || ''}</Typography>
                                                </div>
                                            </td>
                                            <td className={className}>
                                                <div className="flex items-center gap-2">
                                                    <Avatar src={`https://ui-avatars.com/api/?name=${assignedUserName || 'Unassigned'}&background=random`} size="xs" variant="circular" />
                                                    <Typography variant="small" className="font-medium dark:text-gray-300">{assignedUserName || 'Unassigned'}</Typography>
                                                </div>
                                            </td>
                                            <td className={className}>
                                                <Chip variant="ghost" size="sm" color={statusDisplayName === "Deployed" ? "blue" : statusDisplayName === "In Stock" ? "green" : "orange"} value={statusDisplayName || 'Unknown'} className="w-fit font-medium" />
                                            </td>
                                            <td className={className}>
                                                <div className="flex items-center gap-1.5">
                                                    <div className={`h-2 w-2 rounded-full ${battery?.healthPercentage >= 80 ? 'bg-green-500' : 'bg-orange-500'}`} />
                                                    <Typography variant="small" className="text-xs dark:text-gray-400">{battery ? `${battery.healthPercentage}%` : 'N/A'}</Typography>
                                                </div>
                                            </td>
                                            <td className={className}>
                                                <div className="flex items-center gap-2">
                                                    <ClockIcon className="h-3.5 w-3.5 text-gray-300" />
                                                    <Typography variant="small" className="text-xs text-gray-500">{lastSyncDate ? new Date(lastSyncDate).toLocaleDateString() : 'Never'}</Typography>
                                                </div>
                                            </td>
                                            <td className={className}>
                                                <div className="flex items-center gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                                                    <Tooltip content="View Details">
                                                        <IconButton variant="text" size="sm" className="dark:text-gray-400" onClick={() => handleViewDetails(asset)}>
                                                            <EyeIcon className="h-4 w-4" />
                                                        </IconButton>
                                                    </Tooltip>
                                                    <IconButton variant="text" size="sm" className="dark:text-gray-400" onClick={() => handleOpenModal(asset)}>
                                                        <PencilIcon className="h-4 w-4" />
                                                    </IconButton>
                                                    <IconButton variant="text" size="sm" color="red" onClick={() => handleDelete(id)}>
                                                        <TrashIcon className="h-4 w-4" />
                                                    </IconButton>
                                                </div>
                                            </td>
                                        </tr>
                                    );
                                })
                            )}
                        </tbody>
                    </table>
                </div>
            </GlassCard>

            {/* Asset Detail Modal */}
            <Dialog open={isDetailModalOpen} handler={() => setIsDetailModalOpen(false)} size="xl" className="dark:bg-black dark:border dark:border-white/10">
                <DialogHeader className="p-0">
                    <div className="w-full bg-white dark:bg-gray-900 border-b border-gray-100 dark:border-white/10 px-6 py-4 flex justify-between items-center">
                        <div className="flex items-center gap-4">
                            <div className="p-2 bg-blue-50 dark:bg-blue-900/40 rounded-lg">
                                <ComputerDesktopIcon className="h-6 w-6 text-blue-600 dark:text-blue-400" />
                            </div>
                            <div>
                                <Typography variant="h6" className="dark:text-white">{selectedAsset?.hostname}</Typography>
                                <Typography variant="small" className="text-gray-500">{selectedAsset?.manufacturer} &bull; {selectedAsset?.assignedUserName || "Unassigned"}</Typography>
                            </div>
                        </div>
                        <IconButton variant="text" onClick={() => setIsDetailModalOpen(false)}>
                            <XMarkIcon className="h-5 w-5 dark:text-white" />
                        </IconButton>
                    </div>
                </DialogHeader>
                <DialogBody className="p-0 max-h-[80vh] overflow-y-auto bg-gray-50 dark:bg-black">
                    {loadingDetail ? (
                        <div className="flex h-96 items-center justify-center">
                            <Spinner className="h-12 w-12" />
                        </div>
                    ) : (
                        <div className="p-6 space-y-6">
                            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                                <Card className="shadow-none border border-gray-200 dark:border-white/10 dark:bg-gray-900">
                                    <CardBody className="p-4 text-center">
                                        <Typography variant="small" className="font-bold text-gray-400 uppercase">CPU Usage</Typography>
                                        <Typography variant="h4" className="dark:text-white mt-2">{detailAsset?.cpuUsage || 0}%</Typography>
                                    </CardBody>
                                </Card>
                                <Card className="shadow-none border border-gray-200 dark:border-white/10 dark:bg-gray-900">
                                    <CardBody className="p-4 text-center">
                                        <Typography variant="small" className="font-bold text-gray-400 uppercase">Memory</Typography>
                                        <Typography variant="h4" className="dark:text-white mt-2">{detailAsset?.memoryUsage || 0}%</Typography>
                                    </CardBody>
                                </Card>
                                <Card className="shadow-none border border-gray-200 dark:border-white/10 dark:bg-gray-900">
                                    <CardBody className="p-4 text-center">
                                        <Typography variant="small" className="font-bold text-gray-400 uppercase">Disk</Typography>
                                        <Typography variant="h4" className="dark:text-white mt-2">{detailAsset?.diskUsage || 0}%</Typography>
                                    </CardBody>
                                </Card>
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

            {/* Add/Edit Asset Modal */}
            <Dialog open={isModalOpen} handler={() => setIsModalOpen(false)} className="dark:bg-gray-900">
                <DialogHeader className="dark:text-white">{selectedAsset ? "Edit Asset" : "Add New Asset"}</DialogHeader>
                <DialogBody className="flex flex-col gap-4">
                    <Input label="Name" value={formData.name} onChange={(e) => setFormData({ ...formData, name: e.target.value })} className="dark:text-white" />
                    <Input label="Type" value={formData.type} onChange={(e) => setFormData({ ...formData, type: e.target.value })} className="dark:text-white" />
                    <div className="flex gap-2">
                        <Input label="User" value={formData.user} onChange={(e) => setFormData({ ...formData, user: e.target.value })} className="dark:text-white flex-1" />
                        <Button size="sm" onClick={handleLookupUser} disabled={searchingUser} className="bg-blue-500">
                            {searchingUser ? <Spinner className="h-4 w-4" /> : <MagnifyingGlassIcon className="h-4 w-4" />}
                        </Button>
                    </div>
                </DialogBody>
                <DialogFooter>
                    <Button variant="text" color="red" onClick={() => setIsModalOpen(false)} className="mr-1">Cancel</Button>
                    <Button variant="gradient" className="bg-[#1a6386]" onClick={handleSave}>Save</Button>
                </DialogFooter>
            </Dialog>
        </div>
    );
}

export default Assets;
