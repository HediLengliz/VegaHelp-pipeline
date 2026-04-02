import React, { useEffect, useRef } from "react";
import { XMarkIcon, CheckIcon, TrashIcon } from "@heroicons/react/24/outline";
import NotificationItem from "./NotificationItem";
import { useNotifications } from "@/contexts/NotificationContext";

// Notification Dropdown Component - displays notifications in dropdown
const NotificationDropdown = ({
  notifications,
  onClose,
  onMarkAsRead,
  onMarkAllAsRead,
}) => {
  const dropdownRef = useRef(null);
  const { deleteNotification, clearNotifications } = useNotifications();

  // Close dropdown when clicking outside
  useEffect(() => {
    const handleClickOutside = (event) => {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target)) {
        onClose();
      }
    };

    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, [onClose]);

  const handleClearAll = () => {
    if (confirm("Are you sure you want to clear all notifications?")) {
      clearNotifications();
    }
  };

  return (
    <div
      ref={dropdownRef}
      className="absolute right-0 z-50 mt-2 flex max-h-[500px] w-96 flex-col overflow-hidden rounded-lg border border-gray-200 bg-white shadow-lg dark:border-gray-700 dark:bg-gray-800"
    >
      {/* Header */}
      <div className="flex items-center justify-between border-b border-gray-200 bg-gray-50 px-4 py-3 dark:border-gray-700 dark:bg-gray-800">
        <div>
          <h3 className="text-lg font-semibold text-gray-900 dark:text-white">
            Notifications
          </h3>
          <p className="text-xs text-gray-500 dark:text-gray-400">
            {notifications.filter((n) => !n.read).length} unread
          </p>
        </div>
        <div className="flex items-center space-x-1">
          {notifications && notifications.length > 0 && (
            <>
              <button
                onClick={onMarkAllAsRead}
                className="rounded-lg p-2 text-blue-600 transition-colors hover:bg-blue-50 hover:text-blue-800 dark:text-blue-400 dark:hover:bg-blue-900/20"
                title="Mark all as read"
              >
                <CheckIcon className="h-4 w-4" />
              </button>
              <button
                onClick={handleClearAll}
                className="rounded-lg p-2 text-red-600 transition-colors hover:bg-red-50 hover:text-red-800 dark:text-red-400 dark:hover:bg-red-900/20"
                title="Clear all"
              >
                <TrashIcon className="h-4 w-4" />
              </button>
            </>
          )}
          <button
            onClick={onClose}
            className="rounded-lg p-2 text-gray-400 transition-colors hover:bg-gray-100 hover:text-gray-600 dark:hover:bg-gray-700 dark:hover:text-gray-300"
            aria-label="Close"
          >
            <XMarkIcon className="h-5 w-5" />
          </button>
        </div>
      </div>

      {/* Notification List */}
      <div className="scrollbar-thin flex-1 overflow-y-auto">
        {!notifications || notifications.length === 0 ? (
          <div className="px-4 py-12 text-center text-gray-500 dark:text-gray-400">
            <BellIcon className="mx-auto mb-3 h-12 w-12 text-gray-300 dark:text-gray-600" />
            <p className="text-sm font-medium">No notifications yet</p>
            <p className="mt-1 text-xs text-gray-400">You're all caught up!</p>
          </div>
        ) : (
          <div className="divide-y divide-gray-100 dark:divide-gray-700">
            {notifications.map((notification) => (
              <NotificationItem
                key={notification.id}
                notification={notification}
                onMarkAsRead={onMarkAsRead}
                onDelete={deleteNotification}
              />
            ))}
          </div>
        )}
      </div>

      {/* Footer */}
      {notifications && notifications.length > 0 && (
        <div className="flex items-center justify-between border-t border-gray-200 bg-gray-50 px-4 py-3 dark:border-gray-700 dark:bg-gray-800">
          <span className="text-xs text-gray-400 dark:text-gray-500">
            {notifications.length} notification
            {notifications.length !== 1 ? "s" : ""}
          </span>
          <button
            className="text-xs font-medium text-gray-500 transition-colors hover:text-red-500 dark:text-gray-400 dark:hover:text-red-400"
            onClick={() => {
              clearNotifications();
              onClose();
            }}
          >
            Clear all
          </button>
        </div>
      )}
    </div>
  );
};

// BellIcon fallback if not imported
const BellIcon = ({ className }) => (
  <svg
    className={className}
    fill="none"
    viewBox="0 0 24 24"
    stroke="currentColor"
  >
    <path
      strokeLinecap="round"
      strokeLinejoin="round"
      strokeWidth={2}
      d="M15 17h5l-1.405-1.405A2.032 2.032 0 0118 14.158V11a6.002 6.002 0 00-4-5.659V5a2 2 0 10-4 0v.341C7.67 6.165 6 8.388 6 11v3.159c0 .538-.214 1.055-.595 1.436L4 17h5m6 0v1a3 3 0 11-6 0v-1m6 0H9"
    />
  </svg>
);

export default NotificationDropdown;
