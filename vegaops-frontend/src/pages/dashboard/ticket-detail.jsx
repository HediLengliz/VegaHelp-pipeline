import React, { useState, useEffect, useCallback } from "react";
import { useParams, useNavigate } from "react-router-dom";
import { Spinner, Avatar } from "@material-tailwind/react";
import {
  ArrowLeftIcon,
  HashtagIcon,
  UserIcon,
  CalendarIcon,
  ClockIcon,
  FolderIcon,
  GlobeAltIcon,
  PencilIcon,
  CheckCircleIcon,
  ArrowUturnLeftIcon,
  XMarkIcon,
  PlusIcon,
  ChatBubbleLeftRightIcon,
  ClipboardDocumentListIcon,
  PaperAirplaneIcon,
  ExclamationTriangleIcon,
  FlagIcon,
  DocumentTextIcon,
  TagIcon,
  ShieldExclamationIcon,
  BuildingOfficeIcon,
  MapPinIcon,
  PhoneIcon,
  ArrowPathIcon,
  LinkIcon,
  BoltIcon,
  WrenchScrewdriverIcon,
} from "@heroicons/react/24/outline";
import { CheckCircleIcon as CheckCircleSolid } from "@heroicons/react/24/solid";
import { ticketService } from "@/services/ticketService";
import { commentService } from "@/services/commentService";
import { slaService } from "@/services/slaService";
import { useAuth } from "@/contexts/AuthContext";
import { toast } from "react-toastify";

// ─── Status config ────────────────────────────────────────────────────────────
const STATUS_CFG = {
  // Active
  NEW: {
    bg: "bg-blue-50 dark:bg-blue-900/30",
    border: "border-blue-400 dark:border-blue-500",
    text: "text-blue-700 dark:text-blue-300",
    dot: "bg-blue-500",
    icon: PlusIcon,
  },
  UNASSIGNED: {
    bg: "bg-gray-100 dark:bg-gray-700",
    border: "border-gray-400 dark:border-gray-500",
    text: "text-gray-700 dark:text-gray-300",
    dot: "bg-gray-400",
    icon: ClockIcon,
  },
  ASSIGNED: {
    bg: "bg-emerald-50 dark:bg-emerald-900/30",
    border: "border-emerald-400 dark:border-emerald-500",
    text: "text-emerald-700 dark:text-emerald-300",
    dot: "bg-emerald-500",
    icon: CheckCircleIcon,
  },
  WORK_IN_PROGRESS: {
    bg: "bg-amber-50 dark:bg-amber-900/30",
    border: "border-amber-400 dark:border-amber-500",
    text: "text-amber-700 dark:text-amber-300",
    dot: "bg-amber-500",
    icon: ClockIcon,
  },
  // Waiting / On Hold
  ON_HOLD: {
    bg: "bg-slate-100 dark:bg-slate-700/50",
    border: "border-slate-400 dark:border-slate-500",
    text: "text-slate-700 dark:text-slate-300",
    dot: "bg-slate-400",
    icon: ClockIcon,
  },
  CLIENT_UPDATED: {
    bg: "bg-sky-50 dark:bg-sky-900/30",
    border: "border-sky-400 dark:border-sky-500",
    text: "text-sky-700 dark:text-sky-300",
    dot: "bg-sky-400",
    icon: ClockIcon,
  },
  FOLLOW_UP: {
    bg: "bg-orange-50 dark:bg-orange-900/30",
    border: "border-orange-400 dark:border-orange-500",
    text: "text-orange-700 dark:text-orange-300",
    dot: "bg-orange-400",
    icon: ClockIcon,
  },
  FOLLOW_UP_01: {
    bg: "bg-orange-50 dark:bg-orange-900/30",
    border: "border-orange-400 dark:border-orange-500",
    text: "text-orange-700 dark:text-orange-300",
    dot: "bg-orange-400",
    icon: ClockIcon,
  },
  FOLLOW_UP_02: {
    bg: "bg-orange-50 dark:bg-orange-900/30",
    border: "border-orange-400 dark:border-orange-500",
    text: "text-orange-700 dark:text-orange-300",
    dot: "bg-orange-400",
    icon: ClockIcon,
  },
  FOLLOW_UP_03: {
    bg: "bg-orange-50 dark:bg-orange-900/30",
    border: "border-orange-400 dark:border-orange-500",
    text: "text-orange-700 dark:text-orange-300",
    dot: "bg-orange-400",
    icon: ClockIcon,
  },
  WAITING_CLIENT_RESPONSE: {
    bg: "bg-purple-50 dark:bg-purple-900/30",
    border: "border-purple-400 dark:border-purple-500",
    text: "text-purple-700 dark:text-purple-300",
    dot: "bg-purple-500",
    icon: ClockIcon,
  },
  WAITING_CLIENT_APPROVAL: {
    bg: "bg-purple-50 dark:bg-purple-900/30",
    border: "border-purple-400 dark:border-purple-500",
    text: "text-purple-700 dark:text-purple-300",
    dot: "bg-purple-500",
    icon: ClockIcon,
  },
  WAITING_CLIENT_VERIFICATION: {
    bg: "bg-purple-50 dark:bg-purple-900/30",
    border: "border-purple-400 dark:border-purple-500",
    text: "text-purple-700 dark:text-purple-300",
    dot: "bg-purple-500",
    icon: ClockIcon,
  },
  WAITING_3RD_PARTY_VENDOR: {
    bg: "bg-indigo-50 dark:bg-indigo-900/30",
    border: "border-indigo-400 dark:border-indigo-500",
    text: "text-indigo-700 dark:text-indigo-300",
    dot: "bg-indigo-500",
    icon: ClockIcon,
  },
  WAITING_PARTS_SPARES: {
    bg: "bg-indigo-50 dark:bg-indigo-900/30",
    border: "border-indigo-400 dark:border-indigo-500",
    text: "text-indigo-700 dark:text-indigo-300",
    dot: "bg-indigo-500",
    icon: ClockIcon,
  },
  WAITING_QUOTE_REQUEST_RMA: {
    bg: "bg-indigo-50 dark:bg-indigo-900/30",
    border: "border-indigo-400 dark:border-indigo-500",
    text: "text-indigo-700 dark:text-indigo-300",
    dot: "bg-indigo-500",
    icon: ClockIcon,
  },
  WAITING_TECH_NEXT_ACTION: {
    bg: "bg-indigo-50 dark:bg-indigo-900/30",
    border: "border-indigo-400 dark:border-indigo-500",
    text: "text-indigo-700 dark:text-indigo-300",
    dot: "bg-indigo-500",
    icon: ClockIcon,
  },
  // Scheduled
  SCHEDULED_MAINTENANCE: {
    bg: "bg-cyan-50 dark:bg-cyan-900/30",
    border: "border-cyan-400 dark:border-cyan-500",
    text: "text-cyan-700 dark:text-cyan-300",
    dot: "bg-cyan-500",
    icon: CalendarIcon,
  },
  SCHEDULED_ON_SITE: {
    bg: "bg-cyan-50 dark:bg-cyan-900/30",
    border: "border-cyan-400 dark:border-cyan-500",
    text: "text-cyan-700 dark:text-cyan-300",
    dot: "bg-cyan-500",
    icon: CalendarIcon,
  },
  SCHEDULED_ONBOARDING: {
    bg: "bg-cyan-50 dark:bg-cyan-900/30",
    border: "border-cyan-400 dark:border-cyan-500",
    text: "text-cyan-700 dark:text-cyan-300",
    dot: "bg-cyan-500",
    icon: CalendarIcon,
  },
  SCHEDULED_WITH_CLIENT: {
    bg: "bg-cyan-50 dark:bg-cyan-900/30",
    border: "border-cyan-400 dark:border-cyan-500",
    text: "text-cyan-700 dark:text-cyan-300",
    dot: "bg-cyan-500",
    icon: CalendarIcon,
  },
  SCHEDULED_WITH_VENDOR: {
    bg: "bg-cyan-50 dark:bg-cyan-900/30",
    border: "border-cyan-400 dark:border-cyan-500",
    text: "text-cyan-700 dark:text-cyan-300",
    dot: "bg-cyan-500",
    icon: CalendarIcon,
  },
  // Escalation
  ESCALATE_MANAGER_REVIEW: {
    bg: "bg-red-50 dark:bg-red-900/30",
    border: "border-red-400 dark:border-red-500",
    text: "text-red-700 dark:text-red-300",
    dot: "bg-red-500",
    icon: FlagIcon,
  },
  // Terminal
  RESOLVED: {
    bg: "bg-teal-50 dark:bg-teal-900/30",
    border: "border-teal-400 dark:border-teal-500",
    text: "text-teal-700 dark:text-teal-300",
    dot: "bg-teal-500",
    icon: CheckCircleIcon,
  },
  RESOLVED_NO_USER_RESPONSE: {
    bg: "bg-teal-50 dark:bg-teal-900/30",
    border: "border-teal-400 dark:border-teal-500",
    text: "text-teal-700 dark:text-teal-300",
    dot: "bg-teal-500",
    icon: CheckCircleIcon,
  },
  CLOSED: {
    bg: "bg-slate-100 dark:bg-slate-700/50",
    border: "border-slate-400 dark:border-slate-500",
    text: "text-slate-700 dark:text-slate-300",
    dot: "bg-slate-400",
    icon: XMarkIcon,
  },
  CANCELLED: {
    bg: "bg-rose-50 dark:bg-rose-900/30",
    border: "border-rose-400 dark:border-rose-500",
    text: "text-rose-700 dark:text-rose-300",
    dot: "bg-rose-500",
    icon: XMarkIcon,
  },
};

const PRIORITY_CFG = {
  CRITICAL: {
    gradient: "from-red-500 to-rose-600",
    bg: "bg-red-50 dark:bg-red-900/30",
    text: "text-red-700 dark:text-red-300",
    bar: "bg-red-500",
    pulse: true,
  },
  HIGH: {
    gradient: "from-orange-500 to-amber-600",
    bg: "bg-orange-50 dark:bg-orange-900/30",
    text: "text-orange-700 dark:text-orange-300",
    bar: "bg-orange-500",
    pulse: false,
  },
  MEDIUM: {
    gradient: "from-blue-500 to-cyan-600",
    bg: "bg-blue-50 dark:bg-blue-900/30",
    text: "text-blue-700 dark:text-blue-300",
    bar: "bg-blue-500",
    pulse: false,
  },
  LOW: {
    gradient: "from-emerald-500 to-teal-600",
    bg: "bg-emerald-50 dark:bg-emerald-900/30",
    text: "text-emerald-700 dark:text-emerald-300",
    bar: "bg-emerald-500",
    pulse: false,
  },
};

// ─── Ticket type badge ───────────────────────────────────────────────────────
const TICKET_TYPE_CFG = {
  INCIDENT: {
    icon: BoltIcon,
    bg: "bg-red-50 dark:bg-red-500/10",
    text: "text-red-700 dark:text-red-300",
    border: "border-red-200 dark:border-red-800",
    label: "Incident",
  },
  SERVICE_REQUEST: {
    icon: WrenchScrewdriverIcon,
    bg: "bg-violet-50 dark:bg-violet-500/10",
    text: "text-violet-700 dark:text-violet-300",
    border: "border-violet-200 dark:border-violet-800",
    label: "Service Request",
  },
};

function TicketTypeBadge({ type }) {
  const cfg = TICKET_TYPE_CFG[type];
  if (!cfg) return null;
  const Icon = cfg.icon;
  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1 text-xs font-bold uppercase tracking-wide ${cfg.bg} ${cfg.text} ${cfg.border}`}
    >
      <Icon className="h-3.5 w-3.5 shrink-0" />
      {cfg.label}
    </span>
  );
}

// ─── Status display labels ────────────────────────────────────────────────────
const STATUS_LABELS = {
  NEW: "New",
  UNASSIGNED: "Unassigned",
  ASSIGNED: "Assigned",
  WORK_IN_PROGRESS: "Work In Progress",
  ON_HOLD: "On Hold",
  CLIENT_UPDATED: "Client Updated",
  FOLLOW_UP: "Follow up",
  FOLLOW_UP_01: "Follow-up 01",
  FOLLOW_UP_02: "Follow-up 02",
  FOLLOW_UP_03: "Follow-up 03",
  WAITING_CLIENT_RESPONSE: "Waiting › Client Response",
  WAITING_CLIENT_APPROVAL: "Waiting › Client Approval",
  WAITING_CLIENT_VERIFICATION: "Waiting › Client Verification",
  WAITING_3RD_PARTY_VENDOR: "Waiting › 3rd Party Vendor",
  WAITING_PARTS_SPARES: "Waiting › Parts/Spares",
  WAITING_QUOTE_REQUEST_RMA: "Waiting › Quote Request/RMA",
  WAITING_TECH_NEXT_ACTION: "Waiting › Tech Next Action",
  SCHEDULED_MAINTENANCE: "Scheduled › Maintenance",
  SCHEDULED_ON_SITE: "Scheduled › On Site",
  SCHEDULED_ONBOARDING: "Scheduled › On/Off-boarding",
  SCHEDULED_WITH_CLIENT: "Scheduled › With Client",
  SCHEDULED_WITH_VENDOR: "Scheduled › With Vendor",
  ESCALATE_MANAGER_REVIEW: "Escalate › Manager Review",
  RESOLVED: "Resolved",
  RESOLVED_NO_USER_RESPONSE: "Resolved › No User Response",
  CLOSED: "Closed",
  CANCELLED: "Cancelled",
};

// ─── Small shared components ──────────────────────────────────────────────────

function StatusBadge({ status, statusDisplayName }) {
  const cfg = STATUS_CFG[status] || STATUS_CFG.NEW;
  const Icon = cfg.icon;
  const label =
    statusDisplayName || STATUS_LABELS[status] || status?.replace(/_/g, " ");
  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-xs font-semibold ${cfg.bg} ${cfg.border} ${cfg.text}`}
    >
      <Icon className="h-3.5 w-3.5" />
      {label}
    </span>
  );
}

function PriorityBadge({ priority }) {
  const cfg = PRIORITY_CFG[priority] || PRIORITY_CFG.MEDIUM;
  return (
    <span
      className={`inline-flex items-center gap-2 rounded-full px-3 py-1.5 text-xs font-bold ${cfg.bg} ${cfg.text}`}
    >
      <span
        className={`h-2 w-2 rounded-full bg-gradient-to-br ${cfg.gradient} ${cfg.pulse ? "animate-pulse" : ""}`}
      />
      {priority}
    </span>
  );
}

function MetaRow({ icon: Icon, label, children }) {
  return (
    <div className="flex items-start gap-3 border-b border-gray-100 py-3 last:border-0 dark:border-gray-700/60">
      <div className="mt-0.5 flex h-7 w-7 flex-shrink-0 items-center justify-center rounded-lg bg-gray-100 dark:bg-gray-700">
        <Icon className="h-3.5 w-3.5 text-gray-500 dark:text-gray-400" />
      </div>
      <div className="min-w-0 flex-1">
        <p className="mb-0.5 text-xs text-gray-500 dark:text-gray-400">
          {label}
        </p>
        <div className="text-sm font-medium text-gray-800 dark:text-gray-200">
          {children || (
            <span className="text-gray-400 dark:text-gray-500">—</span>
          )}
        </div>
      </div>
    </div>
  );
}

function SLABar({ label, breached, pct }) {
  const color = breached
    ? "bg-red-500"
    : pct > 80
      ? "bg-orange-500"
      : "bg-emerald-500";
  return (
    <div className="mb-3 last:mb-0">
      <div className="mb-1 flex items-center justify-between">
        <span className="text-xs text-gray-600 dark:text-gray-400">
          {label}
        </span>
        {breached ? (
          <span className="text-xs font-semibold text-red-600 dark:text-red-400">
            Breached
          </span>
        ) : (
          <span className="text-emerald-600 dark:text-emerald-400 text-xs font-semibold">
            On Track
          </span>
        )}
      </div>
      <div className="h-1.5 overflow-hidden rounded-full bg-gray-200 dark:bg-gray-700">
        <div
          className={`h-full rounded-full ${color} transition-all duration-500`}
          style={{ width: `${Math.min(100, pct || 0)}%` }}
        />
      </div>
    </div>
  );
}

function formatDate(d) {
  if (!d) return "—";
  return new Date(d).toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

function timeAgo(d) {
  if (!d) return "";
  const diff = Date.now() - new Date(d).getTime();
  const mins = Math.floor(diff / 60000);
  if (mins < 1) return "just now";
  if (mins < 60) return `${mins}m ago`;
  const hrs = Math.floor(mins / 60);
  if (hrs < 24) return `${hrs}h ago`;
  return `${Math.floor(hrs / 24)}d ago`;
}

// ─── Main Page ────────────────────────────────────────────────────────────────

export default function TicketDetailPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { user } = useAuth();

  const [ticket, setTicket] = useState(null);
  const [comments, setComments] = useState([]);
  const [sla, setSla] = useState(null);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState(null); // resolved after ticket loads
  const [newComment, setNewComment] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [actionLoading, setActionLoading] = useState(false);
  const [statusChanging, setStatusChanging] = useState(false);

  // SuperOps conversation data (fetched from portal via API)
  const [soConversations, setSoConversations] = useState([]);
  const [soNotes, setSoNotes] = useState([]);
  const [soLoading, setSoLoading] = useState(false);

  const load = useCallback(
    async (silent = false) => {
      if (!id) return;
      if (!silent) setLoading(true);
      try {
        const [detail, cmts, slaData] = await Promise.all([
          ticketService
            .getTicketDetail(id)
            .catch(() => ticketService.getTicketById(id).catch(() => null)),
          commentService.getComments(id).catch(() => []),
          slaService.getSlaStatus(id).catch(() => null),
        ]);
        setTicket(detail);
        setComments(cmts || []);
        setSla(slaData);
      } catch {
        toast.error("Failed to load ticket");
      } finally {
        setLoading(false);
      }
    },
    [id],
  );

  useEffect(() => {
    load();
  }, [load]);

  // Fetch SuperOps conversations + notes when the ticket is linked
  const loadSuperOpsData = useCallback(async (soTicketId, silent = false) => {
    if (!soTicketId) return;
    if (!silent) setSoLoading(true);
    try {
      const [convos, notes] = await Promise.all([
        ticketService.getSuperOpsConversations(soTicketId).catch(() => []),
        ticketService.getSuperOpsNotes(soTicketId).catch(() => []),
      ]);
      setSoConversations(convos);
      setSoNotes(notes);
    } catch {
      // silent fail — SuperOps data is supplementary
    } finally {
      setSoLoading(false);
    }
  }, []);

  // Load SuperOps data once we have the ticket and it's linked
  useEffect(() => {
    if (ticket?.superOpsTicketId) {
      loadSuperOpsData(ticket.superOpsTicketId);
    }
  }, [ticket?.superOpsTicketId, loadSuperOpsData]);

  // Set default tab once ticket loads
  useEffect(() => {
    if (ticket) {
      setActiveTab((prev) => (prev === null ? "so-content" : prev));
    }
  }, [!!ticket]);

  // Silent auto-refresh every 30s to pick up sync changes
  useEffect(() => {
    const interval = setInterval(() => {
      load(true);
    }, 30000);
    return () => clearInterval(interval);
  }, [load]);

  const handleStatusChange = async (newStatus) => {
    if (!newStatus || newStatus === ticket?.status) return;
    setStatusChanging(true);
    try {
      await ticketService.updateTicket(id, { status: newStatus });
      await load();
      toast.success(`Status changed to ${newStatus.replace(/_/g, " ")}`);
    } catch {
      toast.error("Failed to change status");
    } finally {
      setStatusChanging(false);
    }
  };

  const handleAddComment = async () => {
    if (!newComment.trim()) return;
    setSubmitting(true);
    try {
      await commentService.addComment(id, {
        content: newComment,
        isPublic: true,
      });
      const updated = await commentService.getComments(id);
      setComments(updated || []);
      setNewComment("");
      toast.success("Comment added");
    } catch {
      toast.error("Failed to add comment");
    } finally {
      setSubmitting(false);
    }
  };

  const handleStatusAction = async (action) => {
    setActionLoading(true);
    try {
      if (action === "resolve") {
        await ticketService.resolveTicket(id, "Resolved by staff");
      } else if (action === "close") {
        await ticketService.closeTicket(id);
      } else if (action === "reopen") {
        await ticketService.reopenTicket(id);
      }
      await load();
      toast.success(`Ticket ${action}d successfully`);
    } catch {
      toast.error(`Failed to ${action} ticket`);
    } finally {
      setActionLoading(false);
    }
  };

  if (loading) {
    return (
      <div className="flex min-h-[60vh] items-center justify-center">
        <div className="text-center">
          <div className="relative mb-4 inline-block">
            <div className="bg-sky-500/20 absolute inset-0 animate-pulse rounded-full blur-xl" />
            <Spinner className="text-sky-500 relative h-10 w-10" />
          </div>
          <p className="text-sm text-gray-500 dark:text-gray-400">
            Loading ticket…
          </p>
        </div>
      </div>
    );
  }

  if (!ticket) {
    return (
      <div className="flex min-h-[60vh] flex-col items-center justify-center gap-4">
        <ExclamationTriangleIcon className="h-12 w-12 text-gray-400" />
        <p className="font-medium text-gray-600 dark:text-gray-400">
          Ticket not found
        </p>
        <button
          onClick={() => navigate(-1)}
          className="text-sky-600 text-sm hover:underline"
        >
          ← Go back
        </button>
      </div>
    );
  }

  const statusCfg = STATUS_CFG[ticket.status] || STATUS_CFG.NEW;
  const priorityCfg = PRIORITY_CFG[ticket.priority] || PRIORITY_CFG.MEDIUM;
  const isClosed = [
    "CLOSED",
    "CANCELLED",
    "RESOLVED",
    "RESOLVED_NO_USER_RESPONSE",
  ].includes(ticket.status);

  // ── Derived SuperOps data per tab ─────────────────────────────────────────
  const soContent = soConversations.filter(
    (c) =>
      c.type === "DESCRIPTION" ||
      c.type === "REQ_REPLY" ||
      c.type === "TECH_REPLY",
  );
  const soSideConvos = soConversations.filter(
    (c) => c.type === "REQ_REPLY" || c.type === "TECH_REPLY",
  );
  const soUpdates = soConversations.filter(
    (c) => c.type === "REQ_NOTIFICATION" || c.type === "TECH_NOTIFICATION",
  );

  const hasSuperOps = !!ticket.superOpsTicketId;

  const TABS = [
    {
      id: "so-content",
      label: "Content",
      icon: DocumentTextIcon,
      count: soContent.length,
    },
    {
      id: "so-convos",
      label: "Conversations",
      icon: ChatBubbleLeftRightIcon,
      count: soSideConvos.length,
    },
    {
      id: "so-notes",
      label: "Notes",
      icon: ClipboardDocumentListIcon,
      count: soNotes.length,
    },
    {
      id: "so-updates",
      label: "Updates",
      icon: ArrowPathIcon,
      count: soUpdates.length,
    },
    {
      id: "comments",
      label: "Comments",
      icon: ChatBubbleLeftRightIcon,
      count: comments.length,
    },
  ];

  return (
    <div className="mx-auto max-w-6xl px-0 py-4">
      {/* ── Back nav ─────────────────────────────────────────────────────── */}
      <button
        onClick={() => navigate(-1)}
        className="hover:text-sky-600 dark:hover:text-sky-400 group mb-5 inline-flex items-center gap-2 text-sm text-gray-500 transition-colors dark:text-gray-400"
      >
        <ArrowLeftIcon className="h-4 w-4 transition-transform group-hover:-translate-x-0.5" />
        Back to Tickets
      </button>

      {/* ── Hero header ──────────────────────────────────────────────────── */}
      <div className="mb-5 overflow-hidden rounded-2xl border border-gray-200 bg-white shadow-sm dark:border-gray-700/60 dark:bg-gray-900/80">
        <div className={`h-1 bg-gradient-to-r ${priorityCfg.gradient}`} />
        <div className="p-5 lg:p-6">
          {/* Top row: badges + subject + actions */}
          <div className="flex flex-col gap-4 lg:flex-row lg:items-start">
            <div className="min-w-0 flex-1">
              <div className="mb-2 flex flex-wrap items-center gap-2">
                <TicketTypeBadge type={ticket.superOpsTicketType} />
                <span className="bg-sky-50 dark:bg-sky-900/30 border-sky-200 dark:border-sky-700/50 text-sky-700 dark:text-sky-300 font-mono inline-flex items-center gap-1 rounded-md border px-2 py-0.5 text-[11px] font-bold">
                  #{ticket.superOpsDisplayId || ticket.ticketNumber}
                </span>
                <StatusBadge
                  status={ticket.status}
                  statusDisplayName={ticket.statusDisplayName}
                />
                <PriorityBadge priority={ticket.priority} />
              </div>
              <h1 className="text-lg font-bold leading-tight text-gray-900 dark:text-white lg:text-xl">
                {ticket.subject}
              </h1>
            </div>

            {/* Modern action buttons */}
            <div className="flex shrink-0 items-center gap-2">
              <button
                onClick={() => navigate(`/dashboard/tickets/${id}/edit`)}
                className="inline-flex items-center gap-1.5 rounded-xl border border-gray-200 bg-white px-3.5 py-2 text-xs font-semibold text-gray-600 shadow-sm transition-all hover:bg-gray-50 dark:border-gray-600 dark:bg-gray-800 dark:text-gray-300 dark:hover:bg-gray-700"
              >
                <PencilIcon className="h-3.5 w-3.5" />
                Edit
              </button>
              {!isClosed && ticket.status !== "RESOLVED" && (
                <button
                  disabled={actionLoading}
                  onClick={() => handleStatusAction("resolve")}
                  className="bg-emerald-600 hover:bg-emerald-700 shadow-emerald-600/30 inline-flex items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-semibold text-white shadow-sm transition-all disabled:opacity-50"
                >
                  {actionLoading ? (
                    <Spinner className="h-3.5 w-3.5" />
                  ) : (
                    <CheckCircleSolid className="h-3.5 w-3.5" />
                  )}
                  Resolve
                </button>
              )}
              {ticket.status === "RESOLVED" && (
                <button
                  disabled={actionLoading}
                  onClick={() => handleStatusAction("close")}
                  className="bg-slate-600 hover:bg-slate-700 shadow-slate-600/30 inline-flex items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-semibold text-white shadow-sm transition-all disabled:opacity-50"
                >
                  {actionLoading ? (
                    <Spinner className="h-3.5 w-3.5" />
                  ) : (
                    <XMarkIcon className="h-3.5 w-3.5" />
                  )}
                  Close
                </button>
              )}
              {isClosed && (
                <button
                  disabled={actionLoading}
                  onClick={() => handleStatusAction("reopen")}
                  className="inline-flex items-center gap-1.5 rounded-xl bg-amber-600 px-3.5 py-2 text-xs font-semibold text-white shadow-sm shadow-amber-600/30 transition-all hover:bg-amber-700 disabled:opacity-50"
                >
                  {actionLoading ? (
                    <Spinner className="h-3.5 w-3.5" />
                  ) : (
                    <ArrowUturnLeftIcon className="h-3.5 w-3.5" />
                  )}
                  Reopen
                </button>
              )}
            </div>
          </div>

          {/* Info strip — Requester | Technician | Company | Location | Created */}
          <div className="mt-5 grid grid-cols-2 gap-2.5 border-t border-gray-100 pt-4 dark:border-gray-700/50 lg:grid-cols-5">
            {/* Requester */}
            <div className="flex items-center gap-2.5 rounded-xl bg-gray-50/80 px-3 py-2.5 dark:bg-gray-800/60">
              <Avatar
                src={`https://ui-avatars.com/api/?name=${encodeURIComponent(ticket.requesterName || "User")}&background=6366f1&color=fff&size=32&bold=true`}
                size="xs"
                className="shrink-0 border-2 border-white shadow-sm dark:border-gray-700"
              />
              <div className="min-w-0">
                <p className="mb-0.5 text-[10px] font-semibold uppercase leading-none tracking-wider text-gray-400 dark:text-gray-500">
                  Requester
                </p>
                <p className="truncate text-xs font-semibold text-gray-800 dark:text-gray-200">
                  {ticket.requesterName || "Unknown"}
                </p>
              </div>
            </div>

            {/* Technician */}
            <div className="flex items-center gap-2.5 rounded-xl bg-gray-50/80 px-3 py-2.5 dark:bg-gray-800/60">
              <Avatar
                src={`https://ui-avatars.com/api/?name=${encodeURIComponent(ticket.superOpsTechnicianName || ticket.assigneeName || "T")}&background=059669&color=fff&size=32&bold=true`}
                size="xs"
                className="shrink-0 border-2 border-white shadow-sm dark:border-gray-700"
              />
              <div className="min-w-0">
                <p className="mb-0.5 text-[10px] font-semibold uppercase leading-none tracking-wider text-gray-400 dark:text-gray-500">
                  Technician
                </p>
                <p className="truncate text-xs font-semibold text-gray-800 dark:text-gray-200">
                  {ticket.superOpsTechnicianName || ticket.assigneeName || "—"}
                </p>
              </div>
            </div>

            {/* Company */}
            <div className="flex items-center gap-2.5 rounded-xl bg-gray-50/80 px-3 py-2.5 dark:bg-gray-800/60">
              <div className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-indigo-100 dark:bg-indigo-900/40">
                <BuildingOfficeIcon className="h-3.5 w-3.5 text-indigo-600 dark:text-indigo-400" />
              </div>
              <div className="min-w-0">
                <p className="mb-0.5 text-[10px] font-semibold uppercase leading-none tracking-wider text-gray-400 dark:text-gray-500">
                  Company
                </p>
                <p className="truncate text-xs font-semibold text-gray-800 dark:text-gray-200">
                  {ticket.superOpsClientName || ticket.superOpsClientId || "—"}
                </p>
              </div>
            </div>

            {/* Location */}
            <div className="flex items-center gap-2.5 rounded-xl bg-gray-50/80 px-3 py-2.5 dark:bg-gray-800/60">
              <div className="bg-emerald-100 dark:bg-emerald-900/40 flex h-7 w-7 shrink-0 items-center justify-center rounded-lg">
                <MapPinIcon className="text-emerald-600 dark:text-emerald-400 h-3.5 w-3.5" />
              </div>
              <div className="min-w-0">
                <p className="mb-0.5 text-[10px] font-semibold uppercase leading-none tracking-wider text-gray-400 dark:text-gray-500">
                  Location
                </p>
                <p className="truncate text-xs font-semibold text-gray-800 dark:text-gray-200">
                  {ticket.superOpsSiteName || ticket.requesterLocation || "—"}
                </p>
              </div>
            </div>

            {/* Created */}
            <div className="flex items-center gap-2.5 rounded-xl bg-gray-50/80 px-3 py-2.5 dark:bg-gray-800/60">
              <div className="bg-sky-100 dark:bg-sky-900/40 flex h-7 w-7 shrink-0 items-center justify-center rounded-lg">
                <CalendarIcon className="text-sky-600 dark:text-sky-400 h-3.5 w-3.5" />
              </div>
              <div className="min-w-0">
                <p className="mb-0.5 text-[10px] font-semibold uppercase leading-none tracking-wider text-gray-400 dark:text-gray-500">
                  Created
                </p>
                <p className="whitespace-nowrap text-xs font-semibold text-gray-800 dark:text-gray-200">
                  {formatDate(ticket.createdAt)}
                </p>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* ── Two-column body ───────────────────────────────────────────────── */}
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-3">
        {/* ── Left: description + tabs ──────────────────────────────────── */}
        <div className="space-y-5 lg:col-span-2">
          {/* Tabs */}
          <div className="overflow-hidden rounded-2xl border border-gray-200 bg-white shadow-sm dark:border-gray-700/60 dark:bg-gray-800/60">
            {/* Tab header — pill style */}
            <div className="border-b border-gray-200 px-4 pb-3 pt-4 dark:border-gray-700/60">
              <div className="flex gap-1 overflow-x-auto rounded-xl bg-gray-100 p-1 dark:bg-gray-800">
                {TABS.map((tab) => {
                  const Icon = tab.icon;
                  const active = activeTab === tab.id;
                  return (
                    <button
                      key={tab.id}
                      onClick={() => setActiveTab(tab.id)}
                      className={`flex items-center gap-1.5 whitespace-nowrap rounded-lg px-4 py-2 text-xs font-semibold transition-all ${
                        active
                          ? "bg-white text-gray-900 shadow-sm ring-1 ring-gray-900/5 dark:bg-gray-700 dark:text-white dark:ring-gray-600"
                          : "text-gray-500 hover:text-gray-700 dark:text-gray-400 dark:hover:text-gray-200"
                      }`}
                    >
                      <Icon className="h-3.5 w-3.5 shrink-0" />
                      {tab.label}
                      {tab.count > 0 && (
                        <span
                          className={`rounded-full px-1.5 py-0.5 text-[10px] font-bold ${active ? "bg-sky-100 dark:bg-sky-900/40 text-sky-700 dark:text-sky-300" : "bg-gray-200 text-gray-500 dark:bg-gray-600 dark:text-gray-400"}`}
                        >
                          {tab.count}
                        </span>
                      )}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* ── Content tab (Description + Requester/Tech replies from SuperOps) ── */}
            {activeTab === "so-content" && (
              <div className="p-5">
                {!hasSuperOps ? (
                  <div className="py-10 text-center">
                    <DocumentTextIcon className="mx-auto mb-2 h-10 w-10 text-gray-300 dark:text-gray-600" />
                    <p className="text-sm text-gray-500 dark:text-gray-400">
                      This ticket is not linked to SuperOps.
                    </p>
                    {ticket.description && (
                      <div className="mx-auto mt-4 max-w-2xl rounded-xl bg-gray-50 p-4 text-left dark:bg-gray-700/50">
                        <p className="whitespace-pre-wrap text-sm leading-relaxed text-gray-700 dark:text-gray-300">
                          {ticket.description}
                        </p>
                      </div>
                    )}
                  </div>
                ) : soLoading ? (
                  <div className="flex justify-center py-10">
                    <Spinner className="text-sky-500 h-6 w-6" />
                  </div>
                ) : soContent.length === 0 ? (
                  <div className="py-10 text-center">
                    <DocumentTextIcon className="mx-auto mb-2 h-10 w-10 text-gray-300 dark:text-gray-600" />
                    <p className="text-sm text-gray-500 dark:text-gray-400">
                      No content from SuperOps yet.
                    </p>
                  </div>
                ) : (
                  <div className="space-y-4">
                    {soContent.map((c, i) => {
                      const isDescription = c.type === "DESCRIPTION";
                      const isTech = c.type === "TECH_REPLY";
                      return (
                        <div
                          key={c.conversationId || i}
                          className="flex items-start gap-3"
                        >
                          <Avatar
                            src={`https://ui-avatars.com/api/?name=${encodeURIComponent(c.userName || "U")}&background=${isTech ? "059669" : isDescription ? "6366f1" : "0ea5e9"}&color=fff&size=32`}
                            size="sm"
                            className="mt-0.5 flex-shrink-0 border-2 border-white shadow-sm dark:border-gray-700"
                          />
                          <div className="min-w-0 flex-1">
                            <div
                              className={`rounded-2xl rounded-tl-sm px-4 py-3 ${isDescription ? "border border-indigo-200 bg-indigo-50 dark:border-indigo-800 dark:bg-indigo-900/20" : isTech ? "bg-emerald-50 dark:bg-emerald-900/20 border-emerald-200 dark:border-emerald-800 border" : "bg-sky-50 dark:bg-sky-900/20 border-sky-200 dark:border-sky-800 border"}`}
                            >
                              <div className="mb-1.5 flex items-center gap-2">
                                <span className="text-xs font-semibold text-gray-800 dark:text-gray-200">
                                  {c.userName || c.userEmail || "Unknown"}
                                </span>
                                <span
                                  className={`rounded-full px-1.5 py-0.5 text-xs font-medium ${isDescription ? "bg-indigo-100 text-indigo-700 dark:bg-indigo-900/40 dark:text-indigo-300" : isTech ? "bg-emerald-100 dark:bg-emerald-900/40 text-emerald-700 dark:text-emerald-300" : "bg-sky-100 dark:bg-sky-900/40 text-sky-700 dark:text-sky-300"}`}
                                >
                                  {isDescription
                                    ? "Description"
                                    : isTech
                                      ? "Technician"
                                      : "Requester"}
                                </span>
                                <span className="text-xs text-gray-400 dark:text-gray-500">
                                  {timeAgo(c.time)}
                                </span>
                              </div>
                              <div
                                className="whitespace-pre-wrap text-sm leading-relaxed text-gray-700 dark:text-gray-300"
                                dangerouslySetInnerHTML={{ __html: c.content }}
                              />
                            </div>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            )}

            {/* ── Conversations tab (Requester <-> Technician replies from SuperOps) ── */}
            {activeTab === "so-convos" && (
              <div className="p-5">
                {!hasSuperOps ? (
                  <div className="py-10 text-center">
                    <ChatBubbleLeftRightIcon className="mx-auto mb-2 h-10 w-10 text-gray-300 dark:text-gray-600" />
                    <p className="text-sm text-gray-500 dark:text-gray-400">
                      This ticket is not linked to SuperOps.
                    </p>
                  </div>
                ) : soLoading ? (
                  <div className="flex justify-center py-10">
                    <Spinner className="text-sky-500 h-6 w-6" />
                  </div>
                ) : soSideConvos.length === 0 ? (
                  <div className="py-10 text-center">
                    <ChatBubbleLeftRightIcon className="mx-auto mb-2 h-10 w-10 text-gray-300 dark:text-gray-600" />
                    <p className="text-sm text-gray-500 dark:text-gray-400">
                      No conversations yet.
                    </p>
                  </div>
                ) : (
                  <div className="space-y-4">
                    {soSideConvos.map((c, i) => {
                      const isTech = c.type === "TECH_REPLY";
                      return (
                        <div
                          key={c.conversationId || i}
                          className={`flex items-start gap-3 ${isTech ? "" : "flex-row-reverse"}`}
                        >
                          <Avatar
                            src={`https://ui-avatars.com/api/?name=${encodeURIComponent(c.userName || "U")}&background=${isTech ? "059669" : "0ea5e9"}&color=fff&size=32`}
                            size="sm"
                            className="mt-0.5 flex-shrink-0 border-2 border-white shadow-sm dark:border-gray-700"
                          />
                          <div className={`min-w-0 max-w-[75%]`}>
                            <div
                              className={`rounded-2xl px-4 py-3 ${isTech ? "bg-emerald-50 dark:bg-emerald-900/20 border-emerald-200 dark:border-emerald-800 rounded-tl-sm border" : "bg-sky-50 dark:bg-sky-900/20 border-sky-200 dark:border-sky-800 rounded-tr-sm border"}`}
                            >
                              <div className="mb-1.5 flex items-center gap-2">
                                <span className="text-xs font-semibold text-gray-800 dark:text-gray-200">
                                  {c.userName || c.userEmail || "Unknown"}
                                </span>
                                <span
                                  className={`rounded-full px-1.5 py-0.5 text-xs font-medium ${isTech ? "bg-emerald-100 dark:bg-emerald-900/40 text-emerald-700 dark:text-emerald-300" : "bg-sky-100 dark:bg-sky-900/40 text-sky-700 dark:text-sky-300"}`}
                                >
                                  {isTech ? "Technician" : "Requester"}
                                </span>
                                <span className="text-xs text-gray-400 dark:text-gray-500">
                                  {timeAgo(c.time)}
                                </span>
                              </div>
                              <div
                                className="whitespace-pre-wrap text-sm leading-relaxed text-gray-700 dark:text-gray-300"
                                dangerouslySetInnerHTML={{ __html: c.content }}
                              />
                            </div>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            )}

            {/* ── Notes tab (Public + Private from SuperOps) ── */}
            {activeTab === "so-notes" && (
              <div className="p-5">
                {!hasSuperOps ? (
                  <div className="py-10 text-center">
                    <ClipboardDocumentListIcon className="mx-auto mb-2 h-10 w-10 text-gray-300 dark:text-gray-600" />
                    <p className="text-sm text-gray-500 dark:text-gray-400">
                      This ticket is not linked to SuperOps.
                    </p>
                  </div>
                ) : soLoading ? (
                  <div className="flex justify-center py-10">
                    <Spinner className="text-sky-500 h-6 w-6" />
                  </div>
                ) : soNotes.length === 0 ? (
                  <div className="py-10 text-center">
                    <ClipboardDocumentListIcon className="mx-auto mb-2 h-10 w-10 text-gray-300 dark:text-gray-600" />
                    <p className="text-sm text-gray-500 dark:text-gray-400">
                      No notes yet.
                    </p>
                  </div>
                ) : (
                  <div className="space-y-4">
                    {soNotes.map((n, i) => {
                      const isPrivate = n.privacyType === "PRIVATE";
                      return (
                        <div
                          key={n.noteId || i}
                          className="flex items-start gap-3"
                        >
                          <Avatar
                            src={`https://ui-avatars.com/api/?name=${encodeURIComponent(n.userName || "U")}&background=${isPrivate ? "d97706" : "8b5cf6"}&color=fff&size=32`}
                            size="sm"
                            className="mt-0.5 flex-shrink-0 border-2 border-white shadow-sm dark:border-gray-700"
                          />
                          <div className="min-w-0 flex-1">
                            <div
                              className={`rounded-2xl rounded-tl-sm px-4 py-3 ${isPrivate ? "border border-amber-200 bg-amber-50 dark:border-amber-800 dark:bg-amber-900/20" : "bg-violet-50 dark:bg-violet-900/20 border-violet-200 dark:border-violet-800 border"}`}
                            >
                              <div className="mb-1.5 flex items-center gap-2">
                                <span className="text-xs font-semibold text-gray-800 dark:text-gray-200">
                                  {n.userName || n.userEmail || "Unknown"}
                                </span>
                                <span
                                  className={`rounded-full px-1.5 py-0.5 text-xs font-medium ${isPrivate ? "border border-amber-200 bg-amber-100 text-amber-700 dark:border-amber-700 dark:bg-amber-900/40 dark:text-amber-300" : "bg-violet-100 dark:bg-violet-900/40 text-violet-700 dark:text-violet-300"}`}
                                >
                                  {isPrivate ? "Private" : "Public"}
                                </span>
                                <span className="text-xs text-gray-400 dark:text-gray-500">
                                  {timeAgo(n.time)}
                                </span>
                              </div>
                              <div
                                className="whitespace-pre-wrap text-sm leading-relaxed text-gray-700 dark:text-gray-300"
                                dangerouslySetInnerHTML={{ __html: n.content }}
                              />
                            </div>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            )}

            {/* ── Updates tab (Notifications from SuperOps) ── */}
            {activeTab === "so-updates" && (
              <div className="p-5">
                {!hasSuperOps ? (
                  <div className="py-10 text-center">
                    <ArrowPathIcon className="mx-auto mb-2 h-10 w-10 text-gray-300 dark:text-gray-600" />
                    <p className="text-sm text-gray-500 dark:text-gray-400">
                      This ticket is not linked to SuperOps.
                    </p>
                  </div>
                ) : soLoading ? (
                  <div className="flex justify-center py-10">
                    <Spinner className="text-sky-500 h-6 w-6" />
                  </div>
                ) : soUpdates.length === 0 ? (
                  <div className="py-10 text-center">
                    <ArrowPathIcon className="mx-auto mb-2 h-10 w-10 text-gray-300 dark:text-gray-600" />
                    <p className="text-sm text-gray-500 dark:text-gray-400">
                      No updates yet.
                    </p>
                  </div>
                ) : (
                  <div className="relative">
                    {/* vertical timeline line */}
                    <div className="absolute bottom-2 left-5 top-2 w-px bg-gradient-to-b from-transparent via-gray-200 to-transparent dark:via-gray-700" />
                    <div className="space-y-4">
                      {soUpdates.map((u, i) => {
                        const isReq = u.type === "REQ_NOTIFICATION";
                        return (
                          <div
                            key={u.conversationId || i}
                            className="relative flex gap-4"
                          >
                            <div
                              className={`relative z-10 flex h-10 w-10 flex-shrink-0 items-center justify-center rounded-xl ${isReq ? "bg-sky-100 dark:bg-sky-900/30" : "bg-teal-100 dark:bg-teal-900/30"}`}
                            >
                              <div
                                className={`rounded-lg bg-gradient-to-br p-1.5 ${isReq ? "from-sky-500 to-blue-600" : "to-emerald-600 from-teal-500"}`}
                              >
                                <ArrowPathIcon className="h-3.5 w-3.5 text-white" />
                              </div>
                            </div>
                            <div className="min-w-0 flex-1 rounded-2xl rounded-tl-sm bg-gray-50 px-4 py-3 dark:bg-gray-700/50">
                              <div className="flex flex-wrap items-start justify-between gap-2">
                                <div className="flex items-center gap-2">
                                  <span className="text-xs font-semibold text-gray-800 dark:text-gray-200">
                                    {u.userName || u.userEmail || "System"}
                                  </span>
                                  <span
                                    className={`rounded-full px-1.5 py-0.5 text-xs font-medium ${isReq ? "bg-sky-100 dark:bg-sky-900/40 text-sky-700 dark:text-sky-300" : "bg-teal-100 text-teal-700 dark:bg-teal-900/40 dark:text-teal-300"}`}
                                  >
                                    {isReq
                                      ? "Requester Notification"
                                      : "Tech Notification"}
                                  </span>
                                </div>
                                <span className="whitespace-nowrap text-xs text-gray-400 dark:text-gray-500">
                                  {timeAgo(u.time)}
                                </span>
                              </div>
                              <div
                                className="mt-1.5 whitespace-pre-wrap text-sm leading-relaxed text-gray-600 dark:text-gray-400"
                                dangerouslySetInnerHTML={{ __html: u.content }}
                              />
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                )}
              </div>
            )}

            {/* Comments tab */}
            {activeTab === "comments" && (
              <div className="p-5">
                {/* Add comment */}
                <div className="mb-5">
                  <div className="flex items-start gap-3">
                    <Avatar
                      src={`https://ui-avatars.com/api/?name=${encodeURIComponent(user?.name || "User")}&background=0ea5e9&color=fff&size=36`}
                      size="sm"
                      className="mt-0.5 flex-shrink-0 border-2 border-white shadow-sm dark:border-gray-700"
                    />
                    <div className="flex-1">
                      <textarea
                        rows={3}
                        value={newComment}
                        onChange={(e) => setNewComment(e.target.value)}
                        onKeyDown={(e) => {
                          if (e.key === "Enter" && (e.ctrlKey || e.metaKey)) {
                            e.preventDefault();
                            handleAddComment();
                          }
                        }}
                        placeholder="Write a comment… (Ctrl+Enter to submit)"
                        className="focus:ring-sky-500 w-full resize-none rounded-xl border border-gray-200 bg-white px-3.5 py-2.5 text-sm text-gray-900 placeholder-gray-400 transition-colors focus:border-transparent focus:outline-none focus:ring-2 dark:border-gray-600 dark:bg-gray-700 dark:text-gray-100 dark:placeholder-gray-400"
                      />
                      <div className="mt-2 flex justify-end">
                        <button
                          onClick={handleAddComment}
                          disabled={submitting || !newComment.trim()}
                          className="inline-flex items-center gap-2 rounded-xl px-4 py-2 text-sm font-semibold !text-white transition-colors disabled:opacity-50"
                          style={{
                            background:
                              "linear-gradient(135deg,#0ea5e9,#0284c7)",
                            boxShadow: "0 2px 8px rgba(2,132,199,0.4)",
                          }}
                        >
                          {submitting ? (
                            <Spinner className="h-4 w-4" />
                          ) : (
                            <PaperAirplaneIcon className="h-4 w-4" />
                          )}
                          Comment
                        </button>
                      </div>
                    </div>
                  </div>
                </div>

                {/* Comment list */}
                {comments.length === 0 ? (
                  <div className="py-10 text-center">
                    <ChatBubbleLeftRightIcon className="mx-auto mb-2 h-10 w-10 text-gray-300 dark:text-gray-600" />
                    <p className="text-sm text-gray-500 dark:text-gray-400">
                      No comments yet. Be the first!
                    </p>
                  </div>
                ) : (
                  <div className="space-y-4">
                    {comments.map((c, i) => (
                      <div key={c.id || i} className="flex items-start gap-3">
                        <Avatar
                          src={`https://ui-avatars.com/api/?name=${encodeURIComponent(c.authorName || c.userName || "U")}&background=random&size=32`}
                          size="sm"
                          className="mt-0.5 flex-shrink-0 border-2 border-white shadow-sm dark:border-gray-700"
                        />
                        <div className="min-w-0 flex-1">
                          <div className="rounded-2xl rounded-tl-sm bg-gray-50 px-4 py-3 dark:bg-gray-700/60">
                            <div className="mb-1 flex items-center gap-2">
                              <span className="text-xs font-semibold text-gray-800 dark:text-gray-200">
                                {c.authorName || c.userName || "Unknown"}
                              </span>
                              <span className="text-xs text-gray-400 dark:text-gray-500">
                                {timeAgo(c.createdAt)}
                              </span>
                              {c.isPublic === false && (
                                <span className="rounded-full border border-amber-200 bg-amber-100 px-1.5 py-0.5 text-xs text-amber-700 dark:border-amber-700 dark:bg-amber-900/30 dark:text-amber-300">
                                  Internal
                                </span>
                              )}
                            </div>
                            <p className="whitespace-pre-wrap text-sm leading-relaxed text-gray-700 dark:text-gray-300">
                              {c.content}
                            </p>
                          </div>
                          {c.reactions?.length > 0 && (
                            <div className="ml-2 mt-1.5 flex gap-1">
                              {c.reactions.map((r, ri) => (
                                <span
                                  key={ri}
                                  className="rounded-full border border-gray-200 bg-white px-1.5 py-0.5 text-sm dark:border-gray-600 dark:bg-gray-700"
                                >
                                  {r.emoji} {r.count}
                                </span>
                              ))}
                            </div>
                          )}
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}
          </div>
        </div>

        {/* ── Right: sidebar ────────────────────────────────────────────── */}
        <div className="space-y-5">
          {/* Status quick-change */}
          <div className="rounded-2xl border border-gray-200 bg-white p-5 shadow-sm dark:border-gray-700/60 dark:bg-gray-800/60">
            <h2 className="mb-3 text-xs font-bold uppercase tracking-wider text-gray-500 dark:text-gray-400">
              Change Status
            </h2>
            <div className="relative">
              <select
                value={ticket.status}
                onChange={(e) => handleStatusChange(e.target.value)}
                disabled={statusChanging}
                className="focus:ring-sky-500 w-full cursor-pointer appearance-none rounded-xl border border-gray-200 bg-white px-3 py-2.5 text-sm text-gray-900 focus:outline-none focus:ring-2 disabled:opacity-50 dark:border-gray-600 dark:bg-gray-700 dark:text-gray-100"
              >
                {[
                  { value: "NEW", label: "New" },
                  { value: "UNASSIGNED", label: "Unassigned" },
                  { value: "ASSIGNED", label: "Assigned" },
                  { value: "WORK_IN_PROGRESS", label: "Work In Progress" },
                  { value: "ON_HOLD", label: "On Hold" },
                  { value: "CLIENT_UPDATED", label: "Client Updated" },
                  { value: "FOLLOW_UP", label: "Follow up" },
                  { value: "FOLLOW_UP_01", label: "Follow-up 01" },
                  { value: "FOLLOW_UP_02", label: "Follow-up 02" },
                  { value: "FOLLOW_UP_03", label: "Follow-up 03" },
                  {
                    value: "WAITING_CLIENT_RESPONSE",
                    label: "Waiting > Client Response",
                  },
                  {
                    value: "WAITING_CLIENT_APPROVAL",
                    label: "Waiting > Client Approval",
                  },
                  {
                    value: "WAITING_CLIENT_VERIFICATION",
                    label: "Waiting > Client Verification",
                  },
                  {
                    value: "WAITING_3RD_PARTY_VENDOR",
                    label: "Waiting > 3rd Party Vendor",
                  },
                  {
                    value: "WAITING_PARTS_SPARES",
                    label: "Waiting > Parts/Spares",
                  },
                  {
                    value: "WAITING_QUOTE_REQUEST_RMA",
                    label: "Waiting > Quote Request/RMA",
                  },
                  {
                    value: "WAITING_TECH_NEXT_ACTION",
                    label: "Waiting > Tech Next Action",
                  },
                  {
                    value: "SCHEDULED_MAINTENANCE",
                    label: "Scheduled > Maintenance",
                  },
                  { value: "SCHEDULED_ON_SITE", label: "Scheduled > On Site" },
                  {
                    value: "SCHEDULED_ONBOARDING",
                    label: "Scheduled > On/Off-boarding",
                  },
                  {
                    value: "SCHEDULED_WITH_CLIENT",
                    label: "Scheduled > With Client",
                  },
                  {
                    value: "SCHEDULED_WITH_VENDOR",
                    label: "Scheduled > With Vendor",
                  },
                  {
                    value: "ESCALATE_MANAGER_REVIEW",
                    label: "Escalate > Manager Review",
                  },
                  { value: "RESOLVED", label: "Resolved" },
                  {
                    value: "RESOLVED_NO_USER_RESPONSE",
                    label: "Resolved > No User Response",
                  },
                  { value: "CLOSED", label: "Closed" },
                  { value: "CANCELLED", label: "Cancelled" },
                ].map((s) => (
                  <option key={s.value} value={s.value}>
                    {s.label}
                  </option>
                ))}
              </select>
              {statusChanging && (
                <div className="absolute right-3 top-1/2 -translate-y-1/2">
                  <ArrowPathIcon className="text-sky-500 h-4 w-4 animate-spin" />
                </div>
              )}
            </div>
          </div>

          {/* Metadata */}
          <div className="rounded-2xl border border-gray-200 bg-white p-5 shadow-sm dark:border-gray-700/60 dark:bg-gray-800/60">
            <h2 className="mb-1 text-xs font-bold uppercase tracking-wider text-gray-500 dark:text-gray-400">
              Details
            </h2>
            <MetaRow icon={ClockIcon} label="Updated">
              {formatDate(ticket.updatedAt)}
            </MetaRow>
            {ticket.resolvedAt && (
              <MetaRow icon={CheckCircleIcon} label="Resolved">
                {formatDate(ticket.resolvedAt)}
              </MetaRow>
            )}
            {ticket.closedAt && (
              <MetaRow icon={XMarkIcon} label="Closed">
                {formatDate(ticket.closedAt)}
              </MetaRow>
            )}
            {ticket.subcategory && (
              <MetaRow icon={FolderIcon} label="Subcategory">
                {ticket.subcategory}
              </MetaRow>
            )}
            {ticket.assignedTo && (
              <MetaRow icon={UserIcon} label="Assigned To">
                {ticket.assignedTo}
              </MetaRow>
            )}
            {ticket.requesterDepartment && (
              <MetaRow icon={BuildingOfficeIcon} label="Department">
                {ticket.requesterDepartment}
              </MetaRow>
            )}
          </div>

          {/* SLA — from SuperOps */}
          {(ticket.superOpsSlaName ||
            ticket.superOpsFirstResponseViolated != null ||
            sla) && (
            <div className="rounded-2xl border border-gray-200 bg-white p-5 shadow-sm dark:border-gray-700/60 dark:bg-gray-800/60">
              <div className="mb-3 flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <ShieldExclamationIcon className="h-4 w-4 text-gray-500 dark:text-gray-400" />
                  <h2 className="text-xs font-bold uppercase tracking-wider text-gray-500 dark:text-gray-400">
                    SLA Status
                  </h2>
                </div>
                {ticket.superOpsSlaName && (
                  <span className="bg-sky-100 dark:bg-sky-900/40 text-sky-700 dark:text-sky-300 rounded-full px-2 py-0.5 text-[10px] font-semibold">
                    {ticket.superOpsSlaName}
                  </span>
                )}
              </div>

              {/* Response SLA */}
              <div className="mb-3">
                <div className="mb-1 flex items-center justify-between">
                  <span className="text-xs text-gray-600 dark:text-gray-400">
                    Response SLA
                  </span>
                  {ticket.superOpsFirstResponseViolated != null ? (
                    ticket.superOpsFirstResponseViolated ? (
                      <span className="text-xs font-semibold text-red-600 dark:text-red-400">
                        Breached
                      </span>
                    ) : (
                      <span className="text-emerald-600 dark:text-emerald-400 text-xs font-semibold">
                        On Track
                      </span>
                    )
                  ) : sla ? (
                    sla.responseBreached ? (
                      <span className="text-xs font-semibold text-red-600 dark:text-red-400">
                        Breached
                      </span>
                    ) : (
                      <span className="text-emerald-600 dark:text-emerald-400 text-xs font-semibold">
                        On Track
                      </span>
                    )
                  ) : null}
                </div>
                {ticket.superOpsFirstResponseDue && (
                  <p className="text-[10px] text-gray-400 dark:text-gray-500">
                    Due: {formatDate(ticket.superOpsFirstResponseDue)}
                  </p>
                )}
                {ticket.superOpsFirstResponseTime && (
                  <p className="text-[10px] text-gray-400 dark:text-gray-500">
                    Responded: {formatDate(ticket.superOpsFirstResponseTime)}
                  </p>
                )}
                <div className="mt-1 h-1.5 overflow-hidden rounded-full bg-gray-200 dark:bg-gray-700">
                  <div
                    className={`h-full rounded-full transition-all duration-500 ${ticket.superOpsFirstResponseViolated ? "bg-red-500" : "bg-emerald-500"}`}
                    style={{
                      width: ticket.superOpsFirstResponseViolated
                        ? "100%"
                        : ticket.superOpsFirstResponseTime
                          ? "100%"
                          : "40%",
                    }}
                  />
                </div>
              </div>

              {/* Resolution SLA */}
              <div>
                <div className="mb-1 flex items-center justify-between">
                  <span className="text-xs text-gray-600 dark:text-gray-400">
                    Resolution SLA
                  </span>
                  {ticket.superOpsResolutionViolated != null ? (
                    ticket.superOpsResolutionViolated ? (
                      <span className="text-xs font-semibold text-red-600 dark:text-red-400">
                        Breached
                      </span>
                    ) : (
                      <span className="text-emerald-600 dark:text-emerald-400 text-xs font-semibold">
                        On Track
                      </span>
                    )
                  ) : sla ? (
                    sla.resolutionBreached ? (
                      <span className="text-xs font-semibold text-red-600 dark:text-red-400">
                        Breached
                      </span>
                    ) : (
                      <span className="text-emerald-600 dark:text-emerald-400 text-xs font-semibold">
                        On Track
                      </span>
                    )
                  ) : null}
                </div>
                {ticket.superOpsResolutionDue && (
                  <p className="text-[10px] text-gray-400 dark:text-gray-500">
                    Due: {formatDate(ticket.superOpsResolutionDue)}
                  </p>
                )}
                {ticket.superOpsResolutionTime && (
                  <p className="text-[10px] text-gray-400 dark:text-gray-500">
                    Resolved: {formatDate(ticket.superOpsResolutionTime)}
                  </p>
                )}
                <div className="mt-1 h-1.5 overflow-hidden rounded-full bg-gray-200 dark:bg-gray-700">
                  <div
                    className={`h-full rounded-full transition-all duration-500 ${ticket.superOpsResolutionViolated ? "bg-red-500" : "bg-emerald-500"}`}
                    style={{
                      width: ticket.superOpsResolutionViolated
                        ? "100%"
                        : ticket.superOpsResolutionTime
                          ? "100%"
                          : "40%",
                    }}
                  />
                </div>
              </div>
            </div>
          )}

          {/* Resolution note */}
          {ticket.resolution && (
            <div className="bg-emerald-50 dark:bg-emerald-900/20 border-emerald-200 dark:border-emerald-800/50 rounded-2xl border p-5">
              <div className="mb-2 flex items-center gap-2">
                <CheckCircleSolid className="text-emerald-600 dark:text-emerald-400 h-4 w-4" />
                <h2 className="text-emerald-700 dark:text-emerald-400 text-xs font-bold uppercase tracking-wider">
                  Resolution
                </h2>
              </div>
              <p className="text-emerald-800 dark:text-emerald-300 text-sm leading-relaxed">
                {ticket.resolution}
              </p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
