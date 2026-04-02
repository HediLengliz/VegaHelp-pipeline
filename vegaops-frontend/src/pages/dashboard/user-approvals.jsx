import React, { useState, useEffect, useCallback } from "react";
import { useNavigate } from "react-router-dom";
import { userService } from "@/services/authService";
import { toast } from "react-hot-toast";
import {
  CheckCircleIcon,
  XCircleIcon,
  ClockIcon,
  UserCircleIcon,
  MagnifyingGlassIcon,
  TrashIcon,
  EyeIcon,
  UsersIcon,
} from "@heroicons/react/24/outline";
import { CheckBadgeIcon } from "@heroicons/react/24/solid";

const STATUS_FILTERS = ["all", "pending", "approved", "rejected"];

/* ── Status config — light & dark safe ── */
const statusConfig = {
  PENDING: {
    label: "Pending",
    dot: "bg-amber-500",
    bg: "bg-amber-50   dark:bg-transparent",
    text: "text-amber-700 dark:text-amber-400",
    border: "border-amber-200 dark:border-amber-500/30",
  },
  APPROVED: {
    label: "Approved",
    dot: "bg-emerald-500",
    bg: "bg-emerald-50   dark:bg-transparent",
    text: "text-emerald-700 dark:text-emerald-400",
    border: "border-emerald-200 dark:border-emerald-500/30",
  },
  REJECTED: {
    label: "Rejected",
    dot: "bg-rose-500",
    bg: "bg-rose-50   dark:bg-transparent",
    text: "text-rose-700 dark:text-rose-400",
    border: "border-rose-200 dark:border-rose-500/30",
  },
};

function StatusBadge({ status }) {
  const cfg = statusConfig[status] || statusConfig.PENDING;
  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-[11px] font-semibold ${cfg.bg} ${cfg.text} ${cfg.border}`}
    >
      <span
        className={`h-1.5 w-1.5 shrink-0 rounded-full ${cfg.dot} ${status === "PENDING" ? "animate-pulse" : ""}`}
      />
      {cfg.label}
    </span>
  );
}

/* ── Role badge — light & dark safe ── */
const roleMap = {
  SUPER_ADMIN:
    "bg-violet-50 dark:bg-transparent text-violet-700 dark:text-violet-300 border-violet-200 dark:border-violet-500/30",
  ADMIN:
    "bg-blue-50  dark:bg-transparent text-blue-700  dark:text-blue-300  border-blue-200  dark:border-blue-500/30",
  MANAGER:
    "bg-teal-50  dark:bg-transparent text-teal-700  dark:text-teal-300  border-teal-200  dark:border-teal-500/30",
  IT_SUPPORT:
    "bg-sky-50   dark:bg-transparent text-sky-700   dark:text-sky-300   border-sky-200   dark:border-sky-500/30",
  USER: "bg-gray-100 dark:bg-transparent text-gray-600  dark:text-gray-400  border-gray-200  dark:border-gray-600/40",
};

function RoleBadge({ role }) {
  return (
    <span
      className={`inline-block rounded-md border px-2 py-0.5 text-[11px] font-semibold ${roleMap[role] ?? roleMap.USER}`}
    >
      {role?.replace(/_/g, " ") ?? "USER"}
    </span>
  );
}

/* ── Avatar ── */
const GRADIENTS = [
  "from-cyan-500 to-blue-600",
  "from-violet-500 to-purple-600",
  "from-amber-500 to-orange-600",
  "from-emerald-500 to-teal-600",
  "from-rose-500 to-pink-600",
];

function Avatar({ user }) {
  const initials =
    `${user.firstName?.[0] ?? ""}${user.lastName?.[0] ?? ""}`.toUpperCase() ||
    user.username?.[0]?.toUpperCase() ||
    "?";
  const grad =
    GRADIENTS[(user.username?.charCodeAt(0) ?? 0) % GRADIENTS.length];
  return user.profilePictureUrl ? (
    <img
      src={user.profilePictureUrl}
      alt={initials}
      className="h-9 w-9 shrink-0 rounded-full object-cover ring-2 ring-gray-200 dark:ring-gray-700"
    />
  ) : (
    <div
      className={`h-9 w-9 rounded-full bg-gradient-to-br ${grad} flex shrink-0 items-center
        justify-center text-xs font-bold text-white ring-2 ring-gray-200 dark:ring-gray-700`}
    >
      {initials}
    </div>
  );
}

/* ── Skeleton row ── */
function SkeletonRow() {
  return (
    <tr className="border-b border-gray-100 dark:border-gray-800">
      {[48, 64, 36, 32, 28, 22, 16].map((w, i) => (
        <td
          key={i}
          className={`px-4 py-4
          ${i === 2 ? "hidden md:table-cell" : ""}
          ${i === 3 ? "hidden lg:table-cell" : ""}
          ${i === 4 ? "hidden sm:table-cell" : ""}`}
        >
          <div
            className="h-3 animate-pulse rounded-full bg-gray-100 dark:bg-gray-800"
            style={{ width: `${w}%` }}
          />
        </td>
      ))}
    </tr>
  );
}

/* ════════════════════════════════════════
   Main Component
═══════════════════════════════════════ */
export default function UserApprovals() {
  const navigate = useNavigate();
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState("pending");
  const [search, setSearch] = useState("");
  const [actionId, setActionId] = useState(null);

  const fetchAll = useCallback(async () => {
    try {
      const res = await userService.getAllUsersWithStatus(0, 200);
      setUsers(res?.data?.content ?? res?.content ?? []);
    } catch {
      toast.error("Failed to load users");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchAll();
  }, [fetchAll]);

  const counts = {
    all: users.length,
    pending: users.filter((u) => u.approvalStatus === "PENDING").length,
    approved: users.filter((u) => u.approvalStatus === "APPROVED").length,
    rejected: users.filter((u) => u.approvalStatus === "REJECTED").length,
  };

  const filtered = users.filter((u) => {
    const matchStatus =
      filter === "all" || u.approvalStatus === filter.toUpperCase();
    const q = search.toLowerCase();
    const matchSearch =
      !q ||
      [u.username, u.email, u.firstName, u.lastName].some((v) =>
        v?.toLowerCase().includes(q),
      );
    return matchStatus && matchSearch;
  });

  const handleApprove = async (id) => {
    setActionId(id);
    try {
      await userService.approveUser(id);
      toast.success("Account approved — user notified by email & SMS");
      await fetchAll();
    } catch {
      toast.error("Failed to approve user");
    } finally {
      setActionId(null);
    }
  };

  const handleReject = async (id) => {
    setActionId(id);
    try {
      await userService.rejectUser(id);
      toast.success("Account rejected — user notified");
      await fetchAll();
    } catch {
      toast.error("Failed to reject user");
    } finally {
      setActionId(null);
    }
  };

  const handleDelete = async (id, username) => {
    if (!window.confirm(`Delete user "${username}"? This cannot be undone.`))
      return;
    setActionId(id);
    try {
      await userService.deleteUser(id);
      toast.success("User deleted");
      setUsers((prev) => prev.filter((u) => u.id !== id));
    } catch {
      toast.error("Failed to delete user");
    } finally {
      setActionId(null);
    }
  };

  /* ── stat cards config ── */
  const statCards = [
    {
      label: "Total Users",
      count: counts.all,
      f: "all",
      icon: UsersIcon,
      lightAccent: "hover:border-blue-200   group-hover:text-blue-600",
      activeLight: "border-blue-200   bg-blue-50/60",
      activeDark: "dark:border-blue-800   dark:bg-blue-900/10",
      iconLight: "text-blue-500",
      iconDark: "dark:text-blue-400",
      numLight: "text-blue-700",
      numDark: "dark:text-blue-300",
    },
    {
      label: "Pending Review",
      count: counts.pending,
      f: "pending",
      icon: ClockIcon,
      ping: counts.pending > 0,
      activeLight: "border-amber-200   bg-amber-50/60",
      activeDark: "dark:border-amber-800/60 dark:bg-amber-900/10",
      iconLight: "text-amber-500",
      iconDark: "dark:text-amber-400",
      numLight: "text-amber-700",
      numDark: "dark:text-amber-300",
    },
    {
      label: "Approved",
      count: counts.approved,
      f: "approved",
      icon: CheckCircleIcon,
      activeLight: "border-emerald-200  bg-emerald-50/60",
      activeDark: "dark:border-emerald-800/60 dark:bg-emerald-900/10",
      iconLight: "text-emerald-500",
      iconDark: "dark:text-emerald-400",
      numLight: "text-emerald-700",
      numDark: "dark:text-emerald-300",
    },
    {
      label: "Rejected",
      count: counts.rejected,
      f: "rejected",
      icon: XCircleIcon,
      activeLight: "border-rose-200     bg-rose-50/60",
      activeDark: "dark:border-rose-800/60  dark:bg-rose-900/10",
      iconLight: "text-rose-500",
      iconDark: "dark:text-rose-400",
      numLight: "text-rose-700",
      numDark: "dark:text-rose-300",
    },
  ];

  return (
    <div className="space-y-5 p-4 sm:p-6">
      {/* ══ Header ══ */}
      <div
        className="relative overflow-hidden rounded-2xl
        border border-gray-200
        bg-white p-6 shadow-sm
        dark:border-gray-800 dark:bg-gray-900 dark:shadow-none"
      >
        {/* decorative blobs — subtle in light, glowy in dark */}
        <div
          className="dark:bg-cyan-500/6 pointer-events-none absolute -right-12 -top-12
          h-48 w-48 rounded-full bg-[#1a6386]/5 blur-3xl"
        />
        <div
          className="bg-violet-500/3 dark:bg-violet-500/4 pointer-events-none absolute -bottom-12
          -left-12 h-48 w-48 rounded-full blur-3xl"
        />

        <div className="relative flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
          <div className="flex items-center gap-4">
            <div
              className="bg-[#1a6386]/8 rounded-xl
              border border-[#1a6386]/20
              p-3 shadow-sm dark:border-cyan-500/20
              dark:bg-cyan-500/10"
            >
              <CheckBadgeIcon className="h-6 w-6 text-[#1a6386] dark:text-cyan-400" />
            </div>
            <div>
              <h1 className="text-xl font-bold tracking-tight text-gray-900 dark:text-white">
                Account Approvals
              </h1>
              <p className="mt-0.5 text-sm text-gray-500 dark:text-gray-400">
                Review and manage user registration requests
              </p>
            </div>
          </div>

          {counts.pending > 0 && (
            <div
              className="dark:bg-amber-500/8 flex items-center gap-2.5 self-start rounded-xl border border-amber-200
              bg-amber-50 px-4
              py-2.5 text-amber-700 dark:border-amber-500/25
              dark:text-amber-300 sm:self-auto"
            >
              <span className="relative flex h-2 w-2 shrink-0">
                <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-amber-500 opacity-60 dark:bg-amber-400" />
                <span className="relative inline-flex h-2 w-2 rounded-full bg-amber-500 dark:bg-amber-400" />
              </span>
              <span className="whitespace-nowrap text-sm font-semibold">
                {counts.pending} awaiting approval
              </span>
            </div>
          )}
        </div>
      </div>

      {/* ══ Stat Cards ══ */}
      <div className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4">
        {statCards.map(
          ({
            label,
            count,
            f,
            icon: Icon,
            ping,
            activeLight,
            activeDark,
            iconLight,
            iconDark,
            numLight,
            numDark,
          }) => {
            const active = filter === f;
            return (
              <button
                key={f}
                onClick={() => setFilter(f)}
                className={`group relative rounded-2xl border p-5 text-left transition-all duration-200
                ${
                  active
                    ? `${activeLight} ${activeDark} shadow-sm`
                    : "border-gray-200 bg-white hover:border-gray-300 dark:border-gray-800 dark:bg-gray-900 dark:hover:border-gray-700"
                }`}
              >
                {/* pending ping */}
                {ping && (
                  <span className="absolute right-3 top-3 flex h-2 w-2">
                    <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-amber-500 opacity-60" />
                    <span className="relative inline-flex h-2 w-2 rounded-full bg-amber-500" />
                  </span>
                )}

                <div
                  className="mb-3.5 w-fit rounded-lg bg-gray-100
                p-2 transition-colors
                group-hover:bg-gray-200 dark:bg-gray-800 dark:group-hover:bg-gray-700/60"
                >
                  <Icon
                    className={`h-[18px] w-[18px] transition-colors
                  ${active ? `${iconLight} ${iconDark}` : "text-gray-400 group-hover:text-gray-500 dark:text-gray-500 dark:group-hover:text-gray-400"}`}
                  />
                </div>

                <div
                  className={`text-3xl font-bold tracking-tight transition-colors
                ${active ? `${numLight} ${numDark}` : "text-gray-800 dark:text-gray-200"}`}
                >
                  {count}
                </div>
                <div
                  className={`mt-1 text-xs font-medium transition-colors
                ${active ? "text-gray-600 dark:text-gray-400" : "text-gray-400 dark:text-gray-600"}`}
                >
                  {label}
                </div>
              </button>
            );
          },
        )}
      </div>

      {/* ══ Toolbar ══ */}
      <div className="flex flex-col gap-3 sm:flex-row">
        {/* Filter pill tabs */}
        <div
          className="flex gap-0.5 self-start rounded-xl border
          border-gray-200 bg-gray-100
          p-1 dark:border-gray-700/60 dark:bg-gray-800/80"
        >
          {STATUS_FILTERS.map((f) => (
            <button
              key={f}
              onClick={() => setFilter(f)}
              className={`rounded-lg px-3.5 py-1.5 text-xs font-semibold capitalize transition-all duration-150
                ${
                  filter === f
                    ? "bg-white text-gray-900 shadow-sm dark:bg-gray-700 dark:text-white"
                    : "text-gray-500 hover:text-gray-700 dark:text-gray-500 dark:hover:text-gray-300"
                }`}
            >
              {f}
              {f !== "all" && counts[f] > 0 && (
                <span
                  className={`ml-1.5 rounded-full px-1.5 py-px text-[10px] font-bold
                  ${
                    filter === f
                      ? "bg-gray-100 text-gray-700 dark:bg-gray-600 dark:text-gray-200"
                      : "bg-gray-200 text-gray-500 dark:bg-gray-700 dark:text-gray-500"
                  }`}
                >
                  {counts[f]}
                </span>
              )}
            </button>
          ))}
        </div>

        {/* Search */}
        <div className="relative flex-1">
          <MagnifyingGlassIcon
            className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4
            -translate-y-1/2 text-gray-400 dark:text-gray-500"
          />
          <input
            type="text"
            placeholder="Search by name, username or email…"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full rounded-xl border border-gray-200 bg-white py-2.5 pl-10
              pr-9 text-sm
              text-gray-900 placeholder-gray-400 transition-all
              focus:border-[#1a6386] focus:outline-none
              focus:ring-2 focus:ring-[#1a6386]/10
              dark:border-gray-700 dark:bg-gray-900 dark:text-white
              dark:placeholder-gray-600 dark:focus:border-blue-500 dark:focus:ring-blue-500/15"
          />
          {search && (
            <button
              onClick={() => setSearch("")}
              className="absolute right-3.5 top-1/2 -translate-y-1/2 text-xs
                text-gray-400 transition-colors hover:text-gray-600 dark:text-gray-500 dark:hover:text-gray-300"
            >
              ✕
            </button>
          )}
        </div>
      </div>

      {/* ══ Table Card ══ */}
      <div
        className="overflow-hidden rounded-2xl
        border border-gray-200
        bg-white shadow-sm dark:border-gray-800
        dark:bg-gray-900 dark:shadow-none"
      >
        {loading ? (
          <table className="w-full text-sm">
            <thead>
              <tr
                className="border-b border-gray-100 bg-gray-50/80
                dark:border-gray-800 dark:bg-gray-800/40"
              >
                {[
                  "User",
                  "Email",
                  "Phone",
                  "Registered",
                  "Role",
                  "Status",
                  "Actions",
                ].map((h, i) => (
                  <th
                    key={h}
                    className={`px-4 py-3.5 text-left text-[11px] font-semibold uppercase tracking-wider
                    text-gray-500 dark:text-gray-500
                    ${i === 2 ? "hidden md:table-cell" : ""}
                    ${i === 3 ? "hidden lg:table-cell" : ""}
                    ${i === 4 ? "hidden sm:table-cell" : ""}
                    ${i === 6 ? "text-right" : ""}`}
                  >
                    {h}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {[...Array(6)].map((_, i) => (
                <SkeletonRow key={i} />
              ))}
            </tbody>
          </table>
        ) : filtered.length === 0 ? (
          <div className="flex flex-col items-center justify-center gap-4 py-24">
            <div
              className="rounded-2xl border
              border-gray-200 bg-gray-100
              p-5 dark:border-gray-700 dark:bg-gray-800"
            >
              <UserCircleIcon className="h-10 w-10 text-gray-400 dark:text-gray-600" />
            </div>
            <div className="text-center">
              <p className="text-sm font-medium text-gray-600 dark:text-gray-400">
                No {filter !== "all" ? filter : ""} users found
              </p>
              {search && (
                <p className="mt-1.5 text-xs text-gray-400 dark:text-gray-600">
                  Try clearing your search or switching filters
                </p>
              )}
            </div>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr
                  className="border-b border-gray-100 bg-gray-50/80
                  dark:border-gray-800 dark:bg-gray-800/40"
                >
                  {[
                    "User",
                    "Email",
                    "Phone",
                    "Registered",
                    "Role",
                    "Status",
                    "Actions",
                  ].map((h, i) => (
                    <th
                      key={h}
                      className={`px-4 py-3.5 text-left text-[11px] font-semibold uppercase tracking-wider
                      text-gray-500 dark:text-gray-500
                      ${i === 2 ? "hidden md:table-cell" : ""}
                      ${i === 3 ? "hidden lg:table-cell" : ""}
                      ${i === 4 ? "hidden sm:table-cell" : ""}
                      ${i === 6 ? "text-right" : ""}`}
                    >
                      {h}
                    </th>
                  ))}
                </tr>
              </thead>

              <tbody className="divide-y divide-gray-100 dark:divide-gray-800/60">
                {filtered.map((user) => {
                  const busy = actionId === user.id;
                  const pending = user.approvalStatus === "PENDING";
                  return (
                    <tr
                      key={user.id}
                      className={`transition-colors duration-100
                        ${
                          pending
                            ? "hover:bg-amber-50/60 dark:hover:bg-amber-500/[0.04]"
                            : "hover:bg-gray-50 dark:hover:bg-gray-800/30"
                        }`}
                    >
                      {/* User */}
                      <td className="px-4 py-3.5">
                        <div className="flex items-center gap-3">
                          <div className="relative shrink-0">
                            <Avatar user={user} />
                            {pending && (
                              <span
                                className="absolute -right-0.5 -top-0.5 h-2.5 w-2.5 animate-pulse
                                rounded-full border-2 border-white bg-amber-500 dark:border-gray-900"
                              />
                            )}
                          </div>
                          <div className="min-w-0">
                            <div className="truncate text-sm font-semibold leading-tight text-gray-900 dark:text-white">
                              {user.firstName} {user.lastName}
                            </div>
                            <div className="mt-0.5 truncate text-[11px] text-gray-400 dark:text-gray-500">
                              @{user.username}
                            </div>
                          </div>
                        </div>
                      </td>

                      {/* Email */}
                      <td className="px-4 py-3.5">
                        <span className="text-xs text-gray-600 dark:text-gray-400">
                          {user.email}
                        </span>
                      </td>

                      {/* Phone */}
                      <td className="hidden px-4 py-3.5 md:table-cell">
                        <span className="text-xs text-gray-500 dark:text-gray-500">
                          {user.phoneNumber || (
                            <span className="text-gray-300 dark:text-gray-700">
                              —
                            </span>
                          )}
                        </span>
                      </td>

                      {/* Registered */}
                      <td className="hidden px-4 py-3.5 lg:table-cell">
                        <span className="text-xs text-gray-500 dark:text-gray-500">
                          {user.createdAt ? (
                            new Date(user.createdAt).toLocaleDateString(
                              "en-US",
                              {
                                month: "short",
                                day: "numeric",
                                year: "numeric",
                              },
                            )
                          ) : (
                            <span className="text-gray-300 dark:text-gray-700">
                              —
                            </span>
                          )}
                        </span>
                      </td>

                      {/* Role */}
                      <td className="hidden px-4 py-3.5 sm:table-cell">
                        <RoleBadge role={user.role} />
                      </td>

                      {/* Status */}
                      <td className="px-4 py-3.5">
                        <StatusBadge status={user.approvalStatus} />
                      </td>

                      {/* Actions */}
                      <td className="px-4 py-3.5">
                        <div className="flex items-center justify-end gap-0.5">
                          {/* View */}
                          <button
                            onClick={() =>
                              navigate(`/dashboard/user/${user.id}`)
                            }
                            title="View profile"
                            className="rounded-lg p-2 text-gray-400
                              transition-all hover:bg-gray-100
                              hover:text-gray-700 dark:text-gray-500
                              dark:hover:bg-gray-700/60 dark:hover:text-gray-200"
                          >
                            <EyeIcon className="h-4 w-4" />
                          </button>

                          {/* Approve */}
                          {(user.approvalStatus === "PENDING" ||
                            user.approvalStatus === "REJECTED") && (
                            <button
                              disabled={busy}
                              onClick={() => handleApprove(user.id)}
                              title="Approve account"
                              className="text-emerald-600 dark:text-emerald-400 hover:bg-emerald-500 dark:hover:bg-emerald-500/25
                                hover:border-emerald-500/30 rounded-lg
                                border border-transparent p-2
                                transition-all hover:text-white disabled:opacity-30"
                            >
                              {busy ? (
                                <span className="border-emerald-500 block h-4 w-4 animate-spin rounded-full border-2 border-t-transparent" />
                              ) : (
                                <CheckCircleIcon className="h-4 w-4" />
                              )}
                            </button>
                          )}

                          {/* Reject */}
                          {(user.approvalStatus === "PENDING" ||
                            user.approvalStatus === "APPROVED") && (
                            <button
                              disabled={busy}
                              onClick={() => handleReject(user.id)}
                              title="Reject account"
                              className="text-rose-500 dark:text-rose-400 hover:bg-rose-500 dark:hover:bg-rose-500/25
                                hover:border-rose-500/30 rounded-lg
                                border border-transparent p-2
                                transition-all hover:text-white disabled:opacity-30"
                            >
                              {busy ? (
                                <span className="border-rose-500 block h-4 w-4 animate-spin rounded-full border-2 border-t-transparent" />
                              ) : (
                                <XCircleIcon className="h-4 w-4" />
                              )}
                            </button>
                          )}

                          {/* Delete */}
                          <button
                            disabled={busy}
                            onClick={() => handleDelete(user.id, user.username)}
                            title="Delete user"
                            className="hover:text-rose-600 dark:hover:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-500/10
                              rounded-lg p-2
                              text-gray-300 transition-all
                              disabled:opacity-30 dark:text-gray-600"
                          >
                            <TrashIcon className="h-4 w-4" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>

            {/* Table footer */}
            <div
              className="flex items-center justify-between border-t border-gray-100
              bg-gray-50/60 px-5 py-3
              dark:border-gray-800 dark:bg-gray-800/20"
            >
              <span className="text-xs text-gray-400 dark:text-gray-600">
                Showing{" "}
                <span className="font-medium text-gray-700 dark:text-gray-300">
                  {filtered.length}
                </span>{" "}
                of{" "}
                <span className="font-medium text-gray-700 dark:text-gray-300">
                  {users.length}
                </span>{" "}
                users
              </span>
              <span className="text-xs text-gray-300 dark:text-gray-700">
                Auto-refreshes every 30s
              </span>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
