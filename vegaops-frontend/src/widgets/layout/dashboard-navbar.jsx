import { useState, useEffect } from "react";
import { useTheme } from "@/contexts/ThemeContext";
import { useLocation, Link } from "react-router-dom";
import {
  Navbar,
  Typography,
  Button,
  IconButton,
  Breadcrumbs,
  Avatar,
  Badge,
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
} from "@heroicons/react/24/solid";
import {
  TicketIcon,
  ShieldCheckIcon,
  UserIcon,
  ComputerDesktopIcon,
  BellSlashIcon,
  CheckCircleIcon,
} from "@heroicons/react/24/outline";
import {
  useMaterialTailwindController,
  setOpenSidenav,
} from "@/context";
import { useAuth } from "@/contexts/AuthContext";
import { useNotifications } from "@/contexts/NotificationContext";
import { CompanySwitcher } from "@/components/CompanySwitcher";

const NOTIFICATION_ICONS = {
  TICKET: TicketIcon,
  IDENTITY: ShieldCheckIcon,
  USER: UserIcon,
  ASSET: ComputerDesktopIcon,
};

function timeAgo(dateString) {
  if (!dateString) return "";
  const now = new Date();
  const date = new Date(dateString);
  const diffMs = now - date;
  const diffMins = Math.floor(diffMs / 60000);
  if (diffMins < 1) return "Just now";
  if (diffMins < 60) return `${diffMins}m ago`;
  const diffHours = Math.floor(diffMins / 60);
  if (diffHours < 24) return `${diffHours}h ago`;
  const diffDays = Math.floor(diffHours / 24);
  if (diffDays < 7) return `${diffDays}d ago`;
  return date.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
}

export function DashboardNavbar() {
  const { user } = useAuth();
  const [controller, dispatch] = useMaterialTailwindController();
  const { fixedNavbar, openSidenav } = controller;
  const { pathname } = useLocation();
  const [layout, page] = pathname.split("/").filter((el) => el !== "");

  const { notifications, unreadCount, markAsRead, markAllAsRead, deleteNotification } = useNotifications();
  const [showNotifications, setShowNotifications] = useState(false);
  const { isDarkMode, toggleDarkMode } = useTheme();

  const handleMarkAllRead = () => {
    markAllAsRead();
  };

  const handleDismissNotification = (e, notificationId) => {
    e.stopPropagation();
    deleteNotification(notificationId);
  };

  const handleNotificationClick = (notification) => {
    markAsRead(notification.id);
    setShowNotifications(false);

    // Navigate based on notification type
    if (notification.type === 'TICKET' || notification.type === 'ticket_assigned' || notification.type === 'ticket_status' || notification.metadata?.ticketId) {
      window.location.href = '/dashboard/tickets';
    }
  };

  const getNotificationIcon = (notification) => {
    const type = notification.type || notification.category || "USER";
    const Icon = NOTIFICATION_ICONS[type] || BellIcon;
    return Icon;
  };

  // Close notifications when clicking outside
  useEffect(() => {
    const handleClickOutside = (event) => {
      if (showNotifications && !event.target.closest('.notifications-container')) {
        setShowNotifications(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, [showNotifications]);

  return (
    <Navbar
      color="transparent"
      className={`transition-all duration-300 ${fixedNavbar
        ? "sticky top-0 z-40 py-3 px-4 md:px-6 border-b border-gray-100 dark:border-gray-800 bg-white/90 dark:bg-gray-900/90 backdrop-blur-xl shadow-sm"
        : "px-4 md:px-6 py-3"
        }`}
      fullWidth
      blurred={false}
    >
      <div className="flex flex-row items-center justify-between gap-2">
        <div className="capitalize flex items-center gap-2 min-w-0">
          {/* Mobile menu toggle */}
          <IconButton
            variant="text"
            color="blue-gray"
            className="xl:hidden rounded-xl dark:text-gray-300 dark:hover:bg-white/5 h-10 w-10 shrink-0"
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
                className="font-medium text-gray-500 transition-all hover:text-[#1a6386] hover:opacity-100 dark:text-gray-400 dark:hover:text-blue-400 text-xs md:text-sm"
              >
                {layout}
              </Typography>
            </Link>
            <Typography
              variant="small"
              className="font-bold text-gray-800 dark:text-gray-200 text-sm md:text-base truncate max-w-[120px] sm:max-w-none"
            >
              {page}
            </Typography>
          </Breadcrumbs>
        </div>
        <div className="flex items-center gap-1.5 md:gap-3 shrink-0">
          {/* Dark mode toggle */}
          <IconButton
            variant="text"
            className="rounded-xl hover:bg-gray-100 dark:hover:bg-white/5 h-9 w-9 md:h-11 md:w-11 transition-all duration-200"
            onClick={toggleDarkMode}
            title={isDarkMode ? "Switch to light mode" : "Switch to dark mode"}
          >
            {isDarkMode ? (
              <MoonIcon className="h-5 w-5 text-yellow-400" />
            ) : (
              <SunIcon className="h-5 w-5 text-orange-500" />
            )}
          </IconButton>

          {/* Company Switcher — visible for Admin / IT Support roles */}
          <CompanySwitcher />

          {/* Notifications */}
          <div className="notifications-container relative">
            <IconButton
              variant="text"
              className="rounded-xl text-gray-500 hover:bg-gray-100 dark:text-gray-300 dark:hover:bg-white/5 h-9 w-9 md:h-11 md:w-11 relative transition-all duration-200"
              onClick={() => setShowNotifications(!showNotifications)}
            >
              <BellIcon className="h-5 w-5" />
              {unreadCount > 0 && (
                <span className="absolute top-0.5 right-0.5 flex h-4 w-4 md:h-5 md:w-5 items-center justify-center rounded-full bg-red-500 text-[9px] font-bold text-white shadow-lg ring-1 ring-white dark:ring-gray-900 animate-pulse">
                  {unreadCount > 9 ? "9+" : unreadCount}
                </span>
              )}
            </IconButton>

            {/* Notifications Dropdown */}
            {showNotifications && (
              <div className="absolute right-0 mt-3 w-80 sm:w-96 max-h-[500px] overflow-hidden rounded-2xl border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-900 shadow-2xl z-50" style={{ maxWidth: 'calc(100vw - 1rem)' }}>
                {/* Header */}
                <div className="flex items-center justify-between px-5 py-4 border-b border-gray-100 dark:border-gray-800 bg-gray-50 dark:bg-gray-800/50">
                  <div>
                    <Typography variant="h6" className="font-bold text-gray-900 dark:text-white">
                      Notifications
                    </Typography>
                    <Typography variant="small" className="text-gray-500 dark:text-gray-400 text-xs">
                      {unreadCount} unread
                    </Typography>
                  </div>
                  {unreadCount > 0 && (
                    <button
                      onClick={handleMarkAllRead}
                      className="flex items-center gap-1 text-xs text-[#1a6386] hover:text-[#165370] dark:text-blue-400 dark:hover:text-blue-300 font-medium transition-colors px-3 py-1.5 rounded-lg hover:bg-blue-50 dark:hover:bg-blue-900/20"
                    >
                      <CheckIcon className="h-3.5 w-3.5" />
                      Mark all read
                    </button>
                  )}
                </div>

                {/* Notification List */}
                <div className="overflow-y-auto max-h-[380px]">
                  {notifications.length === 0 ? (
                    <div className="flex flex-col items-center justify-center py-12 px-4">
                      <div className="w-16 h-16 rounded-2xl bg-gray-100 dark:bg-gray-800 flex items-center justify-center mb-4">
                        <BellSlashIcon className="h-8 w-8 text-gray-300 dark:text-gray-600" />
                      </div>
                      <Typography variant="h6" className="text-gray-600 dark:text-gray-300 font-medium">
                        No notifications yet
                      </Typography>
                      <Typography variant="small" className="text-gray-400 dark:text-gray-500 mt-1">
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
                            className={`flex items-start gap-3 px-5 py-4 cursor-pointer transition-all hover:bg-gray-50 dark:hover:bg-gray-800/50 ${
                              !isRead ? "bg-blue-50/50 dark:bg-blue-900/10" : ""
                            }`}
                            onClick={() => handleNotificationClick(notification)}
                          >
                            <div className={`mt-0.5 flex h-10 w-10 shrink-0 items-center justify-center rounded-xl ${
                              !isRead ? "bg-[#1a6386]/10 dark:bg-blue-500/10" : "bg-gray-100 dark:bg-gray-800"
                            }`}>
                              <Icon className={`h-5 w-5 ${!isRead ? "text-[#1a6386] dark:text-blue-400" : "text-gray-400 dark:text-gray-500"}`} />
                            </div>
                            <div className="flex-1 min-w-0 pr-2">
                              <div className="flex items-start justify-between gap-2">
                                <Typography
                                  variant="small"
                                  className={`leading-tight dark:text-gray-200 ${!isRead ? "font-semibold" : "font-normal"}`}
                                >
                                  {notification.title || notification.subject || "Notification"}
                                </Typography>
                                {!isRead && (
                                  <span className="h-2 w-2 shrink-0 rounded-full bg-[#1a6386] dark:bg-blue-400 mt-1.5" />
                                )}
                              </div>
                              <Typography
                                variant="small"
                                className="text-xs text-gray-500 dark:text-gray-400 line-clamp-2 mt-1"
                              >
                                {notification.message || notification.body || ""}
                              </Typography>
                              <div className="flex items-center justify-between mt-2">
                                <Typography
                                  variant="small"
                                  className="flex items-center gap-1 text-[10px] text-gray-400 dark:text-gray-500"
                                >
                                  <ClockIcon className="h-3 w-3" />
                                  {timeAgo(notification.createdAt || notification.timestamp)}
                                </Typography>
                                {/* Dismiss Button */}
                                <button
                                  onClick={(e) => handleDismissNotification(e, notification.id)}
                                  className="text-[10px] text-gray-400 hover:text-red-500 dark:hover:text-red-400 transition-colors px-2 py-1 rounded hover:bg-red-50 dark:hover:bg-red-900/20"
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

                {/* Footer */}
                {notifications.length > 0 && (
                  <div className="px-5 py-3 border-t border-gray-100 dark:border-gray-800 bg-gray-50 dark:bg-gray-800/50 flex items-center justify-between">
                    <Typography variant="small" className="text-xs text-gray-400 dark:text-gray-500">
                      {notifications.length} notification{notifications.length !== 1 ? 's' : ''}
                    </Typography>
                    <button
                      className="text-xs text-[#1a6386] hover:text-red-500 dark:text-blue-400 dark:hover:text-red-400 font-medium py-1 px-2 rounded-lg hover:bg-red-50 dark:hover:bg-red-900/20 transition-colors"
                      onClick={() => { markAllAsRead(); setShowNotifications(false); }}
                    >
                      Clear all
                    </button>
                  </div>
                )}
              </div>
            )}
          </div>

          {/* User profile */}
          <Link to="/dashboard/profile">
            <Button
              variant="text"
              className="hidden items-center gap-2.5 px-3 py-2 xl:flex normal-case text-gray-700 dark:text-gray-200 hover:bg-gray-100 dark:hover:bg-white/5 rounded-xl transition-all h-11"
            >
              <Avatar
                src={user?.profilePictureUrl || user?.avatar || `https://ui-avatars.com/api/?name=${user?.firstName || 'System'}+${user?.lastName || ''}&background=1a6386&color=fff`}
                alt="user-avatar"
                size="sm"
                variant="circular"
                className="border-2 border-gray-200 dark:border-gray-700 h-8 w-8"
              />
              <div className="text-left">
                <Typography variant="small" className="font-semibold text-sm leading-tight dark:text-white">
                  {user?.firstName ? `${user.firstName} ${user.lastName || ''}` : "System Admin"}
                </Typography>
                <Typography variant="small" className="text-[11px] text-gray-400 dark:text-gray-500 font-medium capitalize">
                  {user?.role?.toLowerCase().replace('_', ' ') || 'user'}
                </Typography>
              </div>
            </Button>
            <Avatar
              src={user?.profilePictureUrl || user?.avatar || `https://ui-avatars.com/api/?name=${user?.firstName || 'System'}+${user?.lastName || ''}&background=1a6386&color=fff`}
              alt="user-avatar"
              size="sm"
              variant="circular"
              className="xl:hidden h-9 w-9 border-2 border-gray-200 dark:border-gray-700 cursor-pointer"
            />
          </Link>
        </div>
      </div>
    </Navbar>
  );
}

DashboardNavbar.displayName = "/src/widgets/layout/dashboard-navbar.jsx";

export default DashboardNavbar;
