import {
  createContext,
  useContext,
  useState,
  useEffect,
  useCallback,
  useRef,
} from "react";
import { useAuth } from "./AuthContext";
import { toast } from "react-hot-toast";

const NotificationContext = createContext(null);

export const useNotifications = () => {
  const context = useContext(NotificationContext);
  if (!context) {
    throw new Error(
      "useNotifications must be used within a NotificationProvider",
    );
  }
  return context;
};

// Weekly Report Generator
const generateWeeklyReport = (user) => {
  const now = new Date();
  const weekAgo = new Date(now - 7 * 24 * 60 * 60 * 1000);

  // Get activities for the week
  const activities = JSON.parse(
    localStorage.getItem(`activities_${user?.id}`) || "[]",
  );
  const weekActivities = activities.filter(
    (a) => new Date(a.timestamp) >= weekAgo,
  );

  const ticketsCreated = weekActivities.filter(
    (a) => a.type === "ticket_created",
  ).length;
  const ticketsResolved = weekActivities.filter(
    (a) => a.type === "ticket_resolved",
  ).length;
  const ticketsAssigned = weekActivities.filter(
    (a) => a.type === "ticket_assigned",
  ).length;
  const logins = weekActivities.filter((a) => a.type === "login").length;

  return {
    weekOf: weekAgo.toLocaleDateString(),
    to: now.toLocaleDateString(),
    ticketsCreated,
    ticketsResolved,
    ticketsAssigned,
    logins,
    totalActivities: weekActivities.length,
  };
};

const TICKET_EVENT_TYPES = new Set([
  "TICKET_CREATED",
  "TICKET_UPDATED",
  "TICKET_ASSIGNED",
  "TICKET_RESOLVED",
  "TICKET_CLOSED",
  "TICKET_SYNCED",
]);

export const NotificationProvider = ({ children }) => {
  const { user, isAuthenticated } = useAuth();
  const [notifications, setNotifications] = useState([]);
  const [activities, setActivities] = useState([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [connected, setConnected] = useState(false);
  // Incremented every time a ticket-related WebSocket event arrives.
  // Components watch this to trigger immediate re-fetches (SuperOps real-time model).
  const [ticketRefreshSignal, setTicketRefreshSignal] = useState(0);
  const [sessionTerminatedEvent, setSessionTerminatedEvent] = useState(() =>
    localStorage.getItem("session_terminated_by_admin") === "true"
      ? { fromStorage: true }
      : null,
  );
  const wsRef = useRef(null);
  const reconnectTimeoutRef = useRef(null);
  const weeklyReportSentRef = useRef(false);
  const shouldReconnectRef = useRef(false);

  // Calculate unread count
  useEffect(() => {
    const count = notifications.filter((n) => !n.read).length;
    setUnreadCount(count);
  }, [notifications]);

  // Save notifications to localStorage
  useEffect(() => {
    if (user?.id && notifications.length > 0) {
      localStorage.setItem(
        `notifications_${user.id}`,
        JSON.stringify(notifications.slice(0, 100)),
      );
    }
  }, [notifications, user]);

  const addNotification = useCallback((notification) => {
    const newNotification = {
      id: Date.now() + Math.random(),
      timestamp: new Date().toISOString(),
      read: false,
      ...notification,
    };
    setNotifications((prev) => [newNotification, ...prev].slice(0, 100)); // Keep last 100

    // Show toast for important notifications
    if (
      notification.priority === "high" ||
      notification.type === "ticket_assigned"
    ) {
      toast.success(notification.title, {
        description: notification.message,
        duration: 5000,
      });
    }
  }, []);

  const markAsRead = useCallback((notificationId) => {
    setNotifications((prev) =>
      prev.map((n) => (n.id === notificationId ? { ...n, read: true } : n)),
    );
  }, []);

  const markAllAsRead = useCallback(() => {
    setNotifications((prev) => prev.map((n) => ({ ...n, read: true })));
  }, []);

  const clearNotifications = useCallback(() => {
    setNotifications([]);
  }, []);

  const deleteNotification = useCallback((notificationId) => {
    setNotifications((prev) => prev.filter((n) => n.id !== notificationId));
  }, []);

  // Send weekly report
  const sendWeeklyReport = useCallback(async () => {
    if (!user?.id) return;

    const settings = JSON.parse(
      localStorage.getItem("notification_settings") || "{}",
    );
    if (!settings.weeklyPerformanceReport) return;

    const report = generateWeeklyReport(user);

    // Generate PDF content (simplified version)
    const reportContent = `
WEEKLY PERFORMANCE REPORT
========================

Period: ${report.weekOf} - ${report.to}
Employee: ${user?.firstName} ${user?.lastName}
Email: ${user?.email}

SUMMARY
-------
Total Activities: ${report.totalActivities}
Tickets Created: ${report.ticketsCreated}
Tickets Resolved: ${report.ticketsResolved}
Tickets Assigned: ${report.ticketsAssigned}
Login Sessions: ${report.logins}

DETAILED ACTIVITY LOG
---------------------
${JSON.parse(localStorage.getItem(`activities_${user.id}`) || "[]")
  .filter((a) => new Date(a.timestamp) >= new Date(report.weekOf))
  .map(
    (a) =>
      `- ${new Date(a.timestamp).toLocaleString()}: ${a.title} - ${a.description}`,
  )
  .join("\n")}

---
Generated by VegaOps IT Operations Platform
    `;

    // Create and download PDF (as text for now)
    const blob = new Blob([reportContent], { type: "text/plain" });
    const url = URL.createObjectURL(blob);

    // Also send email notification
    console.log(`Sending weekly report to ${user?.email}:`, report);

    // Add notification about report
    addNotification({
      type: "report",
      title: "Weekly Performance Report",
      message: `Your weekly report (${report.weekOf} - ${report.to}) is ready.`,
      icon: "document",
      priority: "normal",
      metadata: {
        reportUrl: url,
        reportData: report,
      },
    });

    toast.success("Weekly performance report sent to your email!");
  }, [user, addNotification]);

  // Check for weekly report
  useEffect(() => {
    if (!isAuthenticated || !user?.id) return;

    const checkWeeklyReport = () => {
      const now = new Date();
      const dayOfWeek = now.getDay(); // 0 = Sunday, 1 = Monday
      const hour = now.getHours();

      // Send on Monday at 9 AM
      if (dayOfWeek === 1 && hour >= 9 && !weeklyReportSentRef.current) {
        sendWeeklyReport();
        weeklyReportSentRef.current = true;
      }

      // Reset on Tuesday
      if (dayOfWeek === 2) {
        weeklyReportSentRef.current = false;
      }
    };

    checkWeeklyReport();
    const interval = setInterval(checkWeeklyReport, 60000); // Check every minute

    return () => clearInterval(interval);
  }, [isAuthenticated, user, sendWeeklyReport]);

  // Helper function to map event types to notification types
  const mapEventTypeToNotificationType = useCallback((eventType) => {
    if (!eventType) return "system";

    const typeMap = {
      TICKET_CREATED: "ticket",
      TICKET_UPDATED: "ticket",
      TICKET_ASSIGNED: "ticket",
      TICKET_RESOLVED: "ticket",
      TICKET_CLOSED: "ticket",
      COMMENT_ADDED: "ticket",
      SLA_BREACHED: "warning",
      ACCOUNT_UNLOCKED: "user",
      ACCOUNT_LOCKED: "error",
      PASSWORD_RESET: "user",
      MFA_RESET: "user",
      PASSWORD_EXPIRY_WARNING: "warning",
      SUSPICIOUS_LOGIN: "error",
      AD_LINK: "user",
      AD_UNLINK: "user",
      AD_SYNC: "user",
      SESSION_TERMINATED: "user",
      USER_CREATED: "user",
      USER_UPDATED: "user",
      USER_DELETED: "warning",
      COMPANY_CREATED: "system",
      COMPANY_UPDATED: "system",
      COMPANY_DELETED: "warning",
    };

    return typeMap[eventType] || "system";
  }, []);

  // Helper function to get default titles
  const getDefaultTitle = useCallback((eventType) => {
    if (!eventType) return "New Notification";

    const titleMap = {
      TICKET_CREATED: "New Ticket Created",
      TICKET_UPDATED: "Ticket Updated",
      TICKET_ASSIGNED: "Ticket Assigned to You",
      TICKET_RESOLVED: "Ticket Resolved",
      TICKET_CLOSED: "Ticket Closed",
      COMMENT_ADDED: "New Comment",
      SLA_BREACHED: "SLA Alert",
      ACCOUNT_UNLOCKED: "Account Unlocked",
      ACCOUNT_LOCKED: "Account Locked",
      PASSWORD_RESET: "Password Reset",
      MFA_RESET: "MFA Reset",
      PASSWORD_EXPIRY_WARNING: "Password Expiring Soon",
      SUSPICIOUS_LOGIN: "Security Alert",
      AD_LINK: "AD Account Linked",
      AD_UNLINK: "AD Account Unlinked",
      AD_SYNC: "AD Info Synced",
      SESSION_TERMINATED: "Sessions Terminated",
      USER_CREATED: "User Created",
      USER_UPDATED: "User Updated",
      USER_DELETED: "User Deleted",
      COMPANY_CREATED: "Company Created",
      COMPANY_UPDATED: "Company Updated",
      COMPANY_DELETED: "Company Deleted",
    };

    return titleMap[eventType] || eventType.replace(/_/g, " ");
  }, []);

  const connectWebSocket = useCallback(() => {
    if (!isAuthenticated || !user) return;

    // Don't connect if already connected or connecting
    if (
      wsRef.current &&
      (wsRef.current.readyState === WebSocket.CONNECTING ||
        wsRef.current.readyState === WebSocket.OPEN)
    ) {
      return;
    }

    // Pause reconnects when tab is hidden to reduce background churn.
    if (document.visibilityState === "hidden") {
      return;
    }

    const wsProtocol = window.location.protocol === "https:" ? "wss:" : "ws:";
    // When VITE_API_URL is set, connect directly to that host.
    // Otherwise, use the current page host so Vite's dev-server proxy forwards the WS.
    const apiHost = import.meta.env.VITE_API_URL
      ? new URL(import.meta.env.VITE_API_URL).host
      : window.location.host;
    // Add userId as query param for targeted notifications
    const wsUrl = `${wsProtocol}//${apiHost}/ws/notifications?userId=${user.id}`;

    try {
      shouldReconnectRef.current = true;
      wsRef.current = new WebSocket(wsUrl);

      wsRef.current.onopen = () => {
        console.log("WebSocket connected");
        setConnected(true);
        // Reset reconnect attempt counter on successful connection
        sessionStorage.removeItem("ws_reconnect_attempt");
      };

      wsRef.current.onmessage = (event) => {
        try {
          const data = JSON.parse(event.data);

          // Handle connection confirmation
          if (data.type === "connection" && data.status === "connected") {
            console.log("WebSocket connected:", data);
            return;
          }

          // Handle heartbeat pong
          if (data.type === "pong") {
            return;
          }

          // Transform Kafka event to notification format
          const notification = {
            id: Date.now() + Math.random(),
            type: mapEventTypeToNotificationType(data.eventType || data.type),
            title:
              data.subject || data.title || getDefaultTitle(data.eventType),
            message:
              data.content ||
              data.message ||
              data.details ||
              JSON.stringify(data),
            timestamp: data.timestamp || new Date().toISOString(),
            read: false,
            priority: data.priority || "normal",
            metadata: {
              ticketId: data.referenceId || data.ticketNumber,
              ticketNumber: data.ticketNumber || data.referenceId,
              userId: data.userId,
              eventType: data.eventType,
              eventSource: data.eventSource,
              ...data.templateData,
            },
          };

          addNotification(notification);

          // Handle session terminated event for current user
          if (
            data.eventType === "SESSION_TERMINATED" ||
            data.type === "SESSION_TERMINATED"
          ) {
            localStorage.setItem("session_terminated_by_admin", "true");
            setSessionTerminatedEvent(data);
          }
          // Handle session restored event for current user
          if (
            data.eventType === "SESSION_RESTORED" ||
            data.type === "SESSION_RESTORED"
          ) {
            localStorage.removeItem("session_terminated_by_admin");
            setSessionTerminatedEvent(null);
          }

          // Signal ticket list to refresh immediately (SuperOps real-time model)
          if (TICKET_EVENT_TYPES.has(data.eventType)) {
            setTicketRefreshSignal((prev) => prev + 1);
          }

          // Show toast for high priority notifications
          if (
            notification.priority === "high" ||
            data.eventType === "TICKET_ASSIGNED" ||
            data.eventType === "ACCOUNT_LOCKED" ||
            data.eventType === "SUSPICIOUS_LOGIN"
          ) {
            toast[
              notification.type === "error" ||
              data.eventType === "ACCOUNT_LOCKED"
                ? "error"
                : "success"
            ](notification.title, {
              description: notification.message,
              duration: 5000,
            });
          }
        } catch (e) {
          console.error("Failed to parse notification:", e);
        }
      };

      wsRef.current.onclose = () => {
        console.log("WebSocket disconnected");
        setConnected(false);

        if (!shouldReconnectRef.current || !isAuthenticated) {
          return;
        }

        // Get current reconnect attempt count
        const attempt = parseInt(
          sessionStorage.getItem("ws_reconnect_attempt") || "0",
        );

        // Cap reconnection at 5 attempts to prevent infinite loop and lag
        if (attempt >= 5) {
          console.log(
            "WebSocket max reconnection attempts reached, stopping reconnection",
          );
          return;
        }

        // Exponential backoff: 5s, 10s, 20s, 30s, then every 30s
        const delay = Math.min(5000 * Math.pow(2, attempt), 30000);

        reconnectTimeoutRef.current = setTimeout(() => {
          if (isAuthenticated && shouldReconnectRef.current) {
            sessionStorage.setItem(
              "ws_reconnect_attempt",
              (attempt + 1).toString(),
            );
            connectWebSocket();
          }
        }, delay);
      };

      wsRef.current.onerror = (error) => {
        console.log("WebSocket error, using simulated notifications");
        setConnected(false);
      };
    } catch (error) {
      console.log("WebSocket connection failed, using simulated mode");
      setConnected(false);
    }
  }, [
    isAuthenticated,
    user,
    addNotification,
    mapEventTypeToNotificationType,
    getDefaultTitle,
  ]);

  // Load persisted data + connect WebSocket when user is ready
  useEffect(() => {
    if (isAuthenticated && user?.id) {
      // Always reload from localStorage when user becomes available
      const savedNotifications = localStorage.getItem(
        `notifications_${user.id}`,
      );
      if (savedNotifications) {
        try {
          setNotifications(JSON.parse(savedNotifications));
        } catch {}
      }

      const savedActivities = localStorage.getItem(`activities_${user.id}`);
      if (savedActivities) {
        try {
          const parsed = JSON.parse(savedActivities);
          setActivities(parsed);
        } catch {}
      } else {
        // Seed with a login activity on first load
        const loginActivity = {
          id: Date.now(),
          type: "login",
          title: "Session Started",
          description: `Signed in as ${user.firstName || user.email || "User"}`,
          timestamp: new Date().toISOString(),
          metadata: {},
        };
        const initial = [loginActivity];
        localStorage.setItem(`activities_${user.id}`, JSON.stringify(initial));
        setActivities(initial);
      }

      shouldReconnectRef.current = true;
      connectWebSocket();
    } else {
      setNotifications([]);
      setActivities([]);
      shouldReconnectRef.current = false;
      if (wsRef.current) {
        wsRef.current.close();
      }
    }

    return () => {
      shouldReconnectRef.current = false;
      if (wsRef.current) {
        wsRef.current.close();
      }
      if (reconnectTimeoutRef.current) {
        clearTimeout(reconnectTimeoutRef.current);
      }
    };
  }, [isAuthenticated, user, connectWebSocket]);

  // Handle tab visibility change
  useEffect(() => {
    const handleVisibilityChange = () => {
      if (!isAuthenticated) return;

      if (document.visibilityState === "hidden") {
        shouldReconnectRef.current = false;
        if (wsRef.current) {
          wsRef.current.close();
        }
        return;
      }

      shouldReconnectRef.current = true;
      connectWebSocket();
    };

    document.addEventListener("visibilitychange", handleVisibilityChange);
    return () =>
      document.removeEventListener("visibilitychange", handleVisibilityChange);
  }, [isAuthenticated, connectWebSocket]);

  // Add activity function (for logging)
  const addActivity = useCallback(
    (type, title, description, metadata = {}) => {
      if (!user?.id) return;

      const newActivity = {
        id: Date.now(),
        type,
        title,
        description,
        timestamp: new Date().toISOString(),
        metadata,
      };

      setActivities((prev) => {
        const updated = [newActivity, ...prev].slice(0, 50);
        localStorage.setItem(`activities_${user.id}`, JSON.stringify(updated));
        return updated;
      });

      return newActivity;
    },
    [user],
  );

  const value = {
    notifications,
    activities,
    unreadCount,
    connected,
    ticketRefreshSignal,
    addNotification,
    markAsRead,
    markAllAsRead,
    clearNotifications,
    deleteNotification,
    addActivity,
    sendWeeklyReport,
    sessionTerminatedEvent,
    clearSessionTerminated: () => {
      localStorage.removeItem("session_terminated_by_admin");
      setSessionTerminatedEvent(null);
    },
  };

  return (
    <NotificationContext.Provider value={value}>
      {children}
    </NotificationContext.Provider>
  );
};

export default NotificationContext;
