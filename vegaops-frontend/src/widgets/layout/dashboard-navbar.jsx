import { useState, useEffect, useCallback } from "react";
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
import notificationService from "@/services/notificationService";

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

  const [notifications, setNotifications] = useState([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [showNotifications, setShowNotifications] = useState(false);
  const [isDarkMode, setIsDarkMode] = useState(false);

  // Initialize dark mode from localStorage
  useEffect(() => {
    const savedMode = localStorage.getItem('darkMode');
    const isDark = savedMode === 'true' || 
      (!savedMode && window.matchMedia('(prefers-color-scheme: dark)').matches);
    setIsDarkMode(isDark);
    if (isDark) {
      document.documentElement.classList.add('dark');
    } else {
      document.documentElement.classList.remove('dark');
    }
  }, []);

  // Toggle dark mode with improved performance
  const toggleDarkMode = () => {
    const newMode = !isDarkMode;
    setIsDarkMode(newMode);
    localStorage.setItem('darkMode', newMode);
    
    // Use requestAnimationFrame for smoother transition
    requestAnimationFrame(() => {
      if (newMode) {
        document.documentElement.classList.add('dark');
      } else {
        document.documentElement.classList.remove('dark');
      }
    });
  };

  const fetchNotifications = useCallback(async () => {
    if (!user?.id) return;
    try {
      const data = await notificationService.getUserNotifications(user.id, 0, 10);
      // Handle null response (service unavailable or 401)
      if (data === null) {
        // Silently skip - service is unavailable
        return;
      }
      const items = data?.content || data || [];
      setNotifications(items);
      setUnreadCount(notificationService.getUnreadCount(items));
    } catch (error) {
      // Silently ignore errors - notification service may be unavailable
      console.debug("Notifications unavailable:", error.message);
    }
  }, [user?.id]);

  useEffect(() => {
    // Only fetch if user is authenticated
    if (user?.id) {
      fetchNotifications();
      // Use a longer interval to reduce 401 errors (30 seconds)
      const interval = setInterval(fetchNotifications, 30000);
      return () => clearInterval(interval);
    }
  }, [fetchNotifications, user?.id]);

  const handleMarkAllRead = () => {
    notificationService.markAllAsRead(notifications);
    setUnreadCount(0);
    setNotifications(prev => prev.map(n => ({ ...n, read: true })));
  };

  const handleDismissNotification = (e, notificationId) => {
    e.stopPropagation();
    notificationService.markAsRead(notificationId);
    setNotifications(prev => prev.filter(n => n.id !== notificationId));
    setUnreadCount(prev => Math.max(0, prev - 1));
  };

  const handleNotificationClick = (notification) => {
    notificationService.markAsRead(notification.id);
    setUnreadCount(notificationService.getUnreadCount(notifications));
    setShowNotifications(false);
    
    // Navigate based on notification type
    if (notification.type === 'TICKET' || notification.metadata?.ticketId) {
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
      color={fixedNavbar ? "white" : "transparent"}
      className={`transition-all duration-300 ${fixedNavbar
        ? "sticky top-0 z-40 py-4 px-8 border-b border-gray-100 bg-white/90 backdrop-blur-xl dark:bg-gray-900/90 dark:border-gray-800"
        : "px-8 py-4 dark:text-gray-100"
        }`}
      fullWidth
      blurred={fixedNavbar}
    >
      <div className="flex flex-col-reverse justify-between gap-6 md:flex-row md:items-center">
        <div className="capitalize flex items-center gap-4">
          <Breadcrumbs
            className={`bg-transparent p-0 transition-all ${fixedNavbar ? "mt-1" : ""}`}
          >
            <Link to={`/${layout}`}>
              <Typography
                variant="small"
                className="font-medium text-gray-500 transition-all hover:text-[#1a6386] hover:opacity-100 dark:text-gray-400 dark:hover:text-blue-400"
              >
                {layout}
              </Typography>
            </Link>
            <Typography
              variant="small"
              className="font-bold text-gray-800 dark:text-gray-200 text-lg"
            >
              {page}
            </Typography>
          </Breadcrumbs>
        </div>
        <div className="flex items-center gap-3">
          {/* Mobile Menu Button */}
          <IconButton
            variant="text"
            color="blue-gray"
            className="grid xl:hidden rounded-xl dark:text-gray-300 dark:hover:bg-white/5 h-12 w-12"
            onClick={() => setOpenSidenav(dispatch, !openSidenav)}
          >
            <Bars3Icon strokeWidth={2.5} className="h-6 w-6" />
          </IconButton>

          {/* Dark mode toggle */}
          <IconButton
            variant="text"
            className="rounded-xl text-gray-500 hover:bg-gray-100 dark:text-gray-400 dark:hover:bg-white/5 h-12 w-12 transition-all duration-200"
            onClick={toggleDarkMode}
          >
            <MoonIcon className="h-6 w-6 hidden dark:block text-yellow-400" />
            <SunIcon className="h-6 w-6 dark:hidden text-orange-500" />
          </IconButton>

          {/* Notifications */}
          <div className="notifications-container relative">
            <IconButton 
              variant="text" 
              className="rounded-xl text-gray-500 hover:bg-gray-100 dark:text-gray-300 dark:hover:bg-white/5 h-12 w-12 relative transition-all duration-200"
              onClick={() => setShowNotifications(!showNotifications)}
            >
              <BellIcon className="h-6 w-6" />
              {unreadCount > 0 && (
                <span className="absolute top-1 right-1 flex h-5 w-5 items-center justify-center rounded-full bg-red-500 text-[10px] font-bold text-white shadow-lg ring-2 ring-white dark:ring-gray-900 animate-pulse">
                  {unreadCount > 9 ? "9+" : unreadCount}
                </span>
              )}
            </IconButton>

            {/* Notifications Dropdown */}
            {showNotifications && (
              <div className="absolute right-0 mt-3 w-96 max-h-[500px] overflow-hidden rounded-2xl border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-900 shadow-2xl z-50">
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
                        const isRead = notification.read || notificationService.isRead(notification.id);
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
                  <div className="px-5 py-3 border-t border-gray-100 dark:border-gray-800 bg-gray-50 dark:bg-gray-800/50">
                    <button
                      className="text-sm text-[#1a6386] hover:text-[#165370] dark:text-blue-400 dark:hover:text-blue-300 font-medium w-full text-center py-2 rounded-lg hover:bg-blue-50 dark:hover:bg-blue-900/20 transition-colors"
                      onClick={() => {
                        window.location.href = '/dashboard/notifications';
                        setShowNotifications(false);
                      }}
                    >
                      View all notifications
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
              className="hidden items-center gap-3 px-4 py-2.5 xl:flex normal-case text-gray-700 dark:text-gray-200 hover:bg-gray-100 dark:hover:bg-white/5 rounded-xl transition-all h-14"
            >
              <Avatar
                src={user?.profilePictureUrl || user?.avatar || `https://ui-avatars.com/api/?name=${user?.firstName || 'System'}+${user?.lastName || ''}&background=1a6386&color=fff`}
                alt="user-avatar"
                size="sm"
                variant="circular"
                className="border-2 border-gray-200 dark:border-gray-700 h-10 w-10"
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
            <IconButton
              variant="text"
              className="grid xl:hidden rounded-xl dark:text-gray-300 dark:hover:bg-white/5 h-12 w-12"
            >
              <UserCircleIcon className="h-6 w-6" />
            </IconButton>
          </Link>
        </div>
      </div>
    </Navbar>
  );
}

DashboardNavbar.displayName = "/src/widgets/layout/dashboard-navbar.jsx";

export default DashboardNavbar;
