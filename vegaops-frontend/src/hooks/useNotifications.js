import { useState, useEffect, useCallback } from "react";
import notificationService from "../services/notificationService";
import { useNotifications as useNotificationContext } from "../contexts/NotificationContext";

// Custom hook for managing notifications with context and API fallback
export const useNotifications = (userId) => {
  // Try to use context first, fall back to local state
  let contextNotifications = null;
  let contextUnreadCount = 0;
  let contextMarkAsRead = null;
  let contextMarkAllAsRead = null;

  try {
    const context = useNotificationContext();
    contextNotifications = context.notifications;
    contextUnreadCount = context.unreadCount;
    contextMarkAsRead = context.markAsRead;
    contextMarkAllAsRead = context.markAllAsRead;
  } catch (e) {
    // Context not available, use local state
  }

  const [notifications, setNotifications] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [unreadCount, setUnreadCount] = useState(0);

  // Fetch notifications from API
  const fetchNotifications = useCallback(async () => {
    if (!userId) return;

    setLoading(true);
    setError(null);

    try {
      const response = await notificationService.getUserNotifications(
        userId,
        0,
        20,
      );
      setNotifications(response.content || []);

      // Calculate unread count
      const unread = notificationService.getUnreadCount(response.content || []);
      setUnreadCount(unread);
    } catch (err) {
      console.error("Error fetching notifications:", err);
      setError("Failed to load notifications");
    } finally {
      setLoading(false);
    }
  }, [userId]);

  // Mark notification as read
  const markAsRead = useCallback(
    (notificationId) => {
      if (contextMarkAsRead) {
        contextMarkAsRead(notificationId);
      } else {
        notificationService.markAsRead(notificationId);
        setUnreadCount((prev) => Math.max(0, prev - 1));
      }
    },
    [contextMarkAsRead],
  );

  // Mark all notifications as read
  const markAllAsRead = useCallback(() => {
    if (contextMarkAllAsRead) {
      contextMarkAllAsRead();
    } else {
      notificationService.markAllAsRead(notifications);
      setUnreadCount(0);
    }
  }, [contextMarkAllAsRead, notifications]);

  // Auto-refresh notifications every 30 seconds
  useEffect(() => {
    // If context is available, use context data
    if (contextNotifications !== null) {
      setNotifications(contextNotifications);
      setUnreadCount(contextUnreadCount);
      return;
    }

    // Otherwise fetch from API
    fetchNotifications();

    const interval = setInterval(() => {
      fetchNotifications();
    }, 30000); // 30 seconds

    return () => clearInterval(interval);
  }, [fetchNotifications, contextNotifications, contextUnreadCount]);

  return {
    notifications:
      contextNotifications !== null ? contextNotifications : notifications,
    loading,
    error,
    unreadCount:
      contextNotifications !== null ? contextUnreadCount : unreadCount,
    fetchNotifications,
    markAsRead,
    markAllAsRead,
  };
};

export default useNotifications;
