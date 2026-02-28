import React, { useState, useEffect, useCallback } from "react";
import {
    Typography,
    Button,
    Chip,
    Spinner,
    IconButton,
    Tooltip,
} from "@material-tailwind/react";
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
import jsPDF from "jspdf";
import autoTable from "jspdf-autotable";
import { toast } from "react-toastify";
// Brand Colors - Same as Home Dashboard
const COLORS = {
    primary: "#207ba7",
    primaryDark: "#1a6386",
    primaryLight: "#38a4d8",
    success: "#22c55e",
    warning: "#f59e0b",
    danger: "#ef4444",
    info: "#3b82f6",
    purple: "#8b5cf6",
    dark: {
        bg: "#0f172a",
        card: "#1e293b",
        border: "#334155",
    },
    light: {
        bg: "#f8fafc",
        card: "#ffffff",
        border: "#e2e8f0",
    },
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

// Glass Card Component - Same as Home Dashboard
function GlassCard({ children, className = "", glowColor = COLORS.primary }) {
    return (
        <div
            className={`relative overflow-hidden rounded-2xl
        bg-white dark:bg-gray-900
        border border-gray-200 dark:border-white/10
        shadow-sm ${className}`}
            style={{
                boxShadow: `0 0 0 1px ${glowColor}10`,
            }}
        >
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
                bg: "bg-emerald-500/10 dark:bg-emerald-500/20",
                border: "border-emerald-500/30 dark:border-emerald-400/40",
                text: "text-emerald-700 dark:text-emerald-300",
                icon: CheckCircleIcon,
            },
            UPDATED: {
                color: COLORS.info,
                bg: "bg-blue-500/10 dark:bg-blue-500/20",
                border: "border-blue-500/30 dark:border-blue-400/40",
                text: "text-blue-700 dark:text-blue-300",
                icon: DocumentTextIcon,
            },
            DELETED: {
                color: COLORS.danger,
                bg: "bg-red-500/10 dark:bg-red-500/20",
                border: "border-red-500/30 dark:border-red-400/40",
                text: "text-red-700 dark:text-red-300",
                icon: TrashIcon,
            },
            ASSIGNED: {
                color: COLORS.purple,
                bg: "bg-purple-500/10 dark:bg-purple-500/20",
                border: "border-purple-500/30 dark:border-purple-400/40",
                text: "text-purple-700 dark:text-purple-300",
                icon: UserIcon,
            },
            ESCALATED: {
                color: COLORS.warning,
                bg: "bg-amber-500/10 dark:bg-amber-500/20",
                border: "border-amber-500/30 dark:border-amber-400/40",
                text: "text-amber-700 dark:text-amber-300",
                icon: ExclamationTriangleIcon,
            },
            RESOLVED: {
                color: COLORS.primary,
                bg: "bg-teal-500/10 dark:bg-teal-500/20",
                border: "border-teal-500/30 dark:border-teal-400/40",
                text: "text-teal-700 dark:text-teal-300",
                icon: CheckCircleIcon,
            },
            CLOSED: {
                color: "#64748b",
                bg: "bg-slate-500/10 dark:bg-slate-500/20",
                border: "border-slate-500/30 dark:border-slate-400/40",
                text: "text-slate-700 dark:text-slate-300",
                icon: LockClosedIcon,
            },
            COMMENTED: {
                color: COLORS.purple,
                bg: "bg-indigo-500/10 dark:bg-indigo-500/20",
                border: "border-indigo-500/30 dark:border-indigo-400/40",
                text: "text-indigo-700 dark:text-indigo-300",
                icon: DocumentTextIcon,
            },
            STATUS_CHANGED: {
                color: COLORS.warning,
                bg: "bg-amber-500/10 dark:bg-amber-500/20",
                border: "border-amber-500/30 dark:border-amber-400/40",
                text: "text-amber-700 dark:text-amber-300",
                icon: ChartBarIcon,
            },
            USER_LOGIN: {
                color: COLORS.success,
                bg: "bg-green-500/10 dark:bg-green-500/20",
                border: "border-green-500/30 dark:border-green-400/40",
                text: "text-green-700 dark:text-green-300",
                icon: ShieldCheckIcon,
            },
        };
        return configs[action] || {
            color: COLORS.primary,
            bg: "bg-gray-500/10 dark:bg-gray-500/20",
            border: "border-gray-500/30 dark:border-gray-400/40",
            text: "text-gray-700 dark:text-gray-300",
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

// Stat Card Component
function StatCard({ title, value, icon: Icon, color = COLORS.primary, subtitle }) {
    return (
        <GlassCard
            glowColor={color}
            className="p-6 transition-all duration-200 hover:scale-[1.02]"
        >
            <div className="flex items-center justify-between">
                <div className="flex-1">
                    <Typography variant="small" className="font-bold text-gray-500 dark:text-gray-400 uppercase tracking-widest text-xs mb-2">
                        {title}
                    </Typography>
                    <div className="flex items-baseline gap-1">
                        <Typography variant="h3" className="font-bold text-gray-900 dark:text-white">
                            <AnimatedCounter value={value} />
                        </Typography>
                        {subtitle && (
                            <Typography variant="small" className="text-gray-500 dark:text-gray-500">
                                {subtitle}
                            </Typography>
                        )}
                    </div>
                </div>

                <div className="relative w-16 h-16 flex items-center justify-center">
                    <div
                        className="absolute inset-0 rounded-2xl blur-xl opacity-40"
                        style={{ backgroundColor: color }}
                    />
                    <div
                        className="relative w-12 h-12 rounded-xl flex items-center justify-center"
                        style={{ backgroundColor: `${color}20` }}
                    >
                        <Icon className="w-6 h-6" style={{ color }} />
                    </div>
                </div>
            </div>
        </GlassCard>
    );
}

export function Audits() {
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

    useEffect(() => {
        setMounted(true);
    }, []);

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
        if (selectedIds.size === auditLogs.length && auditLogs.length > 0) {
            setSelectedIds(new Set());
        } else {
            setSelectedIds(new Set(auditLogs.map(l => l.id)));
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
            ? auditLogs.filter(l => selectedIds.has(l.id))
            : auditLogs;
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

    // Calculate stats for stat cards
    const totalAudits = pagination.totalElements || auditLogs.length;
    const loginCount = auditLogs.filter(l => l.action?.includes('LOGIN')).length;
    const createdCount = auditLogs.filter(l => l.action === 'CREATED').length;
    const updatedCount = auditLogs.filter(l => l.action === 'UPDATED').length;

    // Dialog Component for Viewing Log
    const ViewLogDialog = () => (
        <div className={`fixed inset-0 z-[9999] grid h-screen w-screen place-items-center bg-black/60 backdrop-blur-sm transition-opacity duration-300 ${viewModalOpen ? 'opacity-100 pointer-events-auto' : 'opacity-0 pointer-events-none'}`}
            onClick={() => setViewModalOpen(false)}>
            <div className="relative m-4 w-2/3 min-w-[50%] max-w-[60%] rounded-2xl bg-white dark:bg-gray-900 border border-gray-200 dark:border-white/10 shadow-2xl"
                onClick={(e) => e.stopPropagation()}>
                <div className="flex items-center justify-between p-6 border-b border-gray-200 dark:border-white/10">
                    <div className="flex items-center gap-3">
                        <div className="p-2 bg-blue-50 dark:bg-blue-900/20 rounded-xl">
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
                                <div className="p-4 bg-gray-50 dark:bg-gray-800/50 rounded-xl">
                                    <Typography variant="small" className="font-bold text-gray-500 dark:text-gray-400 mb-1">Action</Typography>
                                    <ActionBadge action={viewLog.action} />
                                </div>
                                <div className="p-4 bg-gray-50 dark:bg-gray-800/50 rounded-xl">
                                    <Typography variant="small" className="font-bold text-gray-500 dark:text-gray-400 mb-1">Timestamp</Typography>
                                    <Typography className="dark:text-white text-sm">{formatDate(viewLog.timestamp || viewLog.createdAt)}</Typography>
                                </div>
                                <div className="p-4 bg-gray-50 dark:bg-gray-800/50 rounded-xl">
                                    <Typography variant="small" className="font-bold text-gray-500 dark:text-gray-400 mb-1">User</Typography>
                                    <div className="flex items-center gap-2">
                                        <div className="h-8 w-8 rounded-full bg-gradient-to-br from-blue-500 to-blue-600 flex items-center justify-center text-white text-xs font-bold">
                                            {viewLog.userName?.charAt(0).toUpperCase() || 'U'}
                                        </div>
                                        <Typography className="dark:text-white text-sm font-medium">{viewLog.userName}</Typography>
                                    </div>
                                </div>
                                <div className="p-4 bg-gray-50 dark:bg-gray-800/50 rounded-xl">
                                    <Typography variant="small" className="font-bold text-gray-500 dark:text-gray-400 mb-1">Entity</Typography>
                                    <Typography className="dark:text-white text-sm">{viewLog.entityType || 'N/A'} - {viewLog.entityId || 'N/A'}</Typography>
                                </div>
                                <div className="p-4 bg-gray-50 dark:bg-gray-800/50 rounded-xl">
                                    <Typography variant="small" className="font-bold text-gray-500 dark:text-gray-400 mb-1">Service</Typography>
                                    <Typography className="dark:text-white text-sm">{viewLog.serviceName || 'N/A'}</Typography>
                                </div>
                                <div className="p-4 bg-gray-50 dark:bg-gray-800/50 rounded-xl">
                                    <Typography variant="small" className="font-bold text-gray-500 dark:text-gray-400 mb-1">IP Address</Typography>
                                    <Typography className="dark:text-white text-sm font-mono">{viewLog.ipAddress || 'N/A'}</Typography>
                                </div>
                            </div>
                            <div className="p-4 bg-gray-50 dark:bg-gray-800/50 rounded-xl">
                                <Typography variant="small" className="font-bold text-gray-500 dark:text-gray-400 mb-2">Description</Typography>
                                <Typography className="dark:text-white text-sm">{viewLog.description || viewLog.details || "No description provided."}</Typography>
                            </div>
                            {(viewLog.oldValue || viewLog.newValue) && (
                                <div className="grid grid-cols-2 gap-4">
                                    <div className="p-4 bg-red-50 dark:bg-red-900/10 rounded-xl border border-red-200 dark:border-red-800">
                                        <Typography variant="small" className="font-bold text-red-600 dark:text-red-400 mb-2">Old Value</Typography>
                                        <Typography className="text-sm font-mono text-red-700 dark:text-red-300">{viewLog.oldValue || 'null'}</Typography>
                                    </div>
                                    <div className="p-4 bg-green-50 dark:bg-green-900/10 rounded-xl border border-green-200 dark:border-green-800">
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
                <div className="p-4 border-t border-gray-200 dark:border-white/10 flex items-center justify-between bg-gray-50 dark:bg-gray-900/50 rounded-b-2xl">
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
            <div className="relative m-4 w-2/3 min-w-[50%] max-w-[60%] max-h-[80vh] rounded-2xl bg-white dark:bg-gray-900 border border-gray-200 dark:border-white/10 shadow-2xl flex flex-col"
                onClick={(e) => e.stopPropagation()}>
                <div className="flex items-center justify-between p-6 border-b border-gray-200 dark:border-white/10">
                    <div className="flex items-center gap-3">
                        <div className="p-2 bg-blue-50 dark:bg-blue-900/20 rounded-xl">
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
                                    <div className="ml-4 p-4 rounded-xl border border-gray-200 dark:border-gray-700 bg-gray-50 dark:bg-gray-800/50 shadow-sm hover:shadow-md transition-shadow">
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
                                                <div className="p-2 bg-red-50 dark:bg-red-900/10 rounded text-xs">
                                                    <span className="font-bold text-red-600 dark:text-red-400">Before:</span>
                                                    <span className="ml-1 text-gray-600 dark:text-gray-400 font-mono">{audit.oldValue || 'N/A'}</span>
                                                </div>
                                                <div className="p-2 bg-green-50 dark:bg-green-900/10 rounded text-xs">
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
                <div className="p-4 border-t border-gray-200 dark:border-white/10 flex justify-end bg-gray-50 dark:bg-gray-900/50 rounded-b-2xl">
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
                        className="flex items-center gap-2 border-gray-300 dark:border-white/20 text-gray-600 dark:text-gray-300 hover:bg-gray-50 dark:hover:bg-white/5 rounded-xl"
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

            {/* Activity History Card */}
            <GlassCard
                glowColor={COLORS.primary}
                className={`transition-all duration-700 delay-500 ${mounted ? "opacity-100 translate-y-0" : "opacity-0 translate-y-4"}`}
            >
                {/* Card Header */}
                <div className="p-6 border-b border-gray-200 dark:border-white/5">
                    <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
                        <div className="flex items-center gap-3">
                            <div className="p-2 bg-blue-50 dark:bg-blue-900/20 rounded-xl">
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
                    <div className="mx-6 mb-0 mt-4 flex items-center justify-between px-4 py-2.5 rounded-xl bg-red-50 dark:bg-red-900/10 border border-red-200 dark:border-red-800">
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
                            <tr className="bg-gray-50 dark:bg-gray-900/40 border-b border-gray-200 dark:border-white/5">
                                {/* Select-all checkbox */}
                                <th className="py-4 pl-6 pr-2 w-10">
                                    <input
                                        type="checkbox"
                                        checked={auditLogs.length > 0 && selectedIds.size === auditLogs.length}
                                        ref={el => { if (el) el.indeterminate = selectedIds.size > 0 && selectedIds.size < auditLogs.length; }}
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
                            ) : auditLogs.length === 0 ? (
                                <tr>
                                    <td colSpan="7" className="text-center py-16">
                                        <div className="flex flex-col items-center gap-3">
                                            <DocumentTextIcon className="h-12 w-12 text-gray-300 dark:text-gray-600" />
                                            <Typography className="text-gray-500 dark:text-gray-400">No audit logs found</Typography>
                                        </div>
                                    </td>
                                </tr>
                            ) : (
                                auditLogs.map((log, key) => {
                                    const isSelected = selectedIds.has(log.id);
                                    const cellClass = `py-4 px-6 ${key === auditLogs.length - 1 ? "" : "border-b border-gray-100 dark:border-white/5"}`;

                                    return (
                                        <tr
                                            key={log.id}
                                            className={`hover:bg-gray-50 dark:hover:bg-gray-800/30 transition-colors group ${isSelected ? "bg-blue-50/60 dark:bg-blue-900/10" : ""}`}
                                        >
                                            {/* Row checkbox */}
                                            <td className={`py-4 pl-6 pr-2 ${key === auditLogs.length - 1 ? "" : "border-b border-gray-100 dark:border-white/5"}`}>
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
                {pagination.totalPages > 1 && (
                    <div className="flex items-center justify-between px-6 py-4 border-t border-gray-200 dark:border-gray-700 bg-gray-50 dark:bg-gray-900/30 rounded-b-2xl">
                        <Typography variant="small" className="text-gray-600 dark:text-gray-400">
                            Showing {auditLogs.length} of {pagination.totalElements} records
                        </Typography>
                        <div className="flex items-center gap-2">
                            <Button
                                variant="outlined"
                                size="sm"
                                disabled={pagination.page === 0}
                                onClick={() => setPagination(prev => ({ ...prev, page: prev.page - 1 }))}
                                className="dark:border-gray-600 dark:text-gray-300"
                            >
                                Previous
                            </Button>
                            <Button
                                variant="outlined"
                                size="sm"
                                disabled={pagination.page >= pagination.totalPages - 1}
                                onClick={() => setPagination(prev => ({ ...prev, page: prev.page + 1 }))}
                                className="dark:border-gray-600 dark:text-gray-300"
                            >
                                Next
                            </Button>
                        </div>
                    </div>
                )}
            </GlassCard>
        </div>
    );
}

export default Audits;
