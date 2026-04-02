import { useState, useEffect, useRef, useCallback } from "react";
import { useTheme } from "@/contexts/ThemeContext";
import { useLocation, Link, useNavigate } from "react-router-dom";
import { userService } from "@/services/authService";
import {
  Navbar,
  Typography,
  Button,
  IconButton,
  Breadcrumbs,
  Avatar,
} from "@material-tailwind/react";
import {
  UserCircleIcon,
  BellIcon,
  ClockIcon,
  Bars3Icon,
  MoonIcon,
  SunIcon,
  CheckIcon,
  XMarkIcon,
  ArrowRightOnRectangleIcon,
  KeyIcon,
  TicketIcon as TicketIconSolid,
  ExclamationCircleIcon,
} from "@heroicons/react/24/solid";
import {
  TicketIcon,
  ShieldCheckIcon,
  UserIcon,
  ComputerDesktopIcon,
  BellSlashIcon,
  CheckCircleIcon,
  ClockIcon as ClockOutlineIcon,
  UserGroupIcon,
} from "@heroicons/react/24/outline";
import { useMaterialTailwindController, setOpenSidenav } from "@/context";
import { useAuth } from "@/contexts/AuthContext";
import { useNotifications } from "@/contexts/NotificationContext";
import { CompanySwitcher } from "@/components/CompanySwitcher";

/* ─── keyframe injection (once) ──────────────────────────────────────────── */
const STYLE_ID = "vegaops-bell-styles";
if (!document.getElementById(STYLE_ID)) {
  const s = document.createElement("style");
  s.id = STYLE_ID;
  s.textContent = `
    @keyframes bellShake {
      0%,100% { transform: rotate(0deg) scale(1); }
      10%      { transform: rotate(-12deg) scale(1.05); }
      20%      { transform: rotate(11deg)  scale(1.05); }
      30%      { transform: rotate(-10deg) scale(1.05); }
      40%      { transform: rotate(9deg)   scale(1.02); }
      50%      { transform: rotate(-7deg)  scale(1.02); }
      60%      { transform: rotate(5deg)   scale(1); }
      70%      { transform: rotate(-3deg)  scale(1); }
    }
    @keyframes dropdownIn {
      from { opacity: 0; transform: translateY(-10px) scale(0.97); }
      to   { opacity: 1; transform: translateY(0)     scale(1); }
    }
    @keyframes badgePop {
      0%   { transform: scale(0); }
      70%  { transform: scale(1.2); }
      100% { transform: scale(1); }
    }
    @keyframes ringPulse {
      0%,100% { box-shadow: 0 0 0 0   rgba(26,99,134,.35); }
      50%     { box-shadow: 0 0 0 6px rgba(26,99,134,0); }
    }
    .bell-shake  { animation: bellShake 0.75s ease-in-out; }
    .badge-pop   { animation: badgePop  0.35s cubic-bezier(.34,1.56,.64,1) forwards; }
    .ring-pulse  { animation: ringPulse 2s ease-in-out infinite; }
  `;
  document.head.appendChild(s);
}

const NOTIFICATION_ICONS = {
  TICKET: TicketIcon,
  IDENTITY: ShieldCheckIcon,
  USER: UserIcon,
  ASSET: ComputerDesktopIcon,
};

function timeAgo(dateString) {
  if (!dateString) return "";
  const diffMins = Math.floor((Date.now() - new Date(dateString)) / 60000);
  if (diffMins < 1) return "Just now";
  if (diffMins < 60) return `${diffMins}m ago`;
  const h = Math.floor(diffMins / 60);
  if (h < 24) return `${h}h ago`;
  const d = Math.floor(h / 24);
  if (d < 7) return `${d}d ago`;
  return new Date(dateString).toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
  });
}

const ACTIVITY_ICONS = {
  login: ArrowRightOnRectangleIcon,
  ticket_created: TicketIconSolid,
  ticket_updated: TicketIconSolid,
  ticket_resolved: CheckCircleIcon,
  ticket_assigned: TicketIconSolid,
  password_reset: KeyIcon,
  profile_updated: UserCircleIcon,
};

/* ─── BellButton ─────────────────────────────────────────────────────────── */
function BellButton({ unreadCount, open, onClick }) {
  const bellRef = useRef(null);
  const prevCount = useRef(unreadCount);

  useEffect(() => {
    if (unreadCount > prevCount.current && bellRef.current) {
      bellRef.current.classList.remove("bell-shake");
      void bellRef.current.offsetWidth; // reflow
      bellRef.current.classList.add("bell-shake");
    }
    prevCount.current = unreadCount;
  }, [unreadCount]);

  return (
    <button
      onClick={onClick}
      aria-label="Notifications"
      className={[
        "relative flex h-10 w-10 items-center justify-center rounded-xl transition-all duration-200 md:h-11 md:w-11",
        unreadCount > 0
          ? "ring-pulse bg-[#1a6386]/10 dark:bg-blue-500/10"
          : "bg-gray-100 hover:bg-gray-200 dark:bg-gray-800 dark:hover:bg-gray-700",
        open
          ? "bg-[#1a6386]/10 ring-2 ring-[#1a6386]/40 dark:bg-blue-500/15 dark:ring-blue-400/40"
          : "",
      ].join(" ")}
      style={
        unreadCount > 0
          ? { animation: "ringPulse 2.5s ease-in-out infinite" }
          : {}
      }
    >
      <BellIcon
        ref={bellRef}
        className={`h-5 w-5 transition-colors duration-200 ${
          unreadCount > 0 || open
            ? "text-[#1a6386] dark:text-blue-400"
            : "text-gray-500 dark:text-gray-400"
        }`}
      />
      {unreadCount > 0 && (
        <span className="badge-pop to-rose-600 absolute -right-1.5 -top-1.5 flex h-5 w-5 items-center justify-center rounded-full bg-gradient-to-br from-red-500 text-[9px] font-bold text-white shadow-md ring-2 ring-white dark:ring-gray-900">
          {unreadCount > 9 ? "9+" : unreadCount}
        </span>
      )}
    </button>
  );
}

/* ─── Main Navbar ────────────────────────────────────────────────────────── */
export function DashboardNavbar() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [controller, dispatch] = useMaterialTailwindController();
  const { fixedNavbar, openSidenav } = controller;
  const { pathname } = useLocation();
  const [layout, page] = pathname.split("/").filter((el) => el !== "");

  const {
    notifications,
    activities,
    unreadCount,
    markAsRead,
    markAllAsRead,
    deleteNotification,
  } = useNotifications();
  const [showNotifications, setShowNotifications] = useState(false);
  const [bellTab, setBellTab] = useState("notifications");
  const { isDarkMode, toggleDarkMode } = useTheme();

  // Pending approval count — only for admins
  const [pendingApprovalCount, setPendingApprovalCount] = useState(0);
  const isAdmin = ["ADMIN", "SUPERADMIN", "SUPER_ADMIN"].includes(
    user?.role?.toUpperCase(),
  );

  const fetchPendingCount = useCallback(async () => {
    if (!isAdmin) return;
    try {
      const count = await userService.getPendingCount();
      setPendingApprovalCount(Number(count) || 0);
    } catch {
      // silently ignore — non-critical
    }
  }, [isAdmin]);

  useEffect(() => {
    fetchPendingCount();
    const interval = setInterval(fetchPendingCount, 30000);
    return () => clearInterval(interval);
  }, [fetchPendingCount]);

  // Total badge = unread notifications + pending approval count
  const totalBadge = unreadCount + (isAdmin ? pendingApprovalCount : 0);

  const handleMarkAllRead = () => markAllAsRead();

  const handleDismissNotification = (e, id) => {
    e.stopPropagation();
    deleteNotification(id);
  };

  const handleNotificationClick = (notification) => {
    markAsRead(notification.id);
    setShowNotifications(false);
    // Navigate based on notification type / metadata
    const navigateTo = notification.metadata?.navigateTo;
    if (navigateTo) {
      window.location.href = navigateTo;
      return;
    }
    if (
      notification.type === "TICKET" ||
      notification.type === "ticket_assigned" ||
      notification.type === "ticket_status" ||
      notification.metadata?.ticketId
    ) {
      window.location.href = "/dashboard/tickets";
      return;
    }
    // Session restore requests → identity page
    if (
      notification.metadata?.eventType === "SESSION_RESTORE_REQUEST" ||
      notification.type === "SESSION_RESTORE_REQUEST"
    ) {
      window.location.href = "/dashboard/identity";
    }
  };

  const getNotificationIcon = (notification) => {
    const type = notification.type || notification.category || "USER";
    return NOTIFICATION_ICONS[type] || BellIcon;
  };

  // Close on outside click
  useEffect(() => {
    const handler = (e) => {
      if (showNotifications && !e.target.closest(".notifications-container")) {
        setShowNotifications(false);
      }
    };
    document.addEventListener("mousedown", handler);
    return () => document.removeEventListener("mousedown", handler);
  }, [showNotifications]);

  return (
    <Navbar
      color="transparent"
      className={`transition-all duration-300 ${
        fixedNavbar
          ? "sticky top-0 z-40 border-b border-gray-100 bg-white/90 px-4 py-3 shadow-sm backdrop-blur-xl dark:border-gray-800 dark:bg-gray-900/90 md:px-6"
          : "px-4 py-3 md:px-6"
      }`}
      fullWidth
      blurred={false}
    >
      <div className="flex flex-row items-center justify-between gap-2">
        {/* Left — breadcrumb */}
        <div className="flex min-w-0 items-center gap-2 capitalize">
          <IconButton
            variant="text"
            color="blue-gray"
            className="h-10 w-10 shrink-0 rounded-xl dark:text-gray-300 dark:hover:bg-white/5 xl:hidden"
            onClick={() => setOpenSidenav(dispatch, !openSidenav)}
          >
            <Bars3Icon strokeWidth={2.5} className="h-5 w-5" />
          </IconButton>
          <Breadcrumbs
            className={`bg-transparent p-0 transition-all ${fixedNavbar ? "mt-0" : ""}`}
          >
            <Link to={`/${layout}`}>
              <Typography
                variant="small"
                className="text-xs font-medium text-gray-500 transition-all hover:text-[#1a6386] hover:opacity-100 dark:text-gray-400 dark:hover:text-blue-400 md:text-sm"
              >
                {layout}
              </Typography>
            </Link>
            <Typography
              variant="small"
              className="max-w-[120px] truncate text-sm font-bold text-gray-800 dark:text-gray-200 sm:max-w-none md:text-base"
            >
              {page}
            </Typography>
          </Breadcrumbs>
        </div>

        {/* Right — actions */}
        <div className="flex shrink-0 items-center gap-1.5 md:gap-2.5">
          {/* Dark mode */}
          <button
            onClick={toggleDarkMode}
            title={isDarkMode ? "Switch to light mode" : "Switch to dark mode"}
            className="flex h-10 w-10 items-center justify-center rounded-xl bg-gray-100 transition-all duration-200 hover:bg-gray-200 dark:bg-gray-800 dark:hover:bg-gray-700 md:h-11 md:w-11"
          >
            {isDarkMode ? (
              <MoonIcon className="h-5 w-5 text-yellow-400" />
            ) : (
              <SunIcon className="h-5 w-5 text-orange-500" />
            )}
          </button>

          {/* Company Switcher */}
          <CompanySwitcher />

          {/* ── Notifications ─────────────────────────────────────────── */}
          <div className="notifications-container relative">
            <BellButton
              unreadCount={totalBadge}
              open={showNotifications}
              onClick={() => setShowNotifications((v) => !v)}
            />

            {showNotifications && (
              <div
                className="absolute right-0 z-50 mt-3 w-80 overflow-hidden rounded-2xl border border-gray-200 bg-white shadow-2xl dark:border-gray-700 dark:bg-gray-900 sm:w-96"
                style={{
                  maxWidth: "calc(100vw - 1rem)",
                  animation:
                    "dropdownIn 0.2s cubic-bezier(.22,.68,0,1.2) forwards",
                  transformOrigin: "top right",
                }}
              >
                {/* Gradient accent bar */}
                <div className="h-1 w-full bg-gradient-to-r from-[#1a6386] via-blue-400 to-cyan-400" />

                {/* Tabs */}
                <div className="flex items-center border-b border-gray-100 bg-gray-50/80 dark:border-gray-800 dark:bg-gray-800/60">
                  {[
                    {
                      key: "notifications",
                      label: "Notifications",
                      Icon: BellIcon,
                      badge: unreadCount,
                    },
                    {
                      key: "activity",
                      label: "Activity",
                      Icon: ClockOutlineIcon,
                      badge: activities.length,
                    },
                  ].map(({ key, label, Icon, badge }) => (
                    <button
                      key={key}
                      onClick={() => setBellTab(key)}
                      className={`flex flex-1 items-center justify-center gap-2 border-b-2 px-4 py-3.5 text-sm font-semibold transition-colors ${
                        bellTab === key
                          ? "border-[#1a6386] text-[#1a6386] dark:border-blue-400 dark:text-blue-400"
                          : "border-transparent text-gray-500 hover:text-gray-700 dark:text-gray-400 dark:hover:text-gray-200"
                      }`}
                    >
                      <Icon className="h-4 w-4" />
                      {label}
                      {badge > 0 && (
                        <span
                          className={`flex h-4 w-4 items-center justify-center rounded-full text-[9px] font-bold ${
                            key === "notifications"
                              ? "bg-red-500 text-white"
                              : "bg-gray-200 text-gray-600 dark:bg-gray-700 dark:text-gray-300"
                          }`}
                        >
                          {badge > 9 ? "9+" : badge}
                        </span>
                      )}
                    </button>
                  ))}
                </div>

                {/* ── Notifications tab ──────────────────────────────── */}
                {bellTab === "notifications" ? (
                  <>
                    {/* ── Pending approval banner (admins only) ── */}
                    {isAdmin && pendingApprovalCount > 0 && (
                      <button
                        onClick={() => {
                          setShowNotifications(false);
                          navigate("/dashboard/user-approvals");
                        }}
                        className="flex w-full items-center gap-3 border-b border-amber-200 bg-amber-50/80 px-5 py-3.5 text-left transition-colors hover:bg-amber-100/80 dark:border-amber-800/50 dark:bg-amber-900/20 dark:hover:bg-amber-900/30"
                      >
                        <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-amber-200/60 dark:bg-amber-800/50">
                          <UserGroupIcon className="h-5 w-5 text-amber-600 dark:text-amber-400" />
                        </div>
                        <div className="min-w-0 flex-1">
                          <div className="flex items-center gap-2">
                            <span className="text-sm font-semibold text-amber-800 dark:text-amber-300">
                              {pendingApprovalCount} account
                              {pendingApprovalCount !== 1 ? "s" : ""} waiting
                              for approval
                            </span>
                            <ExclamationCircleIcon className="h-4 w-4 shrink-0 text-amber-500" />
                          </div>
                          <span className="text-xs text-amber-600 dark:text-amber-500">
                            Click to review and approve →
                          </span>
                        </div>
                      </button>
                    )}

                    {unreadCount > 0 && (
                      <div className="flex items-center justify-end border-b border-gray-100 px-5 py-2 dark:border-gray-800">
                        <button
                          onClick={handleMarkAllRead}
                          className="flex items-center gap-1 rounded-lg px-3 py-1.5 text-xs font-medium text-[#1a6386] transition-colors hover:bg-blue-50 hover:text-[#165370] dark:text-blue-400 dark:hover:bg-blue-900/20 dark:hover:text-blue-300"
                        >
                          <CheckIcon className="h-3.5 w-3.5" />
                          Mark all read
                        </button>
                      </div>
                    )}

                    <div className="max-h-[360px] overflow-y-auto">
                      {notifications.length === 0 ? (
                        <div className="flex flex-col items-center justify-center px-4 py-12">
                          <div className="mb-4 flex h-16 w-16 items-center justify-center rounded-2xl bg-gray-100 dark:bg-gray-800">
                            <BellSlashIcon className="h-8 w-8 text-gray-300 dark:text-gray-600" />
                          </div>
                          <Typography
                            variant="h6"
                            className="font-medium text-gray-600 dark:text-gray-300"
                          >
                            No notifications yet
                          </Typography>
                          <Typography
                            variant="small"
                            className="mt-1 text-gray-400 dark:text-gray-500"
                          >
                            You're all caught up!
                          </Typography>
                        </div>
                      ) : (
                        <div className="divide-y divide-gray-100 dark:divide-gray-800">
                          {notifications.slice(0, 10).map((notification) => {
                            const Icon = getNotificationIcon(notification);
                            const isRead = notification.read;
                            return (
                              <div
                                key={notification.id}
                                className={`flex cursor-pointer items-start gap-3 px-5 py-4 transition-all hover:bg-gray-50 dark:hover:bg-gray-800/50 ${
                                  !isRead
                                    ? "bg-blue-50/50 dark:bg-blue-900/10"
                                    : ""
                                }`}
                                onClick={() =>
                                  handleNotificationClick(notification)
                                }
                              >
                                <div
                                  className={`mt-0.5 flex h-10 w-10 shrink-0 items-center justify-center rounded-xl ${
                                    !isRead
                                      ? "bg-[#1a6386]/10 dark:bg-blue-500/10"
                                      : "bg-gray-100 dark:bg-gray-800"
                                  }`}
                                >
                                  <Icon
                                    className={`h-5 w-5 ${
                                      !isRead
                                        ? "text-[#1a6386] dark:text-blue-400"
                                        : "text-gray-400 dark:text-gray-500"
                                    }`}
                                  />
                                </div>
                                <div className="min-w-0 flex-1 pr-2">
                                  <div className="flex items-start justify-between gap-2">
                                    <Typography
                                      variant="small"
                                      className={`leading-tight dark:text-gray-200 ${
                                        !isRead
                                          ? "font-semibold"
                                          : "font-normal"
                                      }`}
                                    >
                                      {notification.title ||
                                        notification.subject ||
                                        "Notification"}
                                    </Typography>
                                    {!isRead && (
                                      <span className="mt-1.5 h-2 w-2 shrink-0 rounded-full bg-[#1a6386] dark:bg-blue-400" />
                                    )}
                                  </div>
                                  <Typography
                                    variant="small"
                                    className="mt-1 line-clamp-2 text-xs text-gray-500 dark:text-gray-400"
                                  >
                                    {notification.message ||
                                      notification.body ||
                                      ""}
                                  </Typography>
                                  <div className="mt-2 flex items-center justify-between">
                                    <Typography
                                      variant="small"
                                      className="flex items-center gap-1 text-[10px] text-gray-400 dark:text-gray-500"
                                    >
                                      <ClockIcon className="h-3 w-3" />
                                      {timeAgo(
                                        notification.createdAt ||
                                          notification.timestamp,
                                      )}
                                    </Typography>
                                    <button
                                      onClick={(e) =>
                                        handleDismissNotification(
                                          e,
                                          notification.id,
                                        )
                                      }
                                      className="rounded px-2 py-1 text-[10px] text-gray-400 transition-colors hover:bg-red-50 hover:text-red-500 dark:hover:bg-red-900/20 dark:hover:text-red-400"
                                    >
                                      Dismiss
                                    </button>
                                  </div>
                                </div>
                              </div>
                            );
                          })}
                        </div>
                      )}
                    </div>

                    {notifications.length > 0 && (
                      <div className="flex items-center justify-between border-t border-gray-100 bg-gray-50 px-5 py-3 dark:border-gray-800 dark:bg-gray-800/50">
                        <Typography
                          variant="small"
                          className="text-xs text-gray-400 dark:text-gray-500"
                        >
                          {notifications.length} notification
                          {notifications.length !== 1 ? "s" : ""}
                        </Typography>
                        <button
                          className="rounded-lg px-2 py-1 text-xs font-medium text-[#1a6386] transition-colors hover:bg-red-50 hover:text-red-500 dark:text-blue-400 dark:hover:bg-red-900/20 dark:hover:text-red-400"
                          onClick={() => {
                            markAllAsRead();
                            setShowNotifications(false);
                          }}
                        >
                          Clear all
                        </button>
                      </div>
                    )}
                  </>
                ) : (
                  /* ── Activity tab ───────────────────────────────────── */
                  <div className="max-h-[400px] overflow-y-auto">
                    {activities.length === 0 ? (
                      <div className="flex flex-col items-center justify-center px-4 py-12">
                        <div className="mb-4 flex h-16 w-16 items-center justify-center rounded-2xl bg-gray-100 dark:bg-gray-800">
                          <ClockOutlineIcon className="h-8 w-8 text-gray-300 dark:text-gray-600" />
                        </div>
                        <Typography
                          variant="h6"
                          className="font-medium text-gray-600 dark:text-gray-300"
                        >
                          No recent activity
                        </Typography>
                        <Typography
                          variant="small"
                          className="mt-1 text-gray-400 dark:text-gray-500"
                        >
                          Actions you take will appear here
                        </Typography>
                      </div>
                    ) : (
                      <div className="divide-y divide-gray-100 dark:divide-gray-800">
                        {activities.slice(0, 15).map((activity) => {
                          const Icon =
                            ACTIVITY_ICONS[activity.type] || ClockOutlineIcon;
                          return (
                            <div
                              key={activity.id}
                              className="flex items-start gap-3 px-5 py-3.5 transition-colors hover:bg-gray-50 dark:hover:bg-gray-800/50"
                            >
                              <div className="mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-gray-100 dark:bg-gray-800">
                                <Icon className="h-4 w-4 text-gray-500 dark:text-gray-400" />
                              </div>
                              <div className="min-w-0 flex-1">
                                <Typography
                                  variant="small"
                                  className="font-medium leading-tight text-gray-800 dark:text-gray-200"
                                >
                                  {activity.title}
                                </Typography>
                                <Typography
                                  variant="small"
                                  className="mt-0.5 line-clamp-1 text-xs text-gray-500 dark:text-gray-400"
                                >
                                  {activity.description}
                                </Typography>
                                <Typography
                                  variant="small"
                                  className="mt-1 flex items-center gap-1 text-[10px] text-gray-400 dark:text-gray-500"
                                >
                                  <ClockIcon className="h-3 w-3" />
                                  {timeAgo(activity.timestamp)}
                                </Typography>
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    )}
                  </div>
                )}
              </div>
            )}
          </div>

          {/* ── User profile ──────────────────────────────────────────── */}
          <Link to="/dashboard/profile">
            <Button
              variant="text"
              className="hidden h-11 items-center gap-2.5 rounded-xl px-3 py-2 normal-case text-gray-700 transition-all hover:bg-gray-100 dark:text-gray-200 dark:hover:bg-white/5 xl:flex"
            >
              <Avatar
                src={
                  user?.profilePictureUrl ||
                  user?.avatar ||
                  `https://ui-avatars.com/api/?name=${user?.firstName || "System"}+${user?.lastName || ""}&background=1a6386&color=fff`
                }
                alt="user-avatar"
                size="sm"
                variant="circular"
                className="h-8 w-8 border-2 border-gray-200 dark:border-gray-700"
              />
              <div className="text-left">
                <Typography
                  variant="small"
                  className="text-sm font-semibold leading-tight dark:text-white"
                >
                  {user?.firstName
                    ? `${user.firstName} ${user.lastName || ""}`
                    : "System Admin"}
                </Typography>
                <Typography
                  variant="small"
                  className="text-[11px] font-medium capitalize text-gray-400 dark:text-gray-500"
                >
                  {user?.role?.toLowerCase().replace("_", " ") || "user"}
                </Typography>
              </div>
            </Button>
            <Avatar
              src={
                user?.profilePictureUrl ||
                user?.avatar ||
                `https://ui-avatars.com/api/?name=${user?.firstName || "System"}+${user?.lastName || ""}&background=1a6386&color=fff`
              }
              alt="user-avatar"
              size="sm"
              variant="circular"
              className="h-9 w-9 cursor-pointer border-2 border-gray-200 dark:border-gray-700 xl:hidden"
            />
          </Link>
        </div>
      </div>
    </Navbar>
  );
}

DashboardNavbar.displayName = "/src/widgets/layout/dashboard-navbar.jsx";
export default DashboardNavbar;
