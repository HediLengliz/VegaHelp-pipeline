import React from "react";

const STATUS_STYLES = {
  retired: "bg-red-100 dark:bg-red-900/30 text-red-600 dark:text-red-400",
  inactive: "bg-red-100 dark:bg-red-900/30 text-red-600 dark:text-red-400",
  active:
    "bg-green-100 dark:bg-green-900/30 text-green-700 dark:text-green-400",
  deployed:
    "bg-green-100 dark:bg-green-900/30 text-green-700 dark:text-green-400",
  stock: "bg-blue-100 dark:bg-blue-900/30 text-blue-700 dark:text-blue-400",
  maintenance:
    "bg-amber-100 dark:bg-amber-900/30 text-amber-700 dark:text-amber-400",
  default: "bg-gray-100 dark:bg-gray-800 text-gray-500 dark:text-gray-400",
};

function resolveStyle(status) {
  const s = status.toLowerCase();
  if (s.includes("retir") || s.includes("inact")) return STATUS_STYLES.retired;
  if (s.includes("active") || s.includes("deployed"))
    return STATUS_STYLES.active;
  if (s.includes("stock")) return STATUS_STYLES.stock;
  if (s.includes("maint")) return STATUS_STYLES.maintenance;
  return STATUS_STYLES.default;
}

export function StatusBadge({ status = "" }) {
  const bg = resolveStyle(status);
  return (
    <span
      className={`inline-flex items-center whitespace-nowrap rounded-full px-2 py-0.5 text-[11px] font-semibold ${bg}`}
    >
      {status || "Unknown"}
    </span>
  );
}
