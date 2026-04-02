import React, { useState, useEffect, useCallback } from "react";
import { useParams, useNavigate } from "react-router-dom";
import { Typography, Spinner, Button } from "@material-tailwind/react";
import {
  ArrowLeftIcon,
  ShieldCheckIcon,
  LockClosedIcon,
  LockOpenIcon,
  KeyIcon,
  ArrowPathIcon,
  ComputerDesktopIcon,
  TicketIcon,
  IdentificationIcon,
  CheckCircleIcon,
  XCircleIcon,
  ClipboardDocumentIcon,
  ExclamationTriangleIcon,
  LinkIcon,
  MagnifyingGlassIcon,
} from "@heroicons/react/24/solid";
import { companyService } from "@/services/companyService";
import { identityService } from "@/services/identityService";
import { assetService } from "@/services/assetService";
import { searchTickets } from "@/services/ticketService";
import { AdStatusDialog } from "@/components/admin/IdentityDialogs";
import api from "@/services/api";
import { toast } from "react-hot-toast";

// ─── Helpers ──────────────────────────────────────────────────────────────────
function StatusBadge({ status }) {
  const map = {
    ACTIVE: {
      bg: "bg-green-100 dark:bg-green-900/30",
      text: "text-green-700 dark:text-green-400",
      dot: "bg-green-500",
    },
    LOCKED: {
      bg: "bg-red-100 dark:bg-red-900/30",
      text: "text-red-700 dark:text-red-400",
      dot: "bg-red-500",
    },
    DISABLED: {
      bg: "bg-gray-100 dark:bg-gray-800",
      text: "text-gray-600 dark:text-gray-400",
      dot: "bg-gray-400",
    },
    PASSWORD_EXPIRED: {
      bg: "bg-yellow-100 dark:bg-yellow-900/30",
      text: "text-yellow-700 dark:text-yellow-400",
      dot: "bg-yellow-500",
    },
  };
  const style = map[status] || map.DISABLED;
  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-semibold ${style.bg} ${style.text}`}
    >
      <span className={`h-1.5 w-1.5 rounded-full ${style.dot}`} />
      {status || "UNKNOWN"}
    </span>
  );
}

function MfaBadge({ enabled }) {
  return enabled ? (
    <span className="inline-flex items-center gap-1.5 rounded-full bg-blue-100 px-2.5 py-1 text-xs font-semibold text-blue-700 dark:bg-blue-900/30 dark:text-blue-400">
      <ShieldCheckIcon className="h-3 w-3" /> MFA On
    </span>
  ) : (
    <span className="inline-flex items-center gap-1.5 rounded-full bg-gray-100 px-2.5 py-1 text-xs font-semibold text-gray-500 dark:bg-gray-800 dark:text-gray-400">
      MFA Off
    </span>
  );
}

function AdLinkBadge({ linked }) {
  return linked ? (
    <span className="inline-flex items-center gap-1.5 rounded-full bg-cyan-100 px-2.5 py-1 text-xs font-semibold text-cyan-700 dark:bg-cyan-900/30 dark:text-cyan-400">
      <LinkIcon className="h-3 w-3" /> AD Linked
    </span>
  ) : (
    <span className="inline-flex items-center gap-1.5 rounded-full bg-orange-100 px-2.5 py-1 text-xs font-semibold text-orange-700 dark:bg-orange-900/30 dark:text-orange-400">
      <ExclamationTriangleIcon className="h-3 w-3" /> Not Linked
    </span>
  );
}

function CopyBox({ label, value }) {
  const [copied, setCopied] = useState(false);
  const copy = () => {
    navigator.clipboard.writeText(value).then(() => {
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    });
  };
  return (
    <div className="flex items-center gap-2 rounded-xl border border-gray-200 bg-gray-50 p-3 dark:border-gray-700 dark:bg-gray-800">
      <div className="min-w-0 flex-1">
        <Typography variant="small" className="text-xs text-gray-500">
          {label}
        </Typography>
        <Typography
          variant="small"
          className="font-mono mt-0.5 break-all text-sm font-semibold text-gray-900 dark:text-white"
        >
          {value}
        </Typography>
      </div>
      <button
        onClick={copy}
        className="shrink-0 rounded-lg p-2 transition-colors hover:bg-gray-200 dark:hover:bg-gray-700"
        title="Copy"
      >
        {copied ? (
          <CheckCircleIcon className="h-4 w-4 text-green-500" />
        ) : (
          <ClipboardDocumentIcon className="h-4 w-4 text-gray-400" />
        )}
      </button>
    </div>
  );
}

// ─── Identity Tab ─────────────────────────────────────────────────────────────
function IdentityTab({ user, onUserLinked }) {
  const identifier = user.userPrincipalName || user.email || user.username;
  const [result, setResult] = useState(null); // { type: 'success'|'error', message, data? }
  const [loading, setLoading] = useState(null); // action name currently loading
  const [adDialogOpen, setAdDialogOpen] = useState(false);
  const [linking, setLinking] = useState(false);

  const run = useCallback(async (actionName, fn) => {
    setLoading(actionName);
    setResult(null);
    try {
      const res = await fn();
      const msg = res?.message || `${actionName} completed successfully`;
      setResult({ type: "success", message: msg, data: res });
    } catch (err) {
      const msg =
        err?.response?.data?.message || err?.message || `${actionName} failed`;
      setResult({ type: "error", message: msg });
    } finally {
      setLoading(null);
    }
  }, []);

  // Actions that run inline and show a result banner
  const inlineActions = [
    {
      name: "Unlock",
      icon: LockOpenIcon,
      color:
        "bg-green-50 text-green-700 hover:bg-green-100 dark:bg-green-900/20 dark:text-green-400 dark:hover:bg-green-900/30 border border-green-200 dark:border-green-800",
      fn: () =>
        identityService.unlockAccount({
          userIdentifier: identifier,
          reason: "Management console unlock",
          ticketNumber: null,
        }),
    },
    {
      name: "Lock",
      icon: LockClosedIcon,
      color:
        "bg-red-50 text-red-700 hover:bg-red-100 dark:bg-red-900/20 dark:text-red-400 dark:hover:bg-red-900/30 border border-red-200 dark:border-red-800",
      fn: () => identityService.lockAccount(identifier),
    },
    {
      name: "Reset Password",
      icon: KeyIcon,
      color:
        "bg-yellow-50 text-yellow-700 hover:bg-yellow-100 dark:bg-yellow-900/20 dark:text-yellow-400 dark:hover:bg-yellow-900/30 border border-yellow-200 dark:border-yellow-800",
      fn: () =>
        identityService.resetPassword({
          userIdentifier: identifier,
          generateTemporaryPassword: true,
          requireChange: true,
          reason: "Management console reset",
        }),
    },
    {
      name: "Reset MFA",
      icon: ShieldCheckIcon,
      color:
        "bg-purple-50 text-purple-700 hover:bg-purple-100 dark:bg-purple-900/20 dark:text-purple-400 dark:hover:bg-purple-900/30 border border-purple-200 dark:border-purple-800",
      fn: () =>
        identityService.resetMfa({
          userIdentifier: identifier,
          reason: "Management console MFA reset",
          ticketNumber: null,
        }),
    },
    {
      name: "Terminate Sessions",
      icon: ArrowPathIcon,
      color:
        "bg-orange-50 text-orange-700 hover:bg-orange-100 dark:bg-orange-900/20 dark:text-orange-400 dark:hover:bg-orange-900/30 border border-orange-200 dark:border-orange-800",
      fn: () => identityService.terminateAllSessions(identifier),
    },
  ];

  const handleLinkToIdentity = async () => {
    setLinking(true);
    try {
      await identityService.linkAdAccount(user.id, user.email);
      toast.success(`${user.displayName || user.email} linked to Azure AD`);
      if (onUserLinked) onUserLinked();
    } catch (err) {
      toast.error(
        err?.response?.data?.message || "Failed to link to identity service",
      );
    } finally {
      setLinking(false);
    }
  };

  return (
    <div className="space-y-5">
      {/* Banner: user exists in AD but not yet registered in identity service */}
      {user._fromUserService && (
        <div className="flex items-start gap-3 rounded-xl border border-blue-200 bg-blue-50 p-4 dark:border-blue-800 dark:bg-blue-900/10">
          <LinkIcon className="mt-0.5 h-5 w-5 shrink-0 text-blue-600 dark:text-blue-400" />
          <div className="flex-1">
            <Typography
              variant="small"
              className="text-xs font-semibold text-blue-800 dark:text-blue-300"
            >
              Not registered in Identity Service
            </Typography>
            <Typography
              variant="small"
              className="mt-0.5 text-xs text-blue-700 dark:text-blue-400"
            >
              This user authenticated via Microsoft SSO but is not yet linked in
              VegaOps Identity. Link them to enable AD operations (unlock, reset
              password, live status).
            </Typography>
          </div>
          <button
            onClick={handleLinkToIdentity}
            disabled={linking}
            className="flex shrink-0 items-center gap-1.5 rounded-lg bg-blue-600 px-3 py-1.5 text-xs font-semibold text-white transition-colors hover:bg-blue-700 disabled:opacity-50"
          >
            {linking ? (
              <Spinner className="h-3 w-3" />
            ) : (
              <LinkIcon className="h-3.5 w-3.5" />
            )}
            {linking ? "Linking…" : "Link to AD"}
          </button>
        </div>
      )}

      {/* AD link info */}
      {!user.adLinked && !user._fromUserService && (
        <div className="flex items-start gap-3 rounded-xl border border-amber-200 bg-amber-50 p-4 dark:border-amber-800 dark:bg-amber-900/10">
          <ExclamationTriangleIcon className="mt-0.5 h-5 w-5 shrink-0 text-amber-600 dark:text-amber-400" />
          <Typography
            variant="small"
            className="text-xs text-amber-800 dark:text-amber-300"
          >
            <strong>No Azure AD account linked.</strong> Actions will use the
            username/email as the identifier. Link an AD account on the Identity
            page for full AD operations.
          </Typography>
        </div>
      )}

      {/* ── Get Status — opens full popup dialog ── */}
      <div>
        <Typography
          variant="small"
          className="mb-3 text-xs font-semibold uppercase tracking-wider text-gray-700 dark:text-gray-300"
        >
          Azure AD Status
        </Typography>
        <button
          onClick={() => setAdDialogOpen(true)}
          className="flex items-center gap-2 rounded-xl bg-blue-600 px-5 py-2.5 text-sm
            font-semibold text-white shadow-sm transition-all
            duration-150 hover:bg-blue-700 hover:shadow-md active:bg-blue-800"
        >
          <MagnifyingGlassIcon className="h-4 w-4" />
          Get User Status
        </button>
      </div>

      <div className="border-t border-gray-100 dark:border-gray-800" />

      {/* ── Quick Actions (inline result) ── */}
      <div>
        <Typography
          variant="small"
          className="mb-3 text-xs font-semibold uppercase tracking-wider text-gray-700 dark:text-gray-300"
        >
          Quick Actions
        </Typography>
        <div className="flex flex-wrap gap-2">
          {inlineActions.map(({ name, icon: Icon, color, fn }) => {
            const disabled = loading === name;
            return (
              <button
                key={name}
                disabled={disabled}
                onClick={() => run(name, fn)}
                className={`flex items-center gap-2 rounded-xl px-4 py-2 text-sm font-medium transition-all duration-150 ${color}
                  ${disabled ? "cursor-not-allowed opacity-40" : "cursor-pointer shadow-sm hover:shadow"}`}
              >
                {loading === name ? (
                  <Spinner className="h-3.5 w-3.5" />
                ) : (
                  <Icon className="h-3.5 w-3.5" />
                )}
                {name}
              </button>
            );
          })}
        </div>
      </div>

      {/* Inline Result Banner */}
      {result && (
        <div
          className={`rounded-xl border p-4 ${
            result.type === "success"
              ? "border-green-200 bg-green-50 dark:border-green-800 dark:bg-green-900/10"
              : "border-red-200 bg-red-50 dark:border-red-800 dark:bg-red-900/10"
          }`}
        >
          <div className="flex items-start gap-2">
            {result.type === "success" ? (
              <CheckCircleIcon className="mt-0.5 h-4 w-4 shrink-0 text-green-600 dark:text-green-400" />
            ) : (
              <XCircleIcon className="mt-0.5 h-4 w-4 shrink-0 text-red-600 dark:text-red-400" />
            )}
            <Typography
              variant="small"
              className={`text-sm ${
                result.type === "success"
                  ? "text-green-800 dark:text-green-300"
                  : "text-red-800 dark:text-red-300"
              }`}
            >
              {result.message}
            </Typography>
          </div>

          {result.data?.temporaryPassword && (
            <div className="mt-3">
              <CopyBox
                label="Temporary Password (share securely)"
                value={result.data.temporaryPassword}
              />
              <Typography
                variant="small"
                className="mt-2 text-xs text-orange-700 dark:text-orange-400"
              >
                User must change this password on next login.
              </Typography>
            </div>
          )}
        </div>
      )}

      {/* User Info IDs */}
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
        {user.userPrincipalName && (
          <CopyBox
            label="User Principal Name (UPN)"
            value={user.userPrincipalName}
          />
        )}
        {user.adObjectId && (
          <CopyBox label="Azure AD Object ID" value={user.adObjectId} />
        )}
        {user.email && <CopyBox label="Email" value={user.email} />}
        {user.username && <CopyBox label="Username" value={user.username} />}
      </div>

      {/* AD Status Full Detail Dialog */}
      <AdStatusDialog
        open={adDialogOpen}
        onClose={() => setAdDialogOpen(false)}
        userIdentifier={identifier}
        username={user.displayName || user.username}
      />
    </div>
  );
}

// ─── Assets Tab ───────────────────────────────────────────────────────────────
function AssetsTab({ user }) {
  const navigate = useNavigate();
  const [assets, setAssets] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    setLoading(true);

    const uname = (user.username || "").toLowerCase().trim();
    const emailLow = (user.email || "").toLowerCase().trim();
    const emailPart = emailLow.split("@")[0]; // "ryansantosleslie"
    const nameLow = (user.displayName || "").toLowerCase().trim();
    // individual name tokens longer than 2 chars: ["ryan","santos","leslie"]
    const nameParts = nameLow.split(/[\s\-]+/).filter((p) => p.length > 2);

    Promise.all([
      assetService.fetchAllAssets().catch(() => []),
      assetService.getAssetsByUser(user.id).catch(() => []),
    ])
      .then(([all, assigned]) => {
        if (!active) return;

        const allList = Array.isArray(all)
          ? all
          : all?.content || all?.data || [];
        const assignedList = Array.isArray(assigned)
          ? assigned
          : assigned?.content || assigned?.data || [];

        const isMatch = (a) => {
          const raw = (
            a.superopsLoggedInUser ||
            a.loggedInUser ||
            ""
          ).toLowerCase();
          const stripped = raw.includes("\\") ? raw.split("\\").pop() : raw; // strip DOMAIN\ prefix
          const assigned2 = (a.assignedTo || "").toLowerCase();
          const reqEmail = (
            a.superopsRequesterEmail ||
            a.assignedUserEmail ||
            ""
          ).toLowerCase();
          const reqName = (a.superopsRequesterName || "").toLowerCase();

          if (stripped.includes(emailPart) || stripped === uname) return true;
          if (raw === emailLow) return true;
          if (assigned2 === uname || assigned2 === emailLow) return true;
          if (reqEmail === emailLow) return true;
          // Name-based: all name tokens must appear in the requester name
          if (
            nameParts.length > 1 &&
            nameParts.every((p) => reqName.includes(p))
          )
            return true;
          if (reqName.includes(emailPart)) return true;
          return false;
        };

        const seen = new Set();
        const combined = [...assignedList, ...allList.filter(isMatch)].filter(
          (a) => {
            if (seen.has(a.id)) return false;
            seen.add(a.id);
            return true;
          },
        );
        setAssets(combined);
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [user.id, user.username, user.email, user.displayName]);

  if (loading)
    return (
      <div className="flex items-center justify-center gap-2 py-16">
        <Spinner className="h-5 w-5" color="cyan" />
        <Typography variant="small" className="text-gray-500">
          Loading assets…
        </Typography>
      </div>
    );

  if (assets.length === 0)
    return (
      <div className="flex flex-col items-center justify-center py-16">
        <ComputerDesktopIcon className="mb-3 h-12 w-12 text-gray-300 dark:text-gray-600" />
        <Typography
          variant="h6"
          className="text-sm text-gray-500 dark:text-gray-400"
        >
          No devices found
        </Typography>
        <Typography
          variant="small"
          className="mt-1 max-w-xs text-center text-xs text-gray-400"
        >
          No SuperOps RMM assets matched{" "}
          <span className="font-medium">{user.email || user.username}</span>.
          Assets are matched by logged-in user, assigned email, or requester.
        </Typography>
      </div>
    );

  const fmtDate = (d) =>
    d
      ? new Date(d).toLocaleDateString("en-US", {
          month: "short",
          day: "numeric",
          year: "numeric",
        })
      : "—";

  return (
    <div className="space-y-3">
      <p className="text-xs text-gray-400 dark:text-gray-500">
        {assets.length} device{assets.length !== 1 ? "s" : ""} matched
      </p>
      <div className="overflow-x-auto rounded-xl border border-gray-200 dark:border-gray-800">
        <table className="w-full text-left text-sm">
          <thead className="bg-gray-50 dark:bg-gray-800/50">
            <tr>
              {[
                "Device",
                "Model / Platform",
                "Status",
                "CPU / RAM",
                "Last Seen",
              ].map((h) => (
                <th
                  key={h}
                  className="px-4 py-3 text-xs font-semibold uppercase tracking-wider text-gray-500"
                >
                  {h}
                </th>
              ))}
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-100 dark:divide-gray-800">
            {assets.map((asset) => {
              const isOnline =
                asset.status === "ONLINE" ||
                asset.status === "DEPLOYED" ||
                asset.status === "ACTIVE";
              return (
                <tr
                  key={asset.id}
                  onClick={() => navigate(`/dashboard/assets/${asset.id}`)}
                  className="group cursor-pointer transition-colors hover:bg-gray-50 dark:hover:bg-gray-800/40"
                >
                  <td className="px-4 py-3">
                    <div className="flex items-center gap-2">
                      <ComputerDesktopIcon className="h-4 w-4 shrink-0 text-gray-400" />
                      <span className="text-xs font-semibold text-gray-900 transition-colors group-hover:text-cyan-600 dark:text-white dark:group-hover:text-cyan-400">
                        {asset.hostname || asset.name || "—"}
                      </span>
                    </div>
                    {asset.serialNumber && (
                      <p className="font-mono ml-6 mt-0.5 text-[10px] text-gray-400">
                        {asset.serialNumber}
                      </p>
                    )}
                  </td>
                  <td className="px-4 py-3 text-xs text-gray-600 dark:text-gray-300">
                    <div>{asset.model || asset.manufacturer || "—"}</div>
                    <div className="mt-0.5 text-[10px] text-gray-400">
                      {asset.platformFamily ||
                        asset.osName ||
                        asset.operatingSystem ||
                        ""}
                    </div>
                  </td>
                  <td className="px-4 py-3">
                    <span
                      className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-xs font-medium ${
                        isOnline
                          ? "bg-green-100 text-green-700 dark:bg-green-500/10 dark:text-green-400"
                          : "bg-gray-100 text-gray-500 dark:border dark:border-gray-600 dark:bg-transparent dark:text-gray-500"
                      }`}
                    >
                      <span
                        className={`h-1.5 w-1.5 rounded-full ${isOnline ? "bg-green-500" : "bg-gray-400"}`}
                      />
                      {asset.status || "—"}
                    </span>
                  </td>
                  <td className="px-4 py-3 text-xs text-gray-600 dark:text-gray-300">
                    {asset.cpuName ? (
                      <div
                        className="max-w-[140px] truncate"
                        title={asset.cpuName}
                      >
                        {asset.cpuName}
                      </div>
                    ) : (
                      <span className="text-gray-400">—</span>
                    )}
                    {asset.totalMemoryGb != null && (
                      <div className="mt-0.5 text-[10px] text-gray-400">
                        {asset.totalMemoryGb} GB RAM
                      </div>
                    )}
                  </td>
                  <td className="px-4 py-3 text-xs text-gray-500">
                    {fmtDate(
                      asset.superopsLastCommunicatedTime || asset.lastSyncDate,
                    )}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
}

// ─── Tickets Tab ──────────────────────────────────────────────────────────────
function TicketsTab({ user }) {
  const navigate = useNavigate();
  const [tickets, setTickets] = useState([]);
  const [loading, setLoading] = useState(true);
  const [total, setTotal] = useState(0);

  useEffect(() => {
    let active = true;
    setLoading(true);

    const run = async () => {
      const email = (user.email || "").trim();
      const name = (user.displayName || "").trim();
      const uname = (user.username || "").trim();

      // Helper: extract list + total from any response shape
      const parse = (res) => ({
        list: res?.content || res?.data?.content || res?.data || [],
        total: res?.totalElements || res?.data?.totalElements || 0,
      });

      try {
        // Primary: search by email (most precise)
        let result = parse(await searchTickets(email || name || uname, 0, 50));

        // Fallback 1: search by display name if email returned nothing
        if (result.list.length === 0 && name && name !== email) {
          result = parse(await searchTickets(name, 0, 50));
        }

        // Fallback 2: search by username if still nothing
        if (
          result.list.length === 0 &&
          uname &&
          uname !== email &&
          uname !== name
        ) {
          result = parse(await searchTickets(uname, 0, 50));
        }

        if (!active) return;
        setTickets(result.list);
        setTotal(result.total || result.list.length);
      } catch {
        if (active) setTickets([]);
      } finally {
        if (active) setLoading(false);
      }
    };

    run();
    return () => {
      active = false;
    };
  }, [user.email, user.username, user.displayName]);

  if (loading)
    return (
      <div className="flex items-center justify-center gap-2 py-16">
        <Spinner className="h-5 w-5" color="cyan" />
        <Typography variant="small" className="text-gray-500">
          Searching tickets…
        </Typography>
      </div>
    );

  if (tickets.length === 0)
    return (
      <div className="flex flex-col items-center justify-center py-16">
        <TicketIcon className="mb-3 h-12 w-12 text-gray-300 dark:text-gray-600" />
        <Typography
          variant="h6"
          className="text-sm text-gray-500 dark:text-gray-400"
        >
          No tickets found
        </Typography>
        <Typography
          variant="small"
          className="mt-1 max-w-xs text-center text-xs text-gray-400"
        >
          No tickets matched{" "}
          <span className="font-medium">{user.email || user.username}</span> in
          the ticket database.
        </Typography>
      </div>
    );

  const priorityStyle = {
    HIGH: "bg-red-50 text-red-700 dark:bg-transparent dark:text-red-400 dark:border dark:border-red-500/30",
    URGENT:
      "bg-red-100 text-red-800 dark:bg-transparent dark:text-red-300 dark:border dark:border-red-400/40",
    MEDIUM:
      "bg-amber-50 text-amber-700 dark:bg-transparent dark:text-amber-400 dark:border dark:border-amber-500/30",
    LOW: "bg-green-50 text-green-700 dark:bg-transparent dark:text-green-400 dark:border dark:border-green-500/30",
  };

  const statusStyle = (s) => {
    if (!s)
      return "bg-gray-100 text-gray-500 dark:bg-transparent dark:text-gray-500 dark:border dark:border-gray-600";
    const sl = s.toLowerCase();
    if (
      sl.includes("resolved") ||
      sl.includes("closed") ||
      sl.includes("cancelled")
    )
      return "bg-green-50 text-green-700 dark:bg-transparent dark:text-green-400 dark:border dark:border-green-500/30";
    if (
      sl.includes("progress") ||
      sl.includes("assigned") ||
      sl.includes("work")
    )
      return "bg-blue-50 text-blue-700 dark:bg-transparent dark:text-blue-400 dark:border dark:border-blue-500/30";
    if (sl.includes("waiting") || sl.includes("hold") || sl.includes("follow"))
      return "bg-amber-50 text-amber-700 dark:bg-transparent dark:text-amber-400 dark:border dark:border-amber-500/30";
    return "bg-gray-100 text-gray-600 dark:bg-transparent dark:text-gray-400 dark:border dark:border-gray-600";
  };

  const fmtDate = (d) =>
    d
      ? new Date(d).toLocaleDateString("en-US", {
          month: "short",
          day: "numeric",
          year: "numeric",
        })
      : "—";

  return (
    <div className="space-y-3">
      <p className="text-xs text-gray-400 dark:text-gray-500">
        {total > 50
          ? `Showing 50 of ${total} tickets`
          : `${tickets.length} ticket${tickets.length !== 1 ? "s" : ""}`}{" "}
        matching{" "}
        <span className="font-medium text-gray-600 dark:text-gray-300">
          {user.email || user.username}
        </span>
      </p>
      <div className="overflow-x-auto rounded-xl border border-gray-200 dark:border-gray-800">
        <table className="w-full text-left text-sm">
          <thead className="bg-gray-50 dark:bg-gray-800/50">
            <tr>
              {["#", "Subject", "Priority", "Status", "Client", "Created"].map(
                (h) => (
                  <th
                    key={h}
                    className="px-4 py-3 text-xs font-semibold uppercase tracking-wider text-gray-500"
                  >
                    {h}
                  </th>
                ),
              )}
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-100 dark:divide-gray-800">
            {tickets.map((ticket) => (
              <tr
                key={ticket.id}
                onClick={() => navigate(`/dashboard/tickets/${ticket.id}`)}
                className="group cursor-pointer transition-colors hover:bg-gray-50 dark:hover:bg-gray-800/40"
              >
                <td className="font-mono whitespace-nowrap px-4 py-3 text-xs text-gray-400">
                  {ticket.superOpsDisplayId ||
                    ticket.ticketNumber ||
                    `#${ticket.id?.toString().slice(0, 6)}`}
                </td>
                <td className="max-w-[220px] px-4 py-3">
                  <p className="truncate text-xs font-medium text-gray-900 transition-colors group-hover:text-cyan-600 dark:text-white dark:group-hover:text-cyan-400">
                    {ticket.subject || ticket.title || "—"}
                  </p>
                  {ticket.reporterEmail &&
                    ticket.reporterEmail !== user.email && (
                      <p className="mt-0.5 truncate text-[10px] text-gray-400">
                        {ticket.reporterEmail}
                      </p>
                    )}
                </td>
                <td className="whitespace-nowrap px-4 py-3">
                  <span
                    className={`rounded-full px-2 py-0.5 text-[11px] font-semibold ${priorityStyle[(ticket.priority || "").toUpperCase()] || priorityStyle.LOW}`}
                  >
                    {ticket.priority || "—"}
                  </span>
                </td>
                <td className="whitespace-nowrap px-4 py-3">
                  <span
                    className={`rounded-full px-2 py-0.5 text-[11px] font-semibold ${statusStyle(ticket.status)}`}
                  >
                    {(ticket.status || "—").replace(/_/g, " ")}
                  </span>
                </td>
                <td className="whitespace-nowrap px-4 py-3 text-xs text-gray-500">
                  {ticket.superOpsClientName || ticket.clientName || "—"}
                </td>
                <td className="whitespace-nowrap px-4 py-3 text-xs text-gray-500">
                  {fmtDate(ticket.createdAt)}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

// ─── BitLocker Tab ────────────────────────────────────────────────────────────
function BitLockerTab({ user }) {
  const [machines, setMachines] = useState([]);
  const [loading, setLoading] = useState(true);
  const [keyResult, setKeyResult] = useState({}); // { [machineId]: { loading, key, error } }

  useEffect(() => {
    let active = true;
    api
      .get("/bitlocker/machines")
      .then((res) => {
        if (!active) return;
        const all = res?.data?.content || res?.data || [];
        const userMachines = all.filter(
          (m) =>
            m.assignedUser === user.username ||
            m.assignedUserEmail === user.email ||
            m.hostname
              ?.toLowerCase()
              .includes((user.username || "").toLowerCase()),
        );
        setMachines(userMachines);
      })
      .catch(() => {
        if (active) setMachines([]);
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [user.username, user.email]);

  const retrieveKey = async (machine) => {
    const id = machine.id;
    setKeyResult((prev) => ({
      ...prev,
      [id]: { loading: true, key: null, error: null },
    }));
    try {
      const res = await api.get(
        `/bitlocker/key/${machine.hostname || machine.computerName}`,
      );
      const key = res?.data?.recoveryKey || res?.data?.key || res?.data;
      setKeyResult((prev) => ({
        ...prev,
        [id]: { loading: false, key: String(key), error: null },
      }));
    } catch (err) {
      const msg = err?.response?.data?.message || "Failed to retrieve key";
      setKeyResult((prev) => ({
        ...prev,
        [id]: { loading: false, key: null, error: msg },
      }));
    }
  };

  if (loading)
    return (
      <div className="flex items-center justify-center gap-2 py-16">
        <Spinner className="h-5 w-5" color="cyan" />
        <Typography variant="small" className="text-gray-500">
          Loading BitLocker data...
        </Typography>
      </div>
    );

  if (machines.length === 0)
    return (
      <div className="flex flex-col items-center justify-center py-16">
        <KeyIcon className="mb-3 h-12 w-12 text-gray-300 dark:text-gray-600" />
        <Typography
          variant="h6"
          className="text-sm text-gray-500 dark:text-gray-400"
        >
          No managed devices
        </Typography>
        <Typography
          variant="small"
          className="mt-1 max-w-xs text-center text-xs text-gray-400"
        >
          No BitLocker-managed devices are associated with{" "}
          {user.displayName || user.username}.
        </Typography>
      </div>
    );

  return (
    <div className="space-y-3">
      {machines.map((machine) => {
        const kr = keyResult[machine.id] || {};
        const isEncrypted =
          machine.encryptionStatus === "ENCRYPTED" || machine.bitlockerEnabled;
        return (
          <div
            key={machine.id}
            className="rounded-xl border border-gray-200 bg-white p-4 dark:border-gray-800 dark:bg-gray-900"
          >
            <div className="flex flex-wrap items-start justify-between gap-4">
              <div className="flex items-center gap-3">
                <ComputerDesktopIcon className="h-8 w-8 shrink-0 text-gray-400" />
                <div>
                  <Typography
                    variant="small"
                    className="text-sm font-semibold text-gray-900 dark:text-white"
                  >
                    {machine.hostname ||
                      machine.computerName ||
                      machine.machineName ||
                      "Unknown Device"}
                  </Typography>
                  <span
                    className={`mt-1 inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-xs font-medium ${
                      isEncrypted
                        ? "bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-400"
                        : "bg-red-100 text-red-700 dark:bg-red-900/30 dark:text-red-400"
                    }`}
                  >
                    <KeyIcon className="h-3 w-3" />
                    {isEncrypted ? "Encrypted" : "Not Encrypted"}
                  </span>
                </div>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <button
                  disabled={kr.loading}
                  onClick={() => retrieveKey(machine)}
                  className="flex items-center gap-1.5 rounded-lg border border-cyan-200 bg-cyan-50 px-3 py-1.5 text-xs font-medium text-cyan-700 transition-colors hover:bg-cyan-100 disabled:opacity-40 dark:border-cyan-800 dark:bg-cyan-900/20 dark:text-cyan-400 dark:hover:bg-cyan-900/30"
                >
                  {kr.loading ? (
                    <Spinner className="h-3 w-3" />
                  ) : (
                    <KeyIcon className="h-3.5 w-3.5" />
                  )}
                  Retrieve Key
                </button>
              </div>
            </div>

            {/* Key Result */}
            {kr.key && (
              <div className="mt-3">
                <div className="mb-2 rounded-lg border border-yellow-200 bg-yellow-50 p-3 dark:border-yellow-800 dark:bg-yellow-900/10">
                  <Typography
                    variant="small"
                    className="text-xs text-yellow-800 dark:text-yellow-400"
                  >
                    Handle recovery keys with care. Do not share over insecure
                    channels.
                  </Typography>
                </div>
                <CopyBox label="BitLocker Recovery Key" value={kr.key} />
              </div>
            )}
            {kr.error && (
              <div className="mt-2 rounded-lg border border-red-200 bg-red-50 p-3 dark:border-red-800 dark:bg-red-900/10">
                <Typography
                  variant="small"
                  className="text-xs text-red-700 dark:text-red-400"
                >
                  {kr.error}
                </Typography>
              </div>
            )}
          </div>
        );
      })}
    </div>
  );
}

// ─── Tab Navigation ───────────────────────────────────────────────────────────
const TABS = [
  { key: "identity", label: "Identity", icon: IdentificationIcon },
  { key: "assets", label: "Assets", icon: ComputerDesktopIcon },
  { key: "tickets", label: "Tickets", icon: TicketIcon },
  { key: "bitlocker", label: "BitLocker", icon: KeyIcon },
];

// ─── Main Page ────────────────────────────────────────────────────────────────
export function UserDetail() {
  const { userId } = useParams();
  const navigate = useNavigate();
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [activeTab, setActiveTab] = useState("identity");

  const loadUser = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await companyService.getUserSummary(userId);
      setUser(res?.data || null);
    } catch (identityErr) {
      // Identity service doesn't have this user (e.g. SSO/veganext.com user not yet synced)
      // Fall back to user-service
      if (identityErr?.response?.status === 404) {
        try {
          const res = await api.get(`/users/${userId}`);
          const u = res?.data?.data || res?.data || res;
          setUser({
            id: u.id,
            displayName:
              [u.firstName, u.lastName].filter(Boolean).join(" ") ||
              u.username ||
              u.email,
            email: u.email,
            username: u.username,
            userPrincipalName: u.email,
            jobTitle: u.role || null,
            department: null,
            companyName: null,
            status: u.enabled === false ? "DISABLED" : "ACTIVE",
            mfaEnabled: u.mfaEnabled || false,
            adLinked: false, // not yet registered in identity service
            adObjectId: u.providerId || null,
            _fromUserService: true, // needs identity sync
          });
        } catch {
          setError("User not found");
        }
      } else {
        setError(identityErr?.response?.data?.message || "User not found");
      }
    } finally {
      setLoading(false);
    }
  }, [userId]);

  useEffect(() => {
    loadUser();
  }, [loadUser]);

  if (loading)
    return (
      <div className="flex min-h-[60vh] items-center justify-center gap-3">
        <Spinner className="h-7 w-7" color="cyan" />
        <Typography className="text-gray-500">Loading user...</Typography>
      </div>
    );

  if (error || !user)
    return (
      <div className="flex min-h-[60vh] flex-col items-center justify-center gap-4">
        <XCircleIcon className="h-14 w-14 text-red-400" />
        <Typography variant="h6" className="text-gray-600 dark:text-gray-300">
          {error || "User not found"}
        </Typography>
        <Button
          size="sm"
          variant="outlined"
          onClick={() => navigate(-1)}
          className="rounded-xl normal-case"
        >
          Go Back
        </Button>
      </div>
    );

  const avatarInitial = (user.displayName ||
    user.username ||
    "?")[0].toUpperCase();

  return (
    <div className="space-y-6">
      {/* Back Button */}
      <button
        onClick={() => navigate(-1)}
        className="flex items-center gap-2 text-sm text-gray-500 transition-colors hover:text-gray-800 dark:hover:text-gray-200"
      >
        <ArrowLeftIcon className="h-4 w-4" />
        Back
      </button>

      {/* User Header Card */}
      <div className="rounded-2xl border border-gray-200 bg-white p-6 shadow-sm dark:border-gray-800 dark:bg-gray-900">
        <div className="flex flex-wrap items-start gap-5">
          {/* Avatar */}
          <div className="flex h-16 w-16 shrink-0 items-center justify-center rounded-2xl bg-gradient-to-br from-cyan-500 to-blue-600 text-2xl font-bold text-white">
            {avatarInitial}
          </div>

          {/* Info */}
          <div className="min-w-0 flex-1">
            <Typography
              variant="h5"
              className="font-bold leading-tight text-gray-900 dark:text-white"
            >
              {user.displayName || user.username}
            </Typography>
            <Typography
              variant="small"
              className="mt-0.5 text-sm text-gray-500 dark:text-gray-400"
            >
              {user.email}
            </Typography>

            {/* Meta line */}
            <div className="mt-1 flex flex-wrap items-center gap-1.5">
              {user.jobTitle && (
                <Typography
                  variant="small"
                  className="text-xs text-gray-600 dark:text-gray-300"
                >
                  {user.jobTitle}
                </Typography>
              )}
              {user.jobTitle && user.department && (
                <span className="text-gray-300 dark:text-gray-600">·</span>
              )}
              {user.department && (
                <Typography
                  variant="small"
                  className="text-xs text-gray-600 dark:text-gray-300"
                >
                  {user.department}
                </Typography>
              )}
              {(user.jobTitle || user.department) && user.companyName && (
                <span className="text-gray-300 dark:text-gray-600">·</span>
              )}
              {user.companyName && (
                <Typography
                  variant="small"
                  className="text-xs font-medium text-gray-500 dark:text-gray-400"
                >
                  {user.companyName}
                </Typography>
              )}
            </div>

            {/* Badges */}
            <div className="mt-3 flex flex-wrap items-center gap-2">
              <StatusBadge status={user.status} />
              <MfaBadge enabled={user.mfaEnabled} />
              <AdLinkBadge linked={user.adLinked} />
            </div>
          </div>
        </div>
      </div>

      {/* Tab Navigation */}
      <div className="flex w-fit items-center gap-1 rounded-xl bg-gray-100 p-1 dark:bg-gray-800">
        {TABS.map(({ key, label, icon: Icon }) => (
          <button
            key={key}
            onClick={() => setActiveTab(key)}
            className={`flex items-center gap-2 rounded-lg px-4 py-2 text-sm font-medium transition-all duration-150 ${
              activeTab === key
                ? "bg-white text-gray-900 shadow-sm dark:bg-gray-900 dark:text-white"
                : "text-gray-500 hover:text-gray-700 dark:text-gray-400 dark:hover:text-gray-300"
            }`}
          >
            <Icon className="h-4 w-4" />
            {label}
          </button>
        ))}
      </div>

      {/* Tab Content */}
      <div className="min-h-[300px] rounded-2xl border border-gray-200 bg-white p-6 shadow-sm dark:border-gray-800 dark:bg-gray-900">
        {activeTab === "identity" && (
          <IdentityTab user={user} onUserLinked={loadUser} />
        )}
        {activeTab === "assets" && <AssetsTab user={user} />}
        {activeTab === "tickets" && <TicketsTab user={user} />}
        {activeTab === "bitlocker" && <BitLockerTab user={user} />}
      </div>
    </div>
  );
}

export default UserDetail;
