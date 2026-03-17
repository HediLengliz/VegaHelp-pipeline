import React, { useState } from "react";
import { Spinner } from "@material-tailwind/react";
import {
  EnvelopeIcon,
  PhoneIcon,
  MapPinIcon,
  PaperAirplaneIcon,
  CheckCircleIcon,
  ExclamationTriangleIcon,
  QuestionMarkCircleIcon,
  ShieldCheckIcon,
} from "@heroicons/react/24/outline";
import { useAuth } from "@/contexts/AuthContext";
import api from "@/services/api";
import { toast } from "react-toastify";

// ─── Priority config ──────────────────────────────────────────────────────────

const PRIORITIES = [
  { value: "LOW",    label: "Low",    dotColor: "#10b981", activeCls: "bg-emerald-50 dark:bg-emerald-500/10 border-2 border-emerald-500 dark:border-emerald-500/60 text-emerald-700 dark:text-emerald-400" },
  { value: "MEDIUM", label: "Medium", dotColor: "#f59e0b", activeCls: "bg-amber-50 dark:bg-amber-500/10 border-2 border-amber-400 dark:border-amber-500/60 text-amber-700 dark:text-amber-400" },
  { value: "HIGH",   label: "High",   dotColor: "#ef4444", activeCls: "bg-red-50 dark:bg-red-500/10 border-2 border-red-500 dark:border-red-500/60 text-red-700 dark:text-red-400" },
];

// ─── Shared form classes ──────────────────────────────────────────────────────

const inputCls =
  "w-full px-4 py-3 text-sm rounded-xl border border-gray-200 dark:border-gray-700 " +
  "bg-white dark:bg-gray-900 text-gray-900 dark:text-gray-100 " +
  "placeholder-gray-400 dark:placeholder-gray-500 " +
  "focus:outline-none focus:ring-2 focus:ring-sky-500 focus:border-transparent " +
  "transition-colors [color-scheme:light] dark:[color-scheme:dark]";

function Field({ label, required, hint, children }) {
  return (
    <div className="space-y-1.5">
      <label className="flex items-center gap-1 text-sm font-medium text-gray-700 dark:text-gray-300">
        {label}
        {required && <span className="text-red-500">*</span>}
        {hint && <span className="ml-auto text-xs text-gray-400 dark:text-gray-500 font-normal">{hint}</span>}
      </label>
      {children}
    </div>
  );
}

// ─── Contact info card ────────────────────────────────────────────────────────

function ContactCard({ icon: Icon, label, value, href }) {
  const content = (
    <div className="flex items-start gap-3 p-4 rounded-xl bg-gray-50 dark:bg-gray-800 border border-gray-100 dark:border-gray-700/50 hover:border-sky-300 dark:hover:border-sky-700 transition-colors group">
      <div className="flex-shrink-0 w-9 h-9 rounded-lg flex items-center justify-center" style={{ background: "linear-gradient(135deg,#1a6386,#207ba7)" }}>
        <Icon className="w-4.5 h-4.5 text-white w-[18px] h-[18px]" />
      </div>
      <div className="min-w-0">
        <p className="text-xs text-gray-500 dark:text-gray-400 mb-0.5">{label}</p>
        <p className="text-sm font-semibold text-gray-800 dark:text-gray-100 group-hover:text-sky-600 dark:group-hover:text-sky-400 transition-colors break-all">{value}</p>
      </div>
    </div>
  );
  if (href) return <a href={href} className="block">{content}</a>;
  return content;
}

// ─── Success state ────────────────────────────────────────────────────────────

function SuccessView({ onReset }) {
  return (
    <div className="flex flex-col items-center justify-center py-16 text-center">
      <div className="relative mb-6">
        <div className="absolute inset-0 bg-emerald-500/20 blur-2xl rounded-full animate-pulse" />
        <div className="relative w-20 h-20 rounded-2xl flex items-center justify-center" style={{ background: "linear-gradient(135deg,#059669,#047857)" }}>
          <CheckCircleIcon className="w-10 h-10 text-white" />
        </div>
      </div>
      <h3 className="text-xl font-bold text-gray-900 dark:text-white mb-2">Request Sent!</h3>
      <p className="text-sm text-gray-500 dark:text-gray-400 max-w-xs leading-relaxed mb-2">
        Your support request has been sent to our team. We'll also send a confirmation to your email.
      </p>
      <p className="text-xs text-gray-400 dark:text-gray-500 mb-8">
        Expected response time: <span className="font-semibold text-gray-600 dark:text-gray-300">within 24 hours</span>
      </p>
      <button
        onClick={onReset}
        className="px-6 py-2.5 rounded-xl text-sm font-medium border border-gray-200 dark:border-gray-700 text-gray-700 dark:text-gray-200 bg-white dark:bg-gray-800 hover:bg-gray-50 dark:hover:bg-gray-700 transition-colors"
      >
        Submit another request
      </button>
    </div>
  );
}

// ─── Main Page ────────────────────────────────────────────────────────────────

export default function SupportPage() {
  const { user } = useAuth();

  const [form, setForm] = useState({
    name:        user?.name || user?.username || "",
    email:       user?.email || "",
    subject:     "",
    priority:    "MEDIUM",
    description: "",
  });
  const [submitting, setSubmitting] = useState(false);
  const [submitted,  setSubmitted]  = useState(false);

  const set = (field, value) => setForm(p => ({ ...p, [field]: value }));

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!form.subject.trim())     { toast.error("Subject is required");     return; }
    if (!form.description.trim()) { toast.error("Description is required"); return; }

    setSubmitting(true);
    try {
      await api.post("/users/support", form);
      setSubmitted(true);
    } catch (err) {
      console.error(err);
      toast.error(err?.response?.data?.message || "Failed to send request. Please try again.");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="max-w-5xl mx-auto py-4 px-0 space-y-6">

      {/* ── Page Header ──────────────────────────────────────────────────── */}
      <div className="bg-white dark:bg-gray-900 rounded-2xl border border-gray-200 dark:border-gray-800 shadow-sm overflow-hidden">
        {/* gradient bar */}
        <div className="h-1" style={{ background: "linear-gradient(90deg,#1a6386,#207ba7,#0ea5e9)" }} />
        <div className="p-6 sm:p-8">
          <div className="flex flex-col sm:flex-row items-start gap-5">
            <div className="flex-shrink-0 w-14 h-14 rounded-2xl flex items-center justify-center shadow-lg" style={{ background: "linear-gradient(135deg,#1a6386,#207ba7)" }}>
              <QuestionMarkCircleIcon className="w-7 h-7 text-white" />
            </div>
            <div className="flex-1">
              <h1 className="text-2xl font-bold text-gray-900 dark:text-white mb-1">Get Support</h1>
              <p className="text-sm text-gray-500 dark:text-gray-400 leading-relaxed">
                We're here to help. Submit a request or contact us directly.
              </p>
            </div>
          </div>

          {/* Important notice */}
          <div className="mt-5 flex items-start gap-3 px-4 py-3.5 rounded-xl bg-amber-50 dark:bg-amber-900/20 border border-amber-200 dark:border-amber-800/60">
            <ExclamationTriangleIcon className="w-5 h-5 text-amber-600 dark:text-amber-400 flex-shrink-0 mt-0.5" />
            <div className="text-sm">
              <span className="font-semibold text-amber-800 dark:text-amber-300">Important — </span>
              <span className="text-amber-700 dark:text-amber-400">
                Any support request should be sent to{" "}
                <a href="mailto:devops@veganext.com" className="font-semibold underline underline-offset-2 hover:text-amber-900 dark:hover:text-amber-200">
                  devops@veganext.com
                </a>
                {" "}for faster processing.
              </span>
            </div>
          </div>
        </div>
      </div>

      {/* ── Two-column layout ─────────────────────────────────────────────── */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">

        {/* ── Form ──────────────────────────────────────────────────────── */}
        <div className="lg:col-span-2">
          <div className="bg-white dark:bg-gray-900 rounded-2xl border border-gray-200 dark:border-gray-800 shadow-sm p-6">

            {/* Section title */}
            <div className="flex items-center gap-2.5 mb-6">
              <div className="w-8 h-8 rounded-lg flex items-center justify-center" style={{ background: "linear-gradient(135deg,#1a6386,#207ba7)" }}>
                <PaperAirplaneIcon className="w-4 h-4 text-white" />
              </div>
              <div>
                <h2 className="text-base font-bold text-gray-900 dark:text-white">Submit a Support Request</h2>
                <p className="text-xs text-gray-500 dark:text-gray-400">Fill out the form below and we'll get back to you as soon as possible.</p>
              </div>
            </div>

            {submitted ? (
              <SuccessView onReset={() => { setSubmitted(false); setForm(p => ({ ...p, subject: "", description: "", priority: "MEDIUM" })); }} />
            ) : (
              <form onSubmit={handleSubmit} className="space-y-5">

                {/* Name + Email */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
                  <Field label="Your Name" required>
                    <input
                      className={inputCls}
                      placeholder="Full name"
                      value={form.name}
                      onChange={e => set("name", e.target.value)}
                      required
                    />
                  </Field>
                  <Field label="Your Email" required>
                    <input
                      type="email"
                      className={inputCls}
                      placeholder="you@company.com"
                      value={form.email}
                      onChange={e => set("email", e.target.value)}
                      required
                    />
                  </Field>
                </div>

                {/* Subject */}
                <Field label="Subject" required>
                  <input
                    className={inputCls}
                    placeholder="Brief summary of your issue or request"
                    value={form.subject}
                    onChange={e => set("subject", e.target.value)}
                    required
                  />
                </Field>

                {/* Priority */}
                <Field label="Priority" required>
                  <div className="flex gap-3">
                    {PRIORITIES.map(p => {
                      const active = form.priority === p.value;
                      return (
                        <button
                          key={p.value}
                          type="button"
                          onClick={() => set("priority", p.value)}
                          className={`flex-1 flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl text-sm font-semibold transition-all ${
                            active
                              ? p.activeCls
                              : "bg-white dark:bg-gray-800 border-2 border-gray-200 dark:border-gray-700 text-gray-500 dark:text-gray-400 hover:border-gray-300 dark:hover:border-gray-600"
                          }`}
                        >
                          <span className="w-2.5 h-2.5 rounded-full flex-shrink-0" style={{ background: p.dotColor }} />
                          {p.label}
                        </button>
                      );
                    })}
                  </div>
                </Field>

                {/* Description */}
                <Field label="Description" required hint="Be as detailed as possible">
                  <textarea
                    className={inputCls + " resize-none"}
                    placeholder="Describe your issue or request in detail. Include any error messages, steps to reproduce, or relevant context…"
                    value={form.description}
                    onChange={e => set("description", e.target.value)}
                    rows={7}
                    required
                  />
                </Field>

                {/* Submit */}
                <div className="flex justify-end pt-1">
                  <button
                    type="submit"
                    disabled={submitting}
                    className="inline-flex items-center gap-2 px-8 py-3 rounded-xl text-sm font-semibold disabled:opacity-60 disabled:cursor-not-allowed transition-all active:scale-[0.97]"
                    style={{ background: "linear-gradient(135deg,#1a6386,#207ba7)", color: "#ffffff", boxShadow: "0 4px 14px rgba(26,99,134,0.4)" }}
                  >
                    {submitting
                      ? <><Spinner className="w-4 h-4" style={{ color: "#fff" }} />Sending…</>
                      : <><PaperAirplaneIcon className="w-4 h-4" />Send Request</>
                    }
                  </button>
                </div>
              </form>
            )}
          </div>
        </div>

        {/* ── Sidebar: Contact Info ──────────────────────────────────────── */}
        <div className="space-y-4">

          {/* Contact card */}
          <div className="bg-white dark:bg-gray-900 rounded-2xl border border-gray-200 dark:border-gray-800 shadow-sm p-5">
            <div className="flex items-center gap-2 mb-4">
              <ShieldCheckIcon className="w-4 h-4 text-gray-500 dark:text-gray-400" />
              <h2 className="text-sm font-bold text-gray-700 dark:text-gray-300 uppercase tracking-wider text-xs">Contact Information</h2>
            </div>
            <p className="text-xs text-gray-500 dark:text-gray-400 mb-4">Get in touch with us directly.</p>

            <div className="space-y-3">
              <ContactCard
                icon={PhoneIcon}
                label="Phone"
                value="1-310-450-6822"
                href="tel:+13104506822"
              />
              <ContactCard
                icon={EnvelopeIcon}
                label="Email"
                value="devops@veganext.com"
                href="mailto:devops@veganext.com"
              />
              <ContactCard
                icon={MapPinIcon}
                label="Address"
                value="400 Continental Blvd, El Segundo, CA 90245"
              />
            </div>
          </div>

          {/* Hours */}
          <div className="bg-white dark:bg-gray-900 rounded-2xl border border-gray-200 dark:border-gray-800 shadow-sm p-5">
            <h2 className="text-xs font-bold text-gray-500 dark:text-gray-400 uppercase tracking-wider mb-4">Support Hours</h2>
            <div className="space-y-2.5">
              {[
                { day: "Monday – Friday", hours: "8:00 AM – 6:00 PM PT" },
                { day: "Saturday",        hours: "10:00 AM – 2:00 PM PT" },
                { day: "Sunday",          hours: "Closed" },
              ].map(({ day, hours }) => (
                <div key={day} className="flex items-center justify-between text-sm">
                  <span className="text-gray-600 dark:text-gray-400">{day}</span>
                  <span className={`font-medium ${hours === "Closed" ? "text-red-500" : "text-gray-800 dark:text-gray-200"}`}>{hours}</span>
                </div>
              ))}
            </div>
            <div className="mt-4 px-3 py-2.5 rounded-lg bg-emerald-50 dark:bg-emerald-900/20 border border-emerald-200 dark:border-emerald-800/50">
              <p className="text-xs text-emerald-700 dark:text-emerald-400 font-medium">
                🟢 Critical incidents are handled 24/7
              </p>
            </div>
          </div>

        </div>
      </div>
    </div>
  );
}