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
  {
    value: "LOW",
    label: "Low",
    dotColor: "#10b981",
    activeCls:
      "bg-emerald-50 dark:bg-emerald-500/10 border-2 border-emerald-500 dark:border-emerald-500/60 text-emerald-700 dark:text-emerald-400",
  },
  {
    value: "MEDIUM",
    label: "Medium",
    dotColor: "#f59e0b",
    activeCls:
      "bg-amber-50 dark:bg-amber-500/10 border-2 border-amber-400 dark:border-amber-500/60 text-amber-700 dark:text-amber-400",
  },
  {
    value: "HIGH",
    label: "High",
    dotColor: "#ef4444",
    activeCls:
      "bg-red-50 dark:bg-red-500/10 border-2 border-red-500 dark:border-red-500/60 text-red-700 dark:text-red-400",
  },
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
        {hint && (
          <span className="ml-auto text-xs font-normal text-gray-400 dark:text-gray-500">
            {hint}
          </span>
        )}
      </label>
      {children}
    </div>
  );
}

// ─── Contact info card ────────────────────────────────────────────────────────

function ContactCard({ icon: Icon, label, value, href }) {
  const content = (
    <div className="hover:border-sky-300 dark:hover:border-sky-700 group flex items-start gap-3 rounded-xl border border-gray-100 bg-gray-50 p-4 transition-colors dark:border-gray-700/50 dark:bg-gray-800">
      <div
        className="flex h-9 w-9 flex-shrink-0 items-center justify-center rounded-lg"
        style={{ background: "linear-gradient(135deg,#1a6386,#207ba7)" }}
      >
        <Icon className="w-4.5 h-4.5 h-[18px] w-[18px] text-white" />
      </div>
      <div className="min-w-0">
        <p className="mb-0.5 text-xs text-gray-500 dark:text-gray-400">
          {label}
        </p>
        <p className="group-hover:text-sky-600 dark:group-hover:text-sky-400 break-all text-sm font-semibold text-gray-800 transition-colors dark:text-gray-100">
          {value}
        </p>
      </div>
    </div>
  );
  if (href)
    return (
      <a href={href} className="block">
        {content}
      </a>
    );
  return content;
}

// ─── Success state ────────────────────────────────────────────────────────────

function SuccessView({ onReset }) {
  return (
    <div className="flex flex-col items-center justify-center py-16 text-center">
      <div className="relative mb-6">
        <div className="bg-emerald-500/20 absolute inset-0 animate-pulse rounded-full blur-2xl" />
        <div
          className="relative flex h-20 w-20 items-center justify-center rounded-2xl"
          style={{ background: "linear-gradient(135deg,#059669,#047857)" }}
        >
          <CheckCircleIcon className="h-10 w-10 text-white" />
        </div>
      </div>
      <h3 className="mb-2 text-xl font-bold text-gray-900 dark:text-white">
        Request Sent!
      </h3>
      <p className="mb-2 max-w-xs text-sm leading-relaxed text-gray-500 dark:text-gray-400">
        Your support request has been sent to our team. We'll also send a
        confirmation to your email.
      </p>
      <p className="mb-8 text-xs text-gray-400 dark:text-gray-500">
        Expected response time:{" "}
        <span className="font-semibold text-gray-600 dark:text-gray-300">
          within 24 hours
        </span>
      </p>
      <button
        onClick={onReset}
        className="rounded-xl border border-gray-200 bg-white px-6 py-2.5 text-sm font-medium text-gray-700 transition-colors hover:bg-gray-50 dark:border-gray-700 dark:bg-gray-800 dark:text-gray-200 dark:hover:bg-gray-700"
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
    name: user?.name || user?.username || "",
    email: user?.email || "",
    subject: "",
    priority: "MEDIUM",
    description: "",
  });
  const [submitting, setSubmitting] = useState(false);
  const [submitted, setSubmitted] = useState(false);

  const set = (field, value) => setForm((p) => ({ ...p, [field]: value }));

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
      await api.post("/users/support", form);
      setSubmitted(true);
    } catch (err) {
      console.error(err);
      toast.error(
        err?.response?.data?.message ||
          "Failed to send request. Please try again.",
      );
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="mx-auto max-w-5xl space-y-6 px-0 py-4">
      {/* ── Page Header ──────────────────────────────────────────────────── */}
      <div className="overflow-hidden rounded-2xl border border-gray-200 bg-white shadow-sm dark:border-gray-800 dark:bg-gray-900">
        {/* gradient bar */}
        <div
          className="h-1"
          style={{
            background: "linear-gradient(90deg,#1a6386,#207ba7,#0ea5e9)",
          }}
        />
        <div className="p-6 sm:p-8">
          <div className="flex flex-col items-start gap-5 sm:flex-row">
            <div
              className="flex h-14 w-14 flex-shrink-0 items-center justify-center rounded-2xl shadow-lg"
              style={{ background: "linear-gradient(135deg,#1a6386,#207ba7)" }}
            >
              <QuestionMarkCircleIcon className="h-7 w-7 text-white" />
            </div>
            <div className="flex-1">
              <h1 className="mb-1 text-2xl font-bold text-gray-900 dark:text-white">
                Get Support
              </h1>
              <p className="text-sm leading-relaxed text-gray-500 dark:text-gray-400">
                We're here to help. Submit a request or contact us directly.
              </p>
            </div>
          </div>

          {/* Important notice */}
          <div className="mt-5 flex items-start gap-3 rounded-xl border border-amber-200 bg-amber-50 px-4 py-3.5 dark:border-amber-800/60 dark:bg-amber-900/20">
            <ExclamationTriangleIcon className="mt-0.5 h-5 w-5 flex-shrink-0 text-amber-600 dark:text-amber-400" />
            <div className="text-sm">
              <span className="font-semibold text-amber-800 dark:text-amber-300">
                Important —{" "}
              </span>
              <span className="text-amber-700 dark:text-amber-400">
                Any support request should be sent to{" "}
                <a
                  href="mailto:devops@veganext.com"
                  className="font-semibold underline underline-offset-2 hover:text-amber-900 dark:hover:text-amber-200"
                >
                  devops@veganext.com
                </a>{" "}
                for faster processing.
              </span>
            </div>
          </div>
        </div>
      </div>

      {/* ── Two-column layout ─────────────────────────────────────────────── */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        {/* ── Form ──────────────────────────────────────────────────────── */}
        <div className="lg:col-span-2">
          <div className="rounded-2xl border border-gray-200 bg-white p-6 shadow-sm dark:border-gray-800 dark:bg-gray-900">
            {/* Section title */}
            <div className="mb-6 flex items-center gap-2.5">
              <div
                className="flex h-8 w-8 items-center justify-center rounded-lg"
                style={{
                  background: "linear-gradient(135deg,#1a6386,#207ba7)",
                }}
              >
                <PaperAirplaneIcon className="h-4 w-4 text-white" />
              </div>
              <div>
                <h2 className="text-base font-bold text-gray-900 dark:text-white">
                  Submit a Support Request
                </h2>
                <p className="text-xs text-gray-500 dark:text-gray-400">
                  Fill out the form below and we'll get back to you as soon as
                  possible.
                </p>
              </div>
            </div>

            {submitted ? (
              <SuccessView
                onReset={() => {
                  setSubmitted(false);
                  setForm((p) => ({
                    ...p,
                    subject: "",
                    description: "",
                    priority: "MEDIUM",
                  }));
                }}
              />
            ) : (
              <form onSubmit={handleSubmit} className="space-y-5">
                {/* Name + Email */}
                <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
                  <Field label="Your Name" required>
                    <input
                      className={inputCls}
                      placeholder="Full name"
                      value={form.name}
                      onChange={(e) => set("name", e.target.value)}
                      required
                    />
                  </Field>
                  <Field label="Your Email" required>
                    <input
                      type="email"
                      className={inputCls}
                      placeholder="you@company.com"
                      value={form.email}
                      onChange={(e) => set("email", e.target.value)}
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
                    onChange={(e) => set("subject", e.target.value)}
                    required
                  />
                </Field>

                {/* Priority */}
                <Field label="Priority" required>
                  <div className="flex gap-3">
                    {PRIORITIES.map((p) => {
                      const active = form.priority === p.value;
                      return (
                        <button
                          key={p.value}
                          type="button"
                          onClick={() => set("priority", p.value)}
                          className={`flex flex-1 items-center justify-center gap-2 rounded-xl px-4 py-2.5 text-sm font-semibold transition-all ${
                            active
                              ? p.activeCls
                              : "border-2 border-gray-200 bg-white text-gray-500 hover:border-gray-300 dark:border-gray-700 dark:bg-gray-800 dark:text-gray-400 dark:hover:border-gray-600"
                          }`}
                        >
                          <span
                            className="h-2.5 w-2.5 flex-shrink-0 rounded-full"
                            style={{ background: p.dotColor }}
                          />
                          {p.label}
                        </button>
                      );
                    })}
                  </div>
                </Field>

                {/* Description */}
                <Field
                  label="Description"
                  required
                  hint="Be as detailed as possible"
                >
                  <textarea
                    className={inputCls + " resize-none"}
                    placeholder="Describe your issue or request in detail. Include any error messages, steps to reproduce, or relevant context…"
                    value={form.description}
                    onChange={(e) => set("description", e.target.value)}
                    rows={7}
                    required
                  />
                </Field>

                {/* Submit */}
                <div className="flex justify-end pt-1">
                  <button
                    type="submit"
                    disabled={submitting}
                    className="inline-flex items-center gap-2 rounded-xl px-8 py-3 text-sm font-semibold transition-all active:scale-[0.97] disabled:cursor-not-allowed disabled:opacity-60"
                    style={{
                      background: "linear-gradient(135deg,#1a6386,#207ba7)",
                      color: "#ffffff",
                      boxShadow: "0 4px 14px rgba(26,99,134,0.4)",
                    }}
                  >
                    {submitting ? (
                      <>
                        <Spinner
                          className="h-4 w-4"
                          style={{ color: "#fff" }}
                        />
                        Sending…
                      </>
                    ) : (
                      <>
                        <PaperAirplaneIcon className="h-4 w-4" />
                        Send Request
                      </>
                    )}
                  </button>
                </div>
              </form>
            )}
          </div>
        </div>

        {/* ── Sidebar: Contact Info ──────────────────────────────────────── */}
        <div className="space-y-4">
          {/* Contact card */}
          <div className="rounded-2xl border border-gray-200 bg-white p-5 shadow-sm dark:border-gray-800 dark:bg-gray-900">
            <div className="mb-4 flex items-center gap-2">
              <ShieldCheckIcon className="h-4 w-4 text-gray-500 dark:text-gray-400" />
              <h2 className="text-sm text-xs font-bold uppercase tracking-wider text-gray-700 dark:text-gray-300">
                Contact Information
              </h2>
            </div>
            <p className="mb-4 text-xs text-gray-500 dark:text-gray-400">
              Get in touch with us directly.
            </p>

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
          <div className="rounded-2xl border border-gray-200 bg-white p-5 shadow-sm dark:border-gray-800 dark:bg-gray-900">
            <h2 className="mb-4 text-xs font-bold uppercase tracking-wider text-gray-500 dark:text-gray-400">
              Support Hours
            </h2>
            <div className="space-y-2.5">
              {[
                { day: "Monday – Friday", hours: "8:00 AM – 6:00 PM PT" },
                { day: "Saturday", hours: "10:00 AM – 2:00 PM PT" },
                { day: "Sunday", hours: "Closed" },
              ].map(({ day, hours }) => (
                <div
                  key={day}
                  className="flex items-center justify-between text-sm"
                >
                  <span className="text-gray-600 dark:text-gray-400">
                    {day}
                  </span>
                  <span
                    className={`font-medium ${hours === "Closed" ? "text-red-500" : "text-gray-800 dark:text-gray-200"}`}
                  >
                    {hours}
                  </span>
                </div>
              ))}
            </div>
            <div className="bg-emerald-50 dark:bg-emerald-900/20 border-emerald-200 dark:border-emerald-800/50 mt-4 rounded-lg border px-3 py-2.5">
              <p className="text-emerald-700 dark:text-emerald-400 text-xs font-medium">
                🟢 Critical incidents are handled 24/7
              </p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
