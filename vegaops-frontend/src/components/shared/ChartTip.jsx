import React from "react";

export function ChartTip({ active, payload, label }) {
  if (!active || !payload?.length) return null;
  return (
    <div className="rounded-xl border border-gray-200 bg-white p-3 text-sm shadow-xl dark:border-gray-700 dark:bg-gray-900">
      {label && (
        <p className="mb-1 text-xs text-gray-500 dark:text-gray-400">{label}</p>
      )}
      {payload.map((entry, i) => (
        <div key={i} className="flex items-center gap-2">
          <div
            className="h-2 w-2 rounded-full"
            style={{ background: entry.color }}
          />
          <span className="font-semibold text-gray-900 dark:text-white">
            {entry.name}: {entry.value}
          </span>
        </div>
      ))}
    </div>
  );
}
