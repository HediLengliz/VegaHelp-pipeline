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
import { useAuth } from "@/contexts/AuthContext";
import { useCompany } from "@/contexts/CompanyContext";
import { toast } from "react-toastify";

// ─── Constants ────────────────────────────────────────────────────────────────

const TICKET_TYPES = ["Incident", "Service Request", "Change Request", "Problem"];

const IMPACT_LEVELS = [
  { value: "Individual",  label: "Individual",   desc: "Affects one person" },
  { value: "Department",  label: "Department",   desc: "Affects a team or group" },
  { value: "Company",     label: "Company-Wide", desc: "Business-critical impact" },
];

const URGENCY_LEVELS = [
  { value: "Low",    label: "Low",    dot: "bg-green-500" },
  { value: "Medium", label: "Medium", dot: "bg-yellow-500" },
  { value: "High",   label: "High",   dot: "bg-orange-500" },
  { value: "Urgent", label: "Urgent", dot: "bg-red-500" },
];

const CATEGORIES = [
  "HARDWARE","SOFTWARE","NETWORK","EMAIL","ACCOUNT_ACCESS",
  "PASSWORD_RESET","MFA","VPN","PRINTER","SECURITY",
  "DATA_RECOVERY","NEW_REQUEST","CHANGE_REQUEST","OTHER",
];

const SUBCATEGORIES = {
  HARDWARE:       ["Laptop","Desktop","Monitor","Keyboard/Mouse","Printer","Other"],
  SOFTWARE:       ["Installation","Crash / Error","Update","License","Other"],
  NETWORK:        ["No Connectivity","Slow Connection","VPN Issue","Wi-Fi","Other"],
  EMAIL:          ["Can't Send","Can't Receive","Configuration","Spam","Other"],
  ACCOUNT_ACCESS: ["Locked Out","Permission Request","New Account","Other"],
  PASSWORD_RESET: ["Self-Service","Admin Reset","Other"],
  MFA:            ["Enrollment","Lost Device","Bypass","Other"],
  VPN:            ["Connection Issue","Configuration","Other"],
  SECURITY:       ["Phishing","Malware","Data Breach","Other"],
  OTHER:          [],
};

const TEMPLATES = [
  { label: "None", value: "", fields: {} },
  {
    label: "Password Reset", value: "password_reset",
    fields: { subject: "Password Reset Request", ticketType: "Service Request", category: "PASSWORD_RESET", urgency: "High", impact: "Individual", description: "User is unable to log in and requires a password reset." },
  },
  {
    label: "Hardware Issue", value: "hardware_issue",
    fields: { subject: "Hardware Malfunction", ticketType: "Incident", category: "HARDWARE", urgency: "Medium", impact: "Individual", description: "The user's hardware is not functioning correctly. Please investigate." },
  },
  {
    label: "Software Installation", value: "software_install",
    fields: { subject: "Software Installation Request", ticketType: "Service Request", category: "SOFTWARE", urgency: "Low", impact: "Individual", description: "Please install the following software on the user's machine:" },
  },
  {
    label: "Network Outage", value: "network_outage",
    fields: { subject: "Network Connectivity Issue", ticketType: "Incident", category: "NETWORK", urgency: "Urgent", impact: "Department", description: "Users are experiencing network connectivity issues. Please investigate immediately." },
  },
  {
    label: "MFA / 2FA Reset", value: "mfa_reset",
    fields: { subject: "MFA Reset Request", ticketType: "Service Request", category: "MFA", urgency: "High", impact: "Individual", description: "User needs their multi-factor authentication reset." },
  },
];

function computePriority(impact, urgency) {
  if (urgency === "Urgent" || (urgency === "High" && impact === "Company")) return "CRITICAL";
  if (urgency === "High"   || (urgency === "Medium" && impact === "Company")) return "HIGH";
  if (urgency === "Medium" || (urgency === "Low" && impact === "Department")) return "MEDIUM";
  return "LOW";
}

const PRIORITY_STYLES = {
  LOW:      { badge: "bg-green-100 text-green-800 dark:bg-green-900/40 dark:text-green-300",  bar: "bg-green-500" },
  MEDIUM:   { badge: "bg-yellow-100 text-yellow-800 dark:bg-yellow-900/40 dark:text-yellow-300", bar: "bg-yellow-500" },
  HIGH:     { badge: "bg-orange-100 text-orange-800 dark:bg-orange-900/40 dark:text-orange-300", bar: "bg-orange-500" },
  CRITICAL: { badge: "bg-red-100 text-red-800 dark:bg-red-900/40 dark:text-red-300",          bar: "bg-red-500" },
};

// ─── Reusable form primitives (dark-mode native) ─────────────────────────────

const inputCls =
  "w-full px-3.5 py-2.5 text-sm rounded-xl border border-gray-200 dark:border-gray-700 " +
  "bg-white dark:bg-gray-800 text-gray-900 dark:text-gray-100 " +
  "placeholder-gray-400 dark:placeholder-gray-500 " +
  "focus:outline-none focus:ring-2 focus:ring-sky-500 focus:border-transparent " +
  "transition-colors";

const selectCls =
  "w-full px-3.5 py-2.5 text-sm rounded-xl border border-gray-200 dark:border-gray-700 " +
  "bg-white dark:bg-gray-800 text-gray-900 dark:text-gray-100 " +
  "focus:outline-none focus:ring-2 focus:ring-sky-500 focus:border-transparent " +
  "transition-colors cursor-pointer";

function Field({ label, required, children, className = "" }) {
  return (
    <div className={className}>
      {label && (
        <label className="block text-xs font-medium text-gray-600 dark:text-gray-400 mb-1.5">
          {label}{required && <span className="text-red-500 ml-0.5">*</span>}
        </label>
      )}
      {children}
    </div>
  );
}

function SectionCard({ icon: Icon, title, description, children }) {
  return (
    <div className="bg-white dark:bg-gray-900 rounded-2xl border border-gray-200 dark:border-gray-800 shadow-sm p-5">
      <div className="flex items-start gap-3 mb-4">
        <div className="flex-shrink-0 w-8 h-8 rounded-lg bg-sky-50 dark:bg-sky-900/30 flex items-center justify-center mt-0.5">
          <Icon className="w-4 h-4 text-sky-600 dark:text-sky-400" />
        </div>
        <div>
          <p className="text-sm font-semibold text-gray-900 dark:text-white">{title}</p>
          {description && <p className="text-xs text-gray-500 dark:text-gray-400 mt-0.5">{description}</p>}
        </div>
      </div>
      {children}
    </div>
  );
}

// ─── Main Component ───────────────────────────────────────────────────────────

export default function TicketCreatePage() {
  const navigate = useNavigate();
  const { user }  = useAuth();
  const { companies, selectedCompany } = useCompany();

  const [submitting,    setSubmitting]    = useState(false);
  const [companyUsers,  setCompanyUsers]  = useState([]);
  const [loadingUsers,  setLoadingUsers]  = useState(false);
  const [tagInput,      setTagInput]      = useState("");

  const [form, setForm] = useState({
    client:         selectedCompany?.id || "",
    clientName:     selectedCompany?.displayName || selectedCompany?.name || "",
    site:           "",
    ticketType:     "Incident",
    template:       "",
    requesterName:  user?.name || user?.username || "",
    requesterEmail: user?.email || "",
    requesterPhone: "",
    impact:         "Individual",
    urgency:        "Medium",
    subject:        "",
    description:    "",
    category:       "OTHER",
    subcategory:    "",
    tags:           [],
    assetId:        "",
  });

  useEffect(() => {
    if (!form.client) { setCompanyUsers([]); return; }
    setLoadingUsers(true);
    companyService.getCompanyUsers(form.client)
      .then((res) => { const d = res?.data; setCompanyUsers(Array.isArray(d) ? d : []); })
      .catch(() => setCompanyUsers([]))
      .finally(() => setLoadingUsers(false));
  }, [form.client]);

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
    if (!form.subject.trim())      { toast.error("Subject is required");      return; }
    if (!form.description.trim())  { toast.error("Description is required");  return; }

    setSubmitting(true);
    try {
      await ticketService.createTicket({
        subject:             form.subject.trim(),
        description:         form.description.trim(),
        priority:            computedPriority,
        category:            form.category,
        source:              "WEB_PORTAL",
        requesterName:       form.requesterName  || undefined,
        requesterEmail:      form.requesterEmail || undefined,
        requesterPhone:      form.requesterPhone || undefined,
        requesterLocation:   form.site           || undefined,
        requesterDepartment: form.clientName     || undefined,
        tags:                form.tags.length > 0 ? form.tags : undefined,
        customFields: {
          ticketType:  form.ticketType,
          impact:      form.impact,
          urgency:     form.urgency,
          subcategory: form.subcategory || undefined,
          template:    form.template   || undefined,
          clientId:    form.client     || undefined,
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
    <div className="min-h-screen bg-gray-50 dark:bg-gray-950 px-4 py-6 sm:px-6 lg:px-8">
      <div className="max-w-4xl mx-auto">

        {/* ── Page Header ──────────────────────────────────────────────── */}
        <div className="flex items-center gap-4 mb-6">
          <button
            onClick={() => navigate(-1)}
            className="flex items-center justify-center w-9 h-9 rounded-xl bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 shadow-sm hover:bg-gray-50 dark:hover:bg-gray-700 transition-colors"
          >
            <ArrowLeftIcon className="w-4 h-4 text-gray-600 dark:text-gray-300" />
          </button>
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-sky-600 flex items-center justify-center shadow-md">
              <TicketIcon className="w-5 h-5 text-white" />
            </div>
            <div>
              <p className="text-base font-bold text-gray-900 dark:text-white">Create New Ticket</p>
              <p className="text-xs text-gray-500 dark:text-gray-400">Submit a support request or incident report</p>
            </div>
          </div>
          <div className="ml-auto">
            <span className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold ${ps.badge}`}>
              <span className={`w-1.5 h-1.5 rounded-full ${ps.bar}`} />
              Priority: {computedPriority}
            </span>
          </div>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">

          {/* ── Template & Type ──────────────────────────────────────────── */}
          <SectionCard icon={DocumentTextIcon} title="Template" description="Optionally pre-fill this form from a template">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <Field label="Template">
                <select className={selectCls} value={form.template} onChange={(e) => applyTemplate(e.target.value)}>
                  {TEMPLATES.map((t) => <option key={t.value} value={t.value}>{t.label}</option>)}
                </select>
              </Field>
              <Field label="Ticket Type" required>
                <select className={selectCls} value={form.ticketType} onChange={(e) => set("ticketType", e.target.value)}>
                  {TICKET_TYPES.map((t) => <option key={t} value={t}>{t}</option>)}
                </select>
              </Field>
            </div>
          </SectionCard>

          {/* ── Client & Site ────────────────────────────────────────────── */}
          <SectionCard icon={BuildingOfficeIcon} title="Client & Site" description="Select the company and site/location for this ticket">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              {companies.length > 0 ? (
                <Field label="Client / Company">
                  <select
                    className={selectCls}
                    value={form.client}
                    onChange={(e) => {
                      const c = companies.find((c) => c.id === e.target.value);
                      setForm((p) => ({ ...p, client: e.target.value, clientName: c?.displayName || c?.name || "" }));
                    }}
                  >
                    <option value="">— Select company —</option>
                    {companies.map((c) => <option key={c.id} value={c.id}>{c.displayName || c.name}</option>)}
                  </select>
                </Field>
              ) : (
                <Field label="Client / Company">
                  <input className={inputCls} placeholder="Company name" value={form.clientName} onChange={(e) => set("clientName", e.target.value)} />
                </Field>
              )}
              <Field label="Site / Location">
                <div className="relative">
                  <MapPinIcon className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400 pointer-events-none" />
                  <input className={inputCls + " pl-9"} placeholder="e.g. HQ, Branch Office, Remote" value={form.site} onChange={(e) => set("site", e.target.value)} />
                </div>
              </Field>
            </div>
          </SectionCard>

          {/* ── Requester ────────────────────────────────────────────────── */}
          <SectionCard icon={UserIcon} title="Requester" description="Who is submitting this ticket?">
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              {companyUsers.length > 0 && (
                <Field label="Select Requester">
                  <select
                    className={selectCls}
                    value={form.requesterEmail}
                    onChange={(e) => {
                      const u = companyUsers.find((u) => u.email === e.target.value);
                      setForm((p) => ({
                        ...p,
                        requesterEmail: e.target.value,
                        requesterName: u ? `${u.firstName || ""} ${u.lastName || ""}`.trim() : p.requesterName,
                      }));
                    }}
                  >
                    <option value="">— Pick a user —</option>
                    {companyUsers.map((u) => (
                      <option key={u.id || u.email} value={u.email}>
                        {`${u.firstName || ""} ${u.lastName || ""}`.trim() || u.email}
                      </option>
                    ))}
                  </select>
                </Field>
              )}
              <Field label="Requester Name">
                <input className={inputCls} placeholder="Full name" value={form.requesterName} onChange={(e) => set("requesterName", e.target.value)} />
              </Field>
              <Field label="Requester Email">
                <input className={inputCls} type="email" placeholder="email@company.com" value={form.requesterEmail} onChange={(e) => set("requesterEmail", e.target.value)} />
              </Field>
              <Field label="Phone (optional)">
                <input className={inputCls} type="tel" placeholder="+1 (555) 000-0000" value={form.requesterPhone} onChange={(e) => set("requesterPhone", e.target.value)} />
              </Field>
            </div>
          </SectionCard>

          {/* ── Subject & Description ─────────────────────────────────────── */}
          <SectionCard icon={DocumentTextIcon} title="Ticket Details" description="Describe the issue or request clearly">
            <div className="space-y-4">
              <Field label="Subject" required>
                <input className={inputCls} placeholder="Brief summary of the issue" value={form.subject} onChange={(e) => set("subject", e.target.value)} required />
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
          <SectionCard icon={ExclamationTriangleIcon} title="Impact & Urgency" description="These values determine the ticket priority automatically">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">

              {/* Impact */}
              <div>
                <p className="text-xs font-medium text-gray-600 dark:text-gray-400 mb-2">Impact</p>
                <div className="flex flex-col gap-2">
                  {IMPACT_LEVELS.map((lvl) => {
                    const active = form.impact === lvl.value;
                    return (
                      <button
                        key={lvl.value} type="button"
                        onClick={() => set("impact", lvl.value)}
                        className={`flex items-center gap-3 px-4 py-3 rounded-xl border-2 text-left transition-all ${
                          active
                            ? "border-sky-500 bg-sky-50 dark:bg-sky-900/25"
                            : "border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800/50 hover:border-gray-300 dark:hover:border-gray-600"
                        }`}
                      >
                        <span className={`w-4 h-4 rounded-full border-2 flex-shrink-0 flex items-center justify-center ${
                          active ? "border-sky-500" : "border-gray-400 dark:border-gray-500"
                        }`}>
                          {active && <span className="w-2 h-2 rounded-full bg-sky-500" />}
                        </span>
                        <span>
                          <span className="block text-sm font-medium text-gray-900 dark:text-gray-100">{lvl.label}</span>
                          <span className="block text-xs text-gray-500 dark:text-gray-400">{lvl.desc}</span>
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Urgency */}
              <div>
                <p className="text-xs font-medium text-gray-600 dark:text-gray-400 mb-2">Urgency</p>
                <div className="flex flex-col gap-2">
                  {URGENCY_LEVELS.map((lvl) => {
                    const active = form.urgency === lvl.value;
                    return (
                      <button
                        key={lvl.value} type="button"
                        onClick={() => set("urgency", lvl.value)}
                        className={`flex items-center gap-3 px-4 py-3 rounded-xl border-2 text-left transition-all ${
                          active
                            ? "border-sky-500 bg-sky-50 dark:bg-sky-900/25"
                            : "border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800/50 hover:border-gray-300 dark:hover:border-gray-600"
                        }`}
                      >
                        <span className={`w-4 h-4 rounded-full border-2 flex-shrink-0 flex items-center justify-center ${
                          active ? "border-sky-500" : "border-gray-400 dark:border-gray-500"
                        }`}>
                          {active && <span className="w-2 h-2 rounded-full bg-sky-500" />}
                        </span>
                        <span className="flex items-center gap-2">
                          <span className={`w-2 h-2 rounded-full flex-shrink-0 ${lvl.dot}`} />
                          <span className="text-sm font-medium text-gray-900 dark:text-gray-100">{lvl.label}</span>
                        </span>
                      </button>
                    );
                  })}
                </div>
                {/* Computed priority */}
                <div className={`mt-4 px-4 py-3 rounded-xl flex items-center gap-3 ${ps.badge}`}>
                  <span className={`w-2.5 h-2.5 rounded-full flex-shrink-0 ${ps.bar}`} />
                  <div>
                    <p className="text-xs font-semibold uppercase tracking-wide opacity-70">Computed Priority</p>
                    <p className="text-base font-bold">{computedPriority}</p>
                  </div>
                </div>
              </div>
            </div>
          </SectionCard>

          {/* ── Category & Subcategory ───────────────────────────────────── */}
          <SectionCard icon={FolderIcon} title="Category & Subcategory" description="Help route this ticket to the right team">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <Field label="Category" required>
                <select className={selectCls} value={form.category} onChange={(e) => setForm((p) => ({ ...p, category: e.target.value, subcategory: "" }))}>
                  {CATEGORIES.map((c) => <option key={c} value={c}>{c.replace(/_/g, " ")}</option>)}
                </select>
              </Field>
              {SUBCATEGORIES[form.category]?.length > 0 ? (
                <Field label="Subcategory">
                  <select className={selectCls} value={form.subcategory} onChange={(e) => set("subcategory", e.target.value)}>
                    <option value="">— Select —</option>
                    {SUBCATEGORIES[form.category].map((s) => <option key={s} value={s}>{s}</option>)}
                  </select>
                </Field>
              ) : (
                <Field label="Subcategory (optional)">
                  <input className={inputCls} placeholder="Specify subcategory" value={form.subcategory} onChange={(e) => set("subcategory", e.target.value)} />
                </Field>
              )}
            </div>
          </SectionCard>

          {/* ── Tags ─────────────────────────────────────────────────────── */}
          <SectionCard icon={TagIcon} title="Tags" description="Add labels to make this ticket easier to find">
            <div className="flex gap-2 mb-3">
              <input
                className={inputCls}
                placeholder="Type and press Enter"
                value={tagInput}
                onChange={(e) => setTagInput(e.target.value)}
                onKeyDown={(e) => { if (e.key === "Enter") { e.preventDefault(); addTag(); } }}
              />
              <button
                type="button"
                onClick={addTag}
                className="flex-shrink-0 px-4 py-2 text-sm font-medium rounded-xl border border-gray-300 dark:border-gray-600 text-gray-700 dark:text-gray-300 bg-white dark:bg-gray-800 hover:bg-gray-50 dark:hover:bg-gray-700 transition-colors"
              >
                Add
              </button>
            </div>
            {form.tags.length > 0 && (
              <div className="flex flex-wrap gap-2">
                {form.tags.map((tag) => (
                  <span key={tag} className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-medium bg-sky-100 dark:bg-sky-900/40 text-sky-700 dark:text-sky-300">
                    {tag}
                    <button type="button" onClick={() => setForm((p) => ({ ...p, tags: p.tags.filter((t) => t !== tag) }))} className="hover:text-sky-900 dark:hover:text-sky-100 ml-0.5">
                      <XMarkIcon className="w-3 h-3" />
                    </button>
                  </span>
                ))}
              </div>
            )}
          </SectionCard>

          {/* ── Actions ──────────────────────────────────────────────────── */}
          <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-end gap-3 pt-2 pb-8">
            <button
              type="button"
              onClick={() => navigate(-1)}
              disabled={submitting}
              className="px-6 py-2.5 rounded-xl text-sm font-medium border border-gray-300 dark:border-gray-600 text-gray-700 dark:text-gray-300 bg-white dark:bg-gray-800 hover:bg-gray-50 dark:hover:bg-gray-700 transition-colors disabled:opacity-50"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="px-6 py-2.5 rounded-xl text-sm font-semibold text-white bg-sky-600 hover:bg-sky-700 dark:bg-sky-600 dark:hover:bg-sky-500 transition-colors flex items-center justify-center gap-2 disabled:opacity-50 disabled:cursor-not-allowed shadow-sm"
            >
              {submitting ? (
                <><Spinner className="w-4 h-4" />Submitting…</>
              ) : (
                <><CheckCircleIcon className="w-4 h-4" />Submit Ticket</>
              )}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
