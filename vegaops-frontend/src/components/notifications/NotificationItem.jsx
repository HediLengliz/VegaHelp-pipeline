import React from "react";
import {
  CheckCircleIcon,
  ExclamationCircleIcon,
  InformationCircleIcon,
  ChatBubbleLeftIcon,
  TicketIcon,
  UserIcon,
  DocumentTextIcon,
  BellIcon,
  TrashIcon,
  XMarkIcon,
} from "@heroicons/react/24/outline";
import { useNavigate } from "react-router-dom";

// Notification Item Component - displays individual notification
const NotificationItem = ({ notification, onMarkAsRead, onDelete }) => {
  const navigate = useNavigate();
  const isRead = notification.read;

  const handleClick = () => {
    if (!isRead) {
      onMarkAsRead(notification.id);
    }

    // Navigate to relevant page based on notification type
    if (notification.metadata?.ticketId) {
      navigate(`/dashboard/tickets`);
    } else if (notification.type === "report") {
      // Download report if URL exists
      if (notification.metadata?.reportUrl) {
        const a = document.createElement("a");
        a.href = notification.metadata.reportUrl;
        a.download = `weekly-report-${new Date().toISOString().split("T")[0]}.txt`;
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
      }
    }
  };

  const handleDelete = (e) => {
    e.stopPropagation();
    onDelete(notification.id);
  };

  const handleDismiss = (e) => {
    e.stopPropagation();
    onMarkAsRead(notification.id);
  };

  // Get icon based on notification type
  const getIcon = () => {
    const iconClass = "h-5 w-5";

    switch (notification.type) {
      case "ticket_created":
      case "ticket_status":
      case "ticket_comment":
      case "ticket_due":
        return (
          <TicketIcon
            className={`${iconClass} text-blue-600 dark:text-blue-400`}
          />
        );
      case "ticket_assigned":
        return (
          <UserIcon
            className={`${iconClass} text-green-600 dark:text-green-400`}
          />
        );
      case "ticket_resolved":
      case "ticket_closed":
        return (
          <CheckCircleIcon
            className={`${iconClass} text-green-600 dark:text-green-400`}
          />
        );
      case "system":
        return notification.icon === "warning" ? (
          <ExclamationCircleIcon
            className={`${iconClass} text-orange-600 dark:text-orange-400`}
          />
        ) : (
          <InformationCircleIcon
            className={`${iconClass} text-blue-600 dark:text-blue-400`}
          />
        );
      case "report":
        return (
          <DocumentTextIcon
            className={`${iconClass} text-purple-600 dark:text-purple-400`}
          />
        );
      case "user":
        return (
          <UserIcon
            className={`${iconClass} text-cyan-600 dark:text-cyan-400`}
          />
        );
      case "notification":
        return (
          <BellIcon
            className={`${iconClass} text-pink-600 dark:text-pink-400`}
          />
        );
      default:
        return (
          <InformationCircleIcon
            className={`${iconClass} text-gray-600 dark:text-gray-400`}
          />
        );
    }
  };

  // Get background color based on read status
  const bgColor = isRead
    ? "bg-white dark:bg-gray-800"
    : "bg-blue-50 dark:bg-blue-900/20";

  const formatTime = (timestamp) => {
    const date = new Date(timestamp);
    const now = new Date();
    const diff = now - date;

    const minutes = Math.floor(diff / 60000);
    const hours = Math.floor(diff / 3600000);
    const days = Math.floor(diff / 86400000);

    if (minutes < 1) return "Just now";
    if (minutes < 60) return `${minutes}m ago`;
    if (hours < 24) return `${hours}h ago`;
    if (days < 7) return `${days}d ago`;
    return date.toLocaleDateString();
  };

  return (
    <div
      className={`cursor-pointer px-4 py-3 transition-colors duration-150 hover:bg-gray-50 dark:hover:bg-gray-700/50 ${bgColor} group relative`}
    >
      <div className="flex items-start space-x-3">
        {/* Icon */}
        <div className="mt-0.5 flex-shrink-0">{getIcon()}</div>

        {/* Content */}
        <div className="min-w-0 flex-1" onClick={handleClick}>
          {/* Title */}
          <div className="flex items-start justify-between">
            <p
              className={`text-sm font-medium text-gray-900 dark:text-white ${!isRead && "font-semibold"}`}
            >
              {notification.title}
            </p>
            {!isRead && (
              <span className="mt-1.5 h-2 w-2 flex-shrink-0 rounded-full bg-blue-600"></span>
            )}
          </div>

          {/* Message */}
          <p className="mt-1 line-clamp-2 text-sm text-gray-600 dark:text-gray-300">
            {notification.message}
          </p>

          {/* Metadata */}
          <div className="mt-2 flex items-center space-x-2">
            {/* Type Badge */}
            <span className="inline-flex items-center rounded bg-gray-100 px-2 py-0.5 text-xs font-medium text-gray-800 dark:bg-gray-700 dark:text-gray-300">
              {formatType(notification.type)}
            </span>

            {/* Timestamp */}
            <span className="text-xs text-gray-500 dark:text-gray-400">
              {formatTime(notification.timestamp)}
            </span>

            {/* Priority Badge for high priority */}
            {notification.priority === "high" && (
              <span className="inline-flex items-center rounded bg-red-100 px-2 py-0.5 text-xs font-medium text-red-800 dark:bg-red-900/30 dark:text-red-300">
                High
              </span>
            )}
          </div>

          {/* Dismiss Button - always visible on unread notifications */}
          {!isRead && (
            <button
              onClick={handleDismiss}
              className="mt-2 rounded px-2 py-1 text-xs font-medium text-gray-500 transition-colors hover:bg-blue-50 hover:text-blue-600 dark:text-gray-400 dark:hover:bg-blue-900/20 dark:hover:text-blue-400"
            >
              Dismiss
            </button>
          )}
        </div>

        {/* Action Buttons */}
        <div className="flex flex-col gap-1 opacity-0 transition-all group-hover:opacity-100">
          {/* Dismiss Button */}
          {!isRead && (
            <button
              onClick={handleDismiss}
              className="rounded-lg p-1.5 text-gray-400 transition-all hover:bg-blue-50 hover:text-blue-600 dark:hover:bg-blue-900/20"
              title="Mark as read"
            >
              <CheckCircleIcon className="h-4 w-4" />
            </button>
          )}

          {/* Delete Button */}
          <button
            onClick={handleDelete}
            className="rounded-lg p-1.5 text-gray-400 transition-all hover:bg-red-50 hover:text-red-600 dark:hover:bg-red-900/20 dark:hover:text-red-400"
            title="Delete notification"
          >
            <XMarkIcon className="h-4 w-4" />
          </button>
        </div>
      </div>
    </div>
  );
};

// Format notification type for display
const formatType = (type) => {
  if (!type) return "";

  const typeMap = {
    ticket_created: "Ticket",
    ticket_status: "Ticket",
    ticket_assigned: "Assignment",
    ticket_resolved: "Ticket",
    ticket_closed: "Ticket",
    ticket_comment: "Comment",
    ticket_due: "Reminder",
    system: "System",
    report: "Report",
    user: "User",
    notification: "Alert",
  };

  return (
    typeMap[type] ||
    type.replace(/_/g, " ").replace(/\b\w/g, (l) => l.toUpperCase())
  );
};

export default NotificationItem;
