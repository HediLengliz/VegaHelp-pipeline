import React, { useState, useEffect, useCallback, useMemo } from "react";
import { useNavigate } from "react-router-dom";
import {
  Card,
  CardHeader,
  CardBody,
  Typography,
  Button,
  IconButton,
  Tooltip,
  Chip,
  Input,
  Dialog,
  DialogHeader,
  DialogBody,
  DialogFooter,
  Select,
  Option,
  Textarea,
  Tabs,
  TabsHeader,
  Tab,
  Avatar,
  Spinner,
  Progress,
} from "@material-tailwind/react";
import {
  PencilIcon,
  TrashIcon,
  EyeIcon,
  PlusIcon,
  MagnifyingGlassIcon,
  FunnelIcon,
  ArrowPathIcon,
  ClockIcon,
  UserIcon,
  ExclamationTriangleIcon,
  CheckCircleIcon,
  XMarkIcon,
  ChatBubbleLeftRightIcon,
  DocumentTextIcon,
  ChartBarIcon,
  ClipboardDocumentListIcon,
  ShieldExclamationIcon,
  StarIcon,
  PaperAirplaneIcon,
  LockClosedIcon,
  GlobeAltIcon,
  CalendarIcon,
  TagIcon,
  FlagIcon,
  ArrowRightIcon,
  MapPinIcon,
  WrenchScrewdriverIcon,
  BoltIcon,
} from "@heroicons/react/24/outline";
import { StarIcon as StarIconSolid } from "@heroicons/react/24/solid";
import {
  ticketService,
  TICKET_PRIORITIES,
  TICKET_CATEGORIES,
  TICKET_STATUSES,
} from "@/services/ticketService";
import { commentService } from "@/services/commentService";
import { slaService } from "@/services/slaService";
import { useAuth } from "@/contexts/AuthContext";
import { useNotifications } from "@/contexts/NotificationContext";
import { toast } from "react-toastify";
import { useCompany } from "@/contexts/CompanyContext";
import { companyService } from "@/services/companyService";
import { BuildingOfficeIcon } from "@heroicons/react/24/solid";

const dialogAnimate = {
  mount: { opacity: 1, scale: 1 },
  unmount: { opacity: 0, scale: 0.98 },
};

// ============ STATUS BADGE ============
const STATUS_CFG = {
  NEW: {
    dot: "bg-blue-500",
    bg: "bg-blue-50 dark:bg-transparent",
    text: "text-blue-700 dark:text-blue-300",
    label: "New",
  },
  OPEN: {
    dot: "bg-emerald-500",
    bg: "bg-emerald-50 dark:bg-transparent",
    text: "text-emerald-700 dark:text-emerald-300",
    label: "Open",
  },
  IN_PROGRESS: {
    dot: "bg-amber-500",
    bg: "bg-amber-50 dark:bg-transparent",
    text: "text-amber-700 dark:text-amber-300",
    label: "In Progress",
  },
  PENDING_USER: {
    dot: "bg-purple-500",
    bg: "bg-purple-50 dark:bg-transparent",
    text: "text-purple-700 dark:text-purple-300",
    label: "Pending User",
  },
  PENDING_VENDOR: {
    dot: "bg-indigo-500",
    bg: "bg-indigo-50 dark:bg-transparent",
    text: "text-indigo-700 dark:text-indigo-300",
    label: "Pending Vendor",
  },
  ON_HOLD: {
    dot: "bg-gray-400",
    bg: "bg-gray-100 dark:bg-transparent",
    text: "text-gray-600 dark:text-gray-400",
    label: "On Hold",
  },
  RESOLVED: {
    dot: "bg-teal-500",
    bg: "bg-teal-50 dark:bg-transparent",
    text: "text-teal-700 dark:text-teal-300",
    label: "Resolved",
  },
  CLOSED: {
    dot: "bg-slate-400",
    bg: "bg-slate-100 dark:bg-transparent",
    text: "text-slate-600 dark:text-slate-400",
    label: "Closed",
  },
  CANCELLED: {
    dot: "bg-rose-500",
    bg: "bg-rose-50 dark:bg-transparent",
    text: "text-rose-700 dark:text-rose-300",
    label: "Cancelled",
  },
};

const StatusBadge = ({ status }) => {
  const cfg = STATUS_CFG[status] || STATUS_CFG.NEW;
  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-[11px] font-semibold ${cfg.bg} ${cfg.text}`}
    >
      <span className={`h-1.5 w-1.5 shrink-0 rounded-full ${cfg.dot}`} />
      {cfg.label}
    </span>
  );
};

// ============ PRIORITY BADGE ============
const PRIORITY_CFG = {
  CRITICAL: {
    dot: "bg-red-500 animate-pulse",
    bg: "bg-red-50 dark:bg-transparent",
    text: "text-red-700 dark:text-red-300",
    label: "Critical",
  },
  HIGH: {
    dot: "bg-orange-500",
    bg: "bg-orange-50 dark:bg-transparent",
    text: "text-orange-700 dark:text-orange-300",
    label: "High",
  },
  MEDIUM: {
    dot: "bg-blue-500",
    bg: "bg-blue-50 dark:bg-transparent",
    text: "text-blue-700 dark:text-blue-300",
    label: "Medium",
  },
  LOW: {
    dot: "bg-emerald-500",
    bg: "bg-emerald-50 dark:bg-transparent",
    text: "text-emerald-700 dark:text-emerald-300",
    label: "Low",
  },
};

const PriorityBadge = ({ priority }) => {
  const cfg = PRIORITY_CFG[priority] || PRIORITY_CFG.MEDIUM;
  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-[11px] font-semibold ${cfg.bg} ${cfg.text}`}
    >
      <span className={`h-1.5 w-1.5 shrink-0 rounded-full ${cfg.dot}`} />
      {cfg.label}
    </span>
  );
};

// ── Priority row accent (left border colour) ──────────────────────────────
const priorityAccent = (p) =>
  ({
    CRITICAL: "border-l-4 border-l-red-500",
    HIGH: "border-l-4 border-l-orange-400",
    MEDIUM: "border-l-4 border-l-blue-400",
    LOW: "border-l-4 border-l-emerald-400",
  })[p] || "border-l-4 border-l-gray-200 dark:border-l-gray-700";

// ============ TICKET TYPE BADGE ============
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
    label: "Service",
  },
};

const TicketTypeBadge = ({ type }) => {
  const cfg = TICKET_TYPE_CFG[type] || TICKET_TYPE_CFG.INCIDENT;
  const Icon = cfg.icon;
  return (
    <span
      className={`inline-flex items-center gap-1 rounded-md border px-2 py-0.5 text-[10px] font-bold uppercase tracking-wide ${cfg.bg} ${cfg.text} ${cfg.border}`}
    >
      <Icon className="h-3 w-3 shrink-0" />
      {cfg.label}
    </span>
  );
};

// ── Shared ticket row ─────────────────────────────────────────────────────
const TicketRow = ({
  ticket,
  activeTab,
  clientNameMap,
  onView,
  onAudit,
  onCompliance,
  onDelete,
  isRegularUser,
  canFileCompliance,
  getViolationLabel,
  formatDate,
  navigate,
}) => (
  <tr
    className={`group cursor-pointer border-b border-gray-100 bg-white transition-all hover:bg-blue-50/60 dark:border-gray-800 dark:bg-gray-900 dark:hover:bg-gray-800/80 ${priorityAccent(ticket.priority)}`}
    onClick={() => onView(ticket)}
  >
    {/* Type — always visible */}
    <td className="w-[90px] px-3 py-3">
      <TicketTypeBadge type={ticket.superOpsTicketType} />
    </td>

    {/* ID — always visible */}
    <td className="w-[90px] px-3 py-3">
      <span className="font-mono whitespace-nowrap text-[11px] font-bold tracking-tight text-[#1a6386] dark:text-cyan-400">
        #{ticket.superOpsDisplayId || ticket.ticketNumber}
      </span>
    </td>

    {/* Subject — fills remaining space */}
    <td className="px-3 py-3">
      <div className="flex flex-col gap-0.5">
        <span className="line-clamp-1 block text-[13px] font-medium text-gray-800 dark:text-gray-100">
          {ticket.subject}
        </span>
        <div className="flex items-center gap-2">
          <StatusBadge
            status={activeTab === "compliance" ? null : ticket.status}
          />
          <PriorityBadge priority={ticket.priority} />
        </div>
      </div>
    </td>

    {/* Requester — hidden on mobile */}
    <td className="hidden w-[150px] px-3 py-3 md:table-cell">
      <div className="flex max-w-[140px] items-center gap-2">
        <img
          src={`https://ui-avatars.com/api/?name=${encodeURIComponent(ticket.requesterName || "User")}&background=6366f1&color=fff&size=28&bold=true`}
          className="h-6 w-6 shrink-0 rounded-full ring-2 ring-white dark:ring-gray-800"
          alt=""
        />
        <div className="min-w-0">
          <span className="block truncate text-[12px] font-medium text-gray-700 dark:text-gray-200">
            {ticket.requesterName || "Unknown"}
          </span>
          {ticket.requesterEmail && (
            <span className="block truncate text-[10px] text-gray-400 dark:text-gray-500">
              {ticket.requesterEmail}
            </span>
          )}
        </div>
      </div>
    </td>

    {/* Company — hidden below lg, non-compliance only */}
    {activeTab !== "compliance" && (
      <td className="hidden w-[150px] px-3 py-3 lg:table-cell">
        {ticket.superOpsClientId ? (
          <div className="flex max-w-[140px] items-center gap-1.5">
            <div className="flex h-6 w-6 shrink-0 items-center justify-center rounded-md bg-indigo-100 dark:bg-indigo-900/40">
              <BuildingOfficeIcon className="h-3.5 w-3.5 text-indigo-600 dark:text-indigo-400" />
            </div>
            <span className="truncate text-[12px] font-medium text-gray-700 dark:text-gray-300">
              {ticket.superOpsClientName ||
                clientNameMap[ticket.superOpsClientId] ||
                ticket.superOpsClientId}
            </span>
          </div>
        ) : (
          <span className="select-none text-xs text-gray-300 dark:text-gray-600">
            —
          </span>
        )}
      </td>
    )}

    {/* Location — hidden below lg */}
    {activeTab !== "compliance" && (
      <td className="hidden w-[130px] px-3 py-3 lg:table-cell">
        {ticket.superOpsSiteName ? (
          <div className="flex max-w-[120px] items-center gap-1.5">
            <MapPinIcon className="text-emerald-500 h-3.5 w-3.5 shrink-0" />
            <span className="truncate text-[11px] text-gray-600 dark:text-gray-400">
              {ticket.superOpsSiteName}
            </span>
          </div>
        ) : (
          <span className="select-none text-xs text-gray-300 dark:text-gray-600">
            —
          </span>
        )}
      </td>
    )}

    {/* Technician — hidden below xl */}
    {activeTab !== "compliance" && (
      <td className="hidden w-[140px] px-3 py-3 xl:table-cell">
        {ticket.superOpsTechnicianName ? (
          <div className="flex max-w-[130px] items-center gap-1.5">
            <img
              src={`https://ui-avatars.com/api/?name=${encodeURIComponent(ticket.superOpsTechnicianName)}&background=059669&color=fff&size=24&bold=true`}
              className="h-5 w-5 shrink-0 rounded-full ring-2 ring-white dark:ring-gray-800"
              alt=""
            />
            <span className="truncate text-[11px] font-medium text-gray-600 dark:text-gray-400">
              {ticket.superOpsTechnicianName}
            </span>
          </div>
        ) : (
          <span className="select-none text-xs text-gray-300 dark:text-gray-600">
            —
          </span>
        )}
      </td>
    )}

    {/* Created — hidden on mobile */}
    <td className="hidden w-[110px] px-3 py-3 sm:table-cell">
      <div className="flex items-center gap-1.5">
        <CalendarIcon className="h-3.5 w-3.5 shrink-0 text-gray-400" />
        <span className="whitespace-nowrap text-[11px] text-gray-500 dark:text-gray-400">
          {formatDate(
            activeTab === "compliance"
              ? ticket.complianceFiledAt
              : ticket.createdAt,
          )}
        </span>
      </div>
    </td>

    {/* Actions — always visible, sticky right */}
    <td
      className="sticky right-0 w-[120px] flex-shrink-0 border-l border-gray-100 bg-white px-2 py-2 shadow-[-8px_0_12px_-4px_rgba(0,0,0,0.04)] transition-colors group-hover:bg-blue-50/60 dark:border-gray-800 dark:bg-gray-900 dark:shadow-[-8px_0_12px_-4px_rgba(0,0,0,0.5)] dark:group-hover:bg-gray-800/80"
      onClick={(e) => e.stopPropagation()}
    >
      <div className="flex items-center justify-end gap-0.5">
        <Tooltip content="View">
          <button
            onClick={() => onView(ticket)}
            className="hover:bg-sky-100 dark:hover:bg-sky-900/30 hover:text-sky-600 dark:hover:text-sky-400 rounded-lg p-1.5 text-gray-400 transition-colors"
          >
            <EyeIcon className="h-3.5 w-3.5" />
          </button>
        </Tooltip>
        {activeTab === "compliance" ? (
          <>
            <Tooltip content="Edit compliance">
              <button
                onClick={() => onCompliance(ticket, "edit")}
                className="rounded-lg p-1.5 text-gray-400 transition-colors hover:bg-blue-100 hover:text-blue-600 dark:hover:bg-blue-900/30 dark:hover:text-blue-400"
              >
                <PencilIcon className="h-3.5 w-3.5" />
              </button>
            </Tooltip>
            <Tooltip content="Delete">
              <button
                onClick={() => onDelete(ticket.id)}
                className="rounded-lg p-1.5 text-gray-400 transition-colors hover:bg-red-100 hover:text-red-500 dark:hover:bg-red-900/30"
              >
                <TrashIcon className="h-3.5 w-3.5" />
              </button>
            </Tooltip>
          </>
        ) : (
          <>
            <Tooltip content="Audits">
              <button
                onClick={() => onAudit(ticket)}
                className="rounded-lg p-1.5 text-gray-400 transition-colors hover:bg-blue-100 hover:text-blue-600 dark:hover:bg-blue-900/30 dark:hover:text-blue-400"
              >
                <ClipboardDocumentListIcon className="h-3.5 w-3.5" />
              </button>
            </Tooltip>
            {!isRegularUser && canFileCompliance(ticket) && (
              <Tooltip content="Compliance">
                <button
                  onClick={() => onCompliance(ticket, "file")}
                  className="rounded-lg p-1.5 text-gray-400 transition-colors hover:bg-amber-100 hover:text-amber-600 dark:hover:bg-amber-900/30 dark:hover:text-amber-400"
                >
                  <ShieldExclamationIcon className="h-3.5 w-3.5" />
                </button>
              </Tooltip>
            )}
            <Tooltip content="Delete">
              <button
                onClick={() => onDelete(ticket.id)}
                className="rounded-lg p-1.5 text-gray-400 transition-colors hover:bg-red-100 hover:text-red-500 dark:hover:bg-red-900/30"
              >
                <TrashIcon className="h-3.5 w-3.5" />
              </button>
            </Tooltip>
          </>
        )}
      </div>
    </td>
  </tr>
);

// ============ MODERN STAR RATING COMPONENT ============
const StarRating = ({ rating, setRating, size = "lg", readonly = false }) => {
  const [hoverRating, setHoverRating] = useState(0);

  const sizeClasses = {
    sm: "h-5 w-5",
    md: "h-7 w-7",
    lg: "h-10 w-10",
    xl: "h-12 w-12",
  };

  return (
    <div className="flex gap-1">
      {[1, 2, 3, 4, 5].map((star) => {
        const isFilled = (hoverRating || rating) >= star;
        const isHalf =
          (hoverRating || rating) >= star - 0.5 &&
          (hoverRating || rating) < star;

        return (
          <button
            key={star}
            type="button"
            disabled={readonly}
            onClick={() => !readonly && setRating?.(star)}
            onMouseEnter={() => !readonly && setHoverRating(star)}
            onMouseLeave={() => !readonly && setHoverRating(0)}
            className={`relative transition-all duration-200 ${readonly ? "cursor-default" : "cursor-pointer hover:scale-110"}
                            ${isFilled ? "text-amber-400 drop-shadow-lg" : "text-gray-300 dark:text-gray-600"}`}
          >
            {/* Background star (gray) */}
            <StarIcon
              className={`${sizeClasses[size]} transition-all duration-200`}
            />

            {/* Foreground star (filled with gradient) */}
            <div
              className={`absolute inset-0 transition-all duration-200 ${isFilled ? "opacity-100" : "opacity-0"}`}
            >
              <StarIconSolid
                className={`${sizeClasses[size]} ${star <= 2 ? "text-gradient-red" : star === 3 ? "text-gradient-amber" : "text-gradient-green"}`}
                style={{
                  fill:
                    star <= 2
                      ? "url(#gradientRed)"
                      : star === 3
                        ? "url(#gradientAmber)"
                        : "url(#gradientGreen)",
                  filter: "drop-shadow(0 2px 4px rgba(251, 191, 36, 0.4))",
                }}
              />
            </div>
          </button>
        );
      })}

      {/* SVG Gradients */}
      <svg className="absolute h-0 w-0">
        <defs>
          <linearGradient id="gradientRed" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#ef4444" />
            <stop offset="100%" stopColor="#dc2626" />
          </linearGradient>
          <linearGradient
            id="gradientAmber"
            x1="0%"
            y1="0%"
            x2="100%"
            y2="100%"
          >
            <stop offset="0%" stopColor="#fbbf24" />
            <stop offset="100%" stopColor="#f59e0b" />
          </linearGradient>
          <linearGradient
            id="gradientGreen"
            x1="0%"
            y1="0%"
            x2="100%"
            y2="100%"
          >
            <stop offset="0%" stopColor="#10b981" />
            <stop offset="100%" stopColor="#059669" />
          </linearGradient>
        </defs>
      </svg>
    </div>
  );
};

// ============ MODERN CLOSE CONFIRMATION MODAL ============
const CloseTicketModal = ({
  isOpen,
  onClose,
  onConfirm,
  ticketNumber,
  loading,
}) => {
  const [confirmationText, setConfirmationText] = useState("");
  const requiredText = "CLOSE";

  if (!isOpen) return null;

  return (
    <Dialog
      open={isOpen}
      handler={onClose}
      size="md"
      className="dark:bg-gray-900"
      animate={dialogAnimate}
    >
      <DialogHeader className="flex flex-col items-center gap-4 border-b pb-4 pt-8 dark:border-gray-800">
        <div className="relative">
          <div className="absolute inset-0 rounded-full bg-red-500/20 opacity-60 blur-lg" />
          <div className="to-rose-600/20 relative rounded-2xl border border-red-500/30 bg-gradient-to-br from-red-500/20 p-4">
            <CheckCircleIcon className="h-10 w-10 text-red-500" />
          </div>
        </div>
        <div className="text-center">
          <Typography variant="h4" className="font-bold dark:text-white">
            Close Ticket
          </Typography>
          <Typography
            variant="small"
            className="mt-1 text-gray-500 dark:text-gray-400"
          >
            {ticketNumber || "-"}
          </Typography>
        </div>
      </DialogHeader>

      <DialogBody className="px-8 py-6">
        <div className="space-y-4">
          <div className="rounded-xl border border-amber-200 bg-amber-50 p-4 dark:border-amber-800 dark:bg-amber-900/20">
            <div className="flex items-start gap-3">
              <ExclamationTriangleIcon className="mt-0.5 h-5 w-5 shrink-0 text-amber-500" />
              <div>
                <Typography className="text-sm font-medium text-amber-800 dark:text-amber-300">
                  Before closing, please ensure:
                </Typography>
                <ul className="mt-2 space-y-1 text-sm text-amber-700 dark:text-amber-400">
                  <li>• The issue has been resolved</li>
                  <li>• All necessary actions are completed</li>
                  <li>• The requester has been notified</li>
                </ul>
              </div>
            </div>
          </div>

          <div className="pt-4">
            <Typography className="mb-3 text-sm text-gray-600 dark:text-gray-400">
              Type <strong className="text-red-500">{requiredText}</strong> to
              confirm:
            </Typography>
            <Input
              type="text"
              value={confirmationText}
              onChange={(e) => setConfirmationText(e.target.value)}
              placeholder={requiredText}
              className="font-mono text-center text-lg tracking-widest dark:text-white"
              labelProps={{ className: "dark:text-gray-400" }}
            />
          </div>
        </div>
      </DialogBody>

      <DialogFooter className="gap-3 border-t px-8 pb-8 pt-6 dark:border-gray-800">
        <Button
          variant="text"
          color="gray"
          onClick={onClose}
          className="dark:text-gray-400"
        >
          Cancel
        </Button>
        <Button
          className={`to-rose-600 bg-gradient-to-r from-red-500 shadow-lg shadow-red-500/30 ${
            confirmationText !== requiredText
              ? "cursor-not-allowed opacity-50"
              : "hover:shadow-red-500/40"
          }`}
          disabled={confirmationText !== requiredText || loading}
          onClick={onConfirm}
        >
          {loading ? (
            <div className="flex items-center gap-2">
              <Spinner className="h-4 w-4" />
              <span>Closing...</span>
            </div>
          ) : (
            <div className="flex items-center gap-2">
              <CheckCircleIcon className="h-4 w-4" />
              <span>Confirm Close</span>
            </div>
          )}
        </Button>
      </DialogFooter>
    </Dialog>
  );
};

// ============ MODERN COMPLIANCE MODAL ============
const ComplianceModal = ({
  isOpen,
  onClose,
  onConfirm,
  ticketNumber,
  loading,
  reason,
  setReason,
  initialType,
  modeLabel,
}) => {
  const violationTypes = [
    {
      id: "unresolved",
      label: "Unresolved Issue",
      desc: "Ticket closed but problem persists",
      icon: ExclamationTriangleIcon,
      color: "red",
    },
    {
      id: "sla_breach",
      label: "SLA Breach",
      desc: "Response/resolution time exceeded",
      icon: ClockIcon,
      color: "orange",
    },
    {
      id: "quality",
      label: "Quality Issue",
      desc: "Resolution did not meet standards",
      icon: FlagIcon,
      color: "amber",
    },
    {
      id: "process",
      label: "Process Violation",
      desc: "Procedure not followed correctly",
      icon: ShieldExclamationIcon,
      color: "purple",
    },
  ];

  const [selectedType, setSelectedType] = useState("");

  useEffect(() => {
    if (isOpen) {
      setSelectedType(initialType || "");
    }
  }, [isOpen, initialType]);

  if (!isOpen) return null;

  return (
    <Dialog
      open={isOpen}
      handler={onClose}
      size="lg"
      className="dark:bg-gray-900"
      animate={dialogAnimate}
    >
      <DialogHeader className="flex items-center gap-4 border-b pb-6 dark:border-gray-800">
        <div className="rounded-xl border border-amber-500/30 bg-gradient-to-br from-amber-500/20 to-orange-600/20 p-3">
          <ShieldExclamationIcon className="h-7 w-7 text-amber-500" />
        </div>
        <div>
          <Typography variant="h4" className="font-bold dark:text-white">
            {modeLabel || "File Compliance Violation"}
          </Typography>
          <Typography
            variant="small"
            className="text-gray-500 dark:text-gray-400"
          >
            {ticketNumber || "-"}
          </Typography>
        </div>
      </DialogHeader>

      <DialogBody className="px-8 py-6">
        <div className="space-y-6">
          {/* Violation Type Selection */}
          <div>
            <Typography className="mb-3 text-sm font-medium text-gray-700 dark:text-gray-300">
              Select Violation Type
            </Typography>
            <div className="grid grid-cols-2 gap-3">
              {violationTypes.map((type) => {
                const Icon = type.icon;
                const isSelected = selectedType === type.id;
                const colorClasses = {
                  red: "from-red-500/10 to-rose-600/10 border-red-500/30 text-red-600",
                  orange:
                    "from-orange-500/10 to-amber-600/10 border-orange-500/30 text-orange-600",
                  amber:
                    "from-amber-500/10 to-yellow-600/10 border-amber-500/30 text-amber-600",
                  purple:
                    "from-purple-500/10 to-indigo-600/10 border-purple-500/30 text-purple-600",
                };

                return (
                  <button
                    key={type.id}
                    onClick={() => setSelectedType(type.id)}
                    className={`rounded-xl border-2 p-4 text-left transition-colors ${
                      isSelected
                        ? `bg-gradient-to-br ${colorClasses[type.color]} border-current`
                        : "border-transparent bg-gray-50 hover:border-gray-200 dark:bg-gray-800 dark:hover:border-gray-700"
                    }`}
                  >
                    <Icon
                      className={`mb-2 h-6 w-6 ${isSelected ? "" : "text-gray-400"}`}
                    />
                    <Typography
                      className={`text-sm font-semibold ${isSelected ? "" : "dark:text-white"}`}
                    >
                      {type.label}
                    </Typography>
                    <Typography className="mt-1 text-xs text-gray-500 dark:text-gray-400">
                      {type.desc}
                    </Typography>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Detailed Description */}
          <div>
            <Typography className="mb-3 text-sm font-medium text-gray-700 dark:text-gray-300">
              Detailed Description
            </Typography>
            <Textarea
              value={reason}
              onChange={(e) => setReason(e.target.value)}
              rows={4}
              className="resize-none dark:text-white"
              labelProps={{ className: "dark:text-gray-400" }}
              placeholder="Provide specific details about the compliance violation..."
            />
          </div>

          {/* Warning Notice */}
          <div className="rounded-xl border border-red-200 bg-red-50 p-4 dark:border-red-800 dark:bg-red-900/20">
            <div className="flex items-start gap-3">
              <ExclamationTriangleIcon className="mt-0.5 h-5 w-5 shrink-0 text-red-500" />
              <div>
                <Typography className="text-sm font-medium text-red-800 dark:text-red-300">
                  Important Notice
                </Typography>
                <Typography className="mt-1 text-sm text-red-700 dark:text-red-400">
                  This compliance violation will be escalated to management and
                  may trigger an audit of related tickets.
                </Typography>
              </div>
            </div>
          </div>
        </div>
      </DialogBody>

      <DialogFooter className="gap-3 border-t px-8 pb-8 pt-6 dark:border-gray-800">
        <Button
          variant="text"
          color="gray"
          onClick={onClose}
          className="dark:text-gray-400"
        >
          Cancel
        </Button>
        <Button
          className="bg-gradient-to-r from-amber-500 to-orange-600"
          disabled={!selectedType || !reason.trim() || loading}
          onClick={() => onConfirm(selectedType)}
        >
          {loading ? (
            <div className="flex items-center gap-2">
              <Spinner className="h-4 w-4" />
              <span>Filing...</span>
            </div>
          ) : (
            <div className="flex items-center gap-2">
              <ShieldExclamationIcon className="h-4 w-4" />
              <span>{modeLabel ? "Save Violation" : "File Violation"}</span>
            </div>
          )}
        </Button>
      </DialogFooter>
    </Dialog>
  );
};

const ComplianceDetailDialog = ({
  isOpen,
  onClose,
  ticket,
  violationLabel,
  formatDate,
}) => {
  if (!isOpen || !ticket) return null;

  return (
    <Dialog
      open={isOpen}
      handler={onClose}
      size="md"
      className="dark:bg-gray-900"
      animate={dialogAnimate}
    >
      <DialogHeader className="flex items-center gap-3 border-b pb-4 dark:border-gray-800">
        <ShieldExclamationIcon className="h-6 w-6 text-amber-500" />
        <div>
          <Typography variant="h5" className="font-bold dark:text-white">
            Compliance Details
          </Typography>
          <Typography
            variant="small"
            className="text-gray-500 dark:text-gray-400"
          >
            {ticket.ticketNumber}
          </Typography>
        </div>
      </DialogHeader>
      <DialogBody className="space-y-4">
        <div>
          <Typography
            variant="small"
            className="text-gray-500 dark:text-gray-400"
          >
            Subject
          </Typography>
          <Typography className="font-semibold text-gray-900 dark:text-white">
            {ticket.subject || "-"}
          </Typography>
        </div>
        <div>
          <Typography
            variant="small"
            className="text-gray-500 dark:text-gray-400"
          >
            Violation Type
          </Typography>
          <Typography className="font-semibold text-gray-900 dark:text-white">
            {violationLabel}
          </Typography>
        </div>
        <div>
          <Typography
            variant="small"
            className="text-gray-500 dark:text-gray-400"
          >
            Description
          </Typography>
          <Typography className="whitespace-pre-wrap text-gray-900 dark:text-white">
            {ticket.complianceViolationReason || "-"}
          </Typography>
        </div>
        <div className="grid grid-cols-2 gap-4">
          <div>
            <Typography
              variant="small"
              className="text-gray-500 dark:text-gray-400"
            >
              Filed By
            </Typography>
            <Typography className="text-gray-900 dark:text-white">
              {ticket.complianceFiledByName || "-"}
            </Typography>
          </div>
          <div>
            <Typography
              variant="small"
              className="text-gray-500 dark:text-gray-400"
            >
              Filed At
            </Typography>
            <Typography className="text-gray-900 dark:text-white">
              {formatDate(ticket.complianceFiledAt)}
            </Typography>
          </div>
        </div>
      </DialogBody>
      <DialogFooter className="border-t pt-4 dark:border-gray-800">
        <Button variant="text" color="gray" onClick={onClose}>
          Close
        </Button>
      </DialogFooter>
    </Dialog>
  );
};

const SatisfactionDialog = ({
  isOpen,
  onClose,
  onSubmit,
  ticketNumber,
  loading,
}) => {
  const [rating, setRating] = useState(0);
  const [comment, setComment] = useState("");
  const [aspects, setAspects] = useState([]);

  const aspectOptions = [
    { id: "response", label: "Response Time" },
    { id: "solution", label: "Solution Quality" },
    { id: "communication", label: "Communication" },
    { id: "professionalism", label: "Professionalism" },
  ];

  const toggleAspect = (id) => {
    setAspects((prev) =>
      prev.includes(id) ? prev.filter((a) => a !== id) : [...prev, id],
    );
  };

  const handleSubmit = () => {
    onSubmit({ rating, comment, aspects });
    setRating(0);
    setComment("");
    setAspects([]);
  };

  if (!isOpen) return null;

  return (
    <Dialog
      open={isOpen}
      handler={onClose}
      size="md"
      className="dark:bg-gray-900"
      animate={dialogAnimate}
    >
      <DialogHeader className="border-b dark:border-gray-800">
        <div>
          <Typography variant="h4" className="font-bold dark:text-white">
            Satisfaction Feedback
          </Typography>
          <Typography
            variant="small"
            className="text-gray-500 dark:text-gray-400"
          >
            {ticketNumber || "-"}
          </Typography>
        </div>
      </DialogHeader>
      <DialogBody className="space-y-5">
        <div>
          <Typography className="mb-2 text-sm font-medium text-gray-700 dark:text-gray-300">
            Rating
          </Typography>
          <div className="flex items-center gap-2">
            {[1, 2, 3, 4, 5].map((value) => (
              <Button
                key={value}
                variant={rating === value ? "filled" : "outlined"}
                size="sm"
                onClick={() => setRating(value)}
                className={rating === value ? "bg-amber-500" : ""}
              >
                {value}
              </Button>
            ))}
          </div>
        </div>
        <div>
          <Typography className="mb-2 text-sm font-medium text-gray-700 dark:text-gray-300">
            What went well?
          </Typography>
          <div className="flex flex-wrap gap-2">
            {aspectOptions.map((option) => (
              <Button
                key={option.id}
                variant={aspects.includes(option.id) ? "filled" : "outlined"}
                size="sm"
                onClick={() => toggleAspect(option.id)}
                className={aspects.includes(option.id) ? "bg-blue-500" : ""}
              >
                {option.label}
              </Button>
            ))}
          </div>
        </div>
        <div>
          <Typography className="mb-2 text-sm font-medium text-gray-700 dark:text-gray-300">
            Comment
          </Typography>
          <Textarea
            value={comment}
            onChange={(e) => setComment(e.target.value)}
            rows={3}
            className="dark:text-white"
            labelProps={{ className: "dark:text-gray-400" }}
            placeholder="Optional feedback"
          />
        </div>
      </DialogBody>
      <DialogFooter className="gap-2 border-t dark:border-gray-800">
        <Button variant="text" color="gray" onClick={onClose}>
          Cancel
        </Button>
        <Button
          className="bg-gradient-to-r from-amber-500 to-yellow-500"
          disabled={rating === 0 || loading}
          onClick={handleSubmit}
        >
          {loading ? "Submitting..." : "Submit"}
        </Button>
      </DialogFooter>
    </Dialog>
  );
};

export function Tickets() {
  const { user } = useAuth();
  const { selectedCompany, clearCompany } = useCompany();
  const { ticketRefreshSignal } = useNotifications();
  const navigate = useNavigate();
  const [tickets, setTickets] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState("");
  const [activeTab, setActiveTab] = useState("all");
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [isDetailOpen, setIsDetailOpen] = useState(false);
  const [selectedTicket, setSelectedTicket] = useState(null);
  const [ticketDetail, setTicketDetail] = useState(null);
  const [comments, setComments] = useState([]);
  const [slaStatus, setSlaStatus] = useState(null);
  const [history, setHistory] = useState([]);
  const [loadingDetail, setLoadingDetail] = useState(false);
  const [newComment, setNewComment] = useState("");
  const [submittingComment, setSubmittingComment] = useState(false);
  const [formData, setFormData] = useState({
    subject: "",
    description: "",
    priority: "MEDIUM",
    category: "OTHER",
  });
  const [pagination, setPagination] = useState({
    page: 0,
    size: 20,
    totalPages: 0,
    totalElements: 0,
  });

  // Enhanced Modal States
  const [isCloseModalOpen, setIsCloseModalOpen] = useState(false);
  const [replyTo, setReplyTo] = useState(null);
  const [showSatisfactionDialog, setShowSatisfactionDialog] = useState(false);
  const [closingTicket, setClosingTicket] = useState(false);
  const [isComplianceDetailOpen, setIsComplianceDetailOpen] = useState(false);
  const [complianceDetailTicket, setComplianceDetailTicket] = useState(null);
  const [deleteConfirmId, setDeleteConfirmId] = useState(null);
  const [deleteLoading, setDeleteLoading] = useState(false);
  const [clearConfirmId, setClearConfirmId] = useState(null);
  const [clearLoading, setClearLoading] = useState(false);

  const isRegularUser = false; // USER role removed — all users are staff (ADMIN/IT_SUPPORT/SUPERADMIN)
  const isITSupport = user?.role === "IT_SUPPORT";

  const [companyUsers, setCompanyUsers] = useState([]);
  const [superOpsClients, setSuperOpsClients] = useState([]);
  const [selectedClientId, setSelectedClientId] = useState("");

  // Load company users whenever selectedCompany changes (for ticket filtering)
  useEffect(() => {
    if (!selectedCompany?.id) {
      setCompanyUsers([]);
      return;
    }
    companyService
      .getCompanyUsers(selectedCompany.id)
      .then((res) => setCompanyUsers(res.data || []))
      .catch(() => setCompanyUsers([]));
  }, [selectedCompany?.id]);

  // Load SuperOps clients for the client filter dropdown
  useEffect(() => {
    ticketService
      .getSuperOpsClients()
      .then((clients) => setSuperOpsClients(clients))
      .catch(() => setSuperOpsClients([]));
  }, []);

  // Build identifier set from company users (emails + usernames)
  const companyUserEmails = useMemo(() => {
    const s = new Set();
    companyUsers.forEach((u) => {
      if (u.email) s.add(u.email.toLowerCase());
      if (u.username) s.add(u.username.toLowerCase());
    });
    return s;
  }, [companyUsers]);

  const tabs = isRegularUser
    ? [
        { value: "all", label: "My Tickets", icon: DocumentTextIcon },
        { value: "open", label: "Open", icon: CheckCircleIcon },
      ]
    : [
        { value: "all", label: "All Tickets", icon: DocumentTextIcon },
        { value: "open", label: "Open", icon: CheckCircleIcon },
        { value: "my", label: "My Tickets", icon: UserIcon },
        { value: "unassigned", label: "Unassigned", icon: UserIcon },
        { value: "overdue", label: "Overdue", icon: ClockIcon },
        {
          value: "compliance",
          label: "Compliance",
          icon: ShieldExclamationIcon,
        },
        { value: "resolved", label: "Resolved", icon: CheckCircleIcon },
        { value: "closed", label: "Closed", icon: LockClosedIcon },
      ];

  const [sortBy, setSortBy] = useState("createdAt");

  const fetchTickets = useCallback(
    async (silent = false) => {
      if (!silent) setLoading(true);
      try {
        let response;
        if (searchQuery.trim()) {
          response = await ticketService.searchTickets(
            searchQuery,
            pagination.page,
            pagination.size,
          );
        } else {
          switch (activeTab) {
            case "open":
              response = await ticketService.getOpenTickets(
                pagination.page,
                pagination.size,
              );
              break;
            case "my":
              response = await ticketService.getMyTickets(
                pagination.page,
                pagination.size,
              );
              break;
            case "unassigned":
              response = await ticketService.getUnassignedTickets(
                pagination.page,
                pagination.size,
              );
              break;
            case "overdue":
              response = await ticketService.getOverdueTickets(
                pagination.page,
                pagination.size,
              );
              break;
            case "compliance":
              response = await ticketService.getComplianceTickets(
                pagination.page,
                pagination.size,
                true,
              );
              break;
            case "resolved":
              response = await ticketService.getTicketsByStatus(
                "RESOLVED",
                pagination.page,
                pagination.size,
              );
              break;
            case "closed":
              response = await ticketService.getTicketsByStatus(
                "CLOSED",
                pagination.page,
                pagination.size,
              );
              break;
            default:
              response = isRegularUser
                ? await ticketService.getMySubmittedTickets(
                    pagination.page,
                    pagination.size,
                  )
                : await ticketService.getAllTickets(
                    pagination.page,
                    pagination.size,
                  );
          }
        }

        if (!response) {
          setTickets([]);
          return;
        }

        const sortedTickets = (response.content || []).sort((a, b) => {
          if (sortBy === "createdAt")
            return new Date(b.createdAt) - new Date(a.createdAt);
          if (sortBy === "priority") {
            const order = { CRITICAL: 0, HIGH: 1, MEDIUM: 2, LOW: 3 };
            return order[a.priority] - order[b.priority];
          }
          if (sortBy === "status") return a.status.localeCompare(b.status);
          return 0;
        });

        setTickets(sortedTickets);
        setPagination((prev) => ({
          ...prev,
          totalPages: response.totalPages || 0,
          totalElements: response.totalElements || 0,
        }));
      } catch (error) {
        console.error("Failed to fetch tickets:", error);
        setTickets([]);
      } finally {
        setLoading(false);
      }
    },
    [activeTab, pagination.page, pagination.size, searchQuery, sortBy],
  );

  useEffect(() => {
    const delayDebounceFn = setTimeout(() => {
      fetchTickets();
    }, 300);

    return () => clearTimeout(delayDebounceFn);
  }, [fetchTickets]);

  // Instant refresh when a ticket WebSocket event arrives (SuperOps real-time model:
  // SuperOps webhook → backend syncs DB → Kafka → WebSocket → signal increments → refetch)
  useEffect(() => {
    if (ticketRefreshSignal > 0) fetchTickets(true);
  }, [ticketRefreshSignal]); // eslint-disable-line react-hooks/exhaustive-deps

  // Fallback poll every 30s — covers WebSocket gaps / reconnect windows
  useEffect(() => {
    const interval = setInterval(() => fetchTickets(true), 30000);
    return () => clearInterval(interval);
  }, [fetchTickets]);

  // Handle search - triggers immediate fetch
  const handleSearch = useCallback(() => {
    fetchTickets();
  }, [fetchTickets]);

  const handleDelete = (id) => {
    setDeleteConfirmId(id);
  };

  const confirmDelete = async () => {
    if (!deleteConfirmId) return;
    setDeleteLoading(true);
    try {
      await ticketService.deleteTicket(deleteConfirmId);
      fetchTickets();
      toast.success("Ticket deleted successfully");
    } catch (error) {
      console.error("Delete failed:", error);
      toast.error("Failed to delete ticket");
    } finally {
      setDeleteLoading(false);
      setDeleteConfirmId(null);
    }
  };

  const openCreateModal = () => {
    setSelectedTicket(null);
    setFormData({
      subject: "",
      description: "",
      priority: "MEDIUM",
      category: "OTHER",
    });
    setIsModalOpen(true);
  };

  const openEditModal = (ticket) => {
    setSelectedTicket(ticket);
    setFormData({
      subject: ticket.subject,
      description: ticket.description,
      priority: ticket.priority,
      category: ticket.category,
    });
    setIsModalOpen(true);
  };

  const openTicketDetail = (ticket) => {
    navigate(`/dashboard/tickets/${ticket.id}`);
  };

  const handleInputChange = (e) => {
    const { name, value } = e.target;
    setFormData((prev) => ({ ...prev, [name]: value }));
  };

  const handleSelectChange = (name, value) => {
    setFormData((prev) => ({ ...prev, [name]: value }));
  };

  const handleSubmit = async () => {
    try {
      if (selectedTicket) {
        await ticketService.updateTicket(selectedTicket.id, formData);
        toast.success("Ticket updated successfully");
      } else {
        await ticketService.createTicket(formData);
        toast.success("Ticket created successfully");
      }
      setIsModalOpen(false);
      fetchTickets();
    } catch (error) {
      console.error("Submit failed:", error);
      toast.error("Failed to save ticket");
    }
  };

  const handleAddComment = async () => {
    if (!newComment.trim() || !selectedTicket) return;

    setSubmittingComment(true);
    try {
      await commentService.addComment(selectedTicket.id, {
        content: newComment,
        isPublic: true,
        parentId: replyTo?.id,
      });
      const updatedComments = await commentService.getComments(
        selectedTicket.id,
      );
      setComments(updatedComments || []);
      setNewComment("");
      setReplyTo(null);
      toast.success("Comment added successfully");
    } catch (error) {
      console.error("Failed to add comment:", error);
      toast.error("Failed to add comment");
    } finally {
      setSubmittingComment(false);
    }
  };

  const handleAddReaction = async (commentId, emoji) => {
    try {
      await commentService.addReaction(commentId, emoji);
      const updatedComments = await commentService.getComments(
        selectedTicket.id,
      );
      setComments(updatedComments || []);
    } catch (error) {
      console.error("Failed to add reaction:", error);
      toast.error("Failed to add reaction");
    }
  };

  const formatDate = (dateString) => {
    if (!dateString) return "-";
    return new Date(dateString).toLocaleDateString("en-US", {
      month: "short",
      day: "numeric",
      year: "numeric",
      hour: "2-digit",
      minute: "2-digit",
    });
  };

  const openAuditPage = (ticket) => {
    navigate(`/dashboard/tickets/${ticket.id}/audits`);
  };

  const openComplianceModal = (ticket) => {
    navigate(`/dashboard/tickets/compliance?ticketId=${ticket.id}&mode=file`);
  };

  const openComplianceEdit = (ticket) => {
    navigate(`/dashboard/tickets/compliance?ticketId=${ticket.id}&mode=edit`);
  };

  const openComplianceDetail = (ticket) => {
    setComplianceDetailTicket(ticket);
    setIsComplianceDetailOpen(true);
  };

  const handleClearCompliance = (ticketId) => {
    setClearConfirmId(ticketId);
  };

  const confirmClearCompliance = async () => {
    if (!clearConfirmId) return;
    setClearLoading(true);
    try {
      await ticketService.clearComplianceViolation(clearConfirmId);
      toast.success("Compliance violation cleared");
      fetchTickets();
    } catch (error) {
      console.error("Failed to clear compliance:", error);
      toast.error("Failed to clear compliance");
    } finally {
      setClearLoading(false);
      setClearConfirmId(null);
    }
  };

  const handleSatisfactionSubmit = async ({ rating, comment, aspects }) => {
    if (!selectedTicket) return;
    try {
      await ticketService.updateTicket(selectedTicket.id, {
        satisfactionRating: rating,
        satisfactionComment: comment,
        satisfactionAspects: aspects,
      });
      toast.success("Thank you for your feedback!");
      setShowSatisfactionDialog(false);
      fetchTickets();
    } catch (error) {
      console.error("Rating failed:", error);
      toast.error("Failed to submit feedback");
    }
  };

  const canFileCompliance = (ticket) => {
    if (!ticket) return false;
    return (
      (ticket.status === "CLOSED" && !ticket.resolution) ||
      ticket.slaResponseBreached ||
      ticket.slaResolutionBreached
    );
  };

  const violationTypeLabels = {
    unresolved: "Unresolved Issue",
    sla_breach: "SLA Breach",
    quality: "Quality Issue",
    process: "Process Violation",
  };

  const getViolationLabel = (type) => {
    return violationTypeLabels[type] || "Compliance";
  };

  // Build clientId → clientName map
  const clientNameMap = useMemo(() => {
    const m = {};
    superOpsClients.forEach((c) => {
      m[c.clientId] = c.clientName;
    });
    return m;
  }, [superOpsClients]);

  // Filter by selected company — match by SuperOps client ID OR by company user emails
  const byCompanyUsers = (() => {
    if (!selectedCompany) return tickets;
    const clientId = selectedCompany.superOpsClientId;
    const hasEmails = companyUserEmails.size > 0;
    if (!clientId && !hasEmails) return tickets;
    return tickets.filter((t) => {
      if (clientId && t.superOpsClientId === clientId) return true;
      if (
        hasEmails &&
        t.requesterEmail &&
        companyUserEmails.has(t.requesterEmail.toLowerCase())
      )
        return true;
      return false;
    });
  })();

  // Further filter by selected SuperOps client dropdown
  const displayedTickets = selectedClientId
    ? byCompanyUsers.filter((t) => t.superOpsClientId === selectedClientId)
    : byCompanyUsers;

  // Group tickets by client when "All clients" view is active
  const groupedTickets = useMemo(() => {
    if (
      selectedClientId ||
      superOpsClients.length === 0 ||
      activeTab === "compliance"
    )
      return null;
    const groups = {};
    displayedTickets.forEach((t) => {
      const key = t.superOpsClientId || "__unassigned__";
      if (!groups[key]) groups[key] = [];
      groups[key].push(t);
    });
    return Object.entries(groups).sort(([a], [b]) => {
      if (a === "__unassigned__") return 1;
      if (b === "__unassigned__") return -1;
      return (clientNameMap[a] || a).localeCompare(clientNameMap[b] || b);
    });
  }, [
    displayedTickets,
    selectedClientId,
    superOpsClients,
    activeTab,
    clientNameMap,
  ]);

  // IT_SUPPORT must select a company before viewing tickets
  if (isITSupport && !selectedCompany) {
    return (
      <div className="flex min-h-[60vh] flex-col items-center justify-center gap-6 px-4 text-center">
        <div className="flex h-20 w-20 items-center justify-center rounded-full bg-cyan-50 dark:bg-cyan-900/20">
          <BuildingOfficeIcon className="h-10 w-10 text-cyan-500" />
        </div>
        <div>
          <Typography
            variant="h5"
            className="mb-2 font-bold text-gray-800 dark:text-white"
          >
            Select a Company First
          </Typography>
          <Typography
            variant="small"
            className="max-w-sm text-gray-500 dark:text-gray-400"
          >
            Use the company switcher in the navbar to select a client company.
            Ticket data is scoped per company.
          </Typography>
        </div>
      </div>
    );
  }

  return (
    <div className="mb-10 mt-6 flex w-full min-w-0 flex-col gap-6">
      {/* Azure AD Company Filter Banner */}
      {selectedCompany && (
        <div className="flex items-center justify-between gap-3 rounded-xl border border-cyan-200 bg-cyan-50 px-4 py-3 dark:border-cyan-800 dark:bg-cyan-900/20">
          <div className="flex items-center gap-2 text-sm text-cyan-800 dark:text-cyan-300">
            <span className="font-semibold">Company:</span>
            <span>{selectedCompany.displayName}</span>
            {selectedCompany.domain && (
              <span className="text-xs text-cyan-600 dark:text-cyan-400">
                ({selectedCompany.domain})
              </span>
            )}
            <span className="ml-2 text-xs italic text-cyan-500">
              — filtered view
            </span>
          </div>
          <button
            onClick={clearCompany}
            className="rounded px-2 py-1 text-xs font-medium text-cyan-600 transition-colors hover:bg-red-50 hover:text-red-500 dark:text-cyan-400 dark:hover:bg-red-900/10"
          >
            Clear
          </button>
        </div>
      )}

      {/* Header */}
      <div>
        <Typography
          variant="h4"
          color="blue-gray"
          className="font-bold dark:text-white"
        >
          Ticket Management
        </Typography>
        <Typography
          variant="small"
          className="mt-1 text-gray-600 dark:text-gray-400"
        >
          Manage and track all support tickets efficiently
        </Typography>
      </div>

      {/* Tickets Table Card */}
      <Card className="w-full min-w-0 overflow-hidden rounded-2xl border border-gray-200 bg-white shadow-md dark:border-gray-800 dark:bg-gray-900 dark:shadow-lg dark:shadow-gray-900/50">
        {/* ── Toolbar ── */}
        <div className="flex flex-col gap-3 border-b border-gray-200 px-4 pb-3 pt-4 dark:border-gray-800">
          {/* Row 1: tabs + action buttons */}
          <div className="flex flex-wrap items-center justify-between gap-2">
            {/* Pill tabs — scroll on very small screens */}
            <div className="max-w-full shrink-0 overflow-x-auto pb-1">
              <div className="flex w-fit min-w-0 gap-0.5 rounded-xl border border-transparent bg-gray-100 p-1 dark:border-gray-700 dark:bg-gray-800">
                {tabs.map(({ value, label, icon: Icon }) => (
                  <button
                    key={value}
                    onClick={() => setActiveTab(value)}
                    className={`flex items-center gap-1.5 whitespace-nowrap rounded-lg px-3 py-1.5 text-xs font-semibold transition-all ${
                      activeTab === value
                        ? "bg-white text-gray-900 shadow-sm ring-1 ring-gray-900/5 dark:bg-gray-700 dark:text-white dark:ring-gray-600"
                        : "text-gray-500 hover:text-gray-700 dark:text-gray-400 dark:hover:text-gray-200"
                    }`}
                  >
                    <Icon className="h-3.5 w-3.5 shrink-0" />
                    <span className="hidden sm:inline">{label}</span>
                  </button>
                ))}
              </div>
            </div>

            {/* Action buttons */}
            <div className="flex shrink-0 items-center gap-2">
              {!isRegularUser && (
                <button
                  onClick={() => navigate("/dashboard/tickets/compliance/pick")}
                  className="flex items-center gap-1.5 whitespace-nowrap rounded-xl border border-amber-300 px-3 py-2 text-xs font-semibold text-amber-600 transition-all hover:bg-amber-50 dark:border-amber-700 dark:text-amber-400 dark:hover:bg-amber-900/20"
                >
                  <ShieldExclamationIcon className="h-3.5 w-3.5 shrink-0" />
                  <span className="hidden sm:inline">Compliance</span>
                </button>
              )}
              <button
                onClick={() => navigate("/dashboard/tickets/create")}
                className="flex items-center gap-1.5 whitespace-nowrap rounded-xl bg-[#1a6386] px-3.5 py-2 text-xs font-semibold text-white shadow-sm transition-all hover:bg-[#155272]"
              >
                <PlusIcon className="h-3.5 w-3.5 shrink-0" />
                <span className="hidden sm:inline">New Ticket</span>
              </button>
            </div>
          </div>

          {/* Row 2: search + filters + count */}
          <div className="flex flex-wrap items-center gap-2">
            {/* Search — grows to fill space on mobile */}
            <div className="flex min-w-[160px] flex-1 items-center gap-2 rounded-xl border border-gray-200 bg-gray-50 px-3 py-2 dark:border-gray-700 dark:bg-gray-800/60">
              <MagnifyingGlassIcon className="h-3.5 w-3.5 shrink-0 text-gray-400" />
              <input
                type="text"
                placeholder="Search tickets..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                onKeyDown={(e) => e.key === "Enter" && handleSearch()}
                className="w-full min-w-0 bg-transparent text-xs text-gray-700 placeholder-gray-400 outline-none dark:text-gray-200 dark:placeholder-gray-500"
              />
              {searchQuery && (
                <button
                  onClick={() => setSearchQuery("")}
                  className="shrink-0 text-gray-400 hover:text-gray-600 dark:hover:text-gray-300"
                >
                  <XMarkIcon className="h-3.5 w-3.5" />
                </button>
              )}
            </div>

            {/* Client filter */}
            {superOpsClients.length > 0 && (
              <div
                className={`flex shrink-0 items-center gap-1.5 rounded-xl border px-3 py-2 transition-all ${
                  selectedClientId
                    ? "border-indigo-400 bg-indigo-50 dark:border-indigo-600 dark:bg-indigo-900/30"
                    : "border-gray-200 bg-gray-50 dark:border-gray-700 dark:bg-gray-800/60"
                }`}
              >
                <BuildingOfficeIcon
                  className={`h-3.5 w-3.5 shrink-0 ${selectedClientId ? "text-indigo-500" : "text-gray-400"}`}
                />
                <select
                  className={`max-w-[150px] cursor-pointer border-0 bg-transparent text-xs font-medium focus:outline-none ${
                    selectedClientId
                      ? "text-indigo-700 dark:text-indigo-300"
                      : "text-gray-600 dark:text-gray-300"
                  }`}
                  value={selectedClientId}
                  onChange={(e) => setSelectedClientId(e.target.value)}
                >
                  <option value="">All clients</option>
                  {superOpsClients.map((c) => (
                    <option key={c.clientId} value={c.clientId}>
                      {c.clientName}
                    </option>
                  ))}
                </select>
                {selectedClientId && (
                  <button
                    onClick={() => setSelectedClientId("")}
                    className="shrink-0 text-indigo-400 transition-colors hover:text-red-500"
                  >
                    <XMarkIcon className="h-3 w-3" />
                  </button>
                )}
              </div>
            )}

            {/* Sort */}
            <div className="flex shrink-0 items-center gap-1.5 rounded-xl border border-gray-200 bg-gray-50 px-3 py-2 dark:border-gray-700 dark:bg-gray-800/60">
              <FunnelIcon className="h-3.5 w-3.5 shrink-0 text-gray-400" />
              <select
                className="cursor-pointer border-0 bg-transparent text-xs font-medium text-gray-600 focus:outline-none dark:text-gray-300"
                value={sortBy}
                onChange={(e) => setSortBy(e.target.value)}
              >
                <option value="createdAt">Date</option>
                <option value="priority">Priority</option>
                <option value="status">Status</option>
              </select>
            </div>

            {/* Count */}
            <span className="ml-auto shrink-0 whitespace-nowrap text-xs font-medium text-gray-400 dark:text-gray-500">
              {pagination.totalElements ?? displayedTickets.length} ticket
              {(pagination.totalElements ?? displayedTickets.length) !== 1
                ? "s"
                : ""}
            </span>
          </div>
        </div>

        <CardBody className="px-0 pb-0 pt-0">
          <div className="w-full overflow-x-auto">
            <table className="w-full table-auto">
              <thead>
                <tr className="border-b border-gray-200 bg-gray-50 dark:border-gray-800 dark:bg-gray-800/50">
                  {/* Type */}
                  <th className="w-[90px] px-3 py-2.5 text-left">
                    <span className="text-[10px] font-bold uppercase tracking-widest text-gray-400 dark:text-gray-500">
                      Type
                    </span>
                  </th>
                  {/* ID */}
                  <th className="w-[90px] px-3 py-2.5 text-left">
                    <span className="text-[10px] font-bold uppercase tracking-widest text-gray-400 dark:text-gray-500">
                      ID
                    </span>
                  </th>
                  {/* Subject + Status + Priority */}
                  <th className="px-3 py-2.5 text-left">
                    <span className="text-[10px] font-bold uppercase tracking-widest text-gray-400 dark:text-gray-500">
                      Subject
                    </span>
                  </th>
                  {/* Requester */}
                  <th className="hidden w-[150px] px-3 py-2.5 text-left md:table-cell">
                    <span className="text-[10px] font-bold uppercase tracking-widest text-gray-400 dark:text-gray-500">
                      Requester
                    </span>
                  </th>
                  {/* Company */}
                  {activeTab !== "compliance" && (
                    <th className="hidden w-[150px] px-3 py-2.5 text-left lg:table-cell">
                      <span className="text-[10px] font-bold uppercase tracking-widest text-gray-400 dark:text-gray-500">
                        Company
                      </span>
                    </th>
                  )}
                  {/* Location */}
                  {activeTab !== "compliance" && (
                    <th className="hidden w-[130px] px-3 py-2.5 text-left lg:table-cell">
                      <span className="text-[10px] font-bold uppercase tracking-widest text-gray-400 dark:text-gray-500">
                        Location
                      </span>
                    </th>
                  )}
                  {/* Technician */}
                  {activeTab !== "compliance" && (
                    <th className="hidden w-[140px] px-3 py-2.5 text-left xl:table-cell">
                      <span className="text-[10px] font-bold uppercase tracking-widest text-gray-400 dark:text-gray-500">
                        Technician
                      </span>
                    </th>
                  )}
                  {/* Created */}
                  <th className="hidden w-[110px] px-3 py-2.5 text-left sm:table-cell">
                    <span className="text-[10px] font-bold uppercase tracking-widest text-gray-400 dark:text-gray-500">
                      {activeTab === "compliance" ? "Filed" : "Created"}
                    </span>
                  </th>
                  {/* Actions — sticky right */}
                  <th className="sticky right-0 w-[120px] border-l border-gray-100 bg-gray-50 px-3 py-2.5 text-right dark:border-gray-800 dark:bg-gray-800">
                    <span className="text-[10px] font-bold uppercase tracking-widest text-gray-400 dark:text-gray-500">
                      Actions
                    </span>
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100 bg-white dark:divide-gray-800 dark:bg-transparent">
                {loading ? (
                  <tr>
                    <td colSpan={20} className="py-16 text-center">
                      <div className="relative inline-block">
                        <div className="absolute inset-0 animate-pulse rounded-full bg-blue-500/20 blur-xl" />
                        <Spinner className="relative mx-auto h-8 w-8 text-blue-500" />
                      </div>
                      <Typography className="mt-4 text-gray-500 dark:text-gray-400">
                        Loading tickets...
                      </Typography>
                    </td>
                  </tr>
                ) : displayedTickets.length === 0 ? (
                  <tr>
                    <td colSpan={20} className="py-16 text-center">
                      <div className="flex flex-col items-center gap-3">
                        <DocumentTextIcon className="h-10 w-10 text-gray-300 dark:text-gray-600" />
                        <Typography className="text-gray-500 dark:text-gray-400">
                          No tickets found
                        </Typography>
                      </div>
                    </td>
                  </tr>
                ) : groupedTickets ? (
                  groupedTickets.map(([clientId, clientTickets]) => (
                    <React.Fragment key={clientId}>
                      <tr>
                        <td
                          colSpan={20}
                          className="border-y border-gray-100 bg-gray-50/80 px-4 py-2 dark:border-gray-800 dark:bg-gray-800"
                        >
                          <div className="flex items-center gap-2">
                            <BuildingOfficeIcon className="h-4 w-4 text-indigo-500 dark:text-indigo-400" />
                            <span className="text-sm font-semibold text-gray-800 dark:text-gray-200">
                              {clientId === "__unassigned__"
                                ? "No Client Assigned"
                                : clientNameMap[clientId] || clientId}
                            </span>
                            <span className="ml-auto text-xs font-medium text-gray-400 dark:text-gray-500">
                              {clientTickets.length} ticket
                              {clientTickets.length !== 1 ? "s" : ""}
                            </span>
                          </div>
                        </td>
                      </tr>
                      {clientTickets.map((ticket) => (
                        <TicketRow
                          key={ticket.id}
                          ticket={ticket}
                          activeTab={activeTab}
                          clientNameMap={clientNameMap}
                          onView={openTicketDetail}
                          onAudit={openAuditPage}
                          onCompliance={(t, mode) =>
                            mode === "edit"
                              ? openComplianceEdit(t)
                              : openComplianceModal(t)
                          }
                          onEdit={() =>
                            navigate(`/dashboard/tickets/${ticket.id}/edit`)
                          }
                          onDelete={handleDelete}
                          isRegularUser={isRegularUser}
                          canFileCompliance={canFileCompliance}
                          getViolationLabel={getViolationLabel}
                          formatDate={formatDate}
                          navigate={navigate}
                        />
                      ))}
                    </React.Fragment>
                  ))
                ) : (
                  displayedTickets.map((ticket) => (
                    <TicketRow
                      key={ticket.id}
                      ticket={ticket}
                      activeTab={activeTab}
                      clientNameMap={clientNameMap}
                      onView={
                        activeTab === "compliance"
                          ? openComplianceDetail
                          : openTicketDetail
                      }
                      onAudit={openAuditPage}
                      onCompliance={(t, mode) =>
                        mode === "edit"
                          ? openComplianceEdit(t)
                          : openComplianceModal(t)
                      }
                      onEdit={() =>
                        navigate(`/dashboard/tickets/${ticket.id}/edit`)
                      }
                      onDelete={
                        activeTab === "compliance"
                          ? handleClearCompliance
                          : handleDelete
                      }
                      isRegularUser={isRegularUser}
                      canFileCompliance={canFileCompliance}
                      getViolationLabel={getViolationLabel}
                      formatDate={formatDate}
                      navigate={navigate}
                    />
                  ))
                )}
              </tbody>
            </table>
          </div>

          {/* ── Pagination ────────────────────────────────── */}
          {pagination.totalPages > 0 && (
            <div className="flex flex-wrap items-center justify-between gap-3 border-t border-gray-100 px-4 py-3 dark:border-gray-700/60">
              {/* Summary */}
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
                tickets
              </p>

              {/* Page controls */}
              <div className="order-1 flex items-center gap-1 sm:order-2">
                {/* Prev */}
                <button
                  disabled={pagination.page === 0}
                  onClick={() =>
                    setPagination((prev) => ({ ...prev, page: prev.page - 1 }))
                  }
                  className="flex items-center gap-1 rounded-lg border border-gray-200 bg-white px-3 py-1.5 text-xs font-medium text-gray-600 transition-colors hover:bg-gray-50 disabled:cursor-not-allowed disabled:opacity-40 dark:border-gray-700 dark:bg-gray-800 dark:text-gray-300 dark:hover:bg-gray-700"
                >
                  ← Prev
                </button>

                {/* Page numbers */}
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
                        key={`ellipsis-${idx}`}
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
                            ? "text-white shadow-md"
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

                {/* Next */}
                <button
                  disabled={pagination.page >= pagination.totalPages - 1}
                  onClick={() =>
                    setPagination((prev) => ({ ...prev, page: prev.page + 1 }))
                  }
                  className="flex items-center gap-1 rounded-lg border border-gray-200 bg-white px-3 py-1.5 text-xs font-medium text-gray-600 transition-colors hover:bg-gray-50 disabled:cursor-not-allowed disabled:opacity-40 dark:border-gray-700 dark:bg-gray-800 dark:text-gray-300 dark:hover:bg-gray-700"
                >
                  Next →
                </button>
              </div>

              {/* Page size picker */}
              <div className="order-3 flex items-center gap-2">
                <span className="text-xs text-gray-500 dark:text-gray-400">
                  Per page
                </span>
                <select
                  value={pagination.size}
                  onChange={(e) =>
                    setPagination((prev) => ({
                      ...prev,
                      size: Number(e.target.value),
                      page: 0,
                    }))
                  }
                  className="focus:ring-sky-500 cursor-pointer rounded-lg border border-gray-200 bg-white px-2 py-1.5 text-xs font-medium text-gray-700 [color-scheme:light] focus:outline-none focus:ring-2 dark:border-gray-700 dark:bg-gray-800 dark:text-gray-300 dark:[color-scheme:dark]"
                >
                  {[10, 20, 50, 100].map((s) => (
                    <option key={s} value={s}>
                      {s}
                    </option>
                  ))}
                </select>
              </div>
            </div>
          )}
        </CardBody>
      </Card>

      {/* MODALS AND DIALOGS */}
      <Dialog
        open={isModalOpen}
        handler={() => setIsModalOpen(false)}
        size="md"
        className="dark:bg-gray-900"
        animate={dialogAnimate}
      >
        <DialogHeader className="flex items-center gap-4 border-b pb-4 dark:border-gray-800">
          <div className="rounded-xl border border-blue-500/30 bg-gradient-to-br from-blue-500/20 to-teal-600/20 p-3">
            <PencilIcon className="h-7 w-7 text-blue-500" />
          </div>
          <div>
            <Typography variant="h4" className="font-bold dark:text-white">
              {selectedTicket ? "Edit Ticket" : "Create Ticket"}
            </Typography>
            <Typography
              variant="small"
              className="text-gray-500 dark:text-gray-400"
            >
              {selectedTicket?.ticketNumber || "-"}
            </Typography>
          </div>
        </DialogHeader>

        <DialogBody className="px-8 py-6">
          <div className="space-y-4">
            <div>
              <Typography className="mb-2 text-sm font-medium text-gray-700 dark:text-gray-300">
                Subject
              </Typography>
              <Input
                type="text"
                name="subject"
                value={formData.subject}
                onChange={handleInputChange}
                placeholder="Enter ticket subject"
                className="dark:text-white"
                labelProps={{ className: "dark:text-gray-400" }}
                required
              />
            </div>

            <div>
              <Typography className="mb-2 text-sm font-medium text-gray-700 dark:text-gray-300">
                Description
              </Typography>
              <Textarea
                name="description"
                value={formData.description}
                onChange={handleInputChange}
                rows={4}
                className="resize-none dark:text-white"
                labelProps={{ className: "dark:text-gray-400" }}
                placeholder="Enter detailed description"
                required
              />
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div>
                <Typography className="mb-2 text-sm font-medium text-gray-700 dark:text-gray-300">
                  Priority
                </Typography>
                <Select
                  name="priority"
                  value={formData.priority}
                  onChange={(value) => handleSelectChange("priority", value)}
                  className="dark:text-white"
                  labelProps={{ className: "dark:text-gray-400" }}
                  menuProps={{
                    className: "dark:bg-gray-900 dark:border-gray-700",
                  }}
                  required
                >
                  {Object.entries(TICKET_PRIORITIES).map(([key, value]) => (
                    <Option
                      key={key}
                      value={key}
                      className="capitalize dark:text-gray-200 dark:hover:bg-gray-700 dark:focus:bg-gray-700"
                    >
                      {value}
                    </Option>
                  ))}
                </Select>
              </div>
              <div>
                <Typography className="mb-2 text-sm font-medium text-gray-700 dark:text-gray-300">
                  Category
                </Typography>
                <Select
                  name="category"
                  value={formData.category}
                  onChange={(value) => handleSelectChange("category", value)}
                  className="dark:text-white"
                  labelProps={{ className: "dark:text-gray-400" }}
                  menuProps={{
                    className: "dark:bg-gray-900 dark:border-gray-700",
                  }}
                  required
                >
                  {Object.entries(TICKET_CATEGORIES).map(([key, value]) => (
                    <Option
                      key={key}
                      value={key}
                      className="capitalize dark:text-gray-200 dark:hover:bg-gray-700 dark:focus:bg-gray-700"
                    >
                      {value}
                    </Option>
                  ))}
                </Select>
              </div>
            </div>
          </div>
        </DialogBody>

        <DialogFooter className="gap-3 border-t px-8 pb-8 pt-6 dark:border-gray-800">
          <Button
            variant="text"
            color="gray"
            onClick={() => setIsModalOpen(false)}
            className="dark:text-gray-400"
          >
            Cancel
          </Button>
          <Button
            className="bg-gradient-to-r from-blue-500 to-teal-600 shadow-lg shadow-blue-500/30"
            onClick={handleSubmit}
            disabled={submittingComment}
          >
            {submittingComment ? (
              <div className="flex items-center gap-2">
                <Spinner className="h-4 w-4" />
                <span>Saving...</span>
              </div>
            ) : (
              <div className="flex items-center gap-2">
                <CheckCircleIcon className="h-4 w-4" />
                <span>
                  {selectedTicket ? "Update Ticket" : "Create Ticket"}
                </span>
              </div>
            )}
          </Button>
        </DialogFooter>
      </Dialog>

      <ComplianceDetailDialog
        isOpen={isComplianceDetailOpen}
        onClose={() => setIsComplianceDetailOpen(false)}
        ticket={complianceDetailTicket}
        violationLabel={getViolationLabel(
          complianceDetailTicket?.complianceViolationType,
        )}
        formatDate={formatDate}
      />

      {/* ── Delete Confirmation Modal ─────────────────────────────── */}
      {deleteConfirmId && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          {/* backdrop */}
          <div
            className="absolute inset-0 bg-black/40 backdrop-blur-sm"
            onClick={() => !deleteLoading && setDeleteConfirmId(null)}
          />
          {/* panel */}
          <div className="relative w-full max-w-sm overflow-hidden rounded-2xl border border-gray-200 bg-white shadow-2xl dark:border-gray-700 dark:bg-gray-900">
            {/* red accent bar */}
            <div className="to-rose-600 h-1 bg-gradient-to-r from-red-500" />
            <div className="p-6">
              {/* icon */}
              <div className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-2xl border border-red-200 bg-red-50 dark:border-red-800 dark:bg-red-900/30">
                <TrashIcon className="h-7 w-7 text-red-500 dark:text-red-400" />
              </div>
              <h3 className="mb-1 text-center text-lg font-bold text-gray-900 dark:text-white">
                Delete Ticket
              </h3>
              <p className="mb-6 text-center text-sm text-gray-500 dark:text-gray-400">
                This action is permanent and cannot be undone.
                <br />
                The ticket will also be closed in SuperOps.
              </p>
              <div className="flex gap-3">
                <button
                  disabled={deleteLoading}
                  onClick={() => setDeleteConfirmId(null)}
                  className="flex-1 rounded-xl border border-gray-200 bg-white px-4 py-2.5 text-sm font-medium text-gray-700 transition-colors hover:bg-gray-50 disabled:opacity-50 dark:border-gray-700 dark:bg-gray-800 dark:text-gray-200 dark:hover:bg-gray-700"
                >
                  Cancel
                </button>
                <button
                  disabled={deleteLoading}
                  onClick={confirmDelete}
                  className="flex flex-1 items-center justify-center gap-2 rounded-xl bg-red-600 px-4 py-2.5 text-sm font-semibold !text-white transition-colors hover:bg-red-700 disabled:opacity-50 dark:bg-red-500 dark:hover:bg-red-600"
                >
                  {deleteLoading ? (
                    <Spinner className="h-4 w-4 !text-white" />
                  ) : (
                    <TrashIcon className="h-4 w-4" />
                  )}
                  {deleteLoading ? "Deleting…" : "Delete"}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ── Clear Compliance Confirmation Modal ───────────────────── */}
      {clearConfirmId && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div
            className="absolute inset-0 bg-black/40 backdrop-blur-sm"
            onClick={() => !clearLoading && setClearConfirmId(null)}
          />
          <div className="relative w-full max-w-sm overflow-hidden rounded-2xl border border-gray-200 bg-white shadow-2xl dark:border-gray-700 dark:bg-gray-900">
            <div className="h-1 bg-gradient-to-r from-amber-500 to-orange-600" />
            <div className="p-6">
              <div className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-2xl border border-amber-200 bg-amber-50 dark:border-amber-800 dark:bg-amber-900/30">
                <ShieldExclamationIcon className="h-7 w-7 text-amber-500 dark:text-amber-400" />
              </div>
              <h3 className="mb-1 text-center text-lg font-bold text-gray-900 dark:text-white">
                Clear Violation
              </h3>
              <p className="mb-6 text-center text-sm text-gray-500 dark:text-gray-400">
                This will remove the compliance violation record from this
                ticket.
              </p>
              <div className="flex gap-3">
                <button
                  disabled={clearLoading}
                  onClick={() => setClearConfirmId(null)}
                  className="flex-1 rounded-xl border border-gray-200 bg-white px-4 py-2.5 text-sm font-medium text-gray-700 transition-colors hover:bg-gray-50 disabled:opacity-50 dark:border-gray-700 dark:bg-gray-800 dark:text-gray-200 dark:hover:bg-gray-700"
                >
                  Cancel
                </button>
                <button
                  disabled={clearLoading}
                  onClick={confirmClearCompliance}
                  className="flex flex-1 items-center justify-center gap-2 rounded-xl bg-amber-600 px-4 py-2.5 text-sm font-semibold !text-white transition-colors hover:bg-amber-700 disabled:opacity-50 dark:bg-amber-500 dark:hover:bg-amber-600"
                >
                  {clearLoading ? (
                    <Spinner className="h-4 w-4 !text-white" />
                  ) : (
                    <XMarkIcon className="h-4 w-4" />
                  )}
                  {clearLoading ? "Clearing…" : "Clear Violation"}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      <SatisfactionDialog
        isOpen={showSatisfactionDialog}
        onClose={() => setShowSatisfactionDialog(false)}
        onSubmit={handleSatisfactionSubmit}
        ticketNumber={selectedTicket?.ticketNumber || "-"}
        loading={false}
      />
    </div>
  );
}

export default Tickets;
