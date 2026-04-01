import React from "react";

const DEFAULT_GLOW_COLOR = "#207ba7";

export function GlassCard({
  children,
  className = "",
  glowColor = DEFAULT_GLOW_COLOR,
  onClick,
  id,
}) {
  return (
    <div
      id={id}
      onClick={onClick}
      className={`relative overflow-hidden rounded-2xl bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-800 shadow-sm ${className}`}
      style={{ boxShadow: `0 0 0 1px ${glowColor}10` }}
    >
      {children}
    </div>
  );
}
