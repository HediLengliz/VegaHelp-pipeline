import React, { useState, useEffect } from "react";
import {
  CloudIcon,
  ServerIcon,
  CheckCircleIcon,
  XCircleIcon,
  UserPlusIcon,
  ChevronRightIcon,
  ChevronLeftIcon,
} from "@heroicons/react/24/solid";
import { adUserService } from "@/services/adUserService";
import { identityService } from "@/services/identityService";

// ─── Lightweight Modal (no Framer Motion / no portal) ─────────────────────────
function Modal({ open, onClose, children }) {
  if (!open) return null;
  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4"
      style={{ background: "rgba(0,0,0,0.45)" }}
      onClick={onClose}
    >
      <div
        className="flex max-h-[92vh] w-full max-w-lg flex-col overflow-hidden rounded-2xl bg-white shadow-2xl dark:bg-gray-900"
        onClick={(e) => e.stopPropagation()}
      >
        {children}
      </div>
    </div>
  );
}

// ─── Azure AD password complexity helper ──────────────────────────────────────
// Azure AD requires: 8+ chars AND at least 3 of: uppercase, lowercase, digit, special
function checkPasswordComplexity(password) {
  if (!password || password.length < 8) return false;
  const checks = [
    /[A-Z]/.test(password),
    /[a-z]/.test(password),
    /[0-9]/.test(password),
    /[^A-Za-z0-9]/.test(password),
  ];
  return checks.filter(Boolean).length >= 3;
}

function PasswordRequirements({ password }) {
  const reqs = [
    { label: "At least 8 characters", met: password.length >= 8 },
    { label: "Uppercase (A–Z)", met: /[A-Z]/.test(password) },
    { label: "Lowercase (a–z)", met: /[a-z]/.test(password) },
    { label: "Number (0–9)", met: /[0-9]/.test(password) },
    { label: "Special char (!@#$…)", met: /[^A-Za-z0-9]/.test(password) },
  ];
  const metCount = reqs.filter((r) => r.met).length;
  return (
    <div className="mt-2 rounded-lg border border-gray-200 bg-gray-50 p-2.5 dark:border-gray-700 dark:bg-gray-800">
      <p className="mb-1.5 text-[10px] font-semibold text-gray-500 dark:text-gray-400">
        Azure AD requires 8+ chars + 3 of 4 complexity rules ({metCount}/5 met)
      </p>
      <div className="grid grid-cols-2 gap-1">
        {reqs.map(({ label, met }) => (
          <div
            key={label}
            className={`flex items-center gap-1 text-[10px] ${met ? "text-green-600 dark:text-green-400" : "text-gray-400"}`}
          >
            <span>{met ? "✓" : "○"}</span>
            <span>{label}</span>
          </div>
        ))}
      </div>
    </div>
  );
}

// ─── Step Indicator ──────────────────────────────────────────────────────────
function StepIndicator({ currentStep, steps }) {
  return (
    <div className="mb-6 flex items-center justify-between px-2">
      {steps.map((label, idx) => {
        const stepNum = idx + 1;
        const active = stepNum === currentStep;
        const done = stepNum < currentStep;
        return (
          <React.Fragment key={label}>
            <div className="flex flex-col items-center gap-1">
              <div
                className={`flex h-8 w-8 items-center justify-center rounded-full text-sm font-bold transition-colors
                  ${done ? "bg-green-500 text-white" : active ? "bg-cyan-500 text-white" : "bg-gray-200 text-gray-500 dark:bg-gray-700 dark:text-gray-400"}`}
              >
                {done ? <CheckCircleIcon className="h-5 w-5" /> : stepNum}
              </div>
              <span
                className={`text-[10px] font-medium ${active ? "text-cyan-600 dark:text-cyan-400" : "text-gray-400"}`}
              >
                {label}
              </span>
            </div>
            {idx < steps.length - 1 && (
              <div
                className={`mx-2 h-0.5 flex-1 ${done ? "bg-green-400" : "bg-gray-200 dark:bg-gray-700"}`}
              />
            )}
          </React.Fragment>
        );
      })}
    </div>
  );
}

// ─── Step 1: Environment ─────────────────────────────────────────────────────
function EnvironmentStep({ value, onChange }) {
  const options = [
    {
      key: "AZURE_AD",
      label: "Azure AD",
      desc: "Cloud-only via Microsoft Graph API",
      icon: CloudIcon,
      color: "cyan",
    },
    {
      key: "ON_PREMISES",
      label: "On-Premises",
      desc: "Traditional AD on Windows Server DC",
      icon: ServerIcon,
      color: "blue",
    },
    {
      key: "HYBRID",
      label: "Hybrid",
      desc: "Both Azure AD and on-premises synced",
      icon: ({ className }) => (
        <span className={className} style={{ display: "flex", gap: 2 }}>
          <CloudIcon className="h-4 w-4" />
          <ServerIcon className="h-4 w-4" />
        </span>
      ),
      color: "purple",
    },
  ];

  return (
    <div className="space-y-3">
      <p className="text-sm font-semibold text-gray-900 dark:text-white">
        Select Environment
      </p>
      <p className="text-xs text-gray-500 dark:text-gray-400">
        Where should this user account be created?
      </p>
      <div className="mt-4 grid gap-3">
        {options.map(({ key, label, desc, icon: Icon, color }) => {
          const selected = value === key;
          return (
            <button
              key={key}
              type="button"
              onClick={() => onChange(key)}
              className={`flex w-full items-center gap-4 rounded-xl border-2 p-4 text-left transition-all duration-150
                ${
                  selected
                    ? `border-${color}-400 bg-${color}-50 dark:bg-${color}-900/10`
                    : "border-gray-200 hover:border-gray-300 dark:border-gray-700 dark:hover:border-gray-600"
                }`}
            >
              <div
                className={`flex h-10 w-10 items-center justify-center rounded-lg ${selected ? `bg-${color}-100 dark:bg-${color}-900/20` : "bg-gray-100 dark:bg-gray-800"}`}
              >
                <Icon
                  className={`h-5 w-5 ${selected ? `text-${color}-500` : "text-gray-400"}`}
                />
              </div>
              <div>
                <p
                  className={`text-sm font-semibold ${selected ? `text-${color}-700 dark:text-${color}-300` : "text-gray-900 dark:text-white"}`}
                >
                  {label}
                </p>
                <p className="text-xs text-gray-500 dark:text-gray-400">
                  {desc}
                </p>
              </div>
              {selected && (
                <CheckCircleIcon
                  className={`ml-auto h-5 w-5 text-${color}-500`}
                />
              )}
            </button>
          );
        })}
      </div>
    </div>
  );
}

// ─── Step 2: User Details ────────────────────────────────────────────────────
function UserDetailsStep({ data, onChange, environmentType, tenantDomain }) {
  const isOnPrem = environmentType === "ON_PREMISES";
  const isHybrid = environmentType === "HYBRID";
  const isAzure = !isOnPrem;

  const usernamePreview =
    isAzure && data.username
      ? `${data.username.trim().toLowerCase().replace(/\s+/g, ".")}@${tenantDomain}`
      : "";

  const inputCls =
    "w-full px-3 py-2 text-sm border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-800 text-gray-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-cyan-500";

  return (
    <div className="space-y-4">
      <p className="text-sm font-semibold text-gray-900 dark:text-white">
        User Details
      </p>

      <div className="grid grid-cols-2 gap-3">
        <div>
          <label className="mb-1 block text-xs font-medium text-gray-700 dark:text-gray-300">
            First Name *
          </label>
          <input
            type="text"
            value={data.firstName || ""}
            onChange={(e) => onChange("firstName", e.target.value)}
            placeholder="Alice"
            className={inputCls}
          />
        </div>
        <div>
          <label className="mb-1 block text-xs font-medium text-gray-700 dark:text-gray-300">
            Last Name *
          </label>
          <input
            type="text"
            value={data.lastName || ""}
            onChange={(e) => onChange("lastName", e.target.value)}
            placeholder="Johnson"
            className={inputCls}
          />
        </div>
      </div>

      <div>
        <label className="mb-1 block text-xs font-medium text-gray-700 dark:text-gray-300">
          Display Name *
        </label>
        <input
          type="text"
          value={data.displayName || ""}
          onChange={(e) => onChange("displayName", e.target.value)}
          placeholder="Alice Johnson"
          className={inputCls}
        />
      </div>

      {/* Azure AD / Hybrid — split UPN into username + auto-appended @tenantDomain */}
      {isAzure && (
        <div>
          <label className="mb-1 block text-xs font-medium text-gray-700 dark:text-gray-300">
            Username *{" "}
            <span className="font-normal text-gray-400">
              (builds Azure AD UPN)
            </span>
          </label>
          <input
            type="text"
            value={data.username || ""}
            onChange={(e) => onChange("username", e.target.value)}
            placeholder="alice.johnson"
            className={inputCls}
          />
          {usernamePreview && (
            <p className="font-mono mt-1 text-xs text-cyan-600 dark:text-cyan-400">
              UPN: {usernamePreview}
            </p>
          )}
        </div>
      )}

      {/* On-prem / Hybrid fields */}
      {(isOnPrem || isHybrid) && (
        <>
          <div>
            <label className="mb-1 block text-xs font-medium text-gray-700 dark:text-gray-300">
              SAM Account Name{isOnPrem ? " *" : ""}
            </label>
            <input
              type="text"
              value={data.samAccountName || ""}
              onChange={(e) => onChange("samAccountName", e.target.value)}
              className={inputCls}
            />
          </div>
          <div>
            <label className="mb-1 block text-xs font-medium text-gray-700 dark:text-gray-300">
              OU Path
            </label>
            <input
              type="text"
              value={data.ouPath || ""}
              onChange={(e) => onChange("ouPath", e.target.value)}
              placeholder="OU=Staff,DC=company,DC=local"
              className={inputCls}
            />
          </div>
        </>
      )}

      <div className="grid grid-cols-2 gap-3">
        <div>
          <label className="mb-1 block text-xs font-medium text-gray-700 dark:text-gray-300">
            Department
          </label>
          <input
            type="text"
            value={data.department || ""}
            onChange={(e) => onChange("department", e.target.value)}
            placeholder="Engineering"
            className={inputCls}
          />
        </div>
        <div>
          <label className="mb-1 block text-xs font-medium text-gray-700 dark:text-gray-300">
            Job Title
          </label>
          <input
            type="text"
            value={data.jobTitle || ""}
            onChange={(e) => onChange("jobTitle", e.target.value)}
            placeholder="IT Specialist"
            className={inputCls}
          />
        </div>
      </div>

      <div>
        <label className="mb-1 block text-xs font-medium text-gray-700 dark:text-gray-300">
          Temporary Password *
        </label>
        <input
          type="password"
          value={data.password || ""}
          onChange={(e) => onChange("password", e.target.value)}
          placeholder="Must meet Azure AD complexity rules"
          className={inputCls}
        />
        {data.password && <PasswordRequirements password={data.password} />}
      </div>

      <label className="flex cursor-pointer select-none items-center gap-2">
        <input
          type="checkbox"
          checked={data.forceChangePasswordNextSignIn !== false}
          onChange={(e) =>
            onChange("forceChangePasswordNextSignIn", e.target.checked)
          }
          className="h-4 w-4 rounded border-gray-300 accent-cyan-600"
        />
        <span className="text-xs text-gray-700 dark:text-gray-300">
          Require password change on first login
        </span>
      </label>
    </div>
  );
}

// ─── Step 3: App Role ────────────────────────────────────────────────────────
function AppRoleStep({ value, onChange }) {
  const roles = [
    {
      key: "IT_SUPPORT",
      label: "IT Support",
      desc: "Can view and manage assets, unlock accounts, reset passwords, and handle tickets across companies.",
      color: "cyan",
    },
    {
      key: "ADMIN",
      label: "Administrator",
      desc: "Full access to all management features including user creation, role management, and system config.",
      color: "red",
    },
    {
      key: "SUPER_ADMIN",
      label: "Super Admin",
      desc: "Unrestricted system access including role management, service configuration, and audit oversight.",
      color: "purple",
    },
  ];

  return (
    <div className="space-y-3">
      <p className="text-sm font-semibold text-gray-900 dark:text-white">
        Assign App Role
      </p>
      <p className="text-xs text-gray-500 dark:text-gray-400">
        This controls what the user can do inside the VegaOps application.
      </p>
      <div className="mt-4 grid gap-3">
        {roles.map(({ key, label, desc, color }) => {
          const selected = value === key;
          return (
            <button
              key={key}
              type="button"
              onClick={() => onChange(key)}
              className={`flex w-full items-start gap-4 rounded-xl border-2 p-4 text-left transition-all
                ${
                  selected
                    ? `border-${color}-400 bg-${color}-50 dark:bg-${color}-900/10`
                    : "border-gray-200 hover:border-gray-300 dark:border-gray-700"
                }`}
            >
              <div className="flex-1">
                <p
                  className={`text-sm font-semibold ${selected ? `text-${color}-700 dark:text-${color}-300` : "text-gray-900 dark:text-white"}`}
                >
                  {label}
                </p>
                <p className="mt-1 text-xs text-gray-500 dark:text-gray-400">
                  {desc}
                </p>
              </div>
              {selected && (
                <CheckCircleIcon
                  className={`mt-0.5 h-5 w-5 text-${color}-500`}
                />
              )}
            </button>
          );
        })}
      </div>
    </div>
  );
}

// ─── Step 4: Review & Create ─────────────────────────────────────────────────
function ReviewStep({ form, tenantDomain }) {
  const mailNickname = (form.username || "")
    .trim()
    .toLowerCase()
    .replace(/\s+/g, ".");
  const upn =
    form.environmentType !== "ON_PREMISES" && mailNickname
      ? `${mailNickname}@${tenantDomain}`
      : "—";

  const rows = [
    ["Environment", form.environmentType],
    ["Display Name", form.displayName],
    ["UPN / Email", upn],
    ["First Name", form.firstName],
    ["Last Name", form.lastName],
    ["Department", form.department],
    ["Job Title", form.jobTitle],
    ["App Role", form.appRole],
    [
      "Force Password Change",
      form.forceChangePasswordNextSignIn ? "Yes" : "No",
    ],
    ...(form.samAccountName ? [["SAM Account", form.samAccountName]] : []),
    ...(form.ouPath ? [["OU Path", form.ouPath]] : []),
  ].filter(([, v]) => v);

  return (
    <div className="space-y-4">
      <p className="text-sm font-semibold text-gray-900 dark:text-white">
        Review & Create
      </p>
      <div className="space-y-2 rounded-xl bg-gray-50 p-4 dark:bg-gray-800">
        {rows.map(([label, val]) => (
          <div
            key={label}
            className="flex items-center justify-between border-b border-gray-100 py-1 text-sm last:border-0 dark:border-gray-700"
          >
            <span className="text-gray-500 dark:text-gray-400">{label}</span>
            <span className="max-w-[60%] truncate text-right font-medium text-gray-900 dark:text-white">
              {val}
            </span>
          </div>
        ))}
      </div>
      <div className="rounded-xl border border-amber-200 bg-amber-50 p-3 dark:border-amber-800 dark:bg-amber-900/10">
        <p className="text-xs text-amber-800 dark:text-amber-400">
          The temporary password will not be shown after creation. Copy it
          before sharing with the user.
        </p>
      </div>
    </div>
  );
}

// ─── Main Wizard ─────────────────────────────────────────────────────────────
const STEPS = ["Environment", "Details", "Role", "Review"];

const DEFAULT_FORM = {
  environmentType: "AZURE_AD",
  displayName: "",
  username: "", // UPN is built as username@tenantDomain before submit
  firstName: "",
  lastName: "",
  password: "",
  forceChangePasswordNextSignIn: true,
  department: "",
  jobTitle: "",
  appRole: "IT_SUPPORT",
  accountEnabled: true,
  samAccountName: "",
  ouPath: "",
};

export function AddUserWizard({
  open,
  onClose,
  onSuccess,
  companyId = null,
  companyName = null,
}) {
  const [step, setStep] = useState(1);
  const [form, setForm] = useState({ ...DEFAULT_FORM, appRole: "IT_SUPPORT" });
  const [submitting, setSubmitting] = useState(false);
  const [result, setResult] = useState(null); // { success, message }
  const [tenantDomain, setTenantDomain] = useState("veganext.com");

  // Fetch verified Azure AD tenant domain when wizard opens
  useEffect(() => {
    if (open) {
      identityService
        .getTenantDomain()
        .then((d) => {
          if (d) setTenantDomain(d);
        })
        .catch(() => {}); // keep default
    }
  }, [open]);

  const updateField = (name, value) =>
    setForm((prev) => ({ ...prev, [name]: value }));

  const canAdvance = () => {
    if (step === 1) return !!form.environmentType;
    if (step === 2) {
      const needsUpn = form.environmentType !== "ON_PREMISES";
      const hasUpn = !needsUpn || form.username.trim();
      return !!(
        form.displayName.trim() &&
        form.firstName.trim() &&
        checkPasswordComplexity(form.password) &&
        hasUpn
      );
    }
    if (step === 3) return !!form.appRole;
    return true;
  };

  const handleNext = () => {
    if (step < 4) setStep((s) => s + 1);
  };
  const handleBack = () => {
    if (step > 1) setStep((s) => s - 1);
  };

  const handleCreate = async () => {
    setSubmitting(true);
    setResult(null);
    try {
      const mailNickname = (form.username || "")
        .trim()
        .toLowerCase()
        .replace(/\s+/g, ".");
      const upn =
        form.environmentType !== "ON_PREMISES"
          ? `${mailNickname}@${tenantDomain}`
          : undefined;

      const payload = {
        ...form,
        userPrincipalName: upn,
        mailNickname,
        ...(companyId ? { companyId } : {}),
      };
      // Remove blank optional fields
      Object.keys(payload).forEach((k) => {
        if (payload[k] === "") delete payload[k];
      });

      const response = await adUserService.createFullUser(payload);
      const data = response?.data;
      const success = data?.success !== false;
      setResult({
        success,
        message:
          data?.message ||
          (success ? "User created successfully." : "Creation failed."),
      });
      if (success && onSuccess) onSuccess();
    } catch (err) {
      const msg =
        err.response?.data?.message || err.message || "An error occurred.";
      setResult({ success: false, message: msg });
    } finally {
      setSubmitting(false);
    }
  };

  const handleClose = () => {
    if (submitting) return;
    setStep(1);
    setForm({ ...DEFAULT_FORM, appRole: companyId ? "USER" : "IT_SUPPORT" });
    setResult(null);
    onClose();
  };

  return (
    <Modal open={open} onClose={handleClose}>
      {/* Header */}
      <div className="flex shrink-0 items-center gap-3 border-b border-gray-100 px-6 pb-4 pt-5 dark:border-gray-800">
        <UserPlusIcon className="h-6 w-6 text-cyan-500" />
        <div>
          <span className="text-base font-bold text-gray-900 dark:text-white">
            Add Staff User
          </span>
          {companyName && (
            <p className="mt-0.5 text-xs text-cyan-600 dark:text-cyan-400">
              Adding to: {companyName}
            </p>
          )}
        </div>
      </div>

      {/* Body */}
      <div className="flex-1 overflow-y-auto px-6 pb-2 pt-4">
        {result ? (
          <div className="flex flex-col items-center gap-4 py-4">
            {result.success ? (
              <CheckCircleIcon className="h-16 w-16 text-green-500" />
            ) : (
              <XCircleIcon className="h-16 w-16 text-red-500" />
            )}
            <p
              className={`text-base font-semibold ${result.success ? "text-green-600" : "text-red-600"}`}
            >
              {result.success ? "User Created!" : "Creation Failed"}
            </p>
            <p className="max-w-sm text-center text-sm text-gray-600 dark:text-gray-300">
              {result.message}
            </p>
          </div>
        ) : (
          <>
            <StepIndicator currentStep={step} steps={STEPS} />

            {step === 1 && (
              <EnvironmentStep
                value={form.environmentType}
                onChange={(v) => updateField("environmentType", v)}
              />
            )}
            {step === 2 && (
              <UserDetailsStep
                data={form}
                onChange={updateField}
                environmentType={form.environmentType}
                tenantDomain={tenantDomain}
              />
            )}
            {step === 3 && (
              <AppRoleStep
                value={form.appRole}
                onChange={(v) => updateField("appRole", v)}
              />
            )}
            {step === 4 && (
              <ReviewStep form={form} tenantDomain={tenantDomain} />
            )}
          </>
        )}
      </div>

      {/* Footer */}
      <div className="flex shrink-0 justify-between gap-3 border-t border-gray-100 px-6 py-4 dark:border-gray-800">
        {result ? (
          <button
            onClick={handleClose}
            className={`flex items-center gap-2 rounded-lg px-4 py-2 text-sm font-medium text-white transition-colors ${result.success ? "bg-green-600 hover:bg-green-700" : "bg-red-600 hover:bg-red-700"}`}
          >
            <CheckCircleIcon className="h-4 w-4" />
            {result.success ? "Done" : "Close"}
          </button>
        ) : (
          <>
            <button
              onClick={step === 1 ? handleClose : handleBack}
              disabled={submitting}
              className="flex items-center gap-1 rounded-lg px-4 py-2 text-sm font-medium text-gray-600 transition-colors hover:bg-gray-100 disabled:opacity-50 dark:text-gray-400 dark:hover:bg-gray-800"
            >
              {step === 1 ? (
                "Cancel"
              ) : (
                <>
                  <ChevronLeftIcon className="h-4 w-4" />
                  Back
                </>
              )}
            </button>

            {step < 4 ? (
              <button
                onClick={handleNext}
                disabled={!canAdvance()}
                className="flex items-center gap-1 rounded-lg bg-cyan-600 px-4 py-2 text-sm font-medium text-white transition-colors hover:bg-cyan-700 disabled:opacity-50"
              >
                Next
                <ChevronRightIcon className="h-4 w-4" />
              </button>
            ) : (
              <button
                onClick={handleCreate}
                disabled={submitting}
                className="flex items-center gap-2 rounded-lg bg-cyan-600 px-4 py-2 text-sm font-medium text-white transition-colors hover:bg-cyan-700 disabled:opacity-60"
              >
                {submitting ? (
                  <>
                    <span className="h-4 w-4 animate-spin rounded-full border-2 border-white/30 border-t-white" />
                    Creating...
                  </>
                ) : (
                  <>
                    <UserPlusIcon className="h-4 w-4" />
                    Create User
                  </>
                )}
              </button>
            )}
          </>
        )}
      </div>
    </Modal>
  );
}

export default AddUserWizard;
