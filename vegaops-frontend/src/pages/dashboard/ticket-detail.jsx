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
} from "@heroicons/react/24/outline";
import { CheckCircleIcon as CheckCircleSolid } from "@heroicons/react/24/solid";
import { ticketService } from "@/services/ticketService";
import { commentService } from "@/services/commentService";
import { slaService } from "@/services/slaService";
import { auditService } from "@/services/auditService";
import { useAuth } from "@/contexts/AuthContext";
import { toast } from "react-toastify";

// ─── Status config ────────────────────────────────────────────────────────────
const STATUS_CFG = {
  // Active
  NEW: { bg: "bg-blue-50 dark:bg-blue-900/30", border: "border-blue-400 dark:border-blue-500", text: "text-blue-700 dark:text-blue-300", dot: "bg-blue-500", icon: PlusIcon },
  UNASSIGNED: { bg: "bg-gray-100 dark:bg-gray-700", border: "border-gray-400 dark:border-gray-500", text: "text-gray-700 dark:text-gray-300", dot: "bg-gray-400", icon: ClockIcon },
  ASSIGNED: { bg: "bg-emerald-50 dark:bg-emerald-900/30", border: "border-emerald-400 dark:border-emerald-500", text: "text-emerald-700 dark:text-emerald-300", dot: "bg-emerald-500", icon: CheckCircleIcon },
  WORK_IN_PROGRESS: { bg: "bg-amber-50 dark:bg-amber-900/30", border: "border-amber-400 dark:border-amber-500", text: "text-amber-700 dark:text-amber-300", dot: "bg-amber-500", icon: ClockIcon },
  // Waiting / On Hold
  ON_HOLD: { bg: "bg-slate-100 dark:bg-slate-700/50", border: "border-slate-400 dark:border-slate-500", text: "text-slate-700 dark:text-slate-300", dot: "bg-slate-400", icon: ClockIcon },
  CLIENT_UPDATED: { bg: "bg-sky-50 dark:bg-sky-900/30", border: "border-sky-400 dark:border-sky-500", text: "text-sky-700 dark:text-sky-300", dot: "bg-sky-400", icon: ClockIcon },
  FOLLOW_UP: { bg: "bg-orange-50 dark:bg-orange-900/30", border: "border-orange-400 dark:border-orange-500", text: "text-orange-700 dark:text-orange-300", dot: "bg-orange-400", icon: ClockIcon },
  FOLLOW_UP_01: { bg: "bg-orange-50 dark:bg-orange-900/30", border: "border-orange-400 dark:border-orange-500", text: "text-orange-700 dark:text-orange-300", dot: "bg-orange-400", icon: ClockIcon },
  FOLLOW_UP_02: { bg: "bg-orange-50 dark:bg-orange-900/30", border: "border-orange-400 dark:border-orange-500", text: "text-orange-700 dark:text-orange-300", dot: "bg-orange-400", icon: ClockIcon },
  FOLLOW_UP_03: { bg: "bg-orange-50 dark:bg-orange-900/30", border: "border-orange-400 dark:border-orange-500", text: "text-orange-700 dark:text-orange-300", dot: "bg-orange-400", icon: ClockIcon },
  WAITING_CLIENT_RESPONSE: { bg: "bg-purple-50 dark:bg-purple-900/30", border: "border-purple-400 dark:border-purple-500", text: "text-purple-700 dark:text-purple-300", dot: "bg-purple-500", icon: ClockIcon },
  WAITING_CLIENT_APPROVAL: { bg: "bg-purple-50 dark:bg-purple-900/30", border: "border-purple-400 dark:border-purple-500", text: "text-purple-700 dark:text-purple-300", dot: "bg-purple-500", icon: ClockIcon },
  WAITING_CLIENT_VERIFICATION: { bg: "bg-purple-50 dark:bg-purple-900/30", border: "border-purple-400 dark:border-purple-500", text: "text-purple-700 dark:text-purple-300", dot: "bg-purple-500", icon: ClockIcon },
  WAITING_3RD_PARTY_VENDOR: { bg: "bg-indigo-50 dark:bg-indigo-900/30", border: "border-indigo-400 dark:border-indigo-500", text: "text-indigo-700 dark:text-indigo-300", dot: "bg-indigo-500", icon: ClockIcon },
  WAITING_PARTS_SPARES: { bg: "bg-indigo-50 dark:bg-indigo-900/30", border: "border-indigo-400 dark:border-indigo-500", text: "text-indigo-700 dark:text-indigo-300", dot: "bg-indigo-500", icon: ClockIcon },
  WAITING_QUOTE_REQUEST_RMA: { bg: "bg-indigo-50 dark:bg-indigo-900/30", border: "border-indigo-400 dark:border-indigo-500", text: "text-indigo-700 dark:text-indigo-300", dot: "bg-indigo-500", icon: ClockIcon },
  WAITING_TECH_NEXT_ACTION: { bg: "bg-indigo-50 dark:bg-indigo-900/30", border: "border-indigo-400 dark:border-indigo-500", text: "text-indigo-700 dark:text-indigo-300", dot: "bg-indigo-500", icon: ClockIcon },
  // Scheduled
  SCHEDULED_MAINTENANCE: { bg: "bg-cyan-50 dark:bg-cyan-900/30", border: "border-cyan-400 dark:border-cyan-500", text: "text-cyan-700 dark:text-cyan-300", dot: "bg-cyan-500", icon: CalendarIcon },
  SCHEDULED_ON_SITE: { bg: "bg-cyan-50 dark:bg-cyan-900/30", border: "border-cyan-400 dark:border-cyan-500", text: "text-cyan-700 dark:text-cyan-300", dot: "bg-cyan-500", icon: CalendarIcon },
  SCHEDULED_ONBOARDING: { bg: "bg-cyan-50 dark:bg-cyan-900/30", border: "border-cyan-400 dark:border-cyan-500", text: "text-cyan-700 dark:text-cyan-300", dot: "bg-cyan-500", icon: CalendarIcon },
  SCHEDULED_WITH_CLIENT: { bg: "bg-cyan-50 dark:bg-cyan-900/30", border: "border-cyan-400 dark:border-cyan-500", text: "text-cyan-700 dark:text-cyan-300", dot: "bg-cyan-500", icon: CalendarIcon },
  SCHEDULED_WITH_VENDOR: { bg: "bg-cyan-50 dark:bg-cyan-900/30", border: "border-cyan-400 dark:border-cyan-500", text: "text-cyan-700 dark:text-cyan-300", dot: "bg-cyan-500", icon: CalendarIcon },
  // Escalation
  ESCALATE_MANAGER_REVIEW: { bg: "bg-red-50 dark:bg-red-900/30", border: "border-red-400 dark:border-red-500", text: "text-red-700 dark:text-red-300", dot: "bg-red-500", icon: FlagIcon },
  // Terminal
  RESOLVED: { bg: "bg-teal-50 dark:bg-teal-900/30", border: "border-teal-400 dark:border-teal-500", text: "text-teal-700 dark:text-teal-300", dot: "bg-teal-500", icon: CheckCircleIcon },
  RESOLVED_NO_USER_RESPONSE: { bg: "bg-teal-50 dark:bg-teal-900/30", border: "border-teal-400 dark:border-teal-500", text: "text-teal-700 dark:text-teal-300", dot: "bg-teal-500", icon: CheckCircleIcon },
  CLOSED: { bg: "bg-slate-100 dark:bg-slate-700/50", border: "border-slate-400 dark:border-slate-500", text: "text-slate-700 dark:text-slate-300", dot: "bg-slate-400", icon: XMarkIcon },
  CANCELLED: { bg: "bg-rose-50 dark:bg-rose-900/30", border: "border-rose-400 dark:border-rose-500", text: "text-rose-700 dark:text-rose-300", dot: "bg-rose-500", icon: XMarkIcon },
};

const PRIORITY_CFG = {
  CRITICAL: { gradient: "from-red-500 to-rose-600", bg: "bg-red-50 dark:bg-red-900/30", text: "text-red-700 dark:text-red-300", bar: "bg-red-500", pulse: true },
  HIGH: { gradient: "from-orange-500 to-amber-600", bg: "bg-orange-50 dark:bg-orange-900/30", text: "text-orange-700 dark:text-orange-300", bar: "bg-orange-500", pulse: false },
  MEDIUM: { gradient: "from-blue-500 to-cyan-600", bg: "bg-blue-50 dark:bg-blue-900/30", text: "text-blue-700 dark:text-blue-300", bar: "bg-blue-500", pulse: false },
  LOW: { gradient: "from-emerald-500 to-teal-600", bg: "bg-emerald-50 dark:bg-emerald-900/30", text: "text-emerald-700 dark:text-emerald-300", bar: "bg-emerald-500", pulse: false },
};

const AUDIT_ICON_CFG = {
  CREATED: { icon: PlusIcon, color: "from-emerald-500 to-green-600", bg: "bg-emerald-100 dark:bg-emerald-900/30" },
  UPDATED: { icon: PencilIcon, color: "from-blue-500 to-cyan-600", bg: "bg-blue-100 dark:bg-blue-900/30" },
  ASSIGNED: { icon: UserIcon, color: "from-purple-500 to-indigo-600", bg: "bg-purple-100 dark:bg-purple-900/30" },
  CLOSED: { icon: CheckCircleIcon, color: "from-slate-500 to-gray-600", bg: "bg-slate-100 dark:bg-slate-800" },
  REOPENED: { icon: ArrowUturnLeftIcon, color: "from-amber-500 to-orange-600", bg: "bg-amber-100 dark:bg-amber-900/30" },
  COMMENTED: { icon: ChatBubbleLeftRightIcon, color: "from-pink-500 to-rose-600", bg: "bg-pink-100 dark:bg-pink-900/30" },
  ESCALATED: { icon: FlagIcon, color: "from-red-500 to-rose-600", bg: "bg-red-100 dark:bg-red-900/30" },
};

// ─── Status display labels ────────────────────────────────────────────────────
const STATUS_LABELS = {
  NEW: "New", UNASSIGNED: "Unassigned", ASSIGNED: "Assigned",
  WORK_IN_PROGRESS: "Work In Progress", ON_HOLD: "On Hold",
  CLIENT_UPDATED: "Client Updated", FOLLOW_UP: "Follow up",
  FOLLOW_UP_01: "Follow-up 01", FOLLOW_UP_02: "Follow-up 02", FOLLOW_UP_03: "Follow-up 03",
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
  RESOLVED: "Resolved", RESOLVED_NO_USER_RESPONSE: "Resolved › No User Response",
  CLOSED: "Closed", CANCELLED: "Cancelled",
};

// ─── Small shared components ──────────────────────────────────────────────────

function StatusBadge({ status, statusDisplayName }) {
  const cfg = STATUS_CFG[status] || STATUS_CFG.NEW;
  const Icon = cfg.icon;
  const label = statusDisplayName || STATUS_LABELS[status] || status?.replace(/_/g, " ");
  return (
    <span className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full border text-xs font-semibold ${cfg.bg} ${cfg.border} ${cfg.text}`}>
      <Icon className="w-3.5 h-3.5" />
      {label}
    </span>
  );
}

function PriorityBadge({ priority }) {
  const cfg = PRIORITY_CFG[priority] || PRIORITY_CFG.MEDIUM;
  return (
    <span className={`inline-flex items-center gap-2 px-3 py-1.5 rounded-full text-xs font-bold ${cfg.bg} ${cfg.text}`}>
      <span className={`w-2 h-2 rounded-full bg-gradient-to-br ${cfg.gradient} ${cfg.pulse ? "animate-pulse" : ""}`} />
      {priority}
    </span>
  );
}

function MetaRow({ icon: Icon, label, children }) {
  return (
    <div className="flex items-start gap-3 py-3 border-b border-gray-100 dark:border-gray-700/60 last:border-0">
      <div className="flex-shrink-0 w-7 h-7 rounded-lg bg-gray-100 dark:bg-gray-700 flex items-center justify-center mt-0.5">
        <Icon className="w-3.5 h-3.5 text-gray-500 dark:text-gray-400" />
      </div>
      <div className="flex-1 min-w-0">
        <p className="text-xs text-gray-500 dark:text-gray-400 mb-0.5">{label}</p>
        <div className="text-sm font-medium text-gray-800 dark:text-gray-200">{children || <span className="text-gray-400 dark:text-gray-500">—</span>}</div>
      </div>
    </div>
  );
}

function SLABar({ label, breached, pct }) {
  const color = breached ? "bg-red-500" : pct > 80 ? "bg-orange-500" : "bg-emerald-500";
  return (
    <div className="mb-3 last:mb-0">
      <div className="flex items-center justify-between mb-1">
        <span className="text-xs text-gray-600 dark:text-gray-400">{label}</span>
        {breached
          ? <span className="text-xs font-semibold text-red-600 dark:text-red-400">Breached</span>
          : <span className="text-xs font-semibold text-emerald-600 dark:text-emerald-400">On Track</span>
        }
      </div>
      <div className="h-1.5 bg-gray-200 dark:bg-gray-700 rounded-full overflow-hidden">
        <div className={`h-full rounded-full ${color} transition-all duration-500`} style={{ width: `${Math.min(100, pct || 0)}%` }} />
      </div>
    </div>
  );
}

function formatDate(d) {
  if (!d) return "—";
  return new Date(d).toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric", hour: "2-digit", minute: "2-digit" });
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
  const [audits, setAudits] = useState([]);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState("comments");
  const [newComment, setNewComment] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [actionLoading, setActionLoading] = useState(false);
  const [statusChanging, setStatusChanging] = useState(false);

  const load = useCallback(async (silent = false) => {
    if (!id) return;
    if (!silent) setLoading(true);
    try {
      const [detail, cmts, slaData, history] = await Promise.all([
        ticketService.getTicketDetail(id).catch(() => ticketService.getTicketById(id).catch(() => null)),
        commentService.getComments(id).catch(() => []),
        slaService.getSlaStatus(id).catch(() => null),
        auditService.getTicketHistory(id).catch(() => []),
      ]);
      setTicket(detail);
      setComments(cmts || []);
      setSla(slaData);
      setAudits(history || []);
    } catch {
      toast.error("Failed to load ticket");
    } finally {
      setLoading(false);
    }
  }, [id]);

  useEffect(() => { load(); }, [load]);

  // Silent auto-refresh every 3s to pick up SuperOps sync changes
  useEffect(() => {
    const interval = setInterval(() => {
      load(true); // silent=true: no loading spinner during background refresh
    }, 3000);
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
      await commentService.addComment(id, { content: newComment, isPublic: true });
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
      <div className="flex items-center justify-center min-h-[60vh]">
        <div className="text-center">
          <div className="relative inline-block mb-4">
            <div className="absolute inset-0 bg-sky-500/20 blur-xl rounded-full animate-pulse" />
            <Spinner className="w-10 h-10 text-sky-500 relative" />
          </div>
          <p className="text-sm text-gray-500 dark:text-gray-400">Loading ticket…</p>
        </div>
      </div>
    );
  }

  if (!ticket) {
    return (
      <div className="flex flex-col items-center justify-center min-h-[60vh] gap-4">
        <ExclamationTriangleIcon className="w-12 h-12 text-gray-400" />
        <p className="text-gray-600 dark:text-gray-400 font-medium">Ticket not found</p>
        <button onClick={() => navigate(-1)} className="text-sm text-sky-600 hover:underline">← Go back</button>
      </div>
    );
  }

  const statusCfg = STATUS_CFG[ticket.status] || STATUS_CFG.NEW;
  const priorityCfg = PRIORITY_CFG[ticket.priority] || PRIORITY_CFG.MEDIUM;
  const isClosed = ["CLOSED", "CANCELLED", "RESOLVED", "RESOLVED_NO_USER_RESPONSE"].includes(ticket.status);

  const TABS = [
    { id: "comments", label: "Comments", icon: ChatBubbleLeftRightIcon, count: comments.length },
    { id: "activity", label: "Activity", icon: ClipboardDocumentListIcon, count: audits.length },
  ];

  return (
    <div className="max-w-6xl mx-auto py-4 px-0">

      {/* ── Back nav ─────────────────────────────────────────────────────── */}
      <button
        onClick={() => navigate(-1)}
        className="inline-flex items-center gap-2 text-sm text-gray-500 dark:text-gray-400 hover:text-sky-600 dark:hover:text-sky-400 mb-5 transition-colors group"
      >
        <ArrowLeftIcon className="w-4 h-4 group-hover:-translate-x-0.5 transition-transform" />
        Back to Tickets
      </button>

      {/* ── Hero header ──────────────────────────────────────────────────── */}
      <div className="bg-white dark:bg-gray-800/60 rounded-2xl border border-gray-200 dark:border-gray-700/60 shadow-sm mb-5 overflow-hidden">
        {/* priority color bar */}
        <div className={`h-1 bg-gradient-to-r ${priorityCfg.gradient}`} />
        <div className="p-6">
          <div className="flex flex-col lg:flex-row lg:items-start gap-4">
            {/* ticket number + subject */}
            <div className="flex-1 min-w-0">
              <div className="flex items-center gap-2 mb-2">
                <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-sky-50 dark:bg-sky-900/30 border border-sky-200 dark:border-sky-700/50 text-xs font-bold text-sky-700 dark:text-sky-300">
                  <HashtagIcon className="w-3 h-3" />
                  {ticket.ticketNumber}
                </span>
                <span className="text-xs text-gray-400 dark:text-gray-500">{ticket.source?.replace(/_/g, " ")}</span>
              </div>
              <h1 className="text-xl font-bold text-gray-900 dark:text-white leading-tight mb-3">
                {ticket.subject}
              </h1>
              <div className="flex flex-wrap gap-2">
                <StatusBadge status={ticket.status} statusDisplayName={ticket.statusDisplayName} />
                <PriorityBadge priority={ticket.priority} />
                {ticket.category && (
                  <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-gray-100 dark:bg-gray-700 text-xs font-medium text-gray-600 dark:text-gray-300">
                    <FolderIcon className="w-3 h-3" />
                    {ticket.category?.replace(/_/g, " ")}
                  </span>
                )}
                {ticket.tags?.map(tag => (
                  <span key={tag} className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-sky-50 dark:bg-sky-900/20 text-xs text-sky-700 dark:text-sky-300 border border-sky-200 dark:border-sky-800">
                    <TagIcon className="w-3 h-3" />{tag}
                  </span>
                ))}
              </div>
            </div>

            {/* actions */}
            <div className="flex flex-wrap gap-2 lg:flex-col lg:items-end">
              <button
                onClick={() => navigate(`/dashboard/tickets/${id}/edit`)}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-sm font-medium border border-gray-300 dark:border-gray-600 text-gray-700 dark:text-gray-200 bg-white dark:bg-gray-700 hover:bg-gray-50 dark:hover:bg-gray-600 transition-colors"
              >
                <PencilIcon className="w-4 h-4" />Edit
              </button>
              {!isClosed && ticket.status !== "RESOLVED" && (
                <button
                  disabled={actionLoading}
                  onClick={() => handleStatusAction("resolve")}
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-sm font-semibold transition-colors disabled:opacity-50"
                  style={{ background: "linear-gradient(135deg,#059669,#047857)", color: "#ffffff", boxShadow: "0 2px 8px rgba(5,150,105,0.4)" }}
                >
                  {actionLoading ? <Spinner className="w-4 h-4" style={{ color: "#ffffff" }} /> : <CheckCircleSolid className="w-4 h-4" />}
                  Resolve
                </button>
              )}
              {ticket.status === "RESOLVED" && (
                <button
                  disabled={actionLoading}
                  onClick={() => handleStatusAction("close")}
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-sm font-semibold transition-colors disabled:opacity-50"
                  style={{ background: "linear-gradient(135deg,#475569,#334155)", color: "#ffffff", boxShadow: "0 2px 8px rgba(71,85,105,0.4)" }}
                >
                  {actionLoading ? <Spinner className="w-4 h-4" style={{ color: "#ffffff" }} /> : <XMarkIcon className="w-4 h-4" />}
                  Close
                </button>
              )}
              {isClosed && (
                <button
                  disabled={actionLoading}
                  onClick={() => handleStatusAction("reopen")}
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-sm font-semibold transition-colors disabled:opacity-50"
                  style={{ background: "linear-gradient(135deg,#d97706,#b45309)", color: "#ffffff", boxShadow: "0 2px 8px rgba(217,119,6,0.4)" }}
                >
                  {actionLoading ? <Spinner className="w-4 h-4" style={{ color: "#ffffff" }} /> : <ArrowUturnLeftIcon className="w-4 h-4" />}
                  Reopen
                </button>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* ── Two-column body ───────────────────────────────────────────────── */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">

        {/* ── Left: description + tabs ──────────────────────────────────── */}
        <div className="lg:col-span-2 space-y-5">

          {/* Description */}
          <div className="bg-white dark:bg-gray-800/60 rounded-2xl border border-gray-200 dark:border-gray-700/60 shadow-sm p-5">
            <div className="flex items-center gap-2 mb-3">
              <DocumentTextIcon className="w-4 h-4 text-gray-500 dark:text-gray-400" />
              <h2 className="text-sm font-semibold text-gray-700 dark:text-gray-300">Description</h2>
            </div>
            <p className="text-sm text-gray-700 dark:text-gray-300 leading-relaxed whitespace-pre-wrap">
              {ticket.description || <span className="text-gray-400 italic">No description provided.</span>}
            </p>
          </div>

          {/* Tabs */}
          <div className="bg-white dark:bg-gray-800/60 rounded-2xl border border-gray-200 dark:border-gray-700/60 shadow-sm overflow-hidden">
            {/* Tab header */}
            <div className="flex border-b border-gray-200 dark:border-gray-700/60">
              {TABS.map(tab => {
                const Icon = tab.icon;
                const active = activeTab === tab.id;
                return (
                  <button
                    key={tab.id}
                    onClick={() => setActiveTab(tab.id)}
                    className={`flex items-center gap-2 px-5 py-3.5 text-sm font-medium border-b-2 transition-colors ${active
                      ? "border-sky-500 text-sky-600 dark:text-sky-400"
                      : "border-transparent text-gray-500 dark:text-gray-400 hover:text-gray-700 dark:hover:text-gray-200"
                      }`}
                  >
                    <Icon className="w-4 h-4" />
                    {tab.label}
                    {tab.count > 0 && (
                      <span className={`text-xs px-1.5 py-0.5 rounded-full font-bold ${active ? "bg-sky-100 dark:bg-sky-900/40 text-sky-700 dark:text-sky-300" : "bg-gray-100 dark:bg-gray-700 text-gray-600 dark:text-gray-400"}`}>
                        {tab.count}
                      </span>
                    )}
                  </button>
                );
              })}
            </div>

            {/* Comments tab */}
            {activeTab === "comments" && (
              <div className="p-5">
                {/* Add comment */}
                <div className="mb-5">
                  <div className="flex items-start gap-3">
                    <Avatar
                      src={`https://ui-avatars.com/api/?name=${encodeURIComponent(user?.name || "User")}&background=0ea5e9&color=fff&size=36`}
                      size="sm"
                      className="border-2 border-white dark:border-gray-700 shadow-sm flex-shrink-0 mt-0.5"
                    />
                    <div className="flex-1">
                      <textarea
                        rows={3}
                        value={newComment}
                        onChange={e => setNewComment(e.target.value)}
                        onKeyDown={e => { if (e.key === "Enter" && (e.ctrlKey || e.metaKey)) { e.preventDefault(); handleAddComment(); } }}
                        placeholder="Write a comment… (Ctrl+Enter to submit)"
                        className="w-full px-3.5 py-2.5 text-sm rounded-xl border border-gray-200 dark:border-gray-600 bg-white dark:bg-gray-700 text-gray-900 dark:text-gray-100 placeholder-gray-400 dark:placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-sky-500 focus:border-transparent resize-none transition-colors"
                      />
                      <div className="flex justify-end mt-2">
                        <button
                          onClick={handleAddComment}
                          disabled={submitting || !newComment.trim()}
                          className="inline-flex items-center gap-2 px-4 py-2 rounded-xl text-sm font-semibold !text-white transition-colors disabled:opacity-50"
                          style={{ background: "linear-gradient(135deg,#0ea5e9,#0284c7)", boxShadow: "0 2px 8px rgba(2,132,199,0.4)" }}
                        >
                          {submitting ? <Spinner className="w-4 h-4" /> : <PaperAirplaneIcon className="w-4 h-4" />}
                          Comment
                        </button>
                      </div>
                    </div>
                  </div>
                </div>

                {/* Comment list */}
                {comments.length === 0 ? (
                  <div className="text-center py-10">
                    <ChatBubbleLeftRightIcon className="w-10 h-10 text-gray-300 dark:text-gray-600 mx-auto mb-2" />
                    <p className="text-sm text-gray-500 dark:text-gray-400">No comments yet. Be the first!</p>
                  </div>
                ) : (
                  <div className="space-y-4">
                    {comments.map((c, i) => (
                      <div key={c.id || i} className="flex items-start gap-3">
                        <Avatar
                          src={`https://ui-avatars.com/api/?name=${encodeURIComponent(c.authorName || c.userName || "U")}&background=random&size=32`}
                          size="sm"
                          className="border-2 border-white dark:border-gray-700 shadow-sm flex-shrink-0 mt-0.5"
                        />
                        <div className="flex-1 min-w-0">
                          <div className="bg-gray-50 dark:bg-gray-700/60 rounded-2xl rounded-tl-sm px-4 py-3">
                            <div className="flex items-center gap-2 mb-1">
                              <span className="text-xs font-semibold text-gray-800 dark:text-gray-200">{c.authorName || c.userName || "Unknown"}</span>
                              <span className="text-xs text-gray-400 dark:text-gray-500">{timeAgo(c.createdAt)}</span>
                              {c.isPublic === false && (
                                <span className="text-xs px-1.5 py-0.5 rounded-full bg-amber-100 dark:bg-amber-900/30 text-amber-700 dark:text-amber-300 border border-amber-200 dark:border-amber-700">Internal</span>
                              )}
                            </div>
                            <p className="text-sm text-gray-700 dark:text-gray-300 leading-relaxed whitespace-pre-wrap">{c.content}</p>
                          </div>
                          {c.reactions?.length > 0 && (
                            <div className="flex gap-1 mt-1.5 ml-2">
                              {c.reactions.map((r, ri) => (
                                <span key={ri} className="text-sm px-1.5 py-0.5 rounded-full bg-white dark:bg-gray-700 border border-gray-200 dark:border-gray-600">{r.emoji} {r.count}</span>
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

            {/* Activity tab */}
            {activeTab === "activity" && (
              <div className="p-5">
                {audits.length === 0 ? (
                  <div className="text-center py-10">
                    <ClipboardDocumentListIcon className="w-10 h-10 text-gray-300 dark:text-gray-600 mx-auto mb-2" />
                    <p className="text-sm text-gray-500 dark:text-gray-400">No activity recorded yet.</p>
                  </div>
                ) : (
                  <div className="relative">
                    {/* vertical line */}
                    <div className="absolute left-5 top-2 bottom-2 w-px bg-gradient-to-b from-transparent via-gray-200 dark:via-gray-700 to-transparent" />
                    <div className="space-y-5">
                      {audits.map((a, i) => {
                        const key = a.action?.split("_")[0];
                        const cfg = AUDIT_ICON_CFG[key] || AUDIT_ICON_CFG.UPDATED;
                        const Icon = cfg.icon;
                        return (
                          <div key={a.id || i} className="flex gap-4 relative">
                            <div className={`relative z-10 flex-shrink-0 w-10 h-10 rounded-xl ${cfg.bg} flex items-center justify-center`}>
                              <div className={`p-1.5 rounded-lg bg-gradient-to-br ${cfg.color}`}>
                                <Icon className="w-3.5 h-3.5 text-white" />
                              </div>
                            </div>
                            <div className="flex-1 bg-gray-50 dark:bg-gray-700/50 rounded-2xl rounded-tl-sm px-4 py-3 min-w-0">
                              <div className="flex items-start justify-between gap-2 flex-wrap">
                                <span className="text-sm font-semibold text-gray-800 dark:text-gray-200">{a.action?.replace(/_/g, " ")}</span>
                                <span className="text-xs text-gray-400 dark:text-gray-500 whitespace-nowrap">{timeAgo(a.timestamp)}</span>
                              </div>
                              {a.description && <p className="text-xs text-gray-600 dark:text-gray-400 mt-1 leading-relaxed">{a.description}</p>}
                              <div className="flex items-center gap-2 mt-2">
                                <Avatar src={`https://ui-avatars.com/api/?name=${encodeURIComponent(a.userName || "U")}&background=random&size=20`} size="xs" className="border border-white dark:border-gray-600" />
                                <span className="text-xs text-gray-500 dark:text-gray-400">{a.userName || "System"}</span>
                              </div>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                )}
              </div>
            )}
          </div>
        </div>

        {/* ── Right: sidebar ────────────────────────────────────────────── */}
        <div className="space-y-5">

          {/* Requester */}
          <div className="bg-white dark:bg-gray-800/60 rounded-2xl border border-gray-200 dark:border-gray-700/60 shadow-sm p-5">
            <h2 className="text-xs font-bold uppercase tracking-wider text-gray-500 dark:text-gray-400 mb-3">Requester</h2>
            <div className="flex items-center gap-3 mb-3">
              <Avatar
                src={`https://ui-avatars.com/api/?name=${encodeURIComponent(ticket.requesterName || "User")}&background=0ea5e9&color=fff&size=48`}
                size="md"
                className="border-2 border-white dark:border-gray-700 shadow-md"
              />
              <div>
                <p className="text-sm font-semibold text-gray-900 dark:text-white">{ticket.requesterName || "Unknown"}</p>
                {ticket.requesterEmail && <p className="text-xs text-gray-500 dark:text-gray-400">{ticket.requesterEmail}</p>}
              </div>
            </div>
            {ticket.requesterPhone && (
              <div className="flex items-center gap-2 text-xs text-gray-500 dark:text-gray-400">
                <PhoneIcon className="w-3.5 h-3.5" />{ticket.requesterPhone}
              </div>
            )}
            {ticket.requesterLocation && (
              <div className="flex items-center gap-2 text-xs text-gray-500 dark:text-gray-400 mt-1">
                <MapPinIcon className="w-3.5 h-3.5" />{ticket.requesterLocation}
              </div>
            )}
          </div>

          {/* Status quick-change */}
          <div className="bg-white dark:bg-gray-800/60 rounded-2xl border border-gray-200 dark:border-gray-700/60 shadow-sm p-5">
            <h2 className="text-xs font-bold uppercase tracking-wider text-gray-500 dark:text-gray-400 mb-3">Change Status</h2>
            <div className="relative">
              <select
                value={ticket.status}
                onChange={e => handleStatusChange(e.target.value)}
                disabled={statusChanging}
                className="w-full px-3 py-2.5 text-sm rounded-xl border border-gray-200 dark:border-gray-600 bg-white dark:bg-gray-700 text-gray-900 dark:text-gray-100 focus:outline-none focus:ring-2 focus:ring-sky-500 appearance-none cursor-pointer disabled:opacity-50"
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
                  { value: "WAITING_CLIENT_RESPONSE", label: "Waiting > Client Response" },
                  { value: "WAITING_CLIENT_APPROVAL", label: "Waiting > Client Approval" },
                  { value: "WAITING_CLIENT_VERIFICATION", label: "Waiting > Client Verification" },
                  { value: "WAITING_3RD_PARTY_VENDOR", label: "Waiting > 3rd Party Vendor" },
                  { value: "WAITING_PARTS_SPARES", label: "Waiting > Parts/Spares" },
                  { value: "WAITING_QUOTE_REQUEST_RMA", label: "Waiting > Quote Request/RMA" },
                  { value: "WAITING_TECH_NEXT_ACTION", label: "Waiting > Tech Next Action" },
                  { value: "SCHEDULED_MAINTENANCE", label: "Scheduled > Maintenance" },
                  { value: "SCHEDULED_ON_SITE", label: "Scheduled > On Site" },
                  { value: "SCHEDULED_ONBOARDING", label: "Scheduled > On/Off-boarding" },
                  { value: "SCHEDULED_WITH_CLIENT", label: "Scheduled > With Client" },
                  { value: "SCHEDULED_WITH_VENDOR", label: "Scheduled > With Vendor" },
                  { value: "ESCALATE_MANAGER_REVIEW", label: "Escalate > Manager Review" },
                  { value: "RESOLVED", label: "Resolved" },
                  { value: "RESOLVED_NO_USER_RESPONSE", label: "Resolved > No User Response" },
                  { value: "CLOSED", label: "Closed" },
                  { value: "CANCELLED", label: "Cancelled" },
                ].map(s => (
                  <option key={s.value} value={s.value}>{s.label}</option>
                ))}
              </select>
              {statusChanging && (
                <div className="absolute right-3 top-1/2 -translate-y-1/2">
                  <ArrowPathIcon className="w-4 h-4 text-sky-500 animate-spin" />
                </div>
              )}
            </div>
          </div>

          {/* Metadata */}
          <div className="bg-white dark:bg-gray-800/60 rounded-2xl border border-gray-200 dark:border-gray-700/60 shadow-sm p-5">
            <h2 className="text-xs font-bold uppercase tracking-wider text-gray-500 dark:text-gray-400 mb-1">Details</h2>
            <MetaRow icon={CalendarIcon} label="Created">{formatDate(ticket.createdAt)}</MetaRow>
            <MetaRow icon={ClockIcon} label="Updated">{formatDate(ticket.updatedAt)}</MetaRow>
            {ticket.resolvedAt && <MetaRow icon={CheckCircleIcon} label="Resolved">{formatDate(ticket.resolvedAt)}</MetaRow>}
            {ticket.closedAt && <MetaRow icon={XMarkIcon} label="Closed">{formatDate(ticket.closedAt)}</MetaRow>}
            <MetaRow icon={FolderIcon} label="Category">{ticket.category?.replace(/_/g, " ")}</MetaRow>
            {ticket.subcategory && <MetaRow icon={FolderIcon} label="Subcategory">{ticket.subcategory}</MetaRow>}
            <MetaRow icon={GlobeAltIcon} label="Source">{ticket.source?.replace(/_/g, " ")}</MetaRow>
            {ticket.assignedTo && <MetaRow icon={UserIcon} label="Assigned To">{ticket.assignedTo}</MetaRow>}
            {ticket.requesterDepartment && <MetaRow icon={BuildingOfficeIcon} label="Department">{ticket.requesterDepartment}</MetaRow>}
          </div>

          {/* SuperOps sync panel */}
          <div className="bg-white dark:bg-gray-800/60 rounded-2xl border border-gray-200 dark:border-gray-700/60 shadow-sm p-5">
            <div className="flex items-center gap-2 mb-3">
              <ArrowPathIcon className="w-4 h-4 text-gray-500 dark:text-gray-400" />
              <h2 className="text-xs font-bold uppercase tracking-wider text-gray-500 dark:text-gray-400">SuperOps Sync</h2>
            </div>
            {ticket.superOpsTicketId ? (
              <div className="space-y-2">
                <div className="flex items-center gap-2">
                  <span className="w-2 h-2 rounded-full bg-emerald-500 flex-shrink-0" />
                  <span className="text-xs font-semibold text-emerald-700 dark:text-emerald-400">Linked</span>
                </div>
                {ticket.superOpsDisplayId && (
                  <div className="flex items-center justify-between py-2 px-3 rounded-lg bg-sky-50 dark:bg-sky-900/20 border border-sky-200 dark:border-sky-800">
                    <div>
                      <p className="text-xs text-sky-500 dark:text-sky-400 mb-0.5">SuperOps ID</p>
                      <p className="text-sm font-bold text-sky-700 dark:text-sky-300">{ticket.superOpsDisplayId}</p>
                    </div>
                    <a
                      href={`https://veganextin.superops.ai/tickets/${ticket.superOpsTicketId}`}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="flex items-center gap-1 text-xs text-sky-600 dark:text-sky-400 hover:text-sky-800 dark:hover:text-sky-200 transition-colors"
                    >
                      <LinkIcon className="w-3.5 h-3.5" />
                      Open
                    </a>
                  </div>
                )}
                <p className="text-xs text-gray-400 dark:text-gray-500">Auto-syncs every 1 min</p>
              </div>
            ) : (
              <div className="flex items-center gap-2">
                <span className="w-2 h-2 rounded-full bg-gray-400 flex-shrink-0" />
                <span className="text-xs text-gray-500 dark:text-gray-400">Not linked to SuperOps</span>
              </div>
            )}
          </div>

          {/* SLA */}
          {sla && (
            <div className="bg-white dark:bg-gray-800/60 rounded-2xl border border-gray-200 dark:border-gray-700/60 shadow-sm p-5">
              <div className="flex items-center gap-2 mb-3">
                <ShieldExclamationIcon className="w-4 h-4 text-gray-500 dark:text-gray-400" />
                <h2 className="text-xs font-bold uppercase tracking-wider text-gray-500 dark:text-gray-400">SLA Status</h2>
              </div>
              <SLABar
                label="Response SLA"
                breached={ticket.slaResponseBreached || sla?.responseBreached}
                pct={sla?.responsePercentage}
              />
              <SLABar
                label="Resolution SLA"
                breached={ticket.slaResolutionBreached || sla?.resolutionBreached}
                pct={sla?.resolutionPercentage}
              />
            </div>
          )}

          {/* Resolution note */}
          {ticket.resolution && (
            <div className="bg-emerald-50 dark:bg-emerald-900/20 rounded-2xl border border-emerald-200 dark:border-emerald-800/50 p-5">
              <div className="flex items-center gap-2 mb-2">
                <CheckCircleSolid className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
                <h2 className="text-xs font-bold uppercase tracking-wider text-emerald-700 dark:text-emerald-400">Resolution</h2>
              </div>
              <p className="text-sm text-emerald-800 dark:text-emerald-300 leading-relaxed">{ticket.resolution}</p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}