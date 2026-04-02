import React, { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { Spinner } from "@material-tailwind/react";
import {
  ArrowLeftIcon,
  TicketIcon,
  UserIcon,
  BuildingOfficeIcon,
  MapPinIcon,
  TagIcon,
  ExclamationTriangleIcon,
  DocumentTextIcon,
  FolderIcon,
  XMarkIcon,
  CheckCircleIcon,
} from "@heroicons/react/24/outline";
import { ticketService } from "@/services/ticketService";
import { companyService } from "@/services/companyService";
import { userService } from "@/services/authService";
import { useAuth } from "@/contexts/AuthContext";
import { useCompany } from "@/contexts/CompanyContext";
import { toast } from "react-toastify";

// ─── Constants ────────────────────────────────────────────────────────────────

const TICKET_TYPES = [
  "Incident",
  "Service Request",
  "Change Request",
  "Problem",
];

const IMPACT_LEVELS = [
  { value: "Individual", label: "Individual", desc: "Affects one person" },
  { value: "Department", label: "Department", desc: "Affects a team or group" },
  { value: "Company", label: "Company-Wide", desc: "Business-critical impact" },
];

const URGENCY_LEVELS = [
  { value: "Low", label: "Low", dot: "bg-green-500" },
  { value: "Medium", label: "Medium", dot: "bg-yellow-500" },
  { value: "High", label: "High", dot: "bg-orange-500" },
  { value: "Urgent", label: "Urgent", dot: "bg-red-500" },
];

const CATEGORIES = [
  "HARDWARE",
  "SOFTWARE",
  "NETWORK",
  "EMAIL",
  "ACCOUNT_ACCESS",
  "PASSWORD_RESET",
  "MFA",
  "VPN",
  "PRINTER",
  "SECURITY",
  "DATA_RECOVERY",
  "NEW_REQUEST",
  "CHANGE_REQUEST",
  "OTHER",
];

const SUBCATEGORIES = {
  HARDWARE: [
    "Laptop",
    "Desktop",
    "Monitor",
    "Keyboard/Mouse",
    "Printer",
    "Other",
  ],
  SOFTWARE: ["Installation", "Crash / Error", "Update", "License", "Other"],
  NETWORK: [
    "No Connectivity",
    "Slow Connection",
    "VPN Issue",
    "Wi-Fi",
    "Other",
  ],
  EMAIL: ["Can't Send", "Can't Receive", "Configuration", "Spam", "Other"],
  ACCOUNT_ACCESS: ["Locked Out", "Permission Request", "New Account", "Other"],
  PASSWORD_RESET: ["Self-Service", "Admin Reset", "Other"],
  MFA: ["Enrollment", "Lost Device", "Bypass", "Other"],
  VPN: ["Connection Issue", "Configuration", "Other"],
  SECURITY: ["Phishing", "Malware", "Data Breach", "Other"],
  OTHER: [],
};

const TEMPLATES = [
  { label: "None", value: "", fields: {} },
  {
    label: "Password Reset",
    value: "password_reset",
    fields: {
      subject: "Password Reset Request",
      ticketType: "Service Request",
      category: "PASSWORD_RESET",
      urgency: "High",
      impact: "Individual",
      description: "User is unable to log in and requires a password reset.",
    },
  },
  {
    label: "Hardware Issue",
    value: "hardware_issue",
    fields: {
      subject: "Hardware Malfunction",
      ticketType: "Incident",
      category: "HARDWARE",
      urgency: "Medium",
      impact: "Individual",
      description:
        "The user's hardware is not functioning correctly. Please investigate.",
    },
  },
  {
    label: "Software Installation",
    value: "software_install",
    fields: {
      subject: "Software Installation Request",
      ticketType: "Service Request",
      category: "SOFTWARE",
      urgency: "Low",
      impact: "Individual",
      description:
        "Please install the following software on the user's machine:",
    },
  },
  {
    label: "Network Outage",
    value: "network_outage",
    fields: {
      subject: "Network Connectivity Issue",
      ticketType: "Incident",
      category: "NETWORK",
      urgency: "Urgent",
      impact: "Department",
      description:
        "Users are experiencing network connectivity issues. Please investigate immediately.",
    },
  },
  {
    label: "MFA / 2FA Reset",
    value: "mfa_reset",
    fields: {
      subject: "MFA Reset Request",
      ticketType: "Service Request",
      category: "MFA",
      urgency: "High",
      impact: "Individual",
      description: "User needs their multi-factor authentication reset.",
    },
  },
];

function computePriority(impact, urgency) {
  if (urgency === "Urgent" || (urgency === "High" && impact === "Company"))
    return "CRITICAL";
  if (urgency === "High" || (urgency === "Medium" && impact === "Company"))
    return "HIGH";
  if (urgency === "Medium" || (urgency === "Low" && impact === "Department"))
    return "MEDIUM";
  return "LOW";
}

const PRIORITY_STYLES = {
  LOW: {
    badge:
      "bg-green-100 text-green-800 border border-green-300 dark:bg-green-900/40 dark:text-green-300 dark:border-green-700/50",
    bar: "bg-green-500",
  },
  MEDIUM: {
    badge:
      "bg-yellow-100 text-yellow-800 border border-yellow-300 dark:bg-yellow-900/40 dark:text-yellow-300 dark:border-yellow-700/50",
    bar: "bg-yellow-500",
  },
  HIGH: {
    badge:
      "bg-orange-100 text-orange-800 border border-orange-300 dark:bg-orange-900/40 dark:text-orange-300 dark:border-orange-700/50",
    bar: "bg-orange-500",
  },
  CRITICAL: {
    badge:
      "bg-red-100 text-red-800 border border-red-300 dark:bg-red-900/40 dark:text-red-300 dark:border-red-700/50",
    bar: "bg-red-500",
  },
};

// ─── Reusable form primitives (dark-mode native) ─────────────────────────────

const inputCls =
  "w-full px-3.5 py-2.5 text-sm rounded-xl border border-gray-200 dark:border-gray-600 " +
  "bg-white dark:bg-gray-700/50 text-gray-900 dark:text-gray-100 " +
  "placeholder-gray-400 dark:placeholder-gray-400 " +
  "focus:outline-none focus:ring-2 focus:ring-sky-500 focus:border-transparent " +
  "transition-colors [color-scheme:light] dark:[color-scheme:dark]";

const selectCls =
  "w-full px-3.5 py-2.5 text-sm rounded-xl border border-gray-200 dark:border-gray-600 " +
  "bg-white dark:bg-gray-700/50 text-gray-900 dark:text-gray-100 " +
  "focus:outline-none focus:ring-2 focus:ring-sky-500 focus:border-transparent " +
  "transition-colors cursor-pointer [color-scheme:light] dark:[color-scheme:dark]";

function Field({ label, required, children, className = "" }) {
  return (
    <div className={className}>
      {label && (
        <label className="mb-1.5 block text-xs font-medium text-gray-600 dark:text-gray-400">
          {label}
          {required && <span className="ml-0.5 text-red-500">*</span>}
        </label>
      )}
      {children}
    </div>
  );
}

function SectionCard({ icon: Icon, title, description, children }) {
  return (
    <div className="rounded-2xl border border-gray-200 bg-white p-5 shadow-sm dark:border-gray-700/60 dark:bg-gray-800/60 dark:shadow-none">
      <div className="mb-4 flex items-start gap-3">
        <div className="bg-sky-50 dark:bg-sky-900/30 mt-0.5 flex h-8 w-8 flex-shrink-0 items-center justify-center rounded-lg">
          <Icon className="text-sky-600 dark:text-sky-400 h-4 w-4" />
        </div>
        <div>
          <p className="text-sm font-semibold text-gray-900 dark:text-white">
            {title}
          </p>
          {description && (
            <p className="mt-0.5 text-xs text-gray-500 dark:text-gray-400">
              {description}
            </p>
          )}
        </div>
      </div>
      {children}
    </div>
  );
}

// ─── Main Component ───────────────────────────────────────────────────────────

export default function TicketCreatePage() {
  const navigate = useNavigate();
  const { user } = useAuth();
  const { companies, selectedCompany } = useCompany();

  const [submitting, setSubmitting] = useState(false);
  const [tagInput, setTagInput] = useState("");
  const [companyUsers, setCompanyUsers] = useState([]);
  const [vegaTechnicians, setVegaTechnicians] = useState([]); // VegaOps IT_SUPPORT users
  const [superOpsTechnicians, setSuperOpsTechnicians] = useState([]); // SuperOps technicians

  const isAdminOrSuperAdmin = ["ADMIN", "SUPERADMIN"].includes(
    user?.role?.toUpperCase(),
  );

  const [form, setForm] = useState({
    client: selectedCompany?.id || "",
    clientName: selectedCompany?.displayName || selectedCompany?.name || "",
    superOpsTechnicianId: "", // SuperOps userId of assigned technician
    site: "",
    assigneeId: "", // VegaOps IT_SUPPORT user ID
    assigneeName: "",
    assigneeEmail: "",
    ticketType: "Incident",
    template: "",
    requesterName: user?.name || user?.username || "",
    requesterEmail: user?.email || "",
    requesterPhone: "",
    impact: "Individual",
    urgency: "Medium",
    subject: "",
    description: "",
    category: "OTHER",
    subcategory: "",
    tags: [],
    assetId: "",
  });

  // Sync selected company from navbar into form
  useEffect(() => {
    setForm((p) => ({
      ...p,
      client: selectedCompany?.id || "",
      clientName: selectedCompany?.displayName || selectedCompany?.name || "",
    }));
  }, [selectedCompany?.id]);

  // Load users belonging to the selected company (requesters)
  useEffect(() => {
    const companyId = selectedCompany?.id;
    if (!companyId) {
      setCompanyUsers([]);
      return;
    }
    companyService
      .getCompanyUsers(companyId)
      .then((res) => {
        const d = res?.data;
        setCompanyUsers(Array.isArray(d) ? d : []);
      })
      .catch(() => setCompanyUsers([]));
  }, [selectedCompany?.id]);

  // Load technicians (admin/superadmin only): VegaOps IT_SUPPORT + SuperOps technicians
  useEffect(() => {
    if (!isAdminOrSuperAdmin) return;
    userService
      .getUsersByRole("IT_SUPPORT", 0, 100)
      .then((res) => {
        const list =
          res?.content || res?.data?.content || (Array.isArray(res) ? res : []);
        setVegaTechnicians(list);
      })
      .catch(() => setVegaTechnicians([]));
    ticketService
      .getSuperOpsTechnicians()
      .then(setSuperOpsTechnicians)
      .catch(() => setSuperOpsTechnicians([]));
  }, [isAdminOrSuperAdmin]);

  const set = (field, value) => setForm((p) => ({ ...p, [field]: value }));

  const applyTemplate = (val) => {
    const tpl = TEMPLATES.find((t) => t.value === val);
    if (tpl) setForm((p) => ({ ...p, template: val, ...tpl.fields }));
  };

  const computedPriority = computePriority(form.impact, form.urgency);
  const ps = PRIORITY_STYLES[computedPriority];

  const addTag = () => {
    const tag = tagInput.trim();
    if (tag && !form.tags.includes(tag))
      setForm((p) => ({ ...p, tags: [...p.tags, tag] }));
    setTagInput("");
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!form.subject.trim()) {
      toast.error("Subject is required");
      return;
    }
    if (!form.description.trim()) {
      toast.error("Description is required");
      return;
    }

    setSubmitting(true);
    try {
      await ticketService.createTicket({
        subject: form.subject.trim(),
        description: form.description.trim(),
        priority: computedPriority,
        category: form.category,
        source: "WEB_PORTAL",
        requesterName: form.requesterName || undefined,
        requesterEmail: form.requesterEmail || undefined,
        requesterPhone: form.requesterPhone || undefined,
        requesterLocation: form.site || undefined,
        requesterDepartment: form.clientName || undefined,
        superOpsTechnicianId: form.superOpsTechnicianId || undefined,
        assigneeId: form.assigneeId || undefined,
        assigneeName: form.assigneeName || undefined,
        tags: form.tags.length > 0 ? form.tags : undefined,
        customFields: {
          ticketType: form.ticketType,
          impact: form.impact,
          urgency: form.urgency,
          subcategory: form.subcategory || undefined,
          template: form.template || undefined,
          clientId: form.client || undefined,
        },
      });
      toast.success("Ticket created successfully!");
      navigate("/dashboard/tickets");
    } catch (err) {
      console.error(err);
      toast.error(err?.response?.data?.message || "Failed to create ticket");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="px-0 py-2">
      <div className="mx-auto max-w-4xl">
        {/* ── Page Header ──────────────────────────────────────────────── */}
        <div className="mb-6 flex items-center gap-4">
          <button
            onClick={() => navigate(-1)}
            className="flex h-9 w-9 items-center justify-center rounded-xl border border-gray-200 bg-white shadow-sm transition-colors hover:bg-gray-50 dark:border-gray-600 dark:bg-gray-700/60 dark:hover:bg-gray-700"
          >
            <ArrowLeftIcon className="h-4 w-4 text-gray-600 dark:text-gray-300" />
          </button>
          <div className="flex items-center gap-3">
            <div className="bg-sky-600 flex h-10 w-10 items-center justify-center rounded-xl shadow-md">
              <TicketIcon className="h-5 w-5 text-white" />
            </div>
            <div>
              <p className="text-base font-bold text-gray-900 dark:text-white">
                Create New Ticket
              </p>
              <p className="text-xs text-gray-500 dark:text-gray-400">
                Submit a support request or incident report
              </p>
            </div>
          </div>
          <div className="ml-auto">
            <span
              className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-semibold ${ps.badge}`}
            >
              <span className={`h-1.5 w-1.5 rounded-full ${ps.bar}`} />
              Priority: {computedPriority}
            </span>
          </div>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          {/* ── Template & Type ──────────────────────────────────────────── */}
          <SectionCard
            icon={DocumentTextIcon}
            title="Template"
            description="Optionally pre-fill this form from a template"
          >
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <Field label="Template">
                <select
                  className={selectCls}
                  value={form.template}
                  onChange={(e) => applyTemplate(e.target.value)}
                >
                  {TEMPLATES.map((t) => (
                    <option key={t.value} value={t.value}>
                      {t.label}
                    </option>
                  ))}
                </select>
              </Field>
              <Field label="Ticket Type" required>
                <select
                  className={selectCls}
                  value={form.ticketType}
                  onChange={(e) => set("ticketType", e.target.value)}
                >
                  {TICKET_TYPES.map((t) => (
                    <option key={t} value={t}>
                      {t}
                    </option>
                  ))}
                </select>
              </Field>
            </div>
          </SectionCard>

          {/* ── Client & Site ────────────────────────────────────────────── */}
          <SectionCard
            icon={BuildingOfficeIcon}
            title="Client & Site"
            description="Select the requester and site for this ticket"
          >
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              {/* Client Company — synced from navbar */}
              <Field label="Client Company">
                <input
                  className={`${inputCls} cursor-not-allowed bg-gray-50 dark:bg-gray-700/40`}
                  value={form.clientName || "No company selected"}
                  readOnly
                />
              </Field>

              {/* Requester — users belonging to the selected company */}
              {companyUsers.length > 0 && (
                <Field label="Requester">
                  <select
                    className={selectCls}
                    value={form.requesterEmail}
                    onChange={(e) => {
                      const u = companyUsers.find(
                        (u) => u.email === e.target.value,
                      );
                      setForm((p) => ({
                        ...p,
                        requesterName: u
                          ? `${u.firstName || ""} ${u.lastName || ""}`.trim() ||
                            u.username ||
                            u.email
                          : p.requesterName,
                        requesterEmail: u?.email || p.requesterEmail,
                      }));
                    }}
                  >
                    <option value="">— Select requester —</option>
                    {companyUsers.map((u) => (
                      <option key={u.id || u.email} value={u.email}>
                        {`${u.firstName || ""} ${u.lastName || ""}`.trim() ||
                          u.username ||
                          u.email}
                      </option>
                    ))}
                  </select>
                </Field>
              )}

              {/* Technician assignment — ADMIN / SUPERADMIN only */}
              {isAdminOrSuperAdmin &&
                (vegaTechnicians.length > 0 ||
                  superOpsTechnicians.length > 0) && (
                  <Field label="Assign Technician">
                    <select
                      className={selectCls}
                      value={
                        form.assigneeId
                          ? `v:${form.assigneeId}`
                          : form.superOpsTechnicianId
                            ? `s:${form.superOpsTechnicianId}`
                            : ""
                      }
                      onChange={(e) => {
                        const val = e.target.value;
                        if (!val) {
                          setForm((p) => ({
                            ...p,
                            assigneeId: "",
                            assigneeName: "",
                            assigneeEmail: "",
                            superOpsTechnicianId: "",
                          }));
                          return;
                        }
                        if (val.startsWith("v:")) {
                          const id = val.slice(2);
                          const t = vegaTechnicians.find(
                            (u) => String(u.id) === id,
                          );
                          setForm((p) => ({
                            ...p,
                            assigneeId: id,
                            assigneeName: t
                              ? `${t.firstName || ""} ${t.lastName || ""}`.trim() ||
                                t.username
                              : "",
                            assigneeEmail: t?.email || "",
                            superOpsTechnicianId: "",
                          }));
                        } else if (val.startsWith("s:")) {
                          const id = val.slice(2);
                          const t = superOpsTechnicians.find(
                            (u) => u.userId === id,
                          );
                          setForm((p) => ({
                            ...p,
                            superOpsTechnicianId: id,
                            assigneeName: t
                              ? `${t.firstName || ""} ${t.lastName || ""}`.trim() ||
                                t.email
                              : "",
                            assigneeEmail: t?.email || "",
                            assigneeId: "",
                          }));
                        }
                      }}
                    >
                      <option value="">— Unassigned —</option>
                      {vegaTechnicians.length > 0 && (
                        <optgroup label="IT Support Staff">
                          {vegaTechnicians.map((t) => (
                            <option key={`v:${t.id}`} value={`v:${t.id}`}>
                              {`${t.firstName || ""} ${t.lastName || ""}`.trim() ||
                                t.username ||
                                t.email}
                            </option>
                          ))}
                        </optgroup>
                      )}
                      {superOpsTechnicians.length > 0 && (
                        <optgroup label="SuperOps Technicians">
                          {superOpsTechnicians.map((t) => (
                            <option
                              key={`s:${t.userId}`}
                              value={`s:${t.userId}`}
                            >
                              {`${t.firstName || ""} ${t.lastName || ""}`.trim() ||
                                t.email}
                            </option>
                          ))}
                        </optgroup>
                      )}
                    </select>
                  </Field>
                )}

              <Field label="Site / Location">
                <div className="relative">
                  <MapPinIcon className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-gray-400" />
                  <input
                    className={inputCls + " pl-9"}
                    placeholder="e.g. HQ, Branch Office, Remote"
                    value={form.site}
                    onChange={(e) => set("site", e.target.value)}
                  />
                </div>
              </Field>
            </div>
          </SectionCard>

          {/* ── Requester ────────────────────────────────────────────────── */}
          <SectionCard
            icon={UserIcon}
            title="Requester"
            description="Who is submitting this ticket?"
          >
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
              <Field label="Requester Name">
                <input
                  className={inputCls}
                  placeholder="Full name"
                  value={form.requesterName}
                  onChange={(e) => set("requesterName", e.target.value)}
                />
              </Field>
              <Field label="Requester Email">
                <input
                  className={inputCls}
                  type="email"
                  placeholder="email@company.com"
                  value={form.requesterEmail}
                  onChange={(e) => set("requesterEmail", e.target.value)}
                />
              </Field>
              <Field label="Phone (optional)">
                <input
                  className={inputCls}
                  type="tel"
                  placeholder="+1 (555) 000-0000"
                  value={form.requesterPhone}
                  onChange={(e) => set("requesterPhone", e.target.value)}
                />
              </Field>
            </div>
          </SectionCard>

          {/* ── Subject & Description ─────────────────────────────────────── */}
          <SectionCard
            icon={DocumentTextIcon}
            title="Ticket Details"
            description="Describe the issue or request clearly"
          >
            <div className="space-y-4">
              <Field label="Subject" required>
                <input
                  className={inputCls}
                  placeholder="Brief summary of the issue"
                  value={form.subject}
                  onChange={(e) => set("subject", e.target.value)}
                  required
                />
              </Field>
              <Field label="Description" required>
                <textarea
                  className={inputCls + " resize-none"}
                  placeholder="Provide a detailed description of the issue, steps to reproduce, and any relevant information…"
                  value={form.description}
                  onChange={(e) => set("description", e.target.value)}
                  rows={6}
                  required
                />
              </Field>
            </div>
          </SectionCard>

          {/* ── Impact & Urgency ─────────────────────────────────────────── */}
          <SectionCard
            icon={ExclamationTriangleIcon}
            title="Impact & Urgency"
            description="These values determine the ticket priority automatically"
          >
            <div className="grid grid-cols-1 gap-6 sm:grid-cols-2">
              {/* Impact */}
              <div>
                <p className="mb-2 text-xs font-medium text-gray-600 dark:text-gray-400">
                  Impact
                </p>
                <div className="flex flex-col gap-2">
                  {IMPACT_LEVELS.map((lvl) => {
                    const active = form.impact === lvl.value;
                    return (
                      <button
                        key={lvl.value}
                        type="button"
                        onClick={() => set("impact", lvl.value)}
                        className={`flex items-center gap-3 rounded-xl border-2 px-4 py-3 text-left transition-all ${
                          active
                            ? "border-sky-500 bg-sky-50 dark:bg-sky-950"
                            : "hover:border-sky-300 dark:hover:border-sky-700 border-gray-300 bg-white dark:border-gray-600 dark:bg-gray-700"
                        }`}
                      >
                        <span
                          className={`flex h-5 w-5 flex-shrink-0 items-center justify-center rounded-full border-2 ${
                            active
                              ? "border-sky-500 bg-white dark:bg-gray-900"
                              : "border-gray-400 bg-white dark:border-gray-400 dark:bg-gray-600"
                          }`}
                        >
                          {active && (
                            <span className="bg-sky-500 h-2.5 w-2.5 rounded-full" />
                          )}
                        </span>
                        <span>
                          <span className="block text-sm font-medium text-gray-900 dark:text-gray-100">
                            {lvl.label}
                          </span>
                          <span className="block text-xs text-gray-500 dark:text-gray-400">
                            {lvl.desc}
                          </span>
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Urgency */}
              <div>
                <p className="mb-2 text-xs font-medium text-gray-600 dark:text-gray-400">
                  Urgency
                </p>
                <div className="flex flex-col gap-2">
                  {URGENCY_LEVELS.map((lvl) => {
                    const active = form.urgency === lvl.value;
                    return (
                      <button
                        key={lvl.value}
                        type="button"
                        onClick={() => set("urgency", lvl.value)}
                        className={`flex items-center gap-3 rounded-xl border-2 px-4 py-3 text-left transition-all ${
                          active
                            ? "border-sky-500 bg-sky-50 dark:bg-sky-950"
                            : "hover:border-sky-300 dark:hover:border-sky-700 border-gray-300 bg-white dark:border-gray-600 dark:bg-gray-700"
                        }`}
                      >
                        <span
                          className={`flex h-5 w-5 flex-shrink-0 items-center justify-center rounded-full border-2 ${
                            active
                              ? "border-sky-500 bg-white dark:bg-gray-900"
                              : "border-gray-400 bg-white dark:border-gray-400 dark:bg-gray-600"
                          }`}
                        >
                          {active && (
                            <span className="bg-sky-500 h-2.5 w-2.5 rounded-full" />
                          )}
                        </span>
                        <span className="flex items-center gap-2">
                          <span
                            className={`h-2.5 w-2.5 flex-shrink-0 rounded-full ${lvl.dot}`}
                          />
                          <span className="text-sm font-medium text-gray-900 dark:text-gray-100">
                            {lvl.label}
                          </span>
                        </span>
                      </button>
                    );
                  })}
                </div>
                {/* Computed priority */}
                <div
                  className={`mt-4 flex items-center gap-3 rounded-xl px-4 py-3 ${ps.badge}`}
                >
                  <span
                    className={`h-3 w-3 flex-shrink-0 rounded-full ring-2 ring-offset-1 ring-offset-transparent ${ps.bar}`}
                    style={{ ringColor: "currentColor" }}
                  />
                  <div>
                    <p className="text-xs font-semibold uppercase tracking-wide opacity-60">
                      Computed Priority
                    </p>
                    <p className="text-sm font-bold">{computedPriority}</p>
                  </div>
                </div>
              </div>
            </div>
          </SectionCard>

          {/* ── Category & Subcategory ───────────────────────────────────── */}
          <SectionCard
            icon={FolderIcon}
            title="Category & Subcategory"
            description="Help route this ticket to the right team"
          >
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <Field label="Category" required>
                <select
                  className={selectCls}
                  value={form.category}
                  onChange={(e) =>
                    setForm((p) => ({
                      ...p,
                      category: e.target.value,
                      subcategory: "",
                    }))
                  }
                >
                  {CATEGORIES.map((c) => (
                    <option key={c} value={c}>
                      {c.replace(/_/g, " ")}
                    </option>
                  ))}
                </select>
              </Field>
              {SUBCATEGORIES[form.category]?.length > 0 ? (
                <Field label="Subcategory">
                  <select
                    className={selectCls}
                    value={form.subcategory}
                    onChange={(e) => set("subcategory", e.target.value)}
                  >
                    <option value="">— Select —</option>
                    {SUBCATEGORIES[form.category].map((s) => (
                      <option key={s} value={s}>
                        {s}
                      </option>
                    ))}
                  </select>
                </Field>
              ) : (
                <Field label="Subcategory (optional)">
                  <input
                    className={inputCls}
                    placeholder="Specify subcategory"
                    value={form.subcategory}
                    onChange={(e) => set("subcategory", e.target.value)}
                  />
                </Field>
              )}
            </div>
          </SectionCard>

          {/* ── Tags ─────────────────────────────────────────────────────── */}
          <SectionCard
            icon={TagIcon}
            title="Tags"
            description="Add labels to make this ticket easier to find"
          >
            <div className="mb-3 flex gap-2">
              <input
                className={inputCls}
                placeholder="Type and press Enter"
                value={tagInput}
                onChange={(e) => setTagInput(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === "Enter") {
                    e.preventDefault();
                    addTag();
                  }
                }}
              />
              <button
                type="button"
                onClick={addTag}
                className="flex-shrink-0 rounded-xl border border-gray-300 bg-white px-4 py-2 text-sm font-medium text-gray-700 transition-colors hover:bg-gray-50 dark:border-gray-600 dark:bg-gray-700/50 dark:text-gray-200 dark:hover:bg-gray-700"
              >
                Add
              </button>
            </div>
            {form.tags.length > 0 && (
              <div className="flex flex-wrap gap-2">
                {form.tags.map((tag) => (
                  <span
                    key={tag}
                    className="bg-sky-100 dark:bg-sky-900/40 text-sky-700 dark:text-sky-300 inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-xs font-medium"
                  >
                    {tag}
                    <button
                      type="button"
                      onClick={() =>
                        setForm((p) => ({
                          ...p,
                          tags: p.tags.filter((t) => t !== tag),
                        }))
                      }
                      className="hover:text-sky-900 dark:hover:text-sky-100 ml-0.5"
                    >
                      <XMarkIcon className="h-3 w-3" />
                    </button>
                  </span>
                ))}
              </div>
            )}
          </SectionCard>

          {/* ── Actions ──────────────────────────────────────────────────── */}
          <div className="flex flex-col items-stretch justify-end gap-3 pb-8 pt-2 sm:flex-row sm:items-center">
            <button
              type="button"
              onClick={() => navigate(-1)}
              disabled={submitting}
              className="rounded-xl border border-gray-300 bg-white px-6 py-2.5 text-sm font-medium text-gray-700 transition-colors hover:bg-gray-50 disabled:opacity-50 dark:border-gray-600 dark:bg-gray-700/50 dark:text-gray-200 dark:hover:bg-gray-700"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="relative flex items-center justify-center gap-2 overflow-hidden rounded-xl px-8 py-2.5 text-sm font-semibold !text-white transition-all duration-200 active:scale-[0.97] disabled:cursor-not-allowed disabled:opacity-60"
              style={{
                background:
                  "linear-gradient(135deg, #0ea5e9 0%, #0284c7 50%, #0369a1 100%)",
                boxShadow:
                  "0 4px 14px rgba(2,132,199,0.5), inset 0 1px 0 rgba(255,255,255,0.15)",
              }}
              onMouseEnter={(e) => {
                e.currentTarget.style.boxShadow =
                  "0 6px 20px rgba(2,132,199,0.6), inset 0 1px 0 rgba(255,255,255,0.2)";
                e.currentTarget.style.transform = "translateY(-1px)";
              }}
              onMouseLeave={(e) => {
                e.currentTarget.style.boxShadow =
                  "0 4px 14px rgba(2,132,199,0.5), inset 0 1px 0 rgba(255,255,255,0.15)";
                e.currentTarget.style.transform = "";
              }}
            >
              {/* shine overlay */}
              <span className="pointer-events-none absolute inset-0 bg-gradient-to-b from-white/10 to-transparent" />
              {submitting ? (
                <>
                  <Spinner className="h-4 w-4 !text-white" />
                  <span>Submitting…</span>
                </>
              ) : (
                <>
                  <CheckCircleIcon className="h-4 w-4" />
                  <span>Submit Ticket</span>
                </>
              )}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
