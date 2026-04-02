import api from "./api";

const NOTIFICATION_BASE_URL = "/notifications";

// Notification Service - handles notification API calls
const notificationService = {
  // Get user notifications (paginated)
  getUserNotifications: async (userId, page = 0, size = 20) => {
    try {
      const response = await api.get(
        `${NOTIFICATION_BASE_URL}/user/${userId}`,
        {
          params: { page, size },
        },
      );
      return response.data;
    } catch (error) {
      // Handle 401 - Authentication error (expected if token expired)
      if (error.response?.status === 401) {
        console.warn("Notification service: Authentication required (401)");
        return null;
      }
      // Handle 404 - Service not available
      if (error.response?.status === 404) {
        console.log("Notification service: API not available (404)");
        return null;
      }
      // Handle 503 - Service unavailable
      if (error.response?.status === 503) {
        console.log("Notification service: Service unavailable (503)");
        return null;
      }
      // Handle network errors
      if (!error.response) {
        console.log("Notification service: Network error");
        return null;
      }
      console.error("Error fetching user notifications:", error);
      return null;
    }
  },

  // Send manual notification
  sendNotification: async (notificationData) => {
    try {
      const response = await api.post(
        `${NOTIFICATION_BASE_URL}/send`,
        notificationData,
      );
      return response.data;
    } catch (error) {
      if (error.response?.status === 401) {
        console.warn("Notification service: Authentication required (401)");
        return null;
      }
      console.error("Error sending notification:", error);
      throw error;
    }
  },

  // Send email notification
  sendEmail: async (emailData) => {
    try {
      const response = await api.post(
        `${NOTIFICATION_BASE_URL}/send/email`,
        emailData,
      );
      return response.data;
    } catch (error) {
      if (error.response?.status === 401) {
        console.warn("Notification service: Authentication required (401)");
        return null;
      }
      console.error("Error sending email:", error);
      throw error;
    }
  },

  // Send SMS notification
  sendSms: async (smsData) => {
    try {
      const response = await api.post(
        `${NOTIFICATION_BASE_URL}/send/sms`,
        smsData,
      );
      return response.data;
    } catch (error) {
      if (error.response?.status === 401) {
        console.warn("Notification service: Authentication required (401)");
        return null;
      }
      console.error("Error sending SMS:", error);
      throw error;
    }
  },

  // Mark notification as read (client-side)
  markAsRead: (notificationId) => {
    const readNotifications = JSON.parse(
      localStorage.getItem("readNotifications") || "[]",
    );
    if (!readNotifications.includes(notificationId)) {
      readNotifications.push(notificationId);
      localStorage.setItem(
        "readNotifications",
        JSON.stringify(readNotifications),
      );
    }
  },

  // Check if notification is read
  isRead: (notificationId) => {
    const readNotifications = JSON.parse(
      localStorage.getItem("readNotifications") || "[]",
    );
    return readNotifications.includes(notificationId);
  },

  // Get unread count
  getUnreadCount: (notifications) => {
    if (!notifications) return 0;
    const readNotifications = JSON.parse(
      localStorage.getItem("readNotifications") || "[]",
    );
    return notifications.filter((n) => !readNotifications.includes(n.id))
      .length;
  },

  // Clear all notifications (mark all as read)
  markAllAsRead: (notifications) => {
    if (!notifications) return;
    const notificationIds = notifications.map((n) => n.id);
    localStorage.setItem("readNotifications", JSON.stringify(notificationIds));
  },
};

export default notificationService;
