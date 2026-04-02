import React, { useState, useEffect, useCallback } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import { Spinner } from "@material-tailwind/react";
import {
  ShieldExclamationIcon,
  ArrowLeftIcon,
  ExclamationTriangleIcon,
  ClockIcon,
  FlagIcon,
  CheckCircleIcon,
  XMarkIcon,
  PlusIcon,
  TrashIcon,
  PencilIcon,
  DocumentTextIcon,
  HashtagIcon,
  CalendarIcon,
  UserIcon,
  EyeIcon,
} from "@heroicons/react/24/outline";
import { ticketService } from "@/services/ticketService";
import { useAuth } from "@/contexts/AuthContext";
import { toast } from "react-toastify";

// ─── Constants ────────────────────────────────────────────────────────────────
const VIOLATION_TYPES = [
  {
    id: "unresolved",
    label: "Unresolved Issue",
    desc: "Ticket closed but problem persists",
    icon: ExclamationTriangleIcon,
    activeCls:
      "border-red-500 bg-red-50 dark:bg-red-950 dark:border-red-500 text-red-700 dark:text-red-300",
    dotCls: "bg-red-500",
  },
  {
    id: "sla_breach",
    label: "SLA Breach",
    desc: "Response/resolution time exceeded",
    icon: ClockIcon,
    activeCls:
      "border-orange-500 bg-orange-50 dark:bg-orange-950 dark:border-orange-500 text-orange-700 dark:text-orange-300",
    dotCls: "bg-orange-500",
  },
  {
    id: "quality",
    label: "Quality Issue",
    desc: "Resolution did not meet standards",
    icon: FlagIcon,
    activeCls:
      "border-amber-500 bg-amber-50 dark:bg-amber-950 dark:border-amber-500 text-amber-700 dark:text-amber-300",
    dotCls: "bg-amber-500",
  },
  {
    id: "process",
    label: "Process Violation",
    desc: "Procedure not followed correctly",
    icon: ShieldExclamationIcon,
    activeCls:
      "border-purple-500 bg-purple-50 dark:bg-purple-950 dark:border-purple-500 text-purple-700 dark:text-purple-300",
    dotCls: "bg-purple-500",
  },
];

const VIOLATION_LABEL = {
  unresolved: "Unresolved Issue",
  sla_breach: "SLA Breach",
  quality: "Quality Issue",
  process: "Process Violation",
};

const VIOLATION_CHIP = {
  unresolved: "bg-red-100 text-red-700 dark:bg-red-900 dark:text-red-300",
  sla_breach:
    "bg-orange-100 text-orange-700 dark:bg-orange-900 dark:text-orange-300",
  quality: "bg-amber-100 text-amber-700 dark:bg-amber-900 dark:text-amber-300",
  process:
    "bg-purple-100 text-purple-700 dark:bg-purple-900 dark:text-purple-300",
};

// ─── Shared class strings ─────────────────────────────────────────────────────
const textareaCls =
  "w-full px-3.5 py-2.5 text-sm rounded-xl border border-gray-200 dark:border-gray-600 " +
  "bg-white dark:bg-gray-800 text-gray-900 dark:text-gray-100 " +
  "placeholder-gray-400 dark:placeholder-gray-400 " +
  "focus:outline-none focus:ring-2 focus:ring-amber-500 focus:border-transparent " +
  "resize-none transition-colors [color-scheme:light] dark:[color-scheme:dark]";

const cardCls =
  "bg-white dark:bg-gray-900/80 border border-gray-200 dark:border-gray-800 rounded-2xl shadow-sm dark:shadow-none backdrop-blur-sm";

// ─── Helpers ──────────────────────────────────────────────────────────────────
function formatDate(dateStr) {
  if (!dateStr) return "—";
  return new Date(dateStr).toLocaleString("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

function Label({ children, required }) {
  return (
    <p className="mb-2 text-xs font-semibold uppercase tracking-wide text-gray-600 dark:text-gray-400">
      {children}
      {required && <span className="ml-0.5 text-red-500">*</span>}
    </p>
  );
}

// ─── Violation Type Selector ──────────────────────────────────────────────────
function ViolationTypeSelector({ selected, onChange }) {
  return (
    <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
      {VIOLATION_TYPES.map((type) => {
        const Icon = type.icon;
        const active = selected === type.id;
        return (
          <button
            key={type.id}
            type="button"
            onClick={() => onChange(type.id)}
            className={`rounded-xl border-2 p-4 text-left transition-all ${
              active
                ? type.activeCls
                : "border-gray-300 bg-white hover:border-gray-400 dark:border-gray-700 dark:bg-gray-800 dark:hover:border-gray-600"
            }`}
          >
            <div className="mb-1 flex items-center gap-2">
              <Icon
                className={`h-5 w-5 flex-shrink-0 ${active ? "" : "text-gray-400 dark:text-gray-400"}`}
              />
              {active && (
                <span
                  className={`h-1.5 w-1.5 flex-shrink-0 rounded-full ${type.dotCls}`}
                />
              )}
            </div>
            <p
              className={`text-sm font-semibold ${active ? "" : "text-gray-800 dark:text-gray-200"}`}
            >
              {type.label}
            </p>
            <p
              className={`mt-0.5 text-xs ${active ? "opacity-70" : "text-gray-500 dark:text-gray-400"}`}
            >
              {type.desc}
            </p>
          </button>
        );
      })}
    </div>
  );
}

// ─── Filing Form ──────────────────────────────────────────────────────────────
function ComplianceFilingForm({
  preselectedTicket,
  editTicket,
  onSuccess,
  onCancel,
}) {
  // The ticket is always fixed — either from preselection or edit context
  const ticket = preselectedTicket || editTicket;
  const [violationType, setViolationType] = useState(
    editTicket?.complianceViolationType || "",
  );
  const [reason, setReason] = useState(
    editTicket?.complianceViolationReason || "",
  );
  const [submitting, setSubmitting] = useState(false);
  const isEdit = Boolean(editTicket);

  const handleSubmit = async () => {
    if (!ticket || !violationType || !reason.trim()) {
      toast.error("Please fill in all fields");
      return;
    }
    setSubmitting(true);
    try {
      if (isEdit) {
        await ticketService.updateComplianceViolation(
          ticket.id,
          reason,
          violationType,
        );
        toast.success("Compliance violation updated");
      } else {
        await ticketService.fileComplianceViolation(
          ticket.id,
          reason,
          violationType,
        );
        toast.success("Compliance violation filed");
      }
      onSuccess?.();
    } catch (err) {
      console.error(err);
      toast.error("Failed to save compliance violation");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className={`${cardCls} space-y-6 p-6`}>
      {/* Section header */}
      <div className="flex items-center gap-3 border-b border-gray-200 pb-4 dark:border-gray-700">
        <div className="rounded-xl border border-amber-300 bg-amber-100 p-2.5 dark:border-amber-700 dark:bg-amber-900">
          <ShieldExclamationIcon className="h-6 w-6 text-amber-600 dark:text-amber-400" />
        </div>
        <div className="min-w-0 flex-1">
          <p className="text-sm font-bold text-gray-900 dark:text-white">
            {isEdit ? "Edit Compliance Violation" : "File Compliance Violation"}
          </p>
          {/* Read-only ticket badge */}
          {ticket && (
            <div className="mt-1.5 flex items-center gap-2">
              <HashtagIcon className="h-3.5 w-3.5 flex-shrink-0 text-blue-500" />
              <span className="text-xs font-bold text-blue-700 dark:text-blue-300">
                {ticket.ticketNumber}
              </span>
              <span className="truncate text-xs text-gray-500 dark:text-gray-400">
                — {ticket.subject}
              </span>
            </div>
          )}
        </div>
      </div>

      {/* Violation type */}
      <div>
        <Label required>Violation Type</Label>
        <ViolationTypeSelector
          selected={violationType}
          onChange={setViolationType}
        />
      </div>

      {/* Description */}
      <div>
        <Label required>Description</Label>
        <textarea
          className={textareaCls}
          rows={4}
          value={reason}
          onChange={(e) => setReason(e.target.value)}
          placeholder="Provide specific details about the compliance violation…"
        />
      </div>

      {/* Warning notice */}
      <div className="rounded-xl border border-red-200 bg-red-50 p-4 dark:border-red-700 dark:bg-red-900">
        <div className="flex items-start gap-3">
          <ExclamationTriangleIcon className="mt-0.5 h-5 w-5 flex-shrink-0 text-red-500" />
          <p className="text-sm leading-relaxed text-red-700 dark:text-red-300">
            This violation will be escalated to management and may trigger an
            audit of related tickets.
          </p>
        </div>
      </div>

      {/* Actions */}
      <div className="flex justify-end gap-3 pt-2">
        {onCancel && (
          <button
            type="button"
            onClick={onCancel}
            className="rounded-xl border border-gray-300 bg-white px-5 py-2.5 text-sm font-medium text-gray-700 transition-colors hover:bg-gray-50 dark:border-gray-600 dark:bg-gray-800 dark:text-gray-200 dark:hover:bg-gray-600"
          >
            Cancel
          </button>
        )}
        <button
          type="button"
          disabled={!violationType || !reason.trim() || !ticket || submitting}
          onClick={handleSubmit}
          className="inline-flex items-center gap-2 rounded-xl px-6 py-2.5 text-sm font-semibold !text-white transition-colors disabled:cursor-not-allowed disabled:opacity-50"
          style={{
            background: "linear-gradient(135deg,#f59e0b,#ea580c)",
            boxShadow: "0 2px 8px rgba(245,158,11,0.4)",
          }}
        >
          {submitting ? (
            <Spinner className="h-4 w-4" />
          ) : (
            <ShieldExclamationIcon className="h-4 w-4" />
          )}
          {isEdit ? "Save Changes" : "File Violation"}
        </button>
      </div>
    </div>
  );
}

// ─── Violation Row ─────────────────────────────────────────────────────────────
function ViolationRow({ ticket, onEdit, onClear, onView }) {
  const label = VIOLATION_LABEL[ticket.complianceViolationType] || "Compliance";
  const chipCls =
    VIOLATION_CHIP[ticket.complianceViolationType] ||
    "bg-gray-100 text-gray-700 dark:bg-gray-800 dark:text-gray-300";

  return (
    <tr
      className="group cursor-pointer border-b border-gray-100 transition-colors last:border-b-0 hover:bg-gray-50 dark:border-gray-700 dark:hover:bg-gray-700"
      onClick={() => onView(ticket)}
    >
      <td className="px-6 py-4">
        <div className="flex items-center gap-2">
          <div className="rounded-lg bg-blue-50 p-1.5 dark:bg-blue-900">
            <HashtagIcon className="h-4 w-4 text-blue-500" />
          </div>
          <span className="text-sm font-bold text-blue-600 dark:text-blue-400">
            {ticket.ticketNumber}
          </span>
        </div>
      </td>
      <td className="px-6 py-4">
        <span className="block max-w-[200px] truncate text-sm font-medium text-gray-800 dark:text-gray-200">
          {ticket.subject || "—"}
        </span>
      </td>
      <td className="px-6 py-4">
        <span
          className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-semibold ${chipCls}`}
        >
          {label}
        </span>
      </td>
      <td className="px-6 py-4">
        <span className="block max-w-[200px] truncate text-sm text-gray-600 dark:text-gray-400">
          {ticket.complianceViolationReason || "—"}
        </span>
      </td>
      <td className="px-6 py-4">
        <div className="flex items-center gap-1.5">
          <UserIcon className="h-4 w-4 flex-shrink-0 text-gray-400" />
          <span className="text-sm text-gray-600 dark:text-gray-400">
            {ticket.complianceFiledByName || "—"}
          </span>
        </div>
      </td>
      <td className="px-6 py-4">
        <div className="flex items-center gap-1.5">
          <CalendarIcon className="h-4 w-4 flex-shrink-0 text-gray-400" />
          <span className="text-sm text-gray-500 dark:text-gray-400">
            {formatDate(ticket.complianceFiledAt)}
          </span>
        </div>
      </td>
      <td className="px-6 py-4" onClick={(e) => e.stopPropagation()}>
        <div className="flex items-center gap-1 opacity-0 transition-opacity group-hover:opacity-100">
          <button
            title="View Details"
            onClick={() => onView(ticket)}
            className="rounded-lg p-1.5 text-gray-500 transition-colors hover:bg-gray-100 dark:text-gray-400 dark:hover:bg-gray-600"
          >
            <EyeIcon className="h-4 w-4" />
          </button>
          <button
            title="Edit Violation"
            onClick={() => onEdit(ticket)}
            className="rounded-lg p-1.5 text-blue-500 transition-colors hover:bg-blue-50 dark:hover:bg-blue-900"
          >
            <PencilIcon className="h-4 w-4" />
          </button>
          <button
            title="Clear Violation"
            onClick={() => onClear(ticket.id)}
            className="rounded-lg p-1.5 text-red-500 transition-colors hover:bg-red-50 dark:hover:bg-red-900"
          >
            <TrashIcon className="h-4 w-4" />
          </button>
        </div>
      </td>
    </tr>
  );
}

// ─── Detail Panel ─────────────────────────────────────────────────────────────
function ViolationDetailPanel({ ticket, onClose }) {
  if (!ticket) return null;
  const label = VIOLATION_LABEL[ticket.complianceViolationType] || "Compliance";
  const chipCls =
    VIOLATION_CHIP[ticket.complianceViolationType] ||
    "bg-gray-100 text-gray-700 dark:bg-gray-800 dark:text-gray-300";

  return (
    <div className={`${cardCls} space-y-5 p-6`}>
      {/* Header */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-3">
          <div className="rounded-xl border border-amber-300 bg-amber-100 p-2 dark:border-amber-700 dark:bg-amber-900">
            <ShieldExclamationIcon className="h-5 w-5 text-amber-600 dark:text-amber-400" />
          </div>
          <p className="text-sm font-bold text-gray-900 dark:text-white">
            Compliance Details
          </p>
        </div>
        <button
          onClick={onClose}
          className="rounded-lg p-1.5 text-gray-400 transition-colors hover:bg-gray-100 hover:text-gray-600 dark:hover:bg-gray-700 dark:hover:text-gray-200"
        >
          <XMarkIcon className="h-5 w-5" />
        </button>
      </div>

      {/* Grid */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        {[
          {
            label: "Ticket",
            value: (
              <span className="font-bold text-blue-600 dark:text-blue-400">
                {ticket.ticketNumber}
              </span>
            ),
          },
          {
            label: "Subject",
            value: (
              <span className="font-medium text-gray-800 dark:text-gray-200">
                {ticket.subject || "—"}
              </span>
            ),
          },
          {
            label: "Violation",
            value: (
              <span
                className={`inline-flex items-center rounded-full px-2.5 py-1 text-xs font-semibold ${chipCls}`}
              >
                {label}
              </span>
            ),
          },
          {
            label: "Filed By",
            value: (
              <span className="font-medium text-gray-800 dark:text-gray-200">
                {ticket.complianceFiledByName || "—"}
              </span>
            ),
          },
          {
            label: "Filed At",
            value: (
              <span className="text-gray-700 dark:text-gray-300">
                {formatDate(ticket.complianceFiledAt)}
              </span>
            ),
          },
          {
            label: "Status",
            value: (
              <span className="text-gray-700 dark:text-gray-300">
                {ticket.status?.replace(/_/g, " ") || "—"}
              </span>
            ),
          },
        ].map(({ label: l, value }) => (
          <div key={l}>
            <p className="mb-1 text-xs font-semibold uppercase tracking-wide text-gray-500 dark:text-gray-400">
              {l}
            </p>
            <div className="text-sm">{value}</div>
          </div>
        ))}
      </div>

      {/* Description */}
      <div>
        <p className="mb-2 text-xs font-semibold uppercase tracking-wide text-gray-500 dark:text-gray-400">
          Description
        </p>
        <div className="rounded-xl border border-gray-200 bg-gray-50 p-4 dark:border-gray-600 dark:bg-gray-800">
          <p className="whitespace-pre-wrap text-sm leading-relaxed text-gray-700 dark:text-gray-200">
            {ticket.complianceViolationReason || "—"}
          </p>
        </div>
      </div>
    </div>
  );
}

// ─── Main Page ─────────────────────────────────────────────────────────────────
export function TicketCompliance() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const { user } = useAuth();

  const urlTicketId = searchParams.get("ticketId");
  const urlMode = searchParams.get("mode");

  const [violations, setViolations] = useState([]);
  const [loading, setLoading] = useState(true);
  // Form is only shown when arriving with a ticketId (preselected or edit)
  const [showForm, setShowForm] = useState(Boolean(urlTicketId));
  const [editingTicket, setEditingTicket] = useState(null);
  const [preselectedTicket, setPreselectedTicket] = useState(null);
  const [viewingTicket, setViewingTicket] = useState(null);
  const [filter, setFilter] = useState("all");
  const [pagination, setPagination] = useState({ page: 0, size: 20, total: 0 });

  useEffect(() => {
    if (!urlTicketId) return;
    ticketService
      .getTicketById(urlTicketId)
      .then((ticket) => {
        if (urlMode === "edit") {
          setEditingTicket(ticket);
        } else {
          setPreselectedTicket(ticket);
        }
        setShowForm(true);
      })
      .catch(() => toast.error("Could not load ticket"));
  }, [urlTicketId, urlMode]);

  const fetchViolations = useCallback(async () => {
    setLoading(true);
    try {
      const res = await ticketService.getComplianceTickets(
        pagination.page,
        pagination.size,
        filter === "mine",
      );
      setViolations(res?.content || []);
      setPagination((prev) => ({ ...prev, total: res?.totalElements || 0 }));
    } catch (err) {
      console.error(err);
      setViolations([]);
    } finally {
      setLoading(false);
    }
  }, [pagination.page, pagination.size, filter]);

  useEffect(() => {
    fetchViolations();
  }, [fetchViolations]);

  const handleClear = async (ticketId) => {
    if (!window.confirm("Clear this compliance violation?")) return;
    try {
      await ticketService.clearComplianceViolation(ticketId);
      toast.success("Compliance violation cleared");
      fetchViolations();
    } catch {
      toast.error("Failed to clear compliance violation");
    }
  };

  const handleFormSuccess = () => {
    setShowForm(false);
    setEditingTicket(null);
    setPreselectedTicket(null);
    fetchViolations();
    navigate("/dashboard/tickets/compliance", { replace: true });
  };

  const handleFormCancel = () => {
    setShowForm(false);
    setEditingTicket(null);
    setPreselectedTicket(null);
    navigate("/dashboard/tickets/compliance", { replace: true });
  };

  const totalPages = Math.ceil(pagination.total / pagination.size) || 1;
  const isAdmin = ["ADMIN", "SUPERADMIN", "IT_SUPPORT"].includes(user?.role);

  return (
    <div className="flex min-h-screen flex-col gap-6 pb-8">
      {/* ── Header ───────────────────────────────────────────────── */}
      <div className="flex flex-col items-start justify-between gap-4 sm:flex-row sm:items-center">
        <div className="flex items-center gap-4">
          <button
            onClick={() => navigate("/dashboard/tickets")}
            className="flex h-9 w-9 items-center justify-center rounded-xl border border-gray-200 bg-white transition-colors hover:bg-gray-50 dark:border-gray-700 dark:bg-gray-800/80 dark:hover:bg-gray-700"
          >
            <ArrowLeftIcon className="h-4 w-4 text-gray-600 dark:text-gray-300" />
          </button>
          <div>
            <div className="flex items-center gap-2">
              <ShieldExclamationIcon className="h-6 w-6 text-amber-500" />
              <h1 className="text-xl font-bold text-gray-900 dark:text-white">
                Compliance Management
              </h1>
            </div>
            <p className="ml-8 mt-0.5 text-xs text-gray-500 dark:text-gray-400">
              Track and manage ticket compliance violations
            </p>
          </div>
        </div>
        {isAdmin && !showForm && (
          <button
            onClick={() => navigate("/dashboard/tickets/compliance/pick")}
            className="inline-flex items-center gap-2 rounded-xl px-5 py-2.5 text-sm font-semibold !text-white transition-colors"
            style={{
              background: "linear-gradient(135deg,#f59e0b,#ea580c)",
              boxShadow: "0 2px 8px rgba(245,158,11,0.4)",
            }}
          >
            <PlusIcon className="h-4 w-4" />
            File New Violation
          </button>
        )}
      </div>

      {/* ── Stats bar ────────────────────────────────────────────── */}
      <div className="grid grid-cols-2 gap-4 sm:grid-cols-3">
        <div className={`${cardCls} p-5`}>
          <p className="mb-1 text-xs font-bold uppercase tracking-wider text-gray-500 dark:text-gray-400">
            Total Violations
          </p>
          <p className="text-3xl font-bold text-gray-900 dark:text-white">
            {pagination.total}
          </p>
        </div>
        <div className="dark:bg-amber-950/60 rounded-2xl border border-amber-300 bg-amber-50 p-5 dark:border-amber-800">
          <p className="mb-1 text-xs font-bold uppercase tracking-wider text-amber-700 dark:text-amber-400">
            Showing
          </p>
          <p className="text-3xl font-bold text-amber-800 dark:text-amber-200">
            {violations.length}
          </p>
        </div>
        <div className={`${cardCls} col-span-2 p-5 sm:col-span-1`}>
          <p className="mb-2 text-xs font-bold uppercase tracking-wider text-gray-500 dark:text-gray-400">
            Filter
          </p>
          <div className="flex gap-2">
            {["all", "mine"].map((f) => (
              <button
                key={f}
                onClick={() => {
                  setFilter(f);
                  setPagination((p) => ({ ...p, page: 0 }));
                }}
                className={`rounded-lg px-3 py-1.5 text-xs font-semibold capitalize transition-colors ${
                  filter === f
                    ? "bg-amber-500 text-white"
                    : "bg-gray-100 text-gray-600 hover:bg-gray-200 dark:bg-gray-800 dark:text-gray-300 dark:hover:bg-gray-600"
                }`}
              >
                {f === "mine" ? "Filed by me" : "All"}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* ── Filing form ───────────────────────────────────────────── */}
      {showForm && (
        <ComplianceFilingForm
          preselectedTicket={preselectedTicket}
          editTicket={editingTicket}
          onSuccess={handleFormSuccess}
          onCancel={handleFormCancel}
        />
      )}

      {/* ── Detail panel ──────────────────────────────────────────── */}
      {viewingTicket && (
        <ViolationDetailPanel
          ticket={viewingTicket}
          onClose={() => setViewingTicket(null)}
        />
      )}

      {/* ── Violations table ──────────────────────────────────────── */}
      <div className={`${cardCls} overflow-hidden`}>
        <div className="border-b border-gray-200 px-6 py-4 dark:border-gray-700">
          <p className="text-sm font-bold text-gray-900 dark:text-white">
            Compliance Violations
          </p>
        </div>

        {loading ? (
          <div className="flex items-center justify-center py-16">
            <Spinner className="h-8 w-8 text-amber-500" />
          </div>
        ) : violations.length === 0 ? (
          <div className="flex flex-col items-center justify-center gap-4 py-16">
            <div className="flex h-16 w-16 items-center justify-center rounded-full bg-gray-100 dark:bg-gray-800">
              <DocumentTextIcon className="h-8 w-8 text-gray-400 dark:text-gray-500" />
            </div>
            <p className="text-sm text-gray-500 dark:text-gray-400">
              No compliance violations found
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[900px] table-auto">
              <thead>
                <tr className="bg-gray-50 dark:bg-gray-800">
                  {[
                    "Ticket",
                    "Subject",
                    "Violation Type",
                    "Description",
                    "Filed By",
                    "Filed At",
                    "Actions",
                  ].map((col) => (
                    <th
                      key={col}
                      className="border-b border-gray-200 px-6 py-3.5 text-left dark:border-gray-700"
                    >
                      <span className="text-xs font-bold uppercase tracking-wider text-gray-500 dark:text-gray-400">
                        {col}
                      </span>
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {violations.map((ticket) => (
                  <ViolationRow
                    key={ticket.id}
                    ticket={ticket}
                    onEdit={(t) => {
                      setEditingTicket(t);
                      setPreselectedTicket(null);
                      setShowForm(true);
                      setViewingTicket(null);
                    }}
                    onClear={handleClear}
                    onView={(t) => {
                      setViewingTicket(t);
                      setShowForm(false);
                    }}
                  />
                ))}
              </tbody>
            </table>
          </div>
        )}

        {/* ── Pagination ─────────────────────────────────────── */}
        {totalPages > 0 && (
          <div className="flex flex-col items-center justify-between gap-3 border-t border-gray-200 px-6 py-4 dark:border-gray-700 sm:flex-row">
            <p className="order-2 text-xs text-gray-500 dark:text-gray-400 sm:order-1">
              Showing{" "}
              <span className="font-semibold text-gray-700 dark:text-gray-200">
                {pagination.page * pagination.size + 1}–
                {Math.min(
                  (pagination.page + 1) * pagination.size,
                  pagination.total,
                )}
              </span>{" "}
              of{" "}
              <span className="font-semibold text-gray-700 dark:text-gray-200">
                {pagination.total}
              </span>{" "}
              violations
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
                const total = totalPages;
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
                                "linear-gradient(135deg,#f59e0b,#ea580c)",
                              boxShadow: "0 2px 8px rgba(245,158,11,0.35)",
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
                disabled={pagination.page >= totalPages - 1}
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
      </div>
    </div>
  );
}

export default TicketCompliance;
