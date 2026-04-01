import React from "react";

export function ChartTip({ active, payload, label }) {
  if (!active || !payload?.length) return null;
  return (
    <div className="bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-700 rounded-xl shadow-xl p-3 text-sm">
      {label && (
        <p className="text-gray-500 dark:text-gray-400 text-xs mb-1">{label}</p>
      )}
      {payload.map((entry, i) => (
        <div key={i} className="flex items-center gap-2">
          <div
            className="w-2 h-2 rounded-full"
            style={{ background: entry.color }}
          />
          <span className="text-gray-900 dark:text-white font-semibold">
            {entry.name}: {entry.value}
          </span>
        </div>
      ))}
    </div>
  );
}
