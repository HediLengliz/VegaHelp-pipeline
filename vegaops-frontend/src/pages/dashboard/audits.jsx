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
  AreaChart,
  Area,
  BarChart,
  Bar,
  PieChart,
  Pie,
  Cell,
  LineChart,
  Line,
  RadialBarChart,
  RadialBar,
  ComposedChart,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip as RTooltip,
  ResponsiveContainer,
  Legend,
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

  return (
    <span>
      {count}
      {suffix}
    </span>
  );
}

// Card Component - matches home dashboard style
function GlassCard({ children, className = "" }) {
  return (
    <div
      className={`overflow-hidden rounded-2xl border border-gray-200 bg-white shadow-sm dark:border-gray-800 dark:bg-gray-900 ${className}`}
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
    return (
      configs[action] || {
        color: COLORS.primary,
        bg: "bg-gray-100 dark:bg-transparent",
        border: "border-gray-300 dark:border-gray-500/30",
        text: "text-gray-700 dark:text-gray-400",
        icon: DocumentTextIcon,
      }
    );
  };

  const config = getActionConfig(action);
  const Icon = config.icon;

  return (
    <div
      className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1.5 ${config.bg} ${config.border} ${config.text} backdrop-blur-sm transition-all hover:shadow-lg`}
    >
      <Icon className="h-3.5 w-3.5" />
      <span className="text-xs font-semibold uppercase tracking-wide">
        {action?.replace(/_/g, " ")}
      </span>
    </div>
  );
};

// Stat Card Component - matches home dashboard style
function StatCard({
  title,
  value,
  icon: Icon,
  color = COLORS.primary,
  subtitle,
}) {
  return (
    <div className="relative overflow-hidden rounded-2xl border border-gray-200 bg-white p-6 shadow-sm transition-all duration-200 dark:border-gray-800 dark:bg-gray-900">
      <div className="flex items-start justify-between">
        <div>
          <p className="text-xs font-semibold uppercase tracking-wider text-gray-400 dark:text-gray-500">
            {title}
          </p>
          <p className="mt-2 text-3xl font-bold text-gray-900 dark:text-white">
            <AnimatedCounter value={value} />
          </p>
          {subtitle && (
            <p className="mt-1 text-xs text-gray-500 dark:text-gray-500">
              {subtitle}
            </p>
          )}
        </div>
        <div
          className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl"
          style={{ background: `${color}18` }}
        >
          <Icon className="h-6 w-6" style={{ color }} />
        </div>
      </div>
      <div
        className="absolute bottom-0 left-0 h-0.5 w-full"
        style={{ background: `linear-gradient(90deg, ${color}, transparent)` }}
      />
    </div>
  );
}

// ─── Premium Chart Tooltip ───────────────────────────────────────────────────
function ChartTip({ active, payload, label }) {
  if (!active || !payload?.length) return null;
  return (
    <div className="min-w-[140px] rounded-2xl border border-gray-200/50 bg-white/95 p-4 text-sm shadow-2xl backdrop-blur-xl dark:border-gray-700/50 dark:bg-gray-800/95">
      {label && (
        <p className="mb-2.5 text-xs font-semibold uppercase tracking-wide text-gray-800 dark:text-gray-200">
          {label}
        </p>
      )}
      {payload.map((e, i) => (
        <div key={i} className="flex items-center justify-between gap-4 py-0.5">
          <div className="flex items-center gap-2">
            <div
              className="h-2.5 w-2.5 shrink-0 rounded-full ring-2 ring-white/50 dark:ring-gray-700/50"
              style={{ background: e.color }}
            />
            <span className="text-xs text-gray-500 dark:text-gray-400">
              {e.name}
            </span>
          </div>
          <span className="text-sm font-bold tabular-nums text-gray-900 dark:text-white">
            {typeof e.value === "number" ? e.value.toLocaleString() : e.value}
          </span>
        </div>
      ))}
    </div>
  );
}

const ACTION_COLORS = {
  CREATED: "#10b981",
  UPDATED: "#3b82f6",
  DELETED: "#ef4444",
  ASSIGNED: "#8b5cf6",
  ESCALATED: "#f59e0b",
  RESOLVED: "#0ea5e9",
  CLOSED: "#64748b",
  COMMENTED: "#6366f1",
  STATUS_CHANGED: "#f97316",
  USER_LOGIN: "#22c55e",
};

const ENTITY_COLORS = [
  "#0ea5e9",
  "#10b981",
  "#f59e0b",
  "#8b5cf6",
  "#ef4444",
  "#06b6d4",
  "#f97316",
  "#ec4899",
];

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
    auditService
      .getAuditStats()
      .then(setStats)
      .catch(() => {});
  }, []);

  // Load company users when company selected (for filtering)
  useEffect(() => {
    if (!selectedCompany?.id) {
      setCompanyUserEmails(new Set());
      return;
    }
    companyService
      .getCompanyUsers(selectedCompany.id)
      .then((users) => {
        const emails = new Set();
        (users || []).forEach((u) => {
          if (u.email) emails.add(u.email.toLowerCase());
          if (u.username) emails.add(u.username.toLowerCase());
          if (u.userPrincipalName)
            emails.add(u.userPrincipalName.toLowerCase());
        });
        setCompanyUserEmails(emails);
      })
      .catch(() => setCompanyUserEmails(new Set()));
  }, [selectedCompany]);

  // ── Chart data from stats ────────────────────────────────────────────────
  const actionChartData = useMemo(() => {
    if (!stats?.auditsByAction) return [];
    return Object.entries(stats.auditsByAction)
      .map(([name, value]) => ({
        name: name.replace(/_/g, " "),
        value,
        fill: ACTION_COLORS[name] || COLORS.primary,
      }))
      .sort((a, b) => b.value - a.value);
  }, [stats]);

  const entityChartData = useMemo(() => {
    if (!stats?.auditsByEntityType) return [];
    return Object.entries(stats.auditsByEntityType)
      .map(([name, value], i) => ({
        name,
        value,
        fill: ENTITY_COLORS[i % ENTITY_COLORS.length],
      }))
      .sort((a, b) => b.value - a.value);
  }, [stats]);

  const dailyChartData = useMemo(() => {
    if (!stats?.auditsByDay) return [];
    return Object.entries(stats.auditsByDay)
      .sort(([a], [b]) => a.localeCompare(b))
      .slice(-14) // last 14 days
      .map(([date, count]) => ({
        date: new Date(date).toLocaleDateString("en-US", {
          month: "short",
          day: "numeric",
        }),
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
      const filtered = auditLogs.filter((l) => l.ticketNumber === ticketNumber);
      setTicketTimelineData(filtered);
    } finally {
      setLoadingTimeline(false);
    }
  };

  // Selection helpers
  const toggleSelect = (id) => {
    setSelectedIds((prev) => {
      const next = new Set(prev);
      next.has(id) ? next.delete(id) : next.add(id);
      return next;
    });
  };

  const toggleSelectAll = () => {
    if (selectedIds.size === displayedLogs.length && displayedLogs.length > 0) {
      setSelectedIds(new Set());
    } else {
      setSelectedIds(new Set(displayedLogs.map((l) => l.id)));
    }
  };

  const clearSelection = () => setSelectedIds(new Set());

  // Bulk delete selected audits
  const handleBulkDelete = async () => {
    if (selectedIds.size === 0) return;
    if (
      !window.confirm(
        `Delete ${selectedIds.size} selected audit log(s)? This cannot be undone.`,
      )
    )
      return;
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
        ["ID", log.id || "—"],
        ["Action", log.action || "—"],
        ["User", log.userName || "—"],
        ["Timestamp", formatDate(log.timestamp || log.createdAt)],
        ["Entity Type", log.entityType || "—"],
        ["Entity ID", log.entityId || "—"],
        ["Service", log.serviceName || "—"],
        ["IP Address", log.ipAddress || "—"],
        ["Ticket #", log.ticketNumber || "—"],
        ["Details", log.details || log.description || "—"],
        ["Old Value", log.oldValue || "—"],
        ["New Value", log.newValue || "—"],
      ],
      styles: { fontSize: 9 },
      headStyles: { fillColor: [32, 123, 167] },
      columnStyles: { 0: { fontStyle: "bold", cellWidth: 40 } },
    });
    doc.save(`audit-${log.id || "log"}.pdf`);
  };

  // Export all currently visible audits as PDF
  const exportAllPdf = () => {
    const logsToExport =
      selectedIds.size > 0
        ? displayedLogs.filter((l) => selectedIds.has(l.id))
        : displayedLogs;
    if (logsToExport.length === 0) {
      toast.error("No logs to export");
      return;
    }
    const doc = new jsPDF({ orientation: "landscape" });
    doc.setFontSize(16);
    doc.text("VegaOps — Audit Logs", 14, 18);
    doc.setFontSize(10);
    doc.setTextColor(100);
    doc.text(
      `Generated: ${new Date().toLocaleString()} · ${logsToExport.length} record(s)`,
      14,
      26,
    );
    doc.setTextColor(0);
    autoTable(doc, {
      startY: 32,
      head: [["Timestamp", "User", "Action", "Entity", "Service", "Details"]],
      body: logsToExport.map((l) => [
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
        "DESC",
      );

      const logs = response.content || [];

      // Filter by search query if provided
      let filteredLogs = logs;
      if (searchQuery.trim()) {
        const query = searchQuery.toLowerCase();
        filteredLogs = logs.filter(
          (log) =>
            log.userName?.toLowerCase().includes(query) ||
            log.action?.toLowerCase().includes(query) ||
            log.details?.toLowerCase().includes(query) ||
            log.ticketNumber?.toLowerCase().includes(query),
        );
      }

      setAuditLogs(filteredLogs);
      setSelectedIds(new Set());

      setPagination((prev) => ({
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
    return new Date(dateString).toLocaleDateString("en-US", {
      month: "short",
      day: "numeric",
      year: "numeric",
      hour: "2-digit",
      minute: "2-digit",
      second: "2-digit",
    });
  };

  // ── Company-filtered logs ─────────────────────────────────────────────
  const displayedLogs = useMemo(() => {
    if (!selectedCompany || companyUserEmails.size === 0) return auditLogs;
    return auditLogs.filter((log) => {
      const email = (log.userEmail || log.userName || "").toLowerCase();
      return companyUserEmails.has(email);
    });
  }, [auditLogs, selectedCompany, companyUserEmails]);

  // Calculate stats for stat cards
  const totalAudits = pagination.totalElements || displayedLogs.length;
  const loginCount = displayedLogs.filter((l) =>
    l.action?.includes("LOGIN"),
  ).length;
  const createdCount = displayedLogs.filter(
    (l) => l.action === "CREATED",
  ).length;
  const updatedCount = displayedLogs.filter(
    (l) => l.action === "UPDATED",
  ).length;

  // Dialog Component for Viewing Log
  const ViewLogDialog = () => (
    <div
      className={`fixed inset-0 z-[9999] grid h-screen w-screen place-items-center bg-black/60 backdrop-blur-sm transition-opacity duration-300 ${viewModalOpen ? "pointer-events-auto opacity-100" : "pointer-events-none opacity-0"}`}
      onClick={() => setViewModalOpen(false)}
    >
      <div
        className="relative m-4 w-2/3 min-w-[50%] max-w-[60%] rounded-2xl border border-gray-200 bg-white shadow-2xl dark:border-gray-700 dark:bg-gray-900"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between border-b border-gray-200 p-6 dark:border-gray-700">
          <div className="flex items-center gap-3">
            <div className="rounded-xl bg-blue-50 p-2 dark:bg-blue-500/10">
              <DocumentTextIcon className="h-6 w-6 text-blue-600 dark:text-blue-400" />
            </div>
            <Typography
              variant="h5"
              className="font-bold text-gray-900 dark:text-white"
            >
              Audit Log Details
            </Typography>
          </div>
          <IconButton
            variant="text"
            onClick={() => setViewModalOpen(false)}
            className="dark:text-white"
          >
            <svg
              xmlns="http://www.w3.org/2000/svg"
              fill="none"
              viewBox="0 0 24 24"
              strokeWidth={2}
              stroke="currentColor"
              className="h-5 w-5"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                d="M6 18L18 6M6 6l12 12"
              />
            </svg>
          </IconButton>
        </div>
        <div className="max-h-[70vh] overflow-y-auto p-6">
          {viewLog && (
            <div className="flex flex-col gap-4">
              <div className="grid grid-cols-2 gap-4">
                e{" "}
                <div className="rounded-xl bg-gray-50 p-4 dark:bg-gray-800">
                  <Typography
                    variant="small"
                    className="mb-1 font-bold text-gray-500 dark:text-gray-400"
                  >
                    Action
                  </Typography>
                  <ActionBadge action={viewLog.action} />
                </div>
                <div className="rounded-xl bg-gray-50 p-4 dark:bg-gray-800">
                  <Typography
                    variant="small"
                    className="mb-1 font-bold text-gray-500 dark:text-gray-400"
                  >
                    Timestamp
                  </Typography>
                  <Typography className="text-sm dark:text-white">
                    {formatDate(viewLog.timestamp || viewLog.createdAt)}
                  </Typography>
                </div>
                <div className="rounded-xl bg-gray-50 p-4 dark:bg-gray-800">
                  <Typography
                    variant="small"
                    className="mb-1 font-bold text-gray-500 dark:text-gray-400"
                  >
                    User
                  </Typography>
                  <div className="flex items-center gap-2">
                    <div className="flex h-8 w-8 items-center justify-center rounded-full bg-gradient-to-br from-blue-500 to-blue-600 text-xs font-bold text-white">
                      {viewLog.userName?.charAt(0).toUpperCase() || "U"}
                    </div>
                    <Typography className="text-sm font-medium dark:text-white">
                      {viewLog.userName}
                    </Typography>
                  </div>
                </div>
                <div className="rounded-xl bg-gray-50 p-4 dark:bg-gray-800">
                  <Typography
                    variant="small"
                    className="mb-1 font-bold text-gray-500 dark:text-gray-400"
                  >
                    Entity
                  </Typography>
                  <Typography className="text-sm dark:text-white">
                    {viewLog.entityType || "N/A"} - {viewLog.entityId || "N/A"}
                  </Typography>
                </div>
                <div className="rounded-xl bg-gray-50 p-4 dark:bg-gray-800">
                  <Typography
                    variant="small"
                    className="mb-1 font-bold text-gray-500 dark:text-gray-400"
                  >
                    Service
                  </Typography>
                  <Typography className="text-sm dark:text-white">
                    {viewLog.serviceName || "N/A"}
                  </Typography>
                </div>
                <div className="rounded-xl bg-gray-50 p-4 dark:bg-gray-800">
                  <Typography
                    variant="small"
                    className="mb-1 font-bold text-gray-500 dark:text-gray-400"
                  >
                    IP Address
                  </Typography>
                  <Typography className="font-mono text-sm dark:text-white">
                    {viewLog.ipAddress || "N/A"}
                  </Typography>
                </div>
              </div>
              <div className="rounded-xl bg-gray-50 p-4 dark:bg-gray-800">
                <Typography
                  variant="small"
                  className="mb-2 font-bold text-gray-500 dark:text-gray-400"
                >
                  Description
                </Typography>
                <Typography className="text-sm dark:text-white">
                  {viewLog.description ||
                    viewLog.details ||
                    "No description provided."}
                </Typography>
              </div>
              {(viewLog.oldValue || viewLog.newValue) && (
                <div className="grid grid-cols-2 gap-4">
                  <div className="rounded-xl border border-red-200 bg-red-50 p-4 dark:border-red-500/20 dark:bg-red-500/10">
                    <Typography
                      variant="small"
                      className="mb-2 font-bold text-red-600 dark:text-red-400"
                    >
                      Old Value
                    </Typography>
                    <Typography className="font-mono text-sm text-red-700 dark:text-red-300">
                      {viewLog.oldValue || "null"}
                    </Typography>
                  </div>
                  <div className="rounded-xl border border-green-200 bg-green-50 p-4 dark:border-green-500/20 dark:bg-green-500/10">
                    <Typography
                      variant="small"
                      className="mb-2 font-bold text-green-600 dark:text-green-400"
                    >
                      New Value
                    </Typography>
                    <Typography className="font-mono text-sm text-green-700 dark:text-green-300">
                      {viewLog.newValue || "null"}
                    </Typography>
                  </div>
                </div>
              )}
              {viewLog.metadata && (
                <div className="rounded-xl border border-gray-800 bg-gray-900 p-4">
                  <Typography
                    variant="small"
                    className="mb-2 font-bold text-gray-500"
                  >
                    Metadata
                  </Typography>
                  <pre className="font-mono overflow-x-auto text-xs text-green-400">
                    {typeof viewLog.metadata === "string"
                      ? viewLog.metadata
                      : JSON.stringify(viewLog.metadata, null, 2)}
                  </pre>
                </div>
              )}
            </div>
          )}
        </div>
        <div className="flex items-center justify-between rounded-b-2xl border-t border-gray-200 bg-gray-50 p-4 dark:border-gray-700 dark:bg-gray-800">
          <Button
            variant="outlined"
            size="sm"
            color="blue"
            onClick={() => viewLog && exportAuditPdf(viewLog)}
            className="flex items-center gap-2 normal-case"
          >
            <ArrowDownTrayIcon className="h-4 w-4" /> Export PDF
          </Button>
          <Button
            variant="gradient"
            color="blue"
            onClick={() => setViewModalOpen(false)}
          >
            Close
          </Button>
        </div>
      </div>
    </div>
  );

  // Ticket Timeline Dialog
  const TicketTimelineDialog = () => (
    <div
      className={`fixed inset-0 z-[9999] grid h-screen w-screen place-items-center bg-black/60 backdrop-blur-sm transition-opacity duration-300 ${ticketTimelineOpen ? "pointer-events-auto opacity-100" : "pointer-events-none opacity-0"}`}
      onClick={() => setTicketTimelineOpen(false)}
    >
      <div
        className="relative m-4 flex max-h-[80vh] w-2/3 min-w-[50%] max-w-[60%] flex-col rounded-2xl border border-gray-200 bg-white shadow-2xl dark:border-gray-700 dark:bg-gray-900"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between border-b border-gray-200 p-6 dark:border-gray-700">
          <div className="flex items-center gap-3">
            <div className="rounded-xl bg-blue-50 p-2 dark:bg-blue-500/10">
              <ClipboardDocumentCheckIcon className="h-6 w-6 text-blue-600 dark:text-blue-400" />
            </div>
            <div>
              <Typography
                variant="h5"
                className="font-bold text-gray-900 dark:text-white"
              >
                Ticket Timeline
              </Typography>
              <Typography
                variant="small"
                className="text-gray-500 dark:text-gray-400"
              >
                {ticketTimelineNumber} - Complete audit history
              </Typography>
            </div>
          </div>
          <IconButton
            variant="text"
            onClick={() => setTicketTimelineOpen(false)}
            className="dark:text-white"
          >
            <svg
              xmlns="http://www.w3.org/2000/svg"
              fill="none"
              viewBox="0 0 24 24"
              strokeWidth={2}
              stroke="currentColor"
              className="h-5 w-5"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                d="M6 18L18 6M6 6l12 12"
              />
            </svg>
          </IconButton>
        </div>
        <div className="flex-1 overflow-y-auto p-6">
          {loadingTimeline ? (
            <div className="flex justify-center py-20">
              <Spinner className="h-8 w-8 text-blue-500" />
            </div>
          ) : ticketTimelineData.length === 0 ? (
            <div className="py-20 text-center">
              <DocumentTextIcon className="mx-auto mb-3 h-12 w-12 text-gray-300 dark:text-gray-600" />
              <Typography className="text-gray-500 dark:text-gray-400">
                No audit records found for this ticket.
              </Typography>
            </div>
          ) : (
            <div className="relative pl-8">
              <div className="absolute bottom-2 left-3 top-2 w-0.5 bg-gradient-to-b from-blue-500 via-blue-300 to-gray-200 dark:from-blue-400 dark:via-blue-800 dark:to-gray-700" />
              {ticketTimelineData.map((audit, index) => (
                <div
                  key={audit.id || index}
                  className="relative mb-8 last:mb-0"
                >
                  <div className="absolute -left-5 top-1 flex h-6 w-6 items-center justify-center rounded-full bg-blue-500 shadow-lg shadow-blue-500/30 ring-4 ring-white dark:ring-gray-900">
                    <div className="h-2 w-2 rounded-full bg-white" />
                  </div>
                  <div className="ml-4 rounded-xl border border-gray-200 bg-gray-50 p-4 shadow-sm transition-shadow hover:shadow-md dark:border-gray-700 dark:bg-gray-800">
                    <div className="mb-2 flex items-center justify-between">
                      <ActionBadge action={audit.action} />
                      <Typography
                        variant="small"
                        className="text-xs font-medium text-blue-500"
                      >
                        {formatDate(audit.timestamp || audit.createdAt)}
                      </Typography>
                    </div>
                    <Typography
                      variant="small"
                      className="mb-2 text-gray-700 dark:text-gray-300"
                    >
                      {audit.description ||
                        audit.details ||
                        "No details provided"}
                    </Typography>
                    <div className="flex items-center gap-2 border-t border-gray-200 pt-2 dark:border-gray-700">
                      <div className="flex h-6 w-6 items-center justify-center rounded-full bg-gradient-to-br from-blue-500 to-blue-600 text-[10px] font-bold text-white">
                        {audit.userName?.charAt(0).toUpperCase() || "U"}
                      </div>
                      <Typography
                        variant="small"
                        className="text-xs font-medium text-gray-600 dark:text-gray-400"
                      >
                        {audit.userName}
                      </Typography>
                      {audit.serviceName && (
                        <Chip
                          size="sm"
                          value={audit.serviceName}
                          className="ml-auto px-2 py-0.5 text-[10px]"
                        />
                      )}
                    </div>
                    {(audit.oldValue || audit.newValue) && (
                      <div className="mt-3 grid grid-cols-2 gap-2 border-t border-gray-200 pt-2 dark:border-gray-700">
                        <div className="rounded bg-red-50 p-2 text-xs dark:bg-red-500/10">
                          <span className="font-bold text-red-600 dark:text-red-400">
                            Before:
                          </span>
                          <span className="font-mono ml-1 text-gray-600 dark:text-gray-400">
                            {audit.oldValue || "N/A"}
                          </span>
                        </div>
                        <div className="rounded bg-green-50 p-2 text-xs dark:bg-green-500/10">
                          <span className="font-bold text-green-600 dark:text-green-400">
                            After:
                          </span>
                          <span className="font-mono ml-1 text-gray-600 dark:text-gray-400">
                            {audit.newValue || "N/A"}
                          </span>
                        </div>
                      </div>
                    )}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
        <div className="flex justify-end rounded-b-2xl border-t border-gray-200 bg-gray-50 p-4 dark:border-gray-700 dark:bg-gray-800">
          <Button
            variant="gradient"
            color="blue"
            onClick={() => setTicketTimelineOpen(false)}
          >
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
      <div
        className={`relative flex flex-col items-start justify-between gap-4 transition-all duration-700 sm:flex-row sm:items-center ${mounted ? "translate-y-0 opacity-100" : "translate-y-4 opacity-0"}`}
      >
        <div>
          <Typography
            variant="h4"
            className="font-bold text-gray-900 dark:text-white"
          >
            Audit Logs
          </Typography>
          <Typography
            variant="small"
            className="mt-1 text-gray-500 dark:text-gray-400"
          >
            Track all system activities and changes
          </Typography>
        </div>
        <div className="flex gap-2">
          <Button
            variant="outlined"
            size="sm"
            onClick={exportAllPdf}
            className="flex items-center gap-2 rounded-xl border-gray-300 text-gray-600 hover:bg-gray-50 dark:border-gray-600 dark:text-gray-300 dark:hover:bg-gray-700"
          >
            <ArrowDownTrayIcon className="h-4 w-4" />
            {selectedIds.size > 0
              ? `Export (${selectedIds.size})`
              : "Export PDF"}
          </Button>
        </div>
      </div>

      {/* Stats Cards */}
      <div className="grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-4">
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
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
          {/* Audit Activity Over Time — gradient area */}
          <GlassCard className="lg:col-span-8">
            <div className="flex items-center justify-between border-b border-gray-200 p-5 dark:border-gray-800">
              <div className="flex items-center gap-2">
                <span className="inline-block h-5 w-1 rounded-full bg-[#0ea5e9]" />
                <Typography
                  variant="small"
                  className="text-sm font-bold text-gray-900 dark:text-white"
                >
                  Audit Activity — Last 14 Days
                </Typography>
              </div>
              {dailyChartData.length > 0 && (
                <span className="text-xs font-medium tabular-nums text-gray-400">
                  {dailyChartData
                    .reduce((s, d) => s + d.count, 0)
                    .toLocaleString()}{" "}
                  events
                </span>
              )}
            </div>
            <div className="p-5">
              {dailyChartData.length > 0 ? (
                <ResponsiveContainer width="100%" height={260}>
                  <AreaChart
                    data={dailyChartData}
                    margin={{ top: 8, right: 8, bottom: 4, left: 0 }}
                  >
                    <defs>
                      <linearGradient
                        id="auditGrad"
                        x1="0"
                        y1="0"
                        x2="0"
                        y2="1"
                      >
                        <stop
                          offset="0%"
                          stopColor={COLORS.primary}
                          stopOpacity={0.35}
                        />
                        <stop
                          offset="100%"
                          stopColor={COLORS.primary}
                          stopOpacity={0}
                        />
                      </linearGradient>
                    </defs>
                    <CartesianGrid
                      strokeDasharray="3 3"
                      stroke="rgba(100,116,139,0.08)"
                    />
                    <XAxis
                      dataKey="date"
                      stroke="#94a3b8"
                      fontSize={11}
                      tickLine={false}
                      axisLine={false}
                    />
                    <YAxis
                      stroke="#94a3b8"
                      fontSize={11}
                      tickLine={false}
                      axisLine={false}
                      allowDecimals={false}
                    />
                    <RTooltip content={<ChartTip />} />
                    <Area
                      type="monotone"
                      dataKey="count"
                      name="Events"
                      stroke={COLORS.primary}
                      fill="url(#auditGrad)"
                      strokeWidth={2.5}
                      dot={{
                        r: 3,
                        fill: COLORS.primary,
                        strokeWidth: 2,
                        stroke: "#fff",
                      }}
                      activeDot={{ r: 6, strokeWidth: 3, stroke: "#fff" }}
                    />
                  </AreaChart>
                </ResponsiveContainer>
              ) : (
                <div className="flex h-[260px] items-center justify-center text-sm text-gray-400">
                  No daily data available
                </div>
              )}
            </div>
          </GlassCard>

          {/* Actions Breakdown — donut with center stat + legend */}
          <GlassCard className="lg:col-span-4">
            <div className="border-b border-gray-200 p-5 dark:border-gray-800">
              <div className="flex items-center gap-2">
                <span className="inline-block h-5 w-1 rounded-full bg-[#8b5cf6]" />
                <Typography
                  variant="small"
                  className="text-sm font-bold text-gray-900 dark:text-white"
                >
                  Actions Breakdown
                </Typography>
              </div>
            </div>
            <div className="flex flex-col items-center p-5">
              {actionChartData.length > 0 ? (
                <>
                  <div className="relative">
                    <ResponsiveContainer width={200} height={200}>
                      <PieChart>
                        <Pie
                          data={actionChartData}
                          cx="50%"
                          cy="50%"
                          innerRadius={62}
                          outerRadius={90}
                          paddingAngle={3}
                          dataKey="value"
                          strokeWidth={0}
                        >
                          {actionChartData.map((e, i) => (
                            <Cell key={i} fill={e.fill} />
                          ))}
                        </Pie>
                        <RTooltip content={<ChartTip />} />
                      </PieChart>
                    </ResponsiveContainer>
                    <div className="absolute inset-0 flex flex-col items-center justify-center">
                      <span className="text-2xl font-extrabold text-gray-900 dark:text-white">
                        {actionChartData.reduce((s, d) => s + d.value, 0)}
                      </span>
                      <span className="text-[9px] font-medium uppercase tracking-wider text-gray-400">
                        Actions
                      </span>
                    </div>
                  </div>
                  <div className="mt-3 flex flex-wrap justify-center gap-x-3 gap-y-1">
                    {actionChartData.slice(0, 6).map((e, i) => (
                      <div key={i} className="flex items-center gap-1.5">
                        <div
                          className="h-2 w-2 rounded-full"
                          style={{ background: e.fill }}
                        />
                        <span className="text-[10px] text-gray-500 dark:text-gray-400">
                          {e.name}
                        </span>
                        <span className="text-[10px] font-bold text-gray-700 dark:text-gray-300">
                          {e.value}
                        </span>
                      </div>
                    ))}
                  </div>
                </>
              ) : (
                <div className="flex h-[220px] items-center justify-center text-sm text-gray-400">
                  No action data available
                </div>
              )}
            </div>
          </GlassCard>
        </div>

        {/* ── ROW 2: Entity Types (progress bars) + Hourly Pattern ────── */}
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
          {/* Entity Type — styled progress bars */}
          <GlassCard className="lg:col-span-5">
            <div className="border-b border-gray-200 p-5 dark:border-gray-800">
              <div className="flex items-center gap-2">
                <span className="inline-block h-5 w-1 rounded-full bg-[#10b981]" />
                <Typography
                  variant="small"
                  className="text-sm font-bold text-gray-900 dark:text-white"
                >
                  By Entity Type
                </Typography>
              </div>
            </div>
            <div className="space-y-3 p-5">
              {entityChartData.length > 0 ? (
                entityChartData.map((d, i) => {
                  const max = Math.max(
                    ...entityChartData.map((x) => x.value),
                    1,
                  );
                  const pct = Math.round((d.value / max) * 100);
                  return (
                    <div key={i}>
                      <div className="mb-1.5 flex items-center justify-between">
                        <span className="flex items-center gap-1.5 text-xs font-medium text-gray-600 dark:text-gray-400">
                          <span
                            className="h-2 w-2 rounded-sm"
                            style={{ background: d.fill }}
                          />
                          {d.name}
                        </span>
                        <div className="flex items-center gap-2">
                          <span className="text-xs font-bold tabular-nums text-gray-800 dark:text-gray-200">
                            {d.value}
                          </span>
                          <span className="text-[10px] tabular-nums text-gray-400">
                            {pct}%
                          </span>
                        </div>
                      </div>
                      <div className="h-2.5 w-full overflow-hidden rounded-full bg-gray-100 dark:bg-gray-800">
                        <div
                          className="h-full rounded-full transition-all duration-1000 ease-out"
                          style={{
                            width: `${pct}%`,
                            background: `linear-gradient(90deg, ${d.fill}cc, ${d.fill})`,
                          }}
                        />
                      </div>
                    </div>
                  );
                })
              ) : (
                <div className="flex h-[220px] items-center justify-center text-sm text-gray-400">
                  No entity data available
                </div>
              )}
            </div>
          </GlassCard>

          {/* Hourly Activity — gradient area with pulse line */}
          <GlassCard className="lg:col-span-7">
            <div className="flex items-center justify-between border-b border-gray-200 p-5 dark:border-gray-800">
              <div className="flex items-center gap-2">
                <span className="inline-block h-5 w-1 rounded-full bg-[#f59e0b]" />
                <Typography
                  variant="small"
                  className="text-sm font-bold text-gray-900 dark:text-white"
                >
                  Activity by Hour of Day
                </Typography>
              </div>
              {hourlyChartData.length > 0 &&
                (() => {
                  const peak = hourlyChartData.reduce(
                    (max, d) => (d.count > max.count ? d : max),
                    hourlyChartData[0],
                  );
                  return (
                    <span className="text-[11px] text-gray-400">
                      Peak:{" "}
                      <strong className="text-gray-600 dark:text-gray-300">
                        {peak.hour}
                      </strong>
                    </span>
                  );
                })()}
            </div>
            <div className="p-5">
              {hourlyChartData.length > 0 ? (
                <ResponsiveContainer width="100%" height={240}>
                  <ComposedChart
                    data={hourlyChartData}
                    margin={{ top: 8, right: 8, bottom: 4, left: 0 }}
                  >
                    <defs>
                      <linearGradient
                        id="hourlyGrad"
                        x1="0"
                        y1="0"
                        x2="0"
                        y2="1"
                      >
                        <stop
                          offset="0%"
                          stopColor={COLORS.purple}
                          stopOpacity={0.25}
                        />
                        <stop
                          offset="100%"
                          stopColor={COLORS.purple}
                          stopOpacity={0}
                        />
                      </linearGradient>
                    </defs>
                    <CartesianGrid
                      strokeDasharray="3 3"
                      stroke="rgba(100,116,139,0.08)"
                    />
                    <XAxis
                      dataKey="hour"
                      stroke="#94a3b8"
                      fontSize={10}
                      tickLine={false}
                      axisLine={false}
                      interval={2}
                    />
                    <YAxis
                      stroke="#94a3b8"
                      fontSize={11}
                      tickLine={false}
                      axisLine={false}
                      allowDecimals={false}
                    />
                    <RTooltip content={<ChartTip />} />
                    <Area
                      type="monotone"
                      dataKey="count"
                      name="Events"
                      fill="url(#hourlyGrad)"
                      stroke="none"
                    />
                    <Line
                      type="monotone"
                      dataKey="count"
                      name="Events"
                      stroke={COLORS.purple}
                      strokeWidth={2.5}
                      dot={{
                        r: 3,
                        fill: COLORS.purple,
                        strokeWidth: 2,
                        stroke: "#fff",
                      }}
                      activeDot={{ r: 6, strokeWidth: 3, stroke: "#fff" }}
                    />
                  </ComposedChart>
                </ResponsiveContainer>
              ) : (
                <div className="flex h-[240px] items-center justify-center text-sm text-gray-400">
                  No hourly data available
                </div>
              )}
            </div>
          </GlassCard>
        </div>
      </div>

      {/* Activity History Card */}
      <GlassCard
        className={`transition-all delay-500 duration-700 ${mounted ? "translate-y-0 opacity-100" : "translate-y-4 opacity-0"}`}
      >
        {/* Card Header */}
        <div className="border-b border-gray-200 p-6 dark:border-gray-700">
          <div className="flex flex-col items-start justify-between gap-4 sm:flex-row sm:items-center">
            <div className="flex items-center gap-3">
              <div className="rounded-xl bg-blue-50 p-2 dark:bg-blue-500/10">
                <ClipboardDocumentCheckIcon className="h-5 w-5 text-blue-600 dark:text-blue-400" />
              </div>
              <div>
                <Typography
                  variant="h6"
                  className="font-bold text-gray-900 dark:text-white"
                >
                  Activity History
                </Typography>
                <Typography
                  variant="small"
                  className="text-gray-500 dark:text-gray-400"
                >
                  {pagination.totalElements} total records
                </Typography>
              </div>
            </div>

            <div className="flex w-full items-center gap-3 sm:w-auto">
              <select
                className="rounded-lg border border-gray-200 bg-white p-2 text-xs font-bold outline-none transition-all focus:border-blue-500 dark:border-gray-700 dark:bg-gray-800 dark:text-white"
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
                  className="w-full rounded-lg border border-gray-200 bg-white py-2 pl-10 pr-4 text-sm text-gray-900 placeholder-gray-400 transition-all focus:border-blue-500 focus:outline-none dark:border-gray-700 dark:bg-gray-800 dark:text-white"
                />
                <MagnifyingGlassIcon className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-gray-400" />
              </div>
              <Tooltip content="Refresh">
                <IconButton
                  variant="text"
                  onClick={fetchAudits}
                  className="dark:text-gray-300"
                >
                  <ArrowPathIcon
                    className={`h-4 w-4 ${loading ? "animate-spin" : ""}`}
                  />
                </IconButton>
              </Tooltip>
            </div>
          </div>
        </div>

        {/* Bulk-action toolbar — visible when rows are selected */}
        {selectedIds.size > 0 && (
          <div className="mx-6 mb-0 mt-4 flex items-center justify-between rounded-xl border border-red-200 bg-red-50 px-4 py-2.5 dark:border-red-500/20 dark:bg-red-500/10">
            <Typography
              variant="small"
              className="text-sm font-semibold text-red-700 dark:text-red-400"
            >
              {selectedIds.size} log{selectedIds.size !== 1 ? "s" : ""} selected
            </Typography>
            <div className="flex items-center gap-2">
              <button
                onClick={clearSelection}
                className="rounded-lg px-3 py-1.5 text-xs text-gray-500 transition-colors hover:bg-gray-100 hover:text-gray-700 dark:text-gray-400 dark:hover:bg-gray-800 dark:hover:text-gray-200"
              >
                Clear selection
              </button>
              <button
                onClick={handleBulkDelete}
                disabled={bulkDeleting}
                className="flex items-center gap-1.5 rounded-lg bg-red-600 px-3 py-1.5 text-xs font-semibold text-white transition-colors hover:bg-red-700 disabled:opacity-50"
              >
                {bulkDeleting ? (
                  <span className="h-3 w-3 animate-spin rounded-full border-2 border-white/30 border-t-white" />
                ) : (
                  <TrashIcon className="h-3.5 w-3.5" />
                )}
                Delete {selectedIds.size} selected
              </button>
            </div>
          </div>
        )}

        {/* Table */}
        <div className="overflow-x-auto">
          <table className="w-full min-w-[800px]">
            <thead>
              <tr className="border-b border-gray-200 bg-gray-50 dark:border-gray-700 dark:bg-gray-800">
                {/* Select-all checkbox */}
                <th className="w-10 py-4 pl-6 pr-2">
                  <input
                    type="checkbox"
                    checked={
                      displayedLogs.length > 0 &&
                      selectedIds.size === displayedLogs.length
                    }
                    ref={(el) => {
                      if (el)
                        el.indeterminate =
                          selectedIds.size > 0 &&
                          selectedIds.size < displayedLogs.length;
                    }}
                    onChange={toggleSelectAll}
                    className="h-4 w-4 cursor-pointer rounded border-gray-300 accent-blue-600"
                  />
                </th>
                {[
                  "Timestamp",
                  "User",
                  "Action",
                  "Ticket",
                  "Details",
                  "Actions",
                ].map((el) => (
                  <th key={el} className="px-6 py-4 text-left">
                    <Typography
                      variant="small"
                      className="text-xs font-bold uppercase tracking-wider text-gray-500 dark:text-gray-400"
                    >
                      {el}
                    </Typography>
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <tr>
                  <td colSpan="7" className="py-16 text-center">
                    <div className="flex flex-col items-center gap-4">
                      <Spinner className="h-8 w-8 text-blue-500" />
                      <Typography className="text-gray-500 dark:text-gray-400">
                        Loading audit logs...
                      </Typography>
                    </div>
                  </td>
                </tr>
              ) : displayedLogs.length === 0 ? (
                <tr>
                  <td colSpan="7" className="py-16 text-center">
                    <div className="flex flex-col items-center gap-3">
                      <DocumentTextIcon className="h-12 w-12 text-gray-300 dark:text-gray-600" />
                      <Typography className="text-gray-500 dark:text-gray-400">
                        No audit logs found
                      </Typography>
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
                      className={`group transition-colors hover:bg-gray-50 dark:hover:bg-gray-700 ${isSelected ? "dark:bg-blue-950 bg-blue-50/60" : ""}`}
                    >
                      {/* Row checkbox */}
                      <td
                        className={`py-4 pl-6 pr-2 ${key === displayedLogs.length - 1 ? "" : "border-b border-gray-100 dark:border-gray-700"}`}
                      >
                        <input
                          type="checkbox"
                          checked={isSelected}
                          onChange={() => toggleSelect(log.id)}
                          className="h-4 w-4 cursor-pointer rounded border-gray-300 accent-blue-600"
                        />
                      </td>
                      <td className={cellClass}>
                        <div className="flex items-center gap-2">
                          <ClockIcon className="h-4 w-4 text-gray-400" />
                          <Typography
                            variant="small"
                            className="text-gray-600 dark:text-gray-400"
                          >
                            {formatDate(log.timestamp || log.createdAt)}
                          </Typography>
                        </div>
                      </td>
                      <td className={cellClass}>
                        <div className="flex items-center gap-2">
                          <div className="flex h-8 w-8 items-center justify-center rounded-full bg-gradient-to-br from-blue-500 to-blue-600 text-xs font-bold text-white">
                            {log.userName?.charAt(0).toUpperCase() || "U"}
                          </div>
                          <Typography
                            variant="small"
                            className="font-semibold text-gray-900 dark:text-white"
                          >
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
                            className="cursor-pointer font-medium text-blue-600 transition-colors hover:text-blue-800 hover:underline dark:text-blue-400 dark:hover:text-blue-300"
                            onClick={() =>
                              handleViewTicketTimeline(
                                log.ticketNumber,
                                log.entityId || log.ticketId,
                              )
                            }
                          >
                            {log.ticketNumber}
                          </Typography>
                        ) : (
                          <Typography variant="small" className="text-gray-400">
                            -
                          </Typography>
                        )}
                      </td>
                      <td className={cellClass}>
                        <Typography
                          variant="small"
                          className="max-w-sm truncate text-gray-600 dark:text-gray-400"
                        >
                          {log.details || log.description || "-"}
                        </Typography>
                      </td>
                      <td className={cellClass}>
                        <div className="flex items-center gap-1 opacity-0 transition-opacity group-hover:opacity-100">
                          <Tooltip content="View details">
                            <IconButton
                              variant="text"
                              size="sm"
                              className="dark:text-gray-400"
                              onClick={() => handleViewLog(log)}
                            >
                              <EyeIcon className="h-4 w-4" />
                            </IconButton>
                          </Tooltip>
                          <Tooltip content="Export PDF">
                            <IconButton
                              variant="text"
                              size="sm"
                              className="dark:text-gray-400"
                              onClick={() => exportAuditPdf(log)}
                            >
                              <ArrowDownTrayIcon className="h-4 w-4" />
                            </IconButton>
                          </Tooltip>
                          <Tooltip content="Delete log">
                            <IconButton
                              variant="text"
                              size="sm"
                              color="red"
                              onClick={async () => {
                                if (window.confirm("Delete this audit log?")) {
                                  try {
                                    await auditService.deleteAudit(log.id);
                                    toast.success("Audit log deleted");
                                    fetchAudits();
                                  } catch (error) {
                                    toast.error("Failed to delete audit log");
                                  }
                                }
                              }}
                            >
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
          <div className="flex flex-col items-center justify-between gap-3 border-t border-gray-200 px-6 py-4 dark:border-gray-700 sm:flex-row">
            <p className="order-2 text-xs text-gray-500 dark:text-gray-400 sm:order-1">
              Showing{" "}
              <span className="font-semibold text-gray-700 dark:text-gray-200">
                {pagination.page * pagination.size + 1}–
                {Math.min(
                  (pagination.page + 1) * pagination.size,
                  pagination.totalElements,
                )}
              </span>{" "}
              of{" "}
              <span className="font-semibold text-gray-700 dark:text-gray-200">
                {pagination.totalElements}
              </span>{" "}
              records
            </p>
            <div className="order-1 flex items-center gap-1 sm:order-2">
              <button
                disabled={pagination.page === 0}
                onClick={() =>
                  setPagination((p) => ({ ...p, page: p.page - 1 }))
                }
                className="flex items-center gap-1 rounded-lg border border-gray-200 bg-white px-3 py-1.5 text-xs font-medium text-gray-600 transition-colors hover:bg-gray-50 disabled:cursor-not-allowed disabled:opacity-40 dark:border-gray-700 dark:bg-gray-800 dark:text-gray-300 dark:hover:bg-gray-700"
              >
                ← Prev
              </button>
              {(() => {
                const total = pagination.totalPages;
                const cur = pagination.page;
                const pages = [];
                if (total <= 7) {
                  for (let i = 0; i < total; i++) pages.push(i);
                } else {
                  pages.push(0);
                  if (cur > 2) pages.push("…");
                  for (
                    let i = Math.max(1, cur - 1);
                    i <= Math.min(total - 2, cur + 1);
                    i++
                  )
                    pages.push(i);
                  if (cur < total - 3) pages.push("…");
                  pages.push(total - 1);
                }
                return pages.map((p, idx) =>
                  p === "…" ? (
                    <span
                      key={`e-${idx}`}
                      className="px-2 py-1.5 text-xs text-gray-400 dark:text-gray-500"
                    >
                      …
                    </span>
                  ) : (
                    <button
                      key={p}
                      onClick={() =>
                        setPagination((prev) => ({ ...prev, page: p }))
                      }
                      className={`h-8 w-8 rounded-lg text-xs font-semibold transition-all ${
                        p === cur
                          ? "text-white"
                          : "border border-gray-200 bg-white text-gray-600 hover:bg-gray-50 dark:border-gray-700 dark:bg-gray-800 dark:text-gray-300 dark:hover:bg-gray-700"
                      }`}
                      style={
                        p === cur
                          ? {
                              background:
                                "linear-gradient(135deg,#0ea5e9,#0284c7)",
                              boxShadow: "0 2px 8px rgba(2,132,199,0.35)",
                            }
                          : {}
                      }
                    >
                      {p + 1}
                    </button>
                  ),
                );
              })()}
              <button
                disabled={pagination.page >= pagination.totalPages - 1}
                onClick={() =>
                  setPagination((p) => ({ ...p, page: p.page + 1 }))
                }
                className="flex items-center gap-1 rounded-lg border border-gray-200 bg-white px-3 py-1.5 text-xs font-medium text-gray-600 transition-colors hover:bg-gray-50 disabled:cursor-not-allowed disabled:opacity-40 dark:border-gray-700 dark:bg-gray-800 dark:text-gray-300 dark:hover:bg-gray-700"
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
