import React, { useState, useEffect } from "react";
import { useNavigate, useParams } from "react-router-dom";
import {
  Typography,
  Button,
  Spinner,
  Input,
  Chip,
} from "@material-tailwind/react";
import {
  ArrowLeftIcon,
  CheckCircleIcon,
  UserCircleIcon,
  ShieldCheckIcon,
  ExclamationTriangleIcon,
} from "@heroicons/react/24/outline";
import { userService } from "@/services/userService";
import { adUserService } from "@/services/adUserService";
import { toast } from "react-hot-toast";

const COLORS = {
  primary: "#0ea5e9",
  secondary: "#3b82f6",
  success: "#10b981",
  warning: "#f59e0b",
  danger: "#ef4444",
};

const MS_ROLE_OPTIONS = [
  {
    value: "IT_SUPPORT",
    label: "IT Support",
    jobTitle: "IT Support",
    description: "Can manage assets, tickets and AD operations",
    color: COLORS.primary,
  },
  {
    value: "ADMIN",
    label: "Admin",
    jobTitle: "Administrator",
    description: "Full access except super-admin functions",
    color: COLORS.warning,
  },
  {
    value: "SUPER_ADMIN",
    label: "SuperOps Admin",
    jobTitle: "Super Administrator",
    description: "Unrestricted access to all VegaOps features",
    color: COLORS.danger,
  },
  {
    value: "USER",
    label: "User",
    jobTitle: "User",
    description: "Basic access — tickets, my device and profile",
    color: COLORS.success,
  },
];

function SectionCard({ icon: Icon, title, color = COLORS.primary, children }) {
  return (
    <div className="overflow-hidden rounded-2xl border border-gray-200 bg-white shadow-sm dark:border-gray-800 dark:bg-gray-900">
      <div
        className="flex items-center gap-3 border-b border-gray-100 px-6 py-4 dark:border-gray-800"
        style={{
          background: `linear-gradient(to right, ${color}10, transparent)`,
        }}
      >
        <div
          className="rounded-lg p-1.5"
          style={{ backgroundColor: `${color}20` }}
        >
          <Icon className="h-4 w-4" style={{ color }} />
        </div>
        <Typography
          variant="small"
          className="text-xs font-bold uppercase tracking-wider text-gray-800 dark:text-white"
        >
          {title}
        </Typography>
      </div>
      <div className="p-6">{children}</div>
    </div>
  );
}

export default function MsUserEdit() {
  const { userId } = useParams();
  const navigate = useNavigate();

  const [user, setUser] = useState(null);
  const [loadingUser, setLoadingUser] = useState(true);
  const [loadError, setLoadError] = useState(null);

  const [form, setForm] = useState({
    firstName: "",
    lastName: "",
    role: "USER",
  });
  const [saving, setSaving] = useState(false);
  const [adSyncStatus, setAdSyncStatus] = useState(null); // null | 'syncing' | 'synced' | 'failed'

  // Load user on mount
  useEffect(() => {
    if (!userId) return;
    setLoadingUser(true);
    userService
      .getUserById(userId)
      .then((res) => {
        const u = res?.data || res;
        if (!u) throw new Error("User not found");
        setUser(u);
        setForm({
          firstName: u.firstName || "",
          lastName: u.lastName || "",
          role: u.role || "USER",
        });
      })
      .catch((err) => {
        setLoadError(
          err.response?.data?.message || err.message || "Failed to load user",
        );
      })
      .finally(() => setLoadingUser(false));
  }, [userId]);

  const handleSave = async () => {
    setSaving(true);
    setAdSyncStatus(null);
    try {
      // 1. Update VegaOps User Service
      await userService.updateUser(userId, {
        firstName: form.firstName,
        lastName: form.lastName,
        role: form.role,
      });

      // 2. Sync to Azure AD — uses providerId (Azure AD Object ID stored at SSO login)
      if (user?.providerId) {
        setAdSyncStatus("syncing");
        const roleOption = MS_ROLE_OPTIONS.find((r) => r.value === form.role);
        const displayName =
          [form.firstName, form.lastName].filter(Boolean).join(" ") ||
          user.username ||
          user.email;
        try {
          await adUserService.updateAdUser(user.providerId, {
            jobTitle: roleOption?.jobTitle || form.role,
            displayName,
          });
          setAdSyncStatus("synced");
        } catch (adErr) {
          console.warn(
            "Azure AD profile sync failed (non-blocking):",
            adErr.message,
          );
          setAdSyncStatus("failed");
        }
      }

      // Update sessionStorage cache so identity page shows changes instantly on remount
      try {
        const raw = sessionStorage.getItem("vegaops_users_cache");
        if (raw) {
          const cached = JSON.parse(raw);
          const updated = cached.map((u) =>
            u.id === userId
              ? {
                  ...u,
                  firstName: form.firstName,
                  lastName: form.lastName,
                  role: form.role,
                }
              : u,
          );
          sessionStorage.setItem(
            "vegaops_users_cache",
            JSON.stringify(updated),
          );
        }
      } catch {
        // cache update is best-effort
      }

      toast.success("User updated successfully");
      navigate("/dashboard/identity");
    } catch (err) {
      toast.error(
        err.response?.data?.message || err.message || "Failed to save user",
      );
    } finally {
      setSaving(false);
    }
  };

  // ── Loading / error states ───────────────────────────────────────────────────

  if (loadingUser) {
    return (
      <div className="flex min-h-[60vh] items-center justify-center">
        <div className="flex flex-col items-center gap-4">
          <Spinner className="h-10 w-10" color="blue" />
          <Typography
            variant="small"
            className="animate-pulse text-gray-500 dark:text-gray-400"
          >
            Loading user…
          </Typography>
        </div>
      </div>
    );
  }

  if (loadError || !user) {
    return (
      <div className="flex min-h-[60vh] items-center justify-center">
        <div className="flex flex-col items-center gap-4 text-center">
          <ExclamationTriangleIcon className="h-12 w-12 text-red-400" />
          <Typography className="font-medium text-gray-700 dark:text-gray-200">
            {loadError || "User not found"}
          </Typography>
          <Button
            variant="text"
            onClick={() => navigate("/dashboard/identity")}
            className="flex items-center gap-2 text-blue-600 dark:text-blue-400"
          >
            <ArrowLeftIcon className="h-4 w-4" />
            Back to Identity
          </Button>
        </div>
      </div>
    );
  }

  const selectedRole =
    MS_ROLE_OPTIONS.find((r) => r.value === form.role) || MS_ROLE_OPTIONS[3];

  return (
    <div className="mx-auto flex max-w-3xl flex-col gap-6 pb-8">
      {/* Header */}
      <div className="flex items-center gap-4">
        <button
          onClick={() => navigate("/dashboard/identity")}
          className="rounded-xl p-2 text-gray-500 transition-colors hover:bg-gray-100 hover:text-gray-800 dark:text-gray-400 dark:hover:bg-gray-800 dark:hover:text-white"
        >
          <ArrowLeftIcon className="h-5 w-5" />
        </button>
        <div className="flex-1">
          <div className="flex items-center gap-2">
            <Typography
              variant="h4"
              className="font-bold text-gray-900 dark:text-white"
            >
              Edit Microsoft User
            </Typography>
            <span className="inline-flex items-center gap-1 rounded-full border border-blue-200 bg-blue-50 px-2 py-0.5 text-xs font-medium text-blue-700 dark:border-blue-700 dark:bg-blue-900 dark:text-blue-300">
              <img
                src="https://upload.wikimedia.org/wikipedia/commons/4/44/Microsoft_logo.svg"
                className="h-3 w-3"
                alt=""
              />
              @veganext.com
            </span>
          </div>
          <Typography
            variant="small"
            className="mt-0.5 text-gray-500 dark:text-gray-400"
          >
            {user.email}
          </Typography>
        </div>
        <Chip
          value={selectedRole.label}
          size="sm"
          className="w-fit text-xs font-semibold"
          style={{
            backgroundColor: `${selectedRole.color}20`,
            color: selectedRole.color,
            border: `1px solid ${selectedRole.color}40`,
          }}
        />
      </div>

      {/* Profile Info */}
      <SectionCard
        icon={UserCircleIcon}
        title="Profile Information"
        color={COLORS.primary}
      >
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div className="space-y-1">
            <label className="text-xs font-semibold uppercase tracking-wider text-gray-500 dark:text-gray-400">
              First Name
            </label>
            <Input
              value={form.firstName}
              onChange={(e) =>
                setForm((p) => ({ ...p, firstName: e.target.value }))
              }
              placeholder="First name"
              className="!border-gray-300 dark:!border-gray-700"
              labelProps={{ className: "hidden" }}
            />
          </div>
          <div className="space-y-1">
            <label className="text-xs font-semibold uppercase tracking-wider text-gray-500 dark:text-gray-400">
              Last Name
            </label>
            <Input
              value={form.lastName}
              onChange={(e) =>
                setForm((p) => ({ ...p, lastName: e.target.value }))
              }
              placeholder="Last name"
              className="!border-gray-300 dark:!border-gray-700"
              labelProps={{ className: "hidden" }}
            />
          </div>
          <div className="space-y-1">
            <label className="text-xs font-semibold uppercase tracking-wider text-gray-500 dark:text-gray-400">
              Email (read-only)
            </label>
            <Input
              value={user.email || ""}
              disabled
              className="!border-gray-200 opacity-70 dark:!border-gray-700"
              labelProps={{ className: "hidden" }}
            />
          </div>
          <div className="space-y-1">
            <label className="text-xs font-semibold uppercase tracking-wider text-gray-500 dark:text-gray-400">
              Username (read-only)
            </label>
            <Input
              value={user.username || ""}
              disabled
              className="!border-gray-200 opacity-70 dark:!border-gray-700"
              labelProps={{ className: "hidden" }}
            />
          </div>
        </div>
      </SectionCard>

      {/* Role Assignment */}
      <SectionCard
        icon={ShieldCheckIcon}
        title="Role Assignment — synced to Azure AD"
        color={COLORS.secondary}
      >
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          {MS_ROLE_OPTIONS.map((opt) => {
            const active = form.role === opt.value;
            return (
              <button
                key={opt.value}
                type="button"
                onClick={() => setForm((p) => ({ ...p, role: opt.value }))}
                className={`flex items-start gap-3 rounded-xl border-2 p-4 text-left transition-all ${
                  active
                    ? "border-[var(--role-color)] bg-[var(--role-bg)] shadow-sm"
                    : "border-gray-200 hover:border-gray-300 dark:border-gray-700 dark:hover:border-gray-600"
                }`}
                style={{
                  "--role-color": opt.color,
                  "--role-bg": `${opt.color}10`,
                }}
              >
                <div
                  className="mt-0.5 flex h-4 w-4 shrink-0 items-center justify-center rounded-full border-2 transition-colors"
                  style={{
                    borderColor: active ? opt.color : "#9ca3af",
                    backgroundColor: active ? opt.color : "transparent",
                  }}
                >
                  {active && (
                    <div className="h-1.5 w-1.5 rounded-full bg-white" />
                  )}
                </div>
                <div>
                  <div className="mb-0.5 flex items-center gap-2">
                    <span
                      className="text-sm font-semibold"
                      style={{ color: active ? opt.color : undefined }}
                    >
                      {opt.label}
                    </span>
                    {active && (
                      <span
                        className="rounded-full px-1.5 py-0.5 text-[10px] font-medium"
                        style={{
                          backgroundColor: `${opt.color}20`,
                          color: opt.color,
                        }}
                      >
                        Selected
                      </span>
                    )}
                  </div>
                  <p className="text-xs text-gray-500 dark:text-gray-400">
                    {opt.description}
                  </p>
                  <p className="mt-1 text-[10px] text-gray-400 dark:text-gray-500">
                    Azure AD jobTitle:{" "}
                    <span className="font-mono">{opt.jobTitle}</span>
                  </p>
                </div>
              </button>
            );
          })}
        </div>
      </SectionCard>

      {/* Azure AD Sync Info */}
      <div className="flex items-start gap-3 rounded-2xl border border-blue-200 bg-blue-50 p-5 dark:border-blue-700 dark:bg-blue-900/30">
        <img
          src="https://upload.wikimedia.org/wikipedia/commons/4/44/Microsoft_logo.svg"
          className="mt-0.5 h-5 w-5 shrink-0"
          alt="Microsoft"
        />
        <div className="flex-1">
          <Typography
            variant="small"
            className="mb-1 font-semibold text-blue-700 dark:text-blue-300"
          >
            Azure AD Bidirectional Sync
          </Typography>
          <Typography
            variant="small"
            className="text-blue-600 dark:text-blue-400"
          >
            Saving will update this user's role in VegaOps <strong>and</strong>{" "}
            sync <span className="font-mono">jobTitle</span> +{" "}
            <span className="font-mono">displayName</span> to their Azure AD
            profile in VegaNext.
          </Typography>
          {user.providerId ? (
            <p className="font-mono mt-2 break-all text-xs text-blue-500 dark:text-blue-400">
              AD Object ID: {user.providerId}
            </p>
          ) : (
            <p className="mt-2 text-xs text-amber-600 dark:text-amber-400">
              No Azure AD Object ID found — profile sync will be skipped.
            </p>
          )}
        </div>
        {adSyncStatus === "syncing" && (
          <Spinner className="h-5 w-5 shrink-0 text-blue-500" />
        )}
        {adSyncStatus === "synced" && (
          <CheckCircleIcon className="h-5 w-5 shrink-0 text-green-500" />
        )}
        {adSyncStatus === "failed" && (
          <ExclamationTriangleIcon className="h-5 w-5 shrink-0 text-amber-500" />
        )}
      </div>

      {/* Actions */}
      <div className="flex items-center justify-between gap-4 pt-2">
        <Button
          variant="outlined"
          onClick={() => navigate("/dashboard/identity")}
          disabled={saving}
          className="flex items-center gap-2 border-gray-300 normal-case text-gray-700 dark:border-gray-700 dark:text-gray-300"
        >
          <ArrowLeftIcon className="h-4 w-4" />
          Cancel
        </Button>
        <Button
          onClick={handleSave}
          disabled={saving}
          className="flex items-center gap-2 normal-case"
          style={{ backgroundColor: COLORS.secondary }}
        >
          {saving ? (
            <>
              <Spinner className="h-4 w-4" />
              {adSyncStatus === "syncing" ? "Syncing to Azure AD…" : "Saving…"}
            </>
          ) : (
            <>
              <CheckCircleIcon className="h-4 w-4" />
              Save &amp; Sync to Azure AD
            </>
          )}
        </Button>
      </div>
    </div>
  );
}
