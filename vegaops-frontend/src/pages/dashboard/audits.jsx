import React, { useState, useEffect, useCallback, useMemo } from "react";
import {
    Typography,
    Button,
    Chip,
    Spinner,
    IconButton,
    Tooltip,
} from "@material-tailwind/react";
import {
    AreaChart, Area, BarChart, Bar, PieChart, Pie, Cell,
    LineChart, Line, RadialBarChart, RadialBar, ComposedChart,
    XAxis, YAxis, CartesianGrid, Tooltip as RTooltip, ResponsiveContainer, Legend,
} from "recharts";
import {
    MagnifyingGlassIcon,
    ArrowPathIcon,
    ClipboardDocumentCheckIcon,
    ClockIcon,
    DocumentTextIcon,
    EyeIcon,
    TrashIcon,
    DocumentIcon,
    ArrowDownTrayIcon,
    ShieldCheckIcon,
    ExclamationTriangleIcon,
    CheckCircleIcon,
    UserIcon,
    ServerIcon,
    ChartBarIcon,
    LockClosedIcon,
} from "@heroicons/react/24/outline";
import { auditService } from "@/services/auditService";
import { useCompany } from "@/contexts/CompanyContext";
import { companyService } from "@/services/companyService";
import jsPDF from "jspdf";
import autoTable from "jspdf-autotable";
import { toast } from "react-toastify";
// Brand Colors - Same as Home Dashboard
const COLORS = {
    primary: "#0ea5e9",
    success: "#10b981",
    warning: "#f59e0b",
    danger: "#ef4444",
    info: "#3b82f6",
    purple: "#8b5cf6",
};

// Animated Counter Component
function AnimatedCounter({ value, duration = 800, suffix = "" }) {
  const [count, setCount] = useState(0);

  useEffect(() => {
    const prefersReducedMotion =
      typeof window !== "undefined" &&
      window.matchMedia &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    if (prefersReducedMotion) {
      setCount(value);
      return;
    }

    let startTime;
    let animationFrame;

    const animate = (timestamp) => {
      if (!startTime) startTime = timestamp;
      const progress = Math.min((timestamp - startTime) / duration, 1);
      const easeOutQuart = 1 - Math.pow(1 - progress, 4);
      setCount(Math.floor(easeOutQuart * value));

      if (progress < 1) {
        animationFrame = requestAnimationFrame(animate);
      }
    };

    animationFrame = requestAnimationFrame(animate);
    return () => cancelAnimationFrame(animationFrame);
  }, [value, duration]);

  return <span>{count}{suffix}</span>;
}

// Card Component - matches home dashboard style
function GlassCard({ children, className = "" }) {
    return (
        <div className={`bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-800 rounded-2xl shadow-sm overflow-hidden ${className}`}>
            {children}
        </div>
    );
}

// Modern Action Badge Component
const ActionBadge = ({ action }) => {
    const getActionConfig = (action) => {
        const configs = {
            CREATED: {
                color: COLORS.success,
                bg: "bg-emerald-50 dark:bg-transparent",
                border: "border-emerald-300 dark:border-emerald-500/30",
                text: "text-emerald-700 dark:text-emerald-400",
                icon: CheckCircleIcon,
            },
            UPDATED: {
                color: COLORS.info,
                bg: "bg-blue-50 dark:bg-transparent",
                border: "border-blue-300 dark:border-blue-500/30",
                text: "text-blue-700 dark:text-blue-400",
                icon: DocumentTextIcon,
            },
            DELETED: {
                color: COLORS.danger,
                bg: "bg-red-50 dark:bg-transparent",
                border: "border-red-300 dark:border-red-500/30",
                text: "text-red-700 dark:text-red-400",
                icon: TrashIcon,
            },
            ASSIGNED: {
                color: COLORS.purple,
                bg: "bg-purple-50 dark:bg-transparent",
                border: "border-purple-300 dark:border-purple-500/30",
                text: "text-purple-700 dark:text-purple-400",
                icon: UserIcon,
            },
            ESCALATED: {
                color: COLORS.warning,
                bg: "bg-amber-50 dark:bg-transparent",
                border: "border-amber-300 dark:border-amber-500/30",
                text: "text-amber-700 dark:text-amber-400",
                icon: ExclamationTriangleIcon,
            },
            RESOLVED: {
                color: COLORS.primary,
                bg: "bg-teal-50 dark:bg-transparent",
                border: "border-teal-300 dark:border-teal-500/30",
                text: "text-teal-700 dark:text-teal-400",
                icon: CheckCircleIcon,
            },
            CLOSED: {
                color: "#64748b",
                bg: "bg-slate-100 dark:bg-transparent",
                border: "border-slate-300 dark:border-slate-500/30",
                text: "text-slate-600 dark:text-slate-400",
                icon: LockClosedIcon,
            },
            COMMENTED: {
                color: COLORS.purple,
                bg: "bg-indigo-50 dark:bg-transparent",
                border: "border-indigo-300 dark:border-indigo-500/30",
                text: "text-indigo-700 dark:text-indigo-400",
                icon: DocumentTextIcon,
            },
            STATUS_CHANGED: {
                color: COLORS.warning,
                bg: "bg-amber-50 dark:bg-transparent",
                border: "border-amber-300 dark:border-amber-500/30",
                text: "text-amber-700 dark:text-amber-400",
                icon: ChartBarIcon,
            },
            USER_LOGIN: {
                color: COLORS.success,
                bg: "bg-green-50 dark:bg-transparent",
                border: "border-green-300 dark:border-green-500/30",
                text: "text-green-700 dark:text-green-400",
                icon: ShieldCheckIcon,
            },
        };
        return configs[action] || {
            color: COLORS.primary,
            bg: "bg-gray-100 dark:bg-transparent",
            border: "border-gray-300 dark:border-gray-500/30",
            text: "text-gray-700 dark:text-gray-400",
            icon: DocumentTextIcon,
        };
    };

    const config = getActionConfig(action);
    const Icon = config.icon;

    return (
        <div className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full border ${config.bg} ${config.border} ${config.text} backdrop-blur-sm transition-all hover:shadow-lg`}>
            <Icon className="h-3.5 w-3.5" />
            <span className="text-xs font-semibold tracking-wide uppercase">{action?.replace(/_/g, ' ')}</span>
        </div>
    );
};

// Stat Card Component - matches home dashboard style
function StatCard({ title, value, icon: Icon, color = COLORS.primary, subtitle }) {
    return (
        <div className="relative overflow-hidden rounded-2xl bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-800 shadow-sm p-6 transition-all duration-200">
            <div className="flex items-start justify-between">
                <div>
                    <p className="text-xs font-semibold uppercase tracking-wider text-gray-400 dark:text-gray-500">{title}</p>
                    <p className="text-3xl font-bold text-gray-900 dark:text-white mt-2">
                        <AnimatedCounter value={value} />
                    </p>
                    {subtitle && <p className="text-xs mt-1 text-gray-500 dark:text-gray-500">{subtitle}</p>}
                </div>
                <div className="w-12 h-12 rounded-xl flex items-center justify-center shrink-0" style={{ background: `${color}18` }}>
                    <Icon className="w-6 h-6" style={{ color }} />
                </div>
            </div>
            <div className="absolute bottom-0 left-0 h-0.5 w-full" style={{ background: `linear-gradient(90deg, ${color}, transparent)` }} />
        </div>
    );
}

// ─── Premium Chart Tooltip ───────────────────────────────────────────────────
function ChartTip({ active, payload, label }) {
    if (!active || !payload?.length) return null;
    return (
        <div className="bg-white/95 dark:bg-gray-800/95 backdrop-blur-xl border border-gray-200/50 dark:border-gray-700/50 rounded-2xl shadow-2xl p-4 text-sm min-w-[140px]">
            {label && <p className="font-semibold text-gray-800 dark:text-gray-200 mb-2.5 text-xs tracking-wide uppercase">{label}</p>}
            {payload.map((e, i) => (
                <div key={i} className="flex items-center justify-between gap-4 py-0.5">
                    <div className="flex items-center gap-2">
                        <div className="w-2.5 h-2.5 rounded-full shrink-0 ring-2 ring-white/50 dark:ring-gray-700/50" style={{ background: e.color }} />
                        <span className="text-gray-500 dark:text-gray-400 text-xs">{e.name}</span>
                    </div>
                    <span className="font-bold text-gray-900 dark:text-white text-sm tabular-nums">{typeof e.value === "number" ? e.value.toLocaleString() : e.value}</span>
                </div>
            ))}
        </div>
    );
}

const ACTION_COLORS = {
    CREATED: "#10b981", UPDATED: "#3b82f6", DELETED: "#ef4444",
    ASSIGNED: "#8b5cf6", ESCALATED: "#f59e0b", RESOLVED: "#0ea5e9",
    CLOSED: "#64748b", COMMENTED: "#6366f1", STATUS_CHANGED: "#f97316",
    USER_LOGIN: "#22c55e",
};

const ENTITY_COLORS = ["#0ea5e9","#10b981","#f59e0b","#8b5cf6","#ef4444","#06b6d4","#f97316","#ec4899"];

export function Audits() {
    const { selectedCompany } = useCompany();
    const [searchQuery, setSearchQuery] = useState("");
    const [auditLogs, setAuditLogs] = useState([]);
    const [loading, setLoading] = useState(true);
    const [mounted, setMounted] = useState(false);
    const [pagination, setPagination] = useState({
        page: 0,
        size: 20,
        totalPages: 0,
        totalElements: 0,
    });

    const [sortBy, setSortBy] = useState("timestamp");
    const [viewLog, setViewLog] = useState(null);
    const [viewModalOpen, setViewModalOpen] = useState(false);

    // Multi-select state
    const [selectedIds, setSelectedIds] = useState(new Set());
    const [bulkDeleting, setBulkDeleting] = useState(false);

    // Ticket timeline states
    const [ticketTimelineOpen, setTicketTimelineOpen] = useState(false);
    const [ticketTimelineData, setTicketTimelineData] = useState([]);
    const [ticketTimelineNumber, setTicketTimelineNumber] = useState("");
    const [loadingTimeline, setLoadingTimeline] = useState(false);

    // Stats from backend
    const [stats, setStats] = useState(null);
    const [companyUserEmails, setCompanyUserEmails] = useState(new Set());

    useEffect(() => {
        setMounted(true);
        // Fetch audit stats
        auditService.getAuditStats().then(setStats).catch(() => {});
    }, []);

    // Load company users when company selected (for filtering)
    useEffect(() => {
        if (!selectedCompany?.id) { setCompanyUserEmails(new Set()); return; }
        companyService.getCompanyUsers(selectedCompany.id).then(users => {
            const emails = new Set();
            (users || []).forEach(u => {
                if (u.email) emails.add(u.email.toLowerCase());
                if (u.username) emails.add(u.username.toLowerCase());
                if (u.userPrincipalName) emails.add(u.userPrincipalName.toLowerCase());
            });
            setCompanyUserEmails(emails);
        }).catch(() => setCompanyUserEmails(new Set()));
    }, [selectedCompany]);

    // ── Chart data from stats ────────────────────────────────────────────────
    const actionChartData = useMemo(() => {
        if (!stats?.auditsByAction) return [];
        return Object.entries(stats.auditsByAction)
            .map(([name, value]) => ({ name: name.replace(/_/g, " "), value, fill: ACTION_COLORS[name] || COLORS.primary }))
            .sort((a, b) => b.value - a.value);
    }, [stats]);

    const entityChartData = useMemo(() => {
        if (!stats?.auditsByEntityType) return [];
        return Object.entries(stats.auditsByEntityType)
            .map(([name, value], i) => ({ name, value, fill: ENTITY_COLORS[i % ENTITY_COLORS.length] }))
            .sort((a, b) => b.value - a.value);
    }, [stats]);

    const dailyChartData = useMemo(() => {
        if (!stats?.auditsByDay) return [];
        return Object.entries(stats.auditsByDay)
            .sort(([a], [b]) => a.localeCompare(b))
            .slice(-14) // last 14 days
            .map(([date, count]) => ({
                date: new Date(date).toLocaleDateString("en-US", { month: "short", day: "numeric" }),
                count,
            }));
    }, [stats]);

    const hourlyChartData = useMemo(() => {
        if (!stats?.auditsByHour) return [];
        return Object.entries(stats.auditsByHour)
            .sort(([a], [b]) => Number(a) - Number(b))
            .map(([hour, count]) => ({
                hour: `${hour.padStart(2, "0")}:00`,
                count,
            }));
    }, [stats]);

    const handleViewLog = (log) => {
        setViewLog(log);
        setViewModalOpen(true);
    };

    const handleViewTicketTimeline = async (ticketNumber, ticketId) => {
        setTicketTimelineNumber(ticketNumber);
        setTicketTimelineOpen(true);
        setLoadingTimeline(true);
        try {
            const data = await auditService.getTicketAudits(ticketId || ticketNumber);
            setTicketTimelineData(data?.content || data || []);
        } catch (error) {
            console.error("Failed to fetch ticket timeline:", error);
            const filtered = auditLogs.filter(l => l.ticketNumber === ticketNumber);
            setTicketTimelineData(filtered);
        } finally {
            setLoadingTimeline(false);
        }
    };

    // Selection helpers
    const toggleSelect = (id) => {
        setSelectedIds(prev => {
            const next = new Set(prev);
            next.has(id) ? next.delete(id) : next.add(id);
            return next;
        });
    };

    const toggleSelectAll = () => {
        if (selectedIds.size === displayedLogs.length && displayedLogs.length > 0) {
            setSelectedIds(new Set());
        } else {
            setSelectedIds(new Set(displayedLogs.map(l => l.id)));
        }
    };

    const clearSelection = () => setSelectedIds(new Set());

    // Bulk delete selected audits
    const handleBulkDelete = async () => {
        if (selectedIds.size === 0) return;
        if (!window.confirm(`Delete ${selectedIds.size} selected audit log(s)? This cannot be undone.`)) return;
        setBulkDeleting(true);
        try {
            await auditService.deleteAudits(Array.from(selectedIds));
            toast.success(`${selectedIds.size} audit log(s) deleted`);
            clearSelection();
            fetchAudits();
        } catch (error) {
            console.error("Bulk delete failed:", error);
            toast.error("Failed to delete selected audit logs");
        } finally {
            setBulkDeleting(false);
        }
    };

    // Export a single audit as PDF
    const exportAuditPdf = (log) => {
        const doc = new jsPDF();
        doc.setFontSize(16);
        doc.text("VegaOps — Audit Log", 14, 18);
        doc.setFontSize(10);
        doc.setTextColor(100);
        doc.text(`Generated: ${new Date().toLocaleString()}`, 14, 26);
        doc.setTextColor(0);
        autoTable(doc, {
            startY: 32,
            head: [["Field", "Value"]],
            body: [
                ["ID",          log.id || "—"],
                ["Action",      log.action || "—"],
                ["User",        log.userName || "—"],
                ["Timestamp",   formatDate(log.timestamp || log.createdAt)],
                ["Entity Type", log.entityType || "—"],
                ["Entity ID",   log.entityId || "—"],
                ["Service",     log.serviceName || "—"],
                ["IP Address",  log.ipAddress || "—"],
                ["Ticket #",    log.ticketNumber || "—"],
                ["Details",     log.details || log.description || "—"],
                ["Old Value",   log.oldValue || "—"],
                ["New Value",   log.newValue || "—"],
            ],
            styles: { fontSize: 9 },
            headStyles: { fillColor: [32, 123, 167] },
            columnStyles: { 0: { fontStyle: "bold", cellWidth: 40 } },
        });
        doc.save(`audit-${log.id || "log"}.pdf`);
    };

    // Export all currently visible audits as PDF
    const exportAllPdf = () => {
        const logsToExport = selectedIds.size > 0
            ? displayedLogs.filter(l => selectedIds.has(l.id))
            : displayedLogs;
        if (logsToExport.length === 0) { toast.error("No logs to export"); return; }
        const doc = new jsPDF({ orientation: "landscape" });
        doc.setFontSize(16);
        doc.text("VegaOps — Audit Logs", 14, 18);
        doc.setFontSize(10);
        doc.setTextColor(100);
        doc.text(`Generated: ${new Date().toLocaleString()} · ${logsToExport.length} record(s)`, 14, 26);
        doc.setTextColor(0);
        autoTable(doc, {
            startY: 32,
            head: [["Timestamp", "User", "Action", "Entity", "Service", "Details"]],
            body: logsToExport.map(l => [
                formatDate(l.timestamp || l.createdAt),
                l.userName || "—",
                l.action || "—",
                l.entityType ? `${l.entityType} / ${l.entityId || ""}` : "—",
                l.serviceName || "—",
                (l.details || l.description || "—").substring(0, 80),
            ]),
            styles: { fontSize: 8 },
            headStyles: { fillColor: [32, 123, 167] },
        });
        const label = selectedIds.size > 0 ? `selected-${selectedIds.size}` : "all";
        doc.save(`audit-export-${label}.pdf`);
    };

    const fetchAudits = useCallback(async () => {
        setLoading(true);
        try {
            const response = await auditService.getAllAudits(
                pagination.page,
                pagination.size,
                sortBy,
                'DESC'
            );

            const logs = response.content || [];

            // Filter by search query if provided
            let filteredLogs = logs;
            if (searchQuery.trim()) {
                const query = searchQuery.toLowerCase();
                filteredLogs = logs.filter(log =>
                    log.userName?.toLowerCase().includes(query) ||
                    log.action?.toLowerCase().includes(query) ||
                    log.details?.toLowerCase().includes(query) ||
                    log.ticketNumber?.toLowerCase().includes(query)
                );
            }

            setAuditLogs(filteredLogs);
            setSelectedIds(new Set());

            setPagination(prev => ({
                ...prev,
                totalPages: response.totalPages || 0,
                totalElements: response.totalElements || 0,
            }));
        } catch (error) {
            console.error("Failed to fetch audits:", error);
            setAuditLogs([]);
        } finally {
            setLoading(false);
        }
    }, [pagination.page, pagination.size, sortBy, searchQuery]);

    useEffect(() => {
        const delayDebounceFn = setTimeout(() => {
            fetchAudits();
        }, 300);

        return () => clearTimeout(delayDebounceFn);
    }, [fetchAudits]);

    const formatDate = (dateString) => {
        if (!dateString) return "-";
        return new Date(dateString).toLocaleDateString('en-US', {
            month: 'short',
            day: 'numeric',
            year: 'numeric',
            hour: '2-digit',
            minute: '2-digit',
            second: '2-digit'
        });
    };

    // ── Company-filtered logs ─────────────────────────────────────────────
    const displayedLogs = useMemo(() => {
        if (!selectedCompany || companyUserEmails.size === 0) return auditLogs;
        return auditLogs.filter(log => {
            const email = (log.userEmail || log.userName || "").toLowerCase();
            return companyUserEmails.has(email);
        });
    }, [auditLogs, selectedCompany, companyUserEmails]);

    // Calculate stats for stat cards
    const totalAudits = pagination.totalElements || displayedLogs.length;
    const loginCount = displayedLogs.filter(l => l.action?.includes('LOGIN')).length;
    const createdCount = displayedLogs.filter(l => l.action === 'CREATED').length;
    const updatedCount = displayedLogs.filter(l => l.action === 'UPDATED').length;

    // Dialog Component for Viewing Log
    const ViewLogDialog = () => (
        <div className={`fixed inset-0 z-[9999] grid h-screen w-screen place-items-center bg-black/60 backdrop-blur-sm transition-opacity duration-300 ${viewModalOpen ? 'opacity-100 pointer-events-auto' : 'opacity-0 pointer-events-none'}`}
            onClick={() => setViewModalOpen(false)}>
            <div className="relative m-4 w-2/3 min-w-[50%] max-w-[60%] rounded-2xl bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-700 shadow-2xl"
                onClick={(e) => e.stopPropagation()}>
                <div className="flex items-center justify-between p-6 border-b border-gray-200 dark:border-gray-700">
                    <div className="flex items-center gap-3">
                        <div className="p-2 bg-blue-50 dark:bg-blue-500/10 rounded-xl">
                            <DocumentTextIcon className="h-6 w-6 text-blue-600 dark:text-blue-400" />
                        </div>
                        <Typography variant="h5" className="font-bold text-gray-900 dark:text-white">
                            Audit Log Details
                        </Typography>
                    </div>
                    <IconButton
                        variant="text"
                        onClick={() => setViewModalOpen(false)}
                        className="dark:text-white"
                    >
                        <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor" className="h-5 w-5">
                            <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
                        </svg>
                    </IconButton>
                </div>
                <div className="p-6 max-h-[70vh] overflow-y-auto">
                    {viewLog && (
                        <div className="flex flex-col gap-4">
                            <div className="grid grid-cols-2 gap-4">
e                                <div className="p-4 bg-gray-50 dark:bg-gray-800 rounded-xl">
                                    <Typography variant="small" className="font-bold text-gray-500 dark:text-gray-400 mb-1">Action</Typography>
                                    <ActionBadge action={viewLog.action} />
                                </div>
                                <div className="p-4 bg-gray-50 dark:bg-gray-800 rounded-xl">
                                    <Typography variant="small" className="font-bold text-gray-500 dark:text-gray-400 mb-1">Timestamp</Typography>
                                    <Typography className="dark:text-white text-sm">{formatDate(viewLog.timestamp || viewLog.createdAt)}</Typography>
                                </div>
                                <div className="p-4 bg-gray-50 dark:bg-gray-800 rounded-xl">
                                    <Typography variant="small" className="font-bold text-gray-500 dark:text-gray-400 mb-1">User</Typography>
                                    <div className="flex items-center gap-2">
                                        <div className="h-8 w-8 rounded-full bg-gradient-to-br from-blue-500 to-blue-600 flex items-center justify-center text-white text-xs font-bold">
                                            {viewLog.userName?.charAt(0).toUpperCase() || 'U'}
                                        </div>
                                        <Typography className="dark:text-white text-sm font-medium">{viewLog.userName}</Typography>
                                    </div>
                                </div>
                                <div className="p-4 bg-gray-50 dark:bg-gray-800 rounded-xl">
                                    <Typography variant="small" className="font-bold text-gray-500 dark:text-gray-400 mb-1">Entity</Typography>
                                    <Typography className="dark:text-white text-sm">{viewLog.entityType || 'N/A'} - {viewLog.entityId || 'N/A'}</Typography>
                                </div>
                                <div className="p-4 bg-gray-50 dark:bg-gray-800 rounded-xl">
                                    <Typography variant="small" className="font-bold text-gray-500 dark:text-gray-400 mb-1">Service</Typography>
                                    <Typography className="dark:text-white text-sm">{viewLog.serviceName || 'N/A'}</Typography>
                                </div>
                                <div className="p-4 bg-gray-50 dark:bg-gray-800 rounded-xl">
                                    <Typography variant="small" className="font-bold text-gray-500 dark:text-gray-400 mb-1">IP Address</Typography>
                                    <Typography className="dark:text-white text-sm font-mono">{viewLog.ipAddress || 'N/A'}</Typography>
                                </div>
                            </div>
                            <div className="p-4 bg-gray-50 dark:bg-gray-800 rounded-xl">
                                <Typography variant="small" className="font-bold text-gray-500 dark:text-gray-400 mb-2">Description</Typography>
                                <Typography className="dark:text-white text-sm">{viewLog.description || viewLog.details || "No description provided."}</Typography>
                            </div>
                            {(viewLog.oldValue || viewLog.newValue) && (
                                <div className="grid grid-cols-2 gap-4">
                                    <div className="p-4 bg-red-50 dark:bg-red-500/10 rounded-xl border border-red-200 dark:border-red-500/20">
                                        <Typography variant="small" className="font-bold text-red-600 dark:text-red-400 mb-2">Old Value</Typography>
                                        <Typography className="text-sm font-mono text-red-700 dark:text-red-300">{viewLog.oldValue || 'null'}</Typography>
                                    </div>
                                    <div className="p-4 bg-green-50 dark:bg-green-500/10 rounded-xl border border-green-200 dark:border-green-500/20">
                                        <Typography variant="small" className="font-bold text-green-600 dark:text-green-400 mb-2">New Value</Typography>
                                        <Typography className="text-sm font-mono text-green-700 dark:text-green-300">{viewLog.newValue || 'null'}</Typography>
                                    </div>
                                </div>
                            )}
                            {viewLog.metadata && (
                                <div className="p-4 bg-gray-900 rounded-xl border border-gray-800">
                                    <Typography variant="small" className="font-bold text-gray-500 mb-2">Metadata</Typography>
                                    <pre className="text-xs text-green-400 font-mono overflow-x-auto">
                                        {typeof viewLog.metadata === 'string' ? viewLog.metadata : JSON.stringify(viewLog.metadata, null, 2)}
                                    </pre>
                                </div>
                            )}
                        </div>
                    )}
                </div>
                <div className="p-4 border-t border-gray-200 dark:border-gray-700 flex items-center justify-between bg-gray-50 dark:bg-gray-800 rounded-b-2xl">
                    <Button
                        variant="outlined"
                        size="sm"
                        color="blue"
                        onClick={() => viewLog && exportAuditPdf(viewLog)}
                        className="flex items-center gap-2 normal-case"
                    >
                        <ArrowDownTrayIcon className="h-4 w-4" /> Export PDF
                    </Button>
                    <Button variant="gradient" color="blue" onClick={() => setViewModalOpen(false)}>
                        Close
                    </Button>
                </div>
            </div>
        </div>
    );

    // Ticket Timeline Dialog
    const TicketTimelineDialog = () => (
        <div className={`fixed inset-0 z-[9999] grid h-screen w-screen place-items-center bg-black/60 backdrop-blur-sm transition-opacity duration-300 ${ticketTimelineOpen ? 'opacity-100 pointer-events-auto' : 'opacity-0 pointer-events-none'}`}
            onClick={() => setTicketTimelineOpen(false)}>
            <div className="relative m-4 w-2/3 min-w-[50%] max-w-[60%] max-h-[80vh] rounded-2xl bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-700 shadow-2xl flex flex-col"
                onClick={(e) => e.stopPropagation()}>
                <div className="flex items-center justify-between p-6 border-b border-gray-200 dark:border-gray-700">
                    <div className="flex items-center gap-3">
                        <div className="p-2 bg-blue-50 dark:bg-blue-500/10 rounded-xl">
                            <ClipboardDocumentCheckIcon className="h-6 w-6 text-blue-600 dark:text-blue-400" />
                        </div>
                        <div>
                            <Typography variant="h5" className="font-bold text-gray-900 dark:text-white">
                                Ticket Timeline
                            </Typography>
                            <Typography variant="small" className="text-gray-500 dark:text-gray-400">
                                {ticketTimelineNumber} - Complete audit history
                            </Typography>
                        </div>
                    </div>
                    <IconButton
                        variant="text"
                        onClick={() => setTicketTimelineOpen(false)}
                        className="dark:text-white"
                    >
                        <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor" className="h-5 w-5">
                            <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
                        </svg>
                    </IconButton>
                </div>
                <div className="p-6 overflow-y-auto flex-1">
                    {loadingTimeline ? (
                        <div className="flex justify-center py-20">
                            <Spinner className="h-8 w-8 text-blue-500" />
                        </div>
                    ) : ticketTimelineData.length === 0 ? (
                        <div className="text-center py-20">
                            <DocumentTextIcon className="h-12 w-12 text-gray-300 dark:text-gray-600 mx-auto mb-3" />
                            <Typography className="text-gray-500 dark:text-gray-400">No audit records found for this ticket.</Typography>
                        </div>
                    ) : (
                        <div className="relative pl-8">
                            <div className="absolute left-3 top-2 bottom-2 w-0.5 bg-gradient-to-b from-blue-500 via-blue-300 to-gray-200 dark:from-blue-400 dark:via-blue-800 dark:to-gray-700" />
                            {ticketTimelineData.map((audit, index) => (
                                <div key={audit.id || index} className="relative mb-8 last:mb-0">
                                    <div className="absolute -left-5 top-1 flex items-center justify-center w-6 h-6 rounded-full bg-blue-500 shadow-lg shadow-blue-500/30 ring-4 ring-white dark:ring-gray-900">
                                        <div className="h-2 w-2 rounded-full bg-white" />
                                    </div>
                                    <div className="ml-4 p-4 rounded-xl border border-gray-200 dark:border-gray-700 bg-gray-50 dark:bg-gray-800 shadow-sm hover:shadow-md transition-shadow">
                                        <div className="flex items-center justify-between mb-2">
                                            <ActionBadge action={audit.action} />
                                            <Typography variant="small" className="text-xs text-blue-500 font-medium">
                                                {formatDate(audit.timestamp || audit.createdAt)}
                                            </Typography>
                                        </div>
                                        <Typography variant="small" className="text-gray-700 dark:text-gray-300 mb-2">
                                            {audit.description || audit.details || "No details provided"}
                                        </Typography>
                                        <div className="flex items-center gap-2 pt-2 border-t border-gray-200 dark:border-gray-700">
                                            <div className="h-6 w-6 rounded-full bg-gradient-to-br from-blue-500 to-blue-600 flex items-center justify-center text-white text-[10px] font-bold">
                                                {audit.userName?.charAt(0).toUpperCase() || 'U'}
                                            </div>
                                            <Typography variant="small" className="text-xs font-medium text-gray-600 dark:text-gray-400">
                                                {audit.userName}
                                            </Typography>
                                            {audit.serviceName && (
                                                <Chip size="sm" value={audit.serviceName} className="ml-auto text-[10px] py-0.5 px-2" />
                                            )}
                                        </div>
                                        {(audit.oldValue || audit.newValue) && (
                                            <div className="grid grid-cols-2 gap-2 mt-3 pt-2 border-t border-gray-200 dark:border-gray-700">
                                                <div className="p-2 bg-red-50 dark:bg-red-500/10 rounded text-xs">
                                                    <span className="font-bold text-red-600 dark:text-red-400">Before:</span>
                                                    <span className="ml-1 text-gray-600 dark:text-gray-400 font-mono">{audit.oldValue || 'N/A'}</span>
                                                </div>
                                                <div className="p-2 bg-green-50 dark:bg-green-500/10 rounded text-xs">
                                                    <span className="font-bold text-green-600 dark:text-green-400">After:</span>
                                                    <span className="ml-1 text-gray-600 dark:text-gray-400 font-mono">{audit.newValue || 'N/A'}</span>
                                                </div>
                                            </div>
                                        )}
                                    </div>
                                </div>
                            ))}
                        </div>
                    )}
                </div>
                <div className="p-4 border-t border-gray-200 dark:border-gray-700 flex justify-end bg-gray-50 dark:bg-gray-800 rounded-b-2xl">
                    <Button variant="gradient" color="blue" onClick={() => setTicketTimelineOpen(false)}>
                        Close
                    </Button>
                </div>
            </div>
        </div>
    );

    return (
        <div className="flex flex-col gap-8 pb-8">
            <ViewLogDialog />
            <TicketTimelineDialog />

            {/* Header Section */}
            <div className={`relative flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 transition-all duration-700 ${mounted ? "opacity-100 translate-y-0" : "opacity-0 translate-y-4"}`}>
                <div>
                    <Typography variant="h4" className="font-bold text-gray-900 dark:text-white">
                        Audit Logs
                    </Typography>
                    <Typography variant="small" className="text-gray-500 dark:text-gray-400 mt-1">
                        Track all system activities and changes
                    </Typography>
                </div>
                <div className="flex gap-2">
                    <Button
                        variant="outlined"
                        size="sm"
                        onClick={exportAllPdf}
                        className="flex items-center gap-2 border-gray-300 dark:border-gray-600 text-gray-600 dark:text-gray-300 hover:bg-gray-50 dark:hover:bg-gray-700 rounded-xl"
                    >
                        <ArrowDownTrayIcon className="h-4 w-4" />
                        {selectedIds.size > 0 ? `Export (${selectedIds.size})` : "Export PDF"}
                    </Button>
                </div>
            </div>

            {/* Stats Cards */}
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
                <StatCard
                    title="Total Audits"
                    value={totalAudits}
                    icon={ClipboardDocumentCheckIcon}
                    color={COLORS.primary}
                />
                <StatCard
                    title="Login Activity"
                    value={loginCount}
                    icon={ShieldCheckIcon}
                    color={COLORS.success}
                />
                <StatCard
                    title="Creations"
                    value={createdCount}
                    icon={CheckCircleIcon}
                    color={COLORS.info}
                />
                <StatCard
                    title="Updates"
                    value={updatedCount}
                    icon={DocumentTextIcon}
                    color={COLORS.warning}
                />
            </div>

            {/* ══════════════════════════════════════════════════════════════
                 PREMIUM AUDIT ANALYTICS
                 ══════════════════════════════════════════════════════════════ */}
            <div className="space-y-6">

              {/* ── ROW 1: Activity Trend (wide) + Actions Donut ────────────── */}
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">

                {/* Audit Activity Over Time — gradient area */}
                <GlassCard className="lg:col-span-8">
                    <div className="p-5 border-b border-gray-200 dark:border-gray-800 flex items-center justify-between">
                        <div className="flex items-center gap-2">
                            <span className="w-1 h-5 rounded-full bg-[#0ea5e9] inline-block" />
                            <Typography variant="small" className="font-bold text-gray-900 dark:text-white text-sm">
                                Audit Activity — Last 14 Days
                            </Typography>
                        </div>
                        {dailyChartData.length > 0 && (
                            <span className="text-xs text-gray-400 font-medium tabular-nums">
                                {dailyChartData.reduce((s, d) => s + d.count, 0).toLocaleString()} events
                            </span>
                        )}
                    </div>
                    <div className="p-5">
                        {dailyChartData.length > 0 ? (
                            <ResponsiveContainer width="100%" height={260}>
                                <AreaChart data={dailyChartData} margin={{ top: 8, right: 8, bottom: 4, left: 0 }}>
                                    <defs>
                                        <linearGradient id="auditGrad" x1="0" y1="0" x2="0" y2="1">
                                            <stop offset="0%" stopColor={COLORS.primary} stopOpacity={0.35} />
                                            <stop offset="100%" stopColor={COLORS.primary} stopOpacity={0} />
                                        </linearGradient>
                                    </defs>
                                    <CartesianGrid strokeDasharray="3 3" stroke="rgba(100,116,139,0.08)" />
                                    <XAxis dataKey="date" stroke="#94a3b8" fontSize={11} tickLine={false} axisLine={false} />
                                    <YAxis stroke="#94a3b8" fontSize={11} tickLine={false} axisLine={false} allowDecimals={false} />
                                    <RTooltip content={<ChartTip />} />
                                    <Area type="monotone" dataKey="count" name="Events" stroke={COLORS.primary} fill="url(#auditGrad)" strokeWidth={2.5}
                                          dot={{ r: 3, fill: COLORS.primary, strokeWidth: 2, stroke: '#fff' }}
                                          activeDot={{ r: 6, strokeWidth: 3, stroke: '#fff' }} />
                                </AreaChart>
                            </ResponsiveContainer>
                        ) : (
                            <div className="flex items-center justify-center h-[260px] text-gray-400 text-sm">No daily data available</div>
                        )}
                    </div>
                </GlassCard>

                {/* Actions Breakdown — donut with center stat + legend */}
                <GlassCard className="lg:col-span-4">
                    <div className="p-5 border-b border-gray-200 dark:border-gray-800">
                        <div className="flex items-center gap-2">
                            <span className="w-1 h-5 rounded-full bg-[#8b5cf6] inline-block" />
                            <Typography variant="small" className="font-bold text-gray-900 dark:text-white text-sm">
                                Actions Breakdown
                            </Typography>
                        </div>
                    </div>
                    <div className="p-5 flex flex-col items-center">
                        {actionChartData.length > 0 ? (
                            <>
                                <div className="relative">
                                    <ResponsiveContainer width={200} height={200}>
                                        <PieChart>
                                            <Pie data={actionChartData} cx="50%" cy="50%" innerRadius={62} outerRadius={90} paddingAngle={3} dataKey="value" strokeWidth={0}>
                                                {actionChartData.map((e, i) => <Cell key={i} fill={e.fill} />)}
                                            </Pie>
                                            <RTooltip content={<ChartTip />} />
                                        </PieChart>
                                    </ResponsiveContainer>
                                    <div className="absolute inset-0 flex flex-col items-center justify-center">
                                        <span className="text-2xl font-extrabold text-gray-900 dark:text-white">{actionChartData.reduce((s, d) => s + d.value, 0)}</span>
                                        <span className="text-[9px] font-medium text-gray-400 uppercase tracking-wider">Actions</span>
                                    </div>
                                </div>
                                <div className="flex flex-wrap gap-x-3 gap-y-1 justify-center mt-3">
                                    {actionChartData.slice(0, 6).map((e, i) => (
                                        <div key={i} className="flex items-center gap-1.5">
                                            <div className="w-2 h-2 rounded-full" style={{ background: e.fill }} />
                                            <span className="text-[10px] text-gray-500 dark:text-gray-400">{e.name}</span>
                                            <span className="text-[10px] font-bold text-gray-700 dark:text-gray-300">{e.value}</span>
                                        </div>
                                    ))}
                                </div>
                            </>
                        ) : (
                            <div className="flex items-center justify-center h-[220px] text-gray-400 text-sm">No action data available</div>
                        )}
                    </div>
                </GlassCard>
              </div>

              {/* ── ROW 2: Entity Types (progress bars) + Hourly Pattern ────── */}
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">

                {/* Entity Type — styled progress bars */}
                <GlassCard className="lg:col-span-5">
                    <div className="p-5 border-b border-gray-200 dark:border-gray-800">
                        <div className="flex items-center gap-2">
                            <span className="w-1 h-5 rounded-full bg-[#10b981] inline-block" />
                            <Typography variant="small" className="font-bold text-gray-900 dark:text-white text-sm">
                                By Entity Type
                            </Typography>
                        </div>
                    </div>
                    <div className="p-5 space-y-3">
                        {entityChartData.length > 0 ? (
                            entityChartData.map((d, i) => {
                                const max = Math.max(...entityChartData.map(x => x.value), 1);
                                const pct = Math.round((d.value / max) * 100);
                                return (
                                    <div key={i}>
                                        <div className="flex items-center justify-between mb-1.5">
                                            <span className="text-xs font-medium text-gray-600 dark:text-gray-400 flex items-center gap-1.5">
                                                <span className="w-2 h-2 rounded-sm" style={{ background: d.fill }} />
                                                {d.name}
                                            </span>
                                            <div className="flex items-center gap-2">
                                                <span className="text-xs font-bold text-gray-800 dark:text-gray-200 tabular-nums">{d.value}</span>
                                                <span className="text-[10px] text-gray-400 tabular-nums">{pct}%</span>
                                            </div>
                                        </div>
                                        <div className="h-2.5 w-full rounded-full bg-gray-100 dark:bg-gray-800 overflow-hidden">
                                            <div className="h-full rounded-full transition-all duration-1000 ease-out"
                                                 style={{ width: `${pct}%`, background: `linear-gradient(90deg, ${d.fill}cc, ${d.fill})` }} />
                                        </div>
                                    </div>
                                );
                            })
                        ) : (
                            <div className="flex items-center justify-center h-[220px] text-gray-400 text-sm">No entity data available</div>
                        )}
                    </div>
                </GlassCard>

                {/* Hourly Activity — gradient area with pulse line */}
                <GlassCard className="lg:col-span-7">
                    <div className="p-5 border-b border-gray-200 dark:border-gray-800 flex items-center justify-between">
                        <div className="flex items-center gap-2">
                            <span className="w-1 h-5 rounded-full bg-[#f59e0b] inline-block" />
                            <Typography variant="small" className="font-bold text-gray-900 dark:text-white text-sm">
                                Activity by Hour of Day
                            </Typography>
                        </div>
                        {hourlyChartData.length > 0 && (() => {
                            const peak = hourlyChartData.reduce((max, d) => d.count > max.count ? d : max, hourlyChartData[0]);
                            return <span className="text-[11px] text-gray-400">Peak: <strong className="text-gray-600 dark:text-gray-300">{peak.hour}</strong></span>;
                        })()}
                    </div>
                    <div className="p-5">
                        {hourlyChartData.length > 0 ? (
                            <ResponsiveContainer width="100%" height={240}>
                                <ComposedChart data={hourlyChartData} margin={{ top: 8, right: 8, bottom: 4, left: 0 }}>
                                    <defs>
                                        <linearGradient id="hourlyGrad" x1="0" y1="0" x2="0" y2="1">
                                            <stop offset="0%" stopColor={COLORS.purple} stopOpacity={0.25} />
                                            <stop offset="100%" stopColor={COLORS.purple} stopOpacity={0} />
                                        </linearGradient>
                                    </defs>
                                    <CartesianGrid strokeDasharray="3 3" stroke="rgba(100,116,139,0.08)" />
                                    <XAxis dataKey="hour" stroke="#94a3b8" fontSize={10} tickLine={false} axisLine={false} interval={2} />
                                    <YAxis stroke="#94a3b8" fontSize={11} tickLine={false} axisLine={false} allowDecimals={false} />
                                    <RTooltip content={<ChartTip />} />
                                    <Area type="monotone" dataKey="count" name="Events" fill="url(#hourlyGrad)" stroke="none" />
                                    <Line type="monotone" dataKey="count" name="Events" stroke={COLORS.purple} strokeWidth={2.5}
                                          dot={{ r: 3, fill: COLORS.purple, strokeWidth: 2, stroke: '#fff' }}
                                          activeDot={{ r: 6, strokeWidth: 3, stroke: '#fff' }} />
                                </ComposedChart>
                            </ResponsiveContainer>
                        ) : (
                            <div className="flex items-center justify-center h-[240px] text-gray-400 text-sm">No hourly data available</div>
                        )}
                    </div>
                </GlassCard>
              </div>
            </div>

            {/* Activity History Card */}
            <GlassCard
                className={`transition-all duration-700 delay-500 ${mounted ? "opacity-100 translate-y-0" : "opacity-0 translate-y-4"}`}
            >
                {/* Card Header */}
                <div className="p-6 border-b border-gray-200 dark:border-gray-700">
                    <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
                        <div className="flex items-center gap-3">
                            <div className="p-2 bg-blue-50 dark:bg-blue-500/10 rounded-xl">
                                <ClipboardDocumentCheckIcon className="h-5 w-5 text-blue-600 dark:text-blue-400" />
                            </div>
                            <div>
                                <Typography variant="h6" className="font-bold text-gray-900 dark:text-white">
                                    Activity History
                                </Typography>
                                <Typography variant="small" className="text-gray-500 dark:text-gray-400">
                                    {pagination.totalElements} total records
                                </Typography>
                            </div>
                        </div>

                        <div className="flex items-center gap-3 w-full sm:w-auto">
                            <select
                                className="text-xs font-bold border border-gray-200 dark:border-gray-700 rounded-lg p-2 bg-white dark:bg-gray-800 dark:text-white outline-none focus:border-blue-500 transition-all"
                                value={sortBy}
                                onChange={(e) => setSortBy(e.target.value)}
                            >
                                <option value="timestamp">Sort by Date</option>
                                <option value="action">Sort by Action</option>
                                <option value="userName">Sort by User</option>
                            </select>
                            <div className="relative flex-1 sm:w-80">
                                <input
                                    type="text"
                                    placeholder="Search logs..."
                                    value={searchQuery}
                                    onChange={(e) => setSearchQuery(e.target.value)}
                                    className="w-full pl-10 pr-4 py-2 text-sm border border-gray-200 dark:border-gray-700 rounded-lg bg-white dark:bg-gray-800 text-gray-900 dark:text-white placeholder-gray-400 focus:outline-none focus:border-blue-500 transition-all"
                                />
                                <MagnifyingGlassIcon className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-gray-400" />
                            </div>
                            <Tooltip content="Refresh">
                                <IconButton
                                    variant="text"
                                    onClick={fetchAudits}
                                    className="dark:text-gray-300"
                                >
                                    <ArrowPathIcon className={`h-4 w-4 ${loading ? 'animate-spin' : ''}`} />
                                </IconButton>
                            </Tooltip>
                        </div>
                    </div>
                </div>

                {/* Bulk-action toolbar — visible when rows are selected */}
                {selectedIds.size > 0 && (
                    <div className="mx-6 mb-0 mt-4 flex items-center justify-between px-4 py-2.5 rounded-xl bg-red-50 dark:bg-red-500/10 border border-red-200 dark:border-red-500/20">
                        <Typography variant="small" className="text-red-700 dark:text-red-400 font-semibold text-sm">
                            {selectedIds.size} log{selectedIds.size !== 1 ? "s" : ""} selected
                        </Typography>
                        <div className="flex items-center gap-2">
                            <button
                                onClick={clearSelection}
                                className="text-xs text-gray-500 dark:text-gray-400 hover:text-gray-700 dark:hover:text-gray-200 px-3 py-1.5 rounded-lg hover:bg-gray-100 dark:hover:bg-gray-800 transition-colors"
                            >
                                Clear selection
                            </button>
                            <button
                                onClick={handleBulkDelete}
                                disabled={bulkDeleting}
                                className="flex items-center gap-1.5 text-xs font-semibold text-white bg-red-600 hover:bg-red-700 disabled:opacity-50 px-3 py-1.5 rounded-lg transition-colors"
                            >
                                {bulkDeleting
                                    ? <span className="h-3 w-3 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                                    : <TrashIcon className="h-3.5 w-3.5" />}
                                Delete {selectedIds.size} selected
                            </button>
                        </div>
                    </div>
                )}

                {/* Table */}
                <div className="overflow-x-auto">
                    <table className="w-full min-w-[800px]">
                        <thead>
                            <tr className="bg-gray-50 dark:bg-gray-800 border-b border-gray-200 dark:border-gray-700">
                                {/* Select-all checkbox */}
                                <th className="py-4 pl-6 pr-2 w-10">
                                    <input
                                        type="checkbox"
                                        checked={displayedLogs.length > 0 && selectedIds.size === displayedLogs.length}
                                        ref={el => { if (el) el.indeterminate = selectedIds.size > 0 && selectedIds.size < displayedLogs.length; }}
                                        onChange={toggleSelectAll}
                                        className="w-4 h-4 rounded border-gray-300 accent-blue-600 cursor-pointer"
                                    />
                                </th>
                                {["Timestamp", "User", "Action", "Ticket", "Details", "Actions"].map((el) => (
                                    <th key={el} className="py-4 px-6 text-left">
                                        <Typography variant="small" className="text-xs font-bold uppercase text-gray-500 dark:text-gray-400 tracking-wider">
                                            {el}
                                        </Typography>
                                    </th>
                                ))}
                            </tr>
                        </thead>
                        <tbody>
                            {loading ? (
                                <tr>
                                    <td colSpan="7" className="text-center py-16">
                                        <div className="flex flex-col items-center gap-4">
                                            <Spinner className="h-8 w-8 text-blue-500" />
                                            <Typography className="text-gray-500 dark:text-gray-400">Loading audit logs...</Typography>
                                        </div>
                                    </td>
                                </tr>
                            ) : displayedLogs.length === 0 ? (
                                <tr>
                                    <td colSpan="7" className="text-center py-16">
                                        <div className="flex flex-col items-center gap-3">
                                            <DocumentTextIcon className="h-12 w-12 text-gray-300 dark:text-gray-600" />
                                            <Typography className="text-gray-500 dark:text-gray-400">No audit logs found</Typography>
                                        </div>
                                    </td>
                                </tr>
                            ) : (
                                displayedLogs.map((log, key) => {
                                    const isSelected = selectedIds.has(log.id);
                                    const cellClass = `py-4 px-6 ${key === displayedLogs.length - 1 ? "" : "border-b border-gray-100 dark:border-gray-700"}`;

                                    return (
                                        <tr
                                            key={log.id}
                                            className={`hover:bg-gray-50 dark:hover:bg-gray-700 transition-colors group ${isSelected ? "bg-blue-50/60 dark:bg-blue-950" : ""}`}
                                        >
                                            {/* Row checkbox */}
                                            <td className={`py-4 pl-6 pr-2 ${key === displayedLogs.length - 1 ? "" : "border-b border-gray-100 dark:border-gray-700"}`}>
                                                <input
                                                    type="checkbox"
                                                    checked={isSelected}
                                                    onChange={() => toggleSelect(log.id)}
                                                    className="w-4 h-4 rounded border-gray-300 accent-blue-600 cursor-pointer"
                                                />
                                            </td>
                                            <td className={cellClass}>
                                                <div className="flex items-center gap-2">
                                                    <ClockIcon className="h-4 w-4 text-gray-400" />
                                                    <Typography variant="small" className="text-gray-600 dark:text-gray-400">
                                                        {formatDate(log.timestamp || log.createdAt)}
                                                    </Typography>
                                                </div>
                                            </td>
                                            <td className={cellClass}>
                                                <div className="flex items-center gap-2">
                                                    <div className="h-8 w-8 rounded-full bg-gradient-to-br from-blue-500 to-blue-600 flex items-center justify-center text-white text-xs font-bold">
                                                        {log.userName?.charAt(0).toUpperCase() || 'U'}
                                                    </div>
                                                    <Typography variant="small" className="font-semibold text-gray-900 dark:text-white">
                                                        {log.userName}
                                                    </Typography>
                                                </div>
                                            </td>
                                            <td className={cellClass}>
                                                <ActionBadge action={log.action} />
                                            </td>
                                            <td className={cellClass}>
                                                {log.ticketNumber ? (
                                                    <Typography
                                                        variant="small"
                                                        className="font-medium text-blue-600 dark:text-blue-400 cursor-pointer hover:underline hover:text-blue-800 dark:hover:text-blue-300 transition-colors"
                                                        onClick={() => handleViewTicketTimeline(log.ticketNumber, log.entityId || log.ticketId)}
                                                    >
                                                        {log.ticketNumber}
                                                    </Typography>
                                                ) : (
                                                    <Typography variant="small" className="text-gray-400">-</Typography>
                                                )}
                                            </td>
                                            <td className={cellClass}>
                                                <Typography variant="small" className="text-gray-600 dark:text-gray-400 max-w-sm truncate">
                                                    {log.details || log.description || "-"}
                                                </Typography>
                                            </td>
                                            <td className={cellClass}>
                                                <div className="flex items-center gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                                                    <Tooltip content="View details">
                                                        <IconButton variant="text" size="sm" className="dark:text-gray-400" onClick={() => handleViewLog(log)}>
                                                            <EyeIcon className="h-4 w-4" />
                                                        </IconButton>
                                                    </Tooltip>
                                                    <Tooltip content="Export PDF">
                                                        <IconButton variant="text" size="sm" className="dark:text-gray-400" onClick={() => exportAuditPdf(log)}>
                                                            <ArrowDownTrayIcon className="h-4 w-4" />
                                                        </IconButton>
                                                    </Tooltip>
                                                    <Tooltip content="Delete log">
                                                        <IconButton variant="text" size="sm" color="red" onClick={async () => {
                                                            if (window.confirm("Delete this audit log?")) {
                                                                try {
                                                                    await auditService.deleteAudit(log.id);
                                                                    toast.success("Audit log deleted");
                                                                    fetchAudits();
                                                                } catch (error) {
                                                                    toast.error("Failed to delete audit log");
                                                                }
                                                            }
                                                        }}>
                                                            <TrashIcon className="h-4 w-4" />
                                                        </IconButton>
                                                    </Tooltip>
                                                </div>
                                            </td>
                                        </tr>
                                    );
                                })
                            )}
                        </tbody>
                    </table>
                </div>

                {/* Pagination */}
                {pagination.totalPages > 0 && (
                    <div className="flex flex-col sm:flex-row items-center justify-between gap-3 px-6 py-4 border-t border-gray-200 dark:border-gray-700">
                        <p className="text-xs text-gray-500 dark:text-gray-400 order-2 sm:order-1">
                            Showing{" "}
                            <span className="font-semibold text-gray-700 dark:text-gray-200">
                                {pagination.page * pagination.size + 1}–{Math.min((pagination.page + 1) * pagination.size, pagination.totalElements)}
                            </span>{" "}
                            of <span className="font-semibold text-gray-700 dark:text-gray-200">{pagination.totalElements}</span> records
                        </p>
                        <div className="flex items-center gap-1 order-1 sm:order-2">
                            <button
                                disabled={pagination.page === 0}
                                onClick={() => setPagination(p => ({ ...p, page: p.page - 1 }))}
                                className="flex items-center gap-1 px-3 py-1.5 rounded-lg text-xs font-medium border border-gray-200 dark:border-gray-700 text-gray-600 dark:text-gray-300 bg-white dark:bg-gray-800 hover:bg-gray-50 dark:hover:bg-gray-700 disabled:opacity-40 disabled:cursor-not-allowed transition-colors"
                            >
                                ← Prev
                            </button>
                            {(() => {
                                const total = pagination.totalPages;
                                const cur   = pagination.page;
                                const pages = [];
                                if (total <= 7) { for (let i = 0; i < total; i++) pages.push(i); }
                                else {
                                    pages.push(0);
                                    if (cur > 2) pages.push("…");
                                    for (let i = Math.max(1, cur - 1); i <= Math.min(total - 2, cur + 1); i++) pages.push(i);
                                    if (cur < total - 3) pages.push("…");
                                    pages.push(total - 1);
                                }
                                return pages.map((p, idx) =>
                                    p === "…" ? (
                                        <span key={`e-${idx}`} className="px-2 py-1.5 text-xs text-gray-400 dark:text-gray-500">…</span>
                                    ) : (
                                        <button
                                            key={p}
                                            onClick={() => setPagination(prev => ({ ...prev, page: p }))}
                                            className={`w-8 h-8 rounded-lg text-xs font-semibold transition-all ${
                                                p === cur
                                                    ? "text-white"
                                                    : "text-gray-600 dark:text-gray-300 bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 hover:bg-gray-50 dark:hover:bg-gray-700"
                                            }`}
                                            style={p === cur ? { background: "linear-gradient(135deg,#0ea5e9,#0284c7)", boxShadow: "0 2px 8px rgba(2,132,199,0.35)" } : {}}
                                        >
                                            {p + 1}
                                        </button>
                                    )
                                );
                            })()}
                            <button
                                disabled={pagination.page >= pagination.totalPages - 1}
                                onClick={() => setPagination(p => ({ ...p, page: p.page + 1 }))}
                                className="flex items-center gap-1 px-3 py-1.5 rounded-lg text-xs font-medium border border-gray-200 dark:border-gray-700 text-gray-600 dark:text-gray-300 bg-white dark:bg-gray-800 hover:bg-gray-50 dark:hover:bg-gray-700 disabled:opacity-40 disabled:cursor-not-allowed transition-colors"
                            >
                                Next →
                            </button>
                        </div>
                    </div>
                )}
            </GlassCard>
        </div>
    );
}

export default Audits;
