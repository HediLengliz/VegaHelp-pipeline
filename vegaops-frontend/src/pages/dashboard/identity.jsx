import React, { useState, useEffect, useCallback, useMemo } from "react";
import { useNavigate } from "react-router-dom";
import { useCompany } from "@/contexts/CompanyContext";
import { companyService } from "@/services/companyService";
import {
  Typography,
  Avatar,
  Button,
  Chip,
  Spinner,
  Alert,
  IconButton,
  Dialog,
  DialogHeader,
  DialogBody,
  DialogFooter,
  Input,
  Menu,
  MenuHandler,
  MenuList,
  MenuItem,
  Checkbox,
} from "@material-tailwind/react";
import {
  PencilIcon,
  TrashIcon,
  ShieldCheckIcon,
  ExclamationTriangleIcon,
  UserGroupIcon,
  CheckCircleIcon,
  XCircleIcon,
  ClockIcon,
  LockClosedIcon,
  EyeIcon,
  UserPlusIcon,
  LockOpenIcon,
  KeyIcon,
  CloudArrowDownIcon,
  MagnifyingGlassIcon,
  EllipsisHorizontalIcon,
  NoSymbolIcon,
  UserCircleIcon,
  ArrowPathIcon,
  BuildingOfficeIcon,
  CpuChipIcon,
} from "@heroicons/react/24/solid";
import {
  LinkAdDialog,
  UnlinkAdDialog,
  AdStatusDialog,
} from "@/components/admin/IdentityDialogs";
import { AddUserWizard } from "@/components/admin/AddUserWizard";
import { adUserService } from "@/services/adUserService";
import { identityService } from "@/services/identityService";
import {
  PieChart,
  Pie,
  Cell,
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip as RechartsTooltip,
  Legend,
  RadialBarChart,
  RadialBar,
  LineChart,
  Line,
} from "recharts";
import { useUsers } from "@/hooks/useUsers";
import { useNotifications } from "@/contexts/NotificationContext";
import { formatDistanceToNow } from "@/utils/dateUtils";
import { toast } from "react-hot-toast";

// Color constants for consistent theming
const COLORS = {
  primary: "#06b6d4",
  secondary: "#3b82f6",
  success: "#10b981",
  warning: "#f59e0b",
  danger: "#ef4444",
  info: "#0ea5e9",
  purple: "#8b5cf6",
  pink: "#ec4899",
};

// Animated Counter Component
function AnimatedCounter({ value, duration = 1000, prefix = "", suffix = "" }) {
  const [count, setCount] = useState(0);

  useEffect(() => {
    const prefersReducedMotion =
      typeof window !== "undefined" &&
      window.matchMedia &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    if (prefersReducedMotion) {
      setCount(value);
      return;
    }

    let startTime;
    let animationFrame;

    const animate = (timestamp) => {
      if (!startTime) startTime = timestamp;
      const progress = Math.min((timestamp - startTime) / duration, 1);
      const easeOutQuart = 1 - Math.pow(1 - progress, 4);
      setCount(Math.floor(easeOutQuart * value));

      if (progress < 1) {
        animationFrame = requestAnimationFrame(animate);
      }
    };

    animationFrame = requestAnimationFrame(animate);
    return () => cancelAnimationFrame(animationFrame);
  }, [value, duration]);

  return <span>{prefix}{count}{suffix}</span>;
}

// Lightweight Card Component (no backdrop-blur)
function GlassCard({ children, className = "", glowColor = COLORS.primary }) {
  return (
    <div
      className={`relative overflow-hidden rounded-2xl
        bg-white dark:bg-gray-900
        border border-gray-200 dark:border-gray-800
        shadow-lg ${className}`}
    >
      {children}
    </div>
  );
}

// Stat Card Component
function StatCard({ title, value, icon: Icon, color, subtitle, delay = 0 }) {
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    const timer = setTimeout(() => setMounted(true), delay);
    return () => clearTimeout(timer);
  }, [delay]);

  return (
    <GlassCard>
      <div className={`p-6 transition-all duration-500 ${mounted ? "opacity-100 translate-y-0" : "opacity-0 translate-y-4"}`}>
        <div className="flex items-start justify-between">
          <div className="flex-1">
            <Typography variant="small" className="font-medium text-gray-500 dark:text-gray-400 mb-1">
              {title}
            </Typography>
            <Typography variant="h3" className="font-bold text-gray-900 dark:text-white mb-1">
              <AnimatedCounter value={value} />
            </Typography>
            {subtitle && (
              <Typography variant="small" className="text-gray-500 dark:text-gray-500">
                {subtitle}
              </Typography>
            )}
          </div>
          <div
            className="w-12 h-12 rounded-xl flex items-center justify-center"
            style={{ backgroundColor: `${color}20` }}
          >
            <Icon className="w-6 h-6" style={{ color }} />
          </div>
        </div>
        <div className="mt-4 h-1 bg-gray-200 dark:bg-gray-700 rounded-full overflow-hidden">
          <div
            className="h-full rounded-full transition-all duration-1000 ease-out"
            style={{
              width: mounted ? "100%" : "0%",
              backgroundColor: color,
              transitionDelay: `${delay + 200}ms`
            }}
          />
        </div>
      </div>
    </GlassCard>
  );
}

// ── Security Score Card ────────────────────────────────────────────────────────
function SecurityScoreCard({ securityScore, securityRadialData, mounted, chartFilter, chartUsers }) {
  const [hovered, setHovered] = useState(null);
  const [expanded, setExpanded] = useState(false);

  const grade = securityScore >= 90 ? 'A+' : securityScore >= 80 ? 'A' : securityScore >= 70 ? 'B'
    : securityScore >= 60 ? 'C' : securityScore >= 50 ? 'D' : 'F';

  const scoreColor = securityScore >= 80 ? COLORS.success
    : securityScore >= 65 ? COLORS.warning
    : securityScore >= 50 ? '#f97316'
    : COLORS.danger;

  const scoreLabel = securityScore >= 80 ? 'Excellent'
    : securityScore >= 65 ? 'Good'
    : securityScore >= 50 ? 'Fair'
    : 'At Risk';

  const METRIC_META = {
    Active:   {
      icon: CheckCircleIcon,
      desc: 'Accounts currently enabled',
      hint: 'Disabled accounts lower your score',
      users: chartUsers.filter(u => u.enabled !== false).length,
      weight: '33%',
    },
    Verified: {
      icon: ShieldCheckIcon,
      desc: 'Email addresses verified',
      hint: 'Unverified emails are a phishing risk',
      users: chartUsers.filter(u => u.emailVerified).length,
      weight: '33%',
    },
    MFA: {
      icon: LockClosedIcon,
      desc: 'Multi-factor authentication enabled',
      hint: 'MFA prevents 99% of account takeovers',
      users: chartUsers.filter(u => u.mfaEnabled).length,
      weight: '33%',
    },
  };

  const filterLabel = chartFilter === 'all' ? 'All users' : chartFilter === 'staff' ? 'Staff only' : 'Microsoft users';
  const totalUsers = chartUsers.length;

  return (
    <GlassCard className={`transition-all duration-500 delay-200 ${mounted ? "opacity-100 translate-y-0" : "opacity-0 translate-y-4"} overflow-visible`}>

      {/* Top gradient accent */}
      <div className={`absolute top-0 left-0 right-0 h-1 rounded-t-2xl bg-gradient-to-r`}
        style={{ background: `linear-gradient(90deg, ${scoreColor}cc, ${scoreColor}44)` }} />

      {/* Header */}
      <div className="px-6 pt-5 pb-3 flex items-center justify-between">
        <div>
          <div className="flex items-center gap-2">
            <ShieldCheckIcon className="w-4 h-4" style={{ color: scoreColor }} />
            <Typography variant="h6" className="font-bold text-gray-900 dark:text-white">Security Score</Typography>
          </div>
          <Typography variant="small" className="text-gray-400 dark:text-gray-500 text-xs mt-0.5 ml-6">
            {filterLabel} · {totalUsers} account{totalUsers !== 1 ? 's' : ''}
          </Typography>
        </div>
        <div className="flex items-center gap-2">
          <span
            className="text-xs font-bold px-2.5 py-1 rounded-full"
            style={{ backgroundColor: `${scoreColor}18`, color: scoreColor, border: `1px solid ${scoreColor}40` }}
          >
            {scoreLabel}
          </span>
          <span
            className="text-sm font-black px-2 py-0.5 rounded-lg"
            style={{ backgroundColor: `${scoreColor}20`, color: scoreColor }}
            title="Letter grade"
          >
            {grade}
          </span>
        </div>
      </div>

      <div className="px-5 pb-5">
        {/* Flat score display */}
        <div className="flex items-center gap-4 mb-4">
          {/* Big number */}
          <div className="shrink-0 w-16 h-16 rounded-2xl flex flex-col items-center justify-center"
            style={{ backgroundColor: `${scoreColor}15`, border: `2px solid ${scoreColor}30` }}>
            <span className="text-2xl font-black leading-none tabular-nums" style={{ color: scoreColor }}>
              <AnimatedCounter value={mounted ? securityScore : 0} />
            </span>
            <span className="text-[9px] font-bold text-gray-400 dark:text-gray-500 uppercase tracking-wider mt-0.5">/ 100</span>
          </div>

          {/* Flat bar + labels */}
          <div className="flex-1 min-w-0">
            {/* Zone labels */}
            <div className="flex justify-between text-[9px] font-semibold mb-1 px-0.5">
              <span style={{ color: COLORS.danger }}>At Risk</span>
              <span style={{ color: '#f97316' }}>Fair</span>
              <span style={{ color: COLORS.warning }}>Good</span>
              <span style={{ color: COLORS.success }}>Excellent</span>
            </div>

            {/* Track */}
            <div className="relative h-3 rounded-full overflow-hidden bg-gray-100 dark:bg-gray-800">
              {/* Segmented background zones */}
              <div className="absolute inset-0 flex">
                <div className="h-full" style={{ width: '50%', background: `${COLORS.danger}20` }} />
                <div className="h-full" style={{ width: '15%', background: `${'#f97316'}20` }} />
                <div className="h-full" style={{ width: '15%', background: `${COLORS.warning}20` }} />
                <div className="h-full" style={{ width: '20%', background: `${COLORS.success}20` }} />
              </div>
              {/* Fill */}
              <div
                className="absolute left-0 top-0 h-full rounded-full transition-all duration-1000 ease-out"
                style={{
                  width: mounted ? `${securityScore}%` : '0%',
                  background: `linear-gradient(90deg, ${COLORS.danger}, ${scoreColor})`,
                  boxShadow: `0 0 8px ${scoreColor}60`,
                  transitionDelay: '200ms',
                }}
              />
              {/* Threshold ticks */}
              {[50, 65, 80].map(t => (
                <div key={t} className="absolute top-0 bottom-0 w-px"
                  style={{ left: `${t}%`, backgroundColor: 'rgba(255,255,255,0.5)' }} />
              ))}
            </div>

            {/* Tick labels */}
            <div className="flex text-[9px] text-gray-400 dark:text-gray-600 mt-0.5 px-0.5" style={{ position: 'relative', height: 12 }}>
              {[0, 50, 65, 80, 100].map(t => (
                <span key={t} className="absolute" style={{ left: `${t}%`, transform: 'translateX(-50%)' }}>{t}</span>
              ))}
            </div>
          </div>
        </div>

        {/* Context hint */}
        <div className="mb-3 rounded-xl px-3 py-2 text-xs flex items-center justify-between"
          style={{ backgroundColor: `${scoreColor}0d`, border: `1px solid ${scoreColor}25` }}>
          <span className="text-gray-500 dark:text-gray-400">Avg of 3 security pillars</span>
          <span className="font-bold" style={{ color: scoreColor }}>
            {securityScore < 80 ? `+${80 - securityScore} pts to reach Good` : 'Target reached ✓'}
          </span>
        </div>

        {/* Interactive metric rows */}
        <div className="space-y-2">
          {securityRadialData.map((item, i) => {
            const meta = METRIC_META[item.name] || {};
            const MetaIcon = meta.icon || ShieldCheckIcon;
            const isHov = hovered === i;
            const userCount = meta.users ?? 0;
            const missing = totalUsers - userCount;

            return (
              <div
                key={i}
                className="rounded-xl px-3 py-2.5 cursor-default select-none transition-all duration-200"
                style={{
                  backgroundColor: isHov ? `${item.fill}12` : 'rgba(0,0,0,0)',
                  border: `1px solid ${isHov ? item.fill + '40' : 'transparent'}`,
                  transform: isHov ? 'translateX(2px)' : 'none',
                }}
                onMouseEnter={() => setHovered(i)}
                onMouseLeave={() => setHovered(null)}
              >
                {/* Row header */}
                <div className="flex items-center justify-between mb-2">
                  <div className="flex items-center gap-2">
                    <div className="w-6 h-6 rounded-lg flex items-center justify-center shrink-0"
                      style={{ backgroundColor: `${item.fill}20` }}>
                      <MetaIcon className="w-3.5 h-3.5" style={{ color: item.fill }} />
                    </div>
                    <div>
                      <span className="text-xs font-bold text-gray-800 dark:text-gray-200">{item.name}</span>
                      <span className={`ml-1.5 text-[10px] text-gray-400 dark:text-gray-500 transition-opacity duration-200 ${isHov ? 'opacity-100' : 'opacity-0'}`}>
                        {meta.desc}
                      </span>
                    </div>
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    <span className="text-xs font-extrabold tabular-nums" style={{ color: item.fill }}>
                      {item.value}%
                    </span>
                  </div>
                </div>

                {/* Progress bar */}
                <div className="h-2 rounded-full overflow-hidden" style={{ backgroundColor: `${item.fill}15` }}>
                  <div
                    className="h-full rounded-full transition-all duration-700 ease-out"
                    style={{
                      width: mounted ? `${item.value}%` : '0%',
                      background: `linear-gradient(90deg, ${item.fill}99, ${item.fill})`,
                      transitionDelay: `${i * 120 + 400}ms`,
                      boxShadow: isHov ? `0 0 10px ${item.fill}60` : 'none',
                    }}
                  />
                </div>

                {/* Expanded detail on hover */}
                <div className={`overflow-hidden transition-all duration-200 ${isHov ? 'max-h-12 opacity-100 mt-2' : 'max-h-0 opacity-0'}`}>
                  <div className="flex items-center justify-between text-[10px]">
                    <span className="text-gray-400 dark:text-gray-500">{meta.hint}</span>
                    <div className="flex items-center gap-2 shrink-0 ml-2">
                      <span className="font-semibold" style={{ color: item.fill }}>{userCount} ✓</span>
                      {missing > 0 && (
                        <span className="text-red-400 font-semibold">{missing} missing</span>
                      )}
                    </div>
                  </div>
                </div>
              </div>
            );
          })}
        </div>

        {/* Expandable info */}
        <button
          className="mt-3 w-full text-center text-[10px] text-gray-400 dark:text-gray-500 hover:text-gray-600 dark:hover:text-gray-300 transition-colors duration-150 flex items-center justify-center gap-1"
          onClick={() => setExpanded(v => !v)}
        >
          <span>{expanded ? '▲ Less info' : '▼ How is this calculated?'}</span>
        </button>
        {expanded && (
          <div className="mt-2 rounded-xl border border-gray-200 dark:border-gray-700 bg-gray-50 dark:bg-gray-800/50 p-3 text-[10px] text-gray-500 dark:text-gray-400 space-y-1">
            <p>Score = <span className="font-semibold text-gray-700 dark:text-gray-300">(Active% + Verified% + MFA%) ÷ 3</span></p>
            <p>Each pillar is weighted equally at <span className="font-semibold">33.3%</span>.</p>
            <p className="pt-1 border-t border-gray-200 dark:border-gray-700">
              Grades: <span style={{ color: COLORS.success }}>A ≥80</span> · <span style={{ color: COLORS.warning }}>B 65–79</span> · <span style={{ color: '#f97316' }}>C 50–64</span> · <span style={{ color: COLORS.danger }}>F &lt;50</span>
            </p>
          </div>
        )}
      </div>
    </GlassCard>
  );
}

// Custom Tooltip for Charts
function CustomTooltip({ active, payload, label }) {
  if (active && payload && payload.length) {
    return (
      <div className="bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-lg shadow-xl p-3">
        {label && (
          <p className="text-gray-900 dark:text-white font-medium mb-2">{label}</p>
        )}
        {payload.map((entry, index) => (
          <div key={index} className="flex items-center gap-2 text-sm">
            <div
              className="w-3 h-3 rounded-full"
              style={{ backgroundColor: entry.color || entry.payload?.color }}
            />
            <span className="text-gray-600 dark:text-gray-400">{entry.name}:</span>
            <span className="text-gray-900 dark:text-white font-semibold">
              {entry.value?.toLocaleString?.() || entry.value}
            </span>
          </div>
        ))}
      </div>
    );
  }
  return null;
}

// Action Progress Dialog — modern, lightweight, dark/light adaptive
function ActionProgressDialog({ open, onClose, title, loading, success, error, details }) {
  if (!open) return null;
  return (
    <div className="fixed inset-0 z-[300] flex items-center justify-center p-4 bg-black/40 backdrop-blur-[2px]" onClick={() => !loading && onClose()}>
      <div
        className="w-full max-w-sm rounded-2xl bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-700 shadow-2xl overflow-hidden"
        onClick={e => e.stopPropagation()}
      >
        {/* Header */}
        <div className={`px-5 py-4 flex items-center gap-3 border-b ${
          loading ? 'border-gray-100 dark:border-gray-800' :
          success ? 'border-emerald-100 dark:border-emerald-900/30 bg-emerald-50/50 dark:bg-emerald-900/10' :
                    'border-red-100 dark:border-red-900/30 bg-red-50/50 dark:bg-red-900/10'
        }`}>
          {loading ? (
            <div className="w-8 h-8 rounded-xl bg-cyan-50 dark:bg-cyan-900/30 flex items-center justify-center shrink-0">
              <Spinner className="h-4 w-4 text-cyan-500" />
            </div>
          ) : success ? (
            <div className="w-8 h-8 rounded-xl bg-emerald-100 dark:bg-emerald-900/40 flex items-center justify-center shrink-0">
              <CheckCircleIcon className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
            </div>
          ) : (
            <div className="w-8 h-8 rounded-xl bg-red-100 dark:bg-red-900/40 flex items-center justify-center shrink-0">
              <XCircleIcon className="w-4 h-4 text-red-600 dark:text-red-400" />
            </div>
          )}
          <p className={`font-semibold text-sm ${
            loading ? 'text-gray-800 dark:text-gray-100' :
            success ? 'text-emerald-700 dark:text-emerald-300' : 'text-red-700 dark:text-red-300'
          }`}>{title}</p>
        </div>

        {/* Body */}
        <div className="px-5 py-5">
          {loading && (
            <div className="flex flex-col items-center gap-4">
              <div className="w-full h-1.5 bg-gray-100 dark:bg-gray-800 rounded-full overflow-hidden">
                <div className="h-full bg-gradient-to-r from-cyan-400 to-blue-500 rounded-full animate-pulse" style={{ width: '65%' }} />
              </div>
              <p className="text-xs text-gray-500 dark:text-gray-400">Processing request…</p>
            </div>
          )}
          {!loading && success && (
            <div className="space-y-3">
              <p className="text-sm text-gray-600 dark:text-gray-300">Operation completed successfully.</p>
              {details?.length > 0 && (
                <div className="rounded-xl border border-gray-100 dark:border-gray-800 divide-y divide-gray-100 dark:divide-gray-800">
                  {details.map((item, i) => (
                    <div key={i} className="flex justify-between items-center px-4 py-2.5">
                      <span className="text-xs text-gray-500 dark:text-gray-400">{item.label}</span>
                      <span className="text-xs font-semibold text-gray-800 dark:text-gray-200">{item.value}</span>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}
          {!loading && error && (
            <p className="text-sm text-gray-600 dark:text-gray-300">{error}</p>
          )}
        </div>

        {/* Footer */}
        {!loading && (
          <div className="px-5 pb-4 flex justify-end">
            <button
              onClick={onClose}
              className={`px-5 py-2 rounded-xl text-sm font-semibold transition-colors ${
                success
                  ? 'bg-emerald-500 hover:bg-emerald-600 text-white'
                  : 'bg-red-500 hover:bg-red-600 text-white'
              }`}
            >
              Close
            </button>
          </div>
        )}
      </div>
    </div>
  );
}

// User Actions Menu Component - Optimized with React.memo
const AzureAdActionsMenu = React.memo(({
  adUser,
  onEdit,
  onDelete,
  onAddToStaff,
  onAddToCompany,
  onLock,
  onUnlock,
  onResetPassword,
  onResetMfa,
  onGetStatus,
  onTerminateSessions,
  onRestoreSession,
  loading,
}) => {
  const isEnabled = adUser.accountEnabled !== false;
  return (
    <Menu placement="left-start">
      <MenuHandler>
        <IconButton variant="text" size="sm" className="text-gray-500 hover:text-blue-600 dark:text-gray-400 dark:hover:text-blue-400 transition-colors">
          <EllipsisHorizontalIcon className="w-5 h-5" />
        </IconButton>
      </MenuHandler>
      <MenuList className="bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 shadow-xl min-w-[220px]">
        {/* Edit */}
        <MenuItem className="flex items-center gap-2 text-gray-700 dark:text-gray-200 hover:bg-gray-100 dark:hover:bg-gray-700 transition-all" onClick={onEdit}>
          <PencilIcon className="w-4 h-4 text-cyan-500" />Edit User
        </MenuItem>
        <hr className="my-1 border-gray-100 dark:border-gray-700" />
        {/* Add to Company */}
        <MenuItem className="flex items-center gap-2 text-gray-700 dark:text-gray-200 hover:bg-indigo-50 dark:hover:bg-indigo-900/20 transition-all" onClick={onAddToCompany} disabled={loading}>
          <BuildingOfficeIcon className="w-4 h-4 text-indigo-500" />Add to Company
        </MenuItem>
        {/* Add to Staff */}
        <MenuItem className="flex items-center gap-2 text-gray-700 dark:text-gray-200 hover:bg-cyan-50 dark:hover:bg-cyan-900/20 transition-all" onClick={onAddToStaff} disabled={loading}>
          <UserPlusIcon className="w-4 h-4 text-cyan-600" />Add to Staff
        </MenuItem>
        <hr className="my-1 border-gray-100 dark:border-gray-700" />
        {/* Lock / Unlock */}
        {isEnabled ? (
          <MenuItem className="flex items-center gap-2 text-amber-600 hover:bg-amber-50 dark:hover:bg-amber-900/20 transition-all" onClick={onLock} disabled={loading}>
            <NoSymbolIcon className="w-4 h-4" />{loading ? 'Locking…' : 'Lock Account'}
          </MenuItem>
        ) : (
          <MenuItem className="flex items-center gap-2 text-green-600 hover:bg-green-50 dark:hover:bg-green-900/20 transition-all" onClick={onUnlock} disabled={loading}>
            <LockOpenIcon className="w-4 h-4" />{loading ? 'Unlocking…' : 'Unlock Account'}
          </MenuItem>
        )}
        {/* Reset Password */}
        <MenuItem className="flex items-center gap-2 text-gray-700 dark:text-gray-200 hover:bg-purple-50 dark:hover:bg-purple-900/20 transition-all" onClick={onResetPassword} disabled={loading}>
          <KeyIcon className="w-4 h-4 text-purple-500" />Reset Password
        </MenuItem>
        {/* Reset MFA */}
        <MenuItem className="flex items-center gap-2 text-gray-700 dark:text-gray-200 hover:bg-orange-50 dark:hover:bg-orange-900/20 transition-all" onClick={onResetMfa} disabled={loading}>
          <ArrowPathIcon className="w-4 h-4 text-orange-500" />Reset MFA
        </MenuItem>
        {/* Get Status */}
        <MenuItem className="flex items-center gap-2 text-gray-700 dark:text-gray-200 hover:bg-blue-50 dark:hover:bg-blue-900/20 transition-all" onClick={onGetStatus} disabled={loading}>
          <MagnifyingGlassIcon className="w-4 h-4 text-blue-500" />Get User Status
        </MenuItem>
        <hr className="my-1 border-gray-100 dark:border-gray-700" />
        {/* Terminate Sessions */}
        <MenuItem className="flex items-center gap-2 text-red-600 hover:bg-red-50 dark:hover:bg-red-900/20 transition-all" onClick={onTerminateSessions} disabled={loading}>
          <LockClosedIcon className="w-4 h-4" />Terminate Sessions
        </MenuItem>
        {/* Restore Session */}
        <MenuItem className="flex items-center gap-2 text-emerald-600 hover:bg-emerald-50 dark:hover:bg-emerald-900/20 transition-all" onClick={onRestoreSession} disabled={loading}>
          <LockOpenIcon className="w-4 h-4" />Restore Session
        </MenuItem>
        <hr className="my-1 border-gray-100 dark:border-gray-700" />
        {/* Delete */}
        <MenuItem className="flex items-center gap-2 text-red-600 hover:bg-red-50 dark:hover:bg-red-900/20 transition-all" onClick={onDelete}>
          <TrashIcon className="w-4 h-4" />Delete User
        </MenuItem>
      </MenuList>
    </Menu>
  );
});

const UserActionsMenu = React.memo(({
  user,
  onEdit,
  onDelete,
  onLockAccount,
  onUnlockAccount,
  onGetStatus,
  onResetPassword,
  onSyncAD,
  onResetMfa,
  onRemoveAdSync,
  loading
}) => {
  const isEnabled = user.enabled !== false;
  const isAdLinked = !!user.adLinked || !!user.adUsername;

  return (
    <Menu placement="left-start">
      <MenuHandler>
        <IconButton
          variant="text"
          size="sm"
          className="text-gray-500 hover:text-cyan-600 dark:text-gray-400 dark:hover:text-cyan-400 transition-colors duration-150"
        >
          <EllipsisHorizontalIcon className="w-5 h-5" />
        </IconButton>
      </MenuHandler>
      <MenuList className="bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 shadow-xl min-w-[200px]">
        {/* Edit */}
        <MenuItem
          className="flex items-center gap-2 text-gray-700 dark:text-gray-200 hover:bg-gray-100 dark:hover:bg-gray-700 transition-all duration-150"
          onClick={onEdit}
        >
          <PencilIcon className="w-4 h-4 text-cyan-500" />
          Edit User
        </MenuItem>

        {/* Unlock Account */}
        {!isEnabled && (
          <MenuItem
            className="flex items-center gap-2 text-green-600 hover:bg-green-50 dark:hover:bg-green-900/20 transition-all duration-150"
            onClick={onUnlockAccount}
            disabled={loading}
          >
            <LockOpenIcon className="w-4 h-4" />
            {loading ? "Unlocking..." : "Unlock Account"}
          </MenuItem>
        )}

        {/* Lock Account */}
        {isEnabled && (
          <MenuItem
            className="flex items-center gap-2 text-amber-600 hover:bg-amber-50 dark:hover:bg-amber-900/20 transition-all duration-150"
            onClick={onLockAccount}
            disabled={loading}
          >
            <NoSymbolIcon className="w-4 h-4" />
            {loading ? "Locking..." : "Lock Account"}
          </MenuItem>
        )}

        {/* Get AD Status */}
        <MenuItem
          className="flex items-center gap-2 text-gray-700 dark:text-gray-200 hover:bg-blue-50 dark:hover:bg-blue-900/20 transition-all duration-150"
          onClick={onGetStatus}
          disabled={loading}
        >
          <MagnifyingGlassIcon className="w-4 h-4 text-blue-500" />
          Get AD Status
        </MenuItem>

        {/* Reset Password */}
        <MenuItem
          className="flex items-center gap-2 text-gray-700 dark:text-gray-200 hover:bg-purple-50 dark:hover:bg-purple-900/20 transition-all duration-150"
          onClick={onResetPassword}
          disabled={loading}
        >
          <KeyIcon className="w-4 h-4 text-purple-500" />
          Reset Password
        </MenuItem>

        {/* Sync AD */}
        <MenuItem
          className="flex items-center gap-2 text-gray-700 dark:text-gray-200 hover:bg-green-50 dark:hover:bg-green-900/20 transition-all duration-150"
          onClick={onSyncAD}
          disabled={loading}
        >
          <CloudArrowDownIcon className="w-4 h-4 text-green-500" />
          Sync AD Info
        </MenuItem>

        {/* Reset MFA */}
        <MenuItem
          className="flex items-center gap-2 text-gray-700 dark:text-gray-200 hover:bg-orange-50 dark:hover:bg-orange-900/20 transition-all duration-150"
          onClick={onResetMfa}
          disabled={loading}
        >
          <ArrowPathIcon className="w-4 h-4 text-orange-500" />
          Reset MFA
        </MenuItem>

        {/* Remove AD Sync */}
        {isAdLinked && (
          <MenuItem
            className="flex items-center gap-2 text-gray-700 dark:text-gray-200 hover:bg-red-50 dark:hover:bg-red-900/20 transition-all duration-150"
            onClick={onRemoveAdSync}
            disabled={loading}
          >
            <XCircleIcon className="w-4 h-4 text-red-400" />
            Remove AD Sync
          </MenuItem>
        )}

        <hr className="my-1 border-gray-200 dark:border-gray-700" />

        {/* Delete */}
        <MenuItem
          className="flex items-center gap-2 text-red-600 hover:bg-red-50 dark:hover:bg-red-900/20 transition-all duration-150"
          onClick={onDelete}
        >
          <TrashIcon className="w-4 h-4" />
          Delete User
        </MenuItem>
      </MenuList>
    </Menu>
  );
}, (prevProps, nextProps) => {
  return prevProps.user.enabled === nextProps.user.enabled &&
         prevProps.user.adLinked === nextProps.user.adLinked &&
         prevProps.loading === nextProps.loading;
});

export function Identity() {
  const {
    users,
    loading,
    error,
    deleteUser,
    refreshUsers,
    getUserStatus,
    unlockAccount,
    lockAccount,
    syncAdInfo,
    createUser,
    updateUser,
    syncUsersFromUserService,
    syncUsersFromAD,
  } = useUsers();

  const { selectedCompany } = useCompany();
  const { addNotification } = useNotifications();
  const navigate = useNavigate();

  const [companyUsers, setCompanyUsers] = useState([]);
  const [loadingCompanyUsers, setLoadingCompanyUsers] = useState(false);
  const [companyUsersError, setCompanyUsersError] = useState(null);

  const [mounted, setMounted] = useState(false);
  const [actionLoading, setActionLoading] = useState({});
  const [syncingUsers, setSyncingUsers] = useState(false);
  const [syncingFromAD, setSyncingFromAD] = useState(false);

  // Dialog states
  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false);
  const [userToDelete, setUserToDelete] = useState(null);
  const [deleting, setDeleting] = useState(false);
  const [adStatusDialogOpen, setAdStatusDialogOpen] = useState(false);
  const [selectedUserForStatus, setSelectedUserForStatus] = useState(null);


  // User form dialog states
  const [userFormOpen, setUserFormOpen] = useState(false);
  const [userToEdit, setUserToEdit] = useState(null);
  const [savingUser, setSavingUser] = useState(false);
  const [formData, setFormData] = useState({
    username: '',
    email: '',
    firstName: '',
    lastName: '',
    role: 'USER',
    enabled: true
  });

  // AD Operation dialog states
  const [linkAdDialogOpen, setLinkAdDialogOpen] = useState(false);
  const [unlinkAdDialogOpen, setUnlinkAdDialogOpen] = useState(false);
  const [selectedUserForAd, setSelectedUserForAd] = useState(null);

  // Action Progress Dialog state
  const [actionDialog, setActionDialog] = useState({
    open: false,
    title: '',
    loading: false,
    success: false,
    error: null,
    details: [],
  });

  // Company "Add Staff" wizard state
  const [addCompanyUserOpen, setAddCompanyUserOpen] = useState(false);

  // Company user modify dialog state
  const [companyUserEditOpen, setCompanyUserEditOpen] = useState(false);
  const [companyUserToEdit, setCompanyUserToEdit] = useState(null);
  const [savingCompanyUser, setSavingCompanyUser] = useState(false);
  const [companyUserEditForm, setCompanyUserEditForm] = useState({
    displayName: '',
    department: '',
    jobTitle: '',
  });

  // Company user delete dialog state
  const [companyUserDeleteOpen, setCompanyUserDeleteOpen] = useState(false);
  const [companyUserToDelete, setCompanyUserToDelete] = useState(null);
  const [deletingCompanyUser, setDeletingCompanyUser] = useState(false);

  // Microsoft user action dialogs
  const [msUserEditOpen, setMsUserEditOpen] = useState(false);
  const [msUserToEdit, setMsUserToEdit] = useState(null);
  const [savingMsUser, setSavingMsUser] = useState(false);
  const [msUserEditForm, setMsUserEditForm] = useState({ firstName: '', lastName: '', role: 'USER' });

  const [msUserDeleteOpen, setMsUserDeleteOpen] = useState(false);
  const [msUserToDelete, setMsUserToDelete] = useState(null);
  const [deletingMsUser, setDeletingMsUser] = useState(false);

  // Azure AD table action loading state
  const [azureActionLoading, setAzureActionLoading] = useState({});

  // Add to Company modal state
  const [addToCompanyOpen, setAddToCompanyOpen] = useState(false);
  const [addToCompanyAdUser, setAddToCompanyAdUser] = useState(null);
  const [addToCompanyLoading, setAddToCompanyLoading] = useState(false);
  const [addToCompanySelectedId, setAddToCompanySelectedId] = useState('');
  const [allCompanies, setAllCompanies] = useState([]);
  const [loadingAllCompanies, setLoadingAllCompanies] = useState(false);

  // Chart filter: 'all' | 'staff' | 'microsoft'
  const [chartFilter, setChartFilter] = useState('all');

  // User table tab: 'staff' | 'veganext' | 'azure' | 'company'
  const [userTableTab, setUserTableTab] = useState('staff');
  const [userSearch, setUserSearch] = useState('');

  // Azure AD users (from identity service)
  const [azureAdUsers, setAzureAdUsers] = useState([]);
  const [loadingAzureUsers, setLoadingAzureUsers] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  // Load Azure AD users once on mount
  useEffect(() => {
    setLoadingAzureUsers(true);
    adUserService.listAdUsers()
      .then((res) => {
        const list = Array.isArray(res?.data) ? res.data : [];
        setAzureAdUsers(list);
      })
      .catch(() => {})
      .finally(() => setLoadingAzureUsers(false));
  }, []);

  // Load all companies once on mount (used by Add to Company modal)
  useEffect(() => {
    setLoadingAllCompanies(true);
    companyService.listCompanies()
      .then(res => {
        const list = Array.isArray(res?.data) ? res.data : (res?.data?.content || res?.data?.data || []);
        setAllCompanies(Array.isArray(list) ? list : []);
      })
      .catch(() => {})
      .finally(() => setLoadingAllCompanies(false));
  }, []);

  // Switch table tab when company selection changes
  useEffect(() => {
    if (selectedCompany) {
      setUserTableTab('company');
    } else {
      setUserTableTab(prev => prev === 'company' ? 'staff' : prev);
    }
  }, [selectedCompany?.id]);

  // Auto-refresh every 15 seconds (silent — no loading spinner)
  useEffect(() => {
    const interval = setInterval(() => {
      refreshUsers({ silent: true });
    }, 15000);
    return () => clearInterval(interval);
  }, [refreshUsers]);

  // Fetch users for the selected company — reset immediately on switch for instant feedback
  useEffect(() => {
    if (!selectedCompany) {
      setCompanyUsers([]);
      setCompanyUsersError(null);
      return;
    }
    setCompanyUsers([]);           // clear stale data right away
    setCompanyUsersError(null);
    setLoadingCompanyUsers(true);
    companyService.getCompanyUsers(selectedCompany.id)
      .then(res => {
        const list = res.data?.content || res.data?.data || res.data || [];
        setCompanyUsers(Array.isArray(list) ? list : []);
      })
      .catch(err => setCompanyUsersError(err.response?.data?.message || err.message || 'Failed to load company users'))
      .finally(() => setLoadingCompanyUsers(false));
  }, [selectedCompany?.id]); // depend on ID only so object reference changes don't cause double-fetch

  const openActionDialog = useCallback((title) => {
    setActionDialog({ open: true, title, loading: true, success: false, error: null, details: [] });
  }, []);

  const closeActionDialog = useCallback(() => {
    setActionDialog(prev => ({ ...prev, open: false }));
  }, []);

  // Memoize all callback handlers
  const handleDeleteClick = useCallback((user) => {
    setUserToDelete(user);
    setDeleteDialogOpen(true);
  }, []);

  const handleConfirmDelete = useCallback(async () => {
    if (!userToDelete) return;
    setDeleting(true);
    try {
      await deleteUser(userToDelete.id);
      addNotification({ type: 'warning', title: 'User Deleted', message: `Staff user "${userToDelete.username}" was permanently deleted.`, priority: 'high' });
      setDeleteDialogOpen(false);
      setUserToDelete(null);
    } catch (error) {
      console.error("Failed to delete user:", error);
    } finally {
      setDeleting(false);
    }
  }, [userToDelete, deleteUser, addNotification]);

  const handleUnlockAccount = useCallback(async (user) => {
    const identifier = user.username || user.email || user.userPrincipalName || user.id;
    const displayName = user.username || identifier;

    // Optimistic update - mark as loading immediately
    setActionLoading(prev => ({ ...prev, [user.id]: true }));

    // Non-blocking notification - don't wait for dialog animation
    requestAnimationFrame(() => {
      openActionDialog(`Unlocking Account: ${displayName}`);
    });

    try {
      const result = await unlockAccount(identifier, displayName);
      addNotification({ type: 'user', title: 'Account Unlocked', message: `${displayName}'s account was unlocked successfully.`, priority: 'normal' });
      setActionDialog(prev => ({
        ...prev,
        loading: false,
        success: true,
        details: [
          { label: "User", value: displayName },
          { label: "Operation", value: "Account Unlocked" },
          { label: "Status", value: "Active" },
        ],
      }));
    } catch (err) {
      setActionDialog(prev => ({
        ...prev,
        loading: false,
        error: err.response?.data?.message || err.message || "Failed to unlock account",
      }));
    } finally {
      setActionLoading(prev => ({ ...prev, [user.id]: false }));
    }
  }, [unlockAccount, openActionDialog]);

  const handleLockAccount = useCallback(async (user) => {
    const identifier = user.username || user.email || user.userPrincipalName || user.id;
    const displayName = user.username || identifier;

    // Optimistic update - mark as loading immediately
    setActionLoading(prev => ({ ...prev, [user.id]: true }));

    // Non-blocking notification - don't wait for dialog animation
    requestAnimationFrame(() => {
      openActionDialog(`Locking Account: ${displayName}`);
    });

    try {
      await lockAccount(identifier, displayName);
      addNotification({ type: 'error', title: 'Account Locked', message: `${displayName}'s account was locked.`, priority: 'high' });
      setActionDialog(prev => ({
        ...prev,
        loading: false,
        success: true,
        details: [
          { label: "User", value: displayName },
          { label: "Operation", value: "Account Locked" },
          { label: "Status", value: "Disabled" },
        ],
      }));
    } catch (err) {
      setActionDialog(prev => ({
        ...prev,
        loading: false,
        error: err.response?.data?.message || err.message || "Failed to lock account",
      }));
    } finally {
      setActionLoading(prev => ({ ...prev, [user.id]: false }));
    }
  }, [lockAccount, openActionDialog]);

  const handleOpenAdStatus = useCallback((user) => {
    setSelectedUserForStatus(user);
    setAdStatusDialogOpen(true);
  }, []);

  const handleResetPasswordClick = useCallback((user) => {
    const params = new URLSearchParams({
      userId: user.id,
      username: user.username || user.email || user.id,
      displayName: user.displayName || user.username || user.email || user.id,
    });
    navigate(`/dashboard/identity/reset-password?${params.toString()}`);
  }, [navigate]);

  const handleLinkAd = useCallback((user) => {
    setSelectedUserForAd(user);
    setLinkAdDialogOpen(true);
  }, []);

  const handleUnlinkAd = useCallback((user) => {
    setSelectedUserForAd(user);
    setUnlinkAdDialogOpen(true);
  }, []);

  const handleAdOperationSuccess = useCallback(() => {
    refreshUsers({ silent: true });
    toast.success('Operation completed successfully');
  }, [refreshUsers]);

  const handleOpenUserForm = useCallback((user = null) => {
    if (user) {
      setUserToEdit(user);
      setFormData({
        username: user.username || '',
        email: user.email || '',
        firstName: user.firstName || '',
        lastName: user.lastName || '',
        role: user.role || 'USER',
        enabled: user.enabled !== false
      });
    } else {
      setUserToEdit(null);
      setFormData({
        username: '',
        email: '',
        firstName: '',
        lastName: '',
        role: 'USER',
        enabled: true
      });
    }
    setUserFormOpen(true);
  }, []);

  const handleCloseUserForm = useCallback(() => {
    setUserFormOpen(false);
    setUserToEdit(null);
    setFormData({
      username: '',
      email: '',
      firstName: '',
      lastName: '',
      role: 'USER',
      enabled: true
    });
  }, []);

  const handleSaveUser = useCallback(async () => {
    setSavingUser(true);
    try {
      if (userToEdit) {
        await updateUser(userToEdit.id, formData);
        addNotification({ type: 'user', title: 'User Updated', message: `Staff user "${userToEdit.username}" was updated.`, priority: 'normal' });
      } else {
        await createUser(formData);
        addNotification({ type: 'user', title: 'User Created', message: `New staff user "${formData.username}" was created.`, priority: 'normal' });
      }
      handleCloseUserForm();
    } catch (error) {
      console.error('Failed to save user:', error);
    } finally {
      setSavingUser(false);
    }
  }, [userToEdit, formData, createUser, updateUser, handleCloseUserForm, addNotification]);

  const handleSyncAD = useCallback(async (user) => {
    const displayName = user.username || user.email || user.id;
    const isLinked = !!(user.adLinked || user.adUsername || user.adObjectGuid);
    openActionDialog(isLinked ? `Syncing AD Info: ${displayName}` : `Creating & Syncing AD: ${displayName}`);
    setActionLoading(prev => ({ ...prev, [user.id]: true }));
    try {
      let details = [{ label: 'User', value: displayName }];
      if (!isLinked) {
        // Create user in Azure AD first
        const nameParts = displayName.split(' ');
        await identityService.createFullAzureAdUser({
          displayName,
          userPrincipalName: user.email,
          firstName: nameParts[0] || user.username || '',
          lastName: nameParts.slice(1).join(' ') || '',
          department: user.department || '',
          jobTitle: user.role || 'Staff',
          appRole: user.role || 'USER',
        });
        details.push({ label: 'Azure AD', value: 'Account Created' });
        // Refresh azure users list
        adUserService.listAdUsers().then(res => {
          const list = Array.isArray(res?.data) ? res.data : [];
          setAzureAdUsers(list);
        }).catch(() => {});
      }
      const result = await syncAdInfo(user.id, displayName);
      addNotification({ type: 'user', title: isLinked ? 'AD Info Synced' : 'AD Account Created & Synced', message: `Azure AD synced for ${displayName}.`, priority: 'normal' });
      if (result?.message) details.push({ label: 'Source', value: result.message.replace('AD info synced successfully via ', '') });
      details.push({ label: 'Operation', value: isLinked ? 'AD Info Synced' : 'Created & Synced to Azure AD' });
      setActionDialog(prev => ({ ...prev, loading: false, success: true, details }));
    } catch (err) {
      setActionDialog(prev => ({
        ...prev,
        loading: false,
        error: err.response?.data?.message || err.message || 'Failed to sync AD info',
      }));
    } finally {
      setActionLoading(prev => ({ ...prev, [user.id]: false }));
    }
  }, [syncAdInfo, openActionDialog, addNotification]);

  const handleSyncUsers = useCallback(async () => {
    setSyncingUsers(true);
    try {
      await syncUsersFromUserService();
    } finally {
      setSyncingUsers(false);
    }
  }, [syncUsersFromUserService]);

  const handleSyncFromAD = useCallback(async () => {
    setSyncingFromAD(true);
    try {
      await syncUsersFromAD();
    } finally {
      setSyncingFromAD(false);
    }
  }, [syncUsersFromAD]);

  // ── Azure AD table action helpers ────────────────────────────────────────
  const setAzureLoading = useCallback((id, val) =>
    setAzureActionLoading(prev => ({ ...prev, [id]: val })), []);

  const handleAzureLock = useCallback(async (adUser) => {
    const identifier = adUser.userPrincipalName || adUser.mail || adUser.id;
    const displayName = adUser.displayName || identifier;
    setAzureLoading(adUser.id, true);
    openActionDialog(`Locking Account: ${displayName}`);
    try {
      await identityService.lockAccount(identifier);
      addNotification({ type: 'warning', title: 'Account Locked', message: `${displayName}'s Azure AD account was locked.`, priority: 'high' });
      setActionDialog(prev => ({ ...prev, loading: false, success: true, details: [{ label: 'User', value: displayName }, { label: 'Operation', value: 'Account Locked' }] }));
      setAzureAdUsers(prev => prev.map(u => u.id === adUser.id ? { ...u, accountEnabled: false } : u));
    } catch (err) {
      setActionDialog(prev => ({ ...prev, loading: false, error: err.response?.data?.message || err.message || 'Failed to lock account' }));
    } finally {
      setAzureLoading(adUser.id, false);
    }
  }, [openActionDialog, addNotification, setAzureLoading]);

  const handleAzureUnlock = useCallback(async (adUser) => {
    const identifier = adUser.userPrincipalName || adUser.mail || adUser.id;
    const displayName = adUser.displayName || identifier;
    setAzureLoading(adUser.id, true);
    openActionDialog(`Unlocking Account: ${displayName}`);
    try {
      await identityService.unlockAccount({ userIdentifier: identifier });
      addNotification({ type: 'user', title: 'Account Unlocked', message: `${displayName}'s Azure AD account was unlocked.`, priority: 'normal' });
      setActionDialog(prev => ({ ...prev, loading: false, success: true, details: [{ label: 'User', value: displayName }, { label: 'Operation', value: 'Account Unlocked' }] }));
      setAzureAdUsers(prev => prev.map(u => u.id === adUser.id ? { ...u, accountEnabled: true } : u));
    } catch (err) {
      setActionDialog(prev => ({ ...prev, loading: false, error: err.response?.data?.message || err.message || 'Failed to unlock account' }));
    } finally {
      setAzureLoading(adUser.id, false);
    }
  }, [openActionDialog, addNotification, setAzureLoading]);

  const handleAzureResetPassword = useCallback(async (adUser) => {
    const identifier = adUser.userPrincipalName || adUser.mail || adUser.id;
    const displayName = adUser.displayName || identifier;
    setAzureLoading(adUser.id, true);
    openActionDialog(`Resetting Password: ${displayName}`);
    try {
      const result = await identityService.resetPassword({ userIdentifier: identifier });
      addNotification({ type: 'user', title: 'Password Reset', message: `Temporary password sent for ${displayName}.`, priority: 'high' });
      setActionDialog(prev => ({ ...prev, loading: false, success: true, details: [
        { label: 'User', value: displayName },
        { label: 'Temp Password', value: result?.temporaryPassword || '(sent via email)' },
        { label: 'Action Required', value: 'Change on next login' },
      ]}));
    } catch (err) {
      setActionDialog(prev => ({ ...prev, loading: false, error: err.response?.data?.message || err.message || 'Failed to reset password' }));
    } finally {
      setAzureLoading(adUser.id, false);
    }
  }, [openActionDialog, addNotification, setAzureLoading]);

  const handleAzureResetMfa = useCallback(async (adUser) => {
    const identifier = adUser.userPrincipalName || adUser.mail || adUser.id;
    const displayName = adUser.displayName || identifier;
    setAzureLoading(adUser.id, true);
    openActionDialog(`Resetting MFA: ${displayName}`);
    try {
      await identityService.resetMfa({ userIdentifier: identifier });
      addNotification({ type: 'user', title: 'MFA Reset', message: `MFA reset for ${displayName}. User must re-enroll on next login.`, priority: 'high' });
      setActionDialog(prev => ({ ...prev, loading: false, success: true, details: [
        { label: 'User', value: displayName },
        { label: 'Operation', value: 'MFA Reset' },
        { label: 'Next Step', value: 'User must re-enroll MFA on next login' },
      ]}));
    } catch (err) {
      setActionDialog(prev => ({ ...prev, loading: false, error: err.response?.data?.message || err.message || 'Failed to reset MFA' }));
    } finally {
      setAzureLoading(adUser.id, false);
    }
  }, [openActionDialog, addNotification, setAzureLoading]);

  const handleAzureGetStatus = useCallback(async (adUser) => {
    const identifier = adUser.userPrincipalName || adUser.mail || adUser.id;
    const displayName = adUser.displayName || identifier;
    setAzureLoading(adUser.id, true);
    openActionDialog(`Getting Status: ${displayName}`);
    try {
      const s = await identityService.getUserStatus(identifier);
      const fmt = (iso) => {
        if (!iso) return null;
        try { return new Date(iso).toLocaleString('en-GB', { day: '2-digit', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' }); }
        catch { return iso; }
      };
      const details = [
        { label: 'Display Name',    value: s?.displayName || displayName },
        { label: 'User Principal Name', value: s?.userPrincipalName || identifier },
        { label: 'Object ID',       value: s?.objectGuid || adUser.id || '—' },
        { label: 'User Type',       value: s?.userType || adUser.userType || 'Member' },
        { label: 'Account Status',  value: s?.enabled === false ? '🔴 Disabled' : '🟢 Enabled' },
        { label: 'Identity / Tenant', value: s?.tenantDomain || adUser.userPrincipalName?.split('@')[1] || '—' },
        { label: 'Department',      value: s?.department || adUser.department || '—' },
        { label: 'Job Title',       value: s?.title || adUser.jobTitle || '—' },
        { label: 'Created',         value: fmt(s?.createdDateTime) || '—' },
        { label: 'Password Last Set', value: fmt(s?.passwordLastSet) || '—' },
        ...(s?.lastLogon ? [{ label: 'Last Sign-In', value: fmt(s.lastLogon) }] : []),
      ];
      setActionDialog(prev => ({ ...prev, loading: false, success: true, details }));
    } catch (err) {
      setActionDialog(prev => ({ ...prev, loading: false, error: err.response?.data?.message || err.message || 'Failed to get status' }));
    } finally {
      setAzureLoading(adUser.id, false);
    }
  }, [openActionDialog, setAzureLoading]);

  const handleAzureTerminateSessions = useCallback(async (adUser) => {
    const identifier = adUser.userPrincipalName || adUser.mail || adUser.id;
    const displayName = adUser.displayName || identifier;
    setAzureLoading(adUser.id, true);
    openActionDialog(`Terminating Sessions: ${displayName}`);
    try {
      await identityService.terminateAllSessions(identifier);
      // Notify all admins
      addNotification({ type: 'warning', title: 'Sessions Terminated', message: `All sessions terminated for ${displayName}.`, priority: 'high' });
      // Send WebSocket/notification to the target user
      try {
        await import('@/services/notificationService').then(m => m.default.sendNotification({
          type: 'SESSION_TERMINATED',
          recipientIdentifier: identifier,
          subject: 'Sessions Terminated by Administrator',
          content: `Your sessions have been terminated by an administrator. Please contact your admin to restore access.`,
          priority: 'high',
          metadata: { eventType: 'SESSION_TERMINATED', terminatedBy: 'admin' },
        }));
      } catch { /* non-blocking */ }
      setActionDialog(prev => ({ ...prev, loading: false, success: true, details: [
        { label: 'User', value: displayName },
        { label: 'Operation', value: 'All Sessions Terminated' },
        { label: 'Effect', value: 'User must re-authenticate' },
      ]}));
    } catch (err) {
      setActionDialog(prev => ({ ...prev, loading: false, error: err.response?.data?.message || err.message || 'Failed to terminate sessions' }));
    } finally {
      setAzureLoading(adUser.id, false);
    }
  }, [openActionDialog, addNotification, setAzureLoading]);

  const handleAzureRestoreSession = useCallback(async (adUser) => {
    const identifier = adUser.userPrincipalName || adUser.mail || adUser.id;
    const displayName = adUser.displayName || identifier;
    setAzureLoading(adUser.id, true);
    openActionDialog(`Restoring Session: ${displayName}`);
    try {
      await identityService.restoreSession(identifier);
      addNotification({ type: 'user', title: 'Session Restored', message: `Session access restored for ${displayName}. User has been notified.`, priority: 'normal' });
      setActionDialog(prev => ({ ...prev, loading: false, success: true, details: [
        { label: 'User', value: displayName },
        { label: 'Operation', value: 'Session Restored' },
        { label: 'Status', value: 'User can now re-authenticate' },
      ]}));
    } catch (err) {
      setActionDialog(prev => ({ ...prev, loading: false, error: err.response?.data?.message || err.message || 'Failed to restore session' }));
    } finally {
      setAzureLoading(adUser.id, false);
    }
  }, [openActionDialog, addNotification, setAzureLoading]);

  const buildAdUserDto = (adUser) => {
    const displayName = adUser.displayName || adUser.userPrincipalName || '?';
    const nameParts = displayName.split(' ');
    return {
      firstName: nameParts[0] || '',
      lastName: nameParts.slice(1).join(' ') || '',
      email: adUser.mail || adUser.userPrincipalName || '',
      username: (adUser.mail || adUser.userPrincipalName || '').split('@')[0] || adUser.id,
      enabled: adUser.accountEnabled !== false,
      adUsername: adUser.userPrincipalName || adUser.mail || '',
      adObjectGuid: adUser.id || null,
      adDisplayName: adUser.displayName || null,
      adDepartment: adUser.department || null,
      adJobTitle: adUser.jobTitle || null,
    };
  };

  const handleAzureAddToStaff = useCallback(async (adUser) => {
    const displayName = adUser.displayName || adUser.userPrincipalName || '?';
    const dto = buildAdUserDto(adUser);
    setAzureLoading(adUser.id, true);
    openActionDialog(`Adding to Staff: ${displayName}`);
    try {
      await identityService.addAzureAdUserToStaff(dto);
      // Send welcome email with default password
      try {
        const { default: notificationService } = await import('@/services/notificationService');
        await notificationService.sendEmail({
          to: dto.email,
          subject: 'Welcome to VegaOps — Verify Your Account',
          body: `Hello ${displayName},\n\nYour VegaOps staff account has been created.\n\nUsername: ${dto.username}\nTemporary Password: AZErty123\n\nPlease log in and change your password immediately.\n\nVegaOps Team`,
        });
      } catch (_) { /* email failure is non-blocking */ }
      addNotification({ type: 'user', title: 'Added to Staff', message: `${displayName} was added as a staff account.`, priority: 'normal' });
      setActionDialog(prev => ({ ...prev, loading: false, success: true, details: [
        { label: 'User', value: displayName },
        { label: 'Username', value: dto.username },
        { label: 'Role', value: 'Staff (User)' },
        { label: 'Default Password', value: 'AZErty123 — user notified to reset' },
      ]}));
      await refreshUsers({ silent: true });
    } catch (err) {
      setActionDialog(prev => ({ ...prev, loading: false, error: err.response?.data?.message || err.message || 'Failed to add to staff' }));
    } finally {
      setAzureLoading(adUser.id, false);
    }
  }, [openActionDialog, addNotification, setAzureLoading, refreshUsers]);

  const handleAzureAddToCompany = useCallback((adUser) => {
    setAddToCompanyAdUser(adUser);
    if (selectedCompany) {
      // Auto-use the already selected company — just open with it pre-selected
      setAddToCompanySelectedId(selectedCompany.id);
    } else {
      setAddToCompanySelectedId('');
    }
    setAddToCompanyOpen(true);
  }, [selectedCompany]);

  const handleConfirmAddToCompany = useCallback(async () => {
    if (!addToCompanyAdUser || !addToCompanySelectedId) return;
    const adUser = addToCompanyAdUser;
    const companyId = addToCompanySelectedId;
    const company = allCompanies.find(c => c.id === companyId) || selectedCompany;
    const companyName = company?.displayName || company?.name || companyId;
    const displayName = adUser.displayName || adUser.userPrincipalName || '?';
    const dto = buildAdUserDto(adUser);
    setAddToCompanyLoading(true);
    try {
      await identityService.addAzureAdUserToStaff(dto, companyId);
      // Send welcome email
      try {
        const { default: notificationService } = await import('@/services/notificationService');
        await notificationService.sendEmail({
          to: dto.email,
          subject: 'Welcome to VegaOps — Verify Your Account',
          body: `Hello ${displayName},\n\nYour VegaOps account has been created and linked to company: ${companyName}.\n\nUsername: ${dto.username}\nTemporary Password: AZErty123\n\nPlease log in and change your password immediately.\n\nVegaOps Team`,
        });
      } catch (_) { /* non-blocking */ }
      addNotification({ type: 'user', title: 'Added to Company', message: `${displayName} added to ${companyName}.`, priority: 'normal' });
      setAddToCompanyOpen(false);
      setAddToCompanyAdUser(null);
      await refreshUsers({ silent: true });
      // Refresh company users if the added company is currently selected
      if (selectedCompany?.id === companyId) {
        companyService.getCompanyUsers(companyId)
          .then(res => setCompanyUsers(Array.isArray(res?.data) ? res.data : (res?.data?.content || [])))
          .catch(() => {});
      }
    } catch (err) {
      addNotification({ type: 'error', title: 'Error', message: err.response?.data?.message || err.message || 'Failed to add to company', priority: 'high' });
    } finally {
      setAddToCompanyLoading(false);
    }
  }, [addToCompanyAdUser, addToCompanySelectedId, allCompanies, selectedCompany, addNotification, refreshUsers]);

  const handleResetMfa = useCallback(async (user) => {
    const identifier = user.username || user.email || user.userPrincipalName || user.id;
    const displayName = user.username || identifier;
    openActionDialog(`Resetting MFA: ${displayName}`);
    setActionLoading(prev => ({ ...prev, [user.id]: true }));
    try {
      await identityService.resetMfa({ userIdentifier: identifier });
      addNotification({ type: 'user', title: 'MFA Reset', message: `MFA reset for ${displayName}. User must re-enroll on next login.`, priority: 'high' });
      setActionDialog(prev => ({
        ...prev,
        loading: false,
        success: true,
        details: [
          { label: 'User', value: displayName },
          { label: 'Operation', value: 'MFA Reset' },
          { label: 'Next Step', value: 'User must re-enroll MFA on next login' },
        ],
      }));
    } catch (err) {
      setActionDialog(prev => ({
        ...prev,
        loading: false,
        error: err.response?.data?.message || err.message || 'Failed to reset MFA',
      }));
    } finally {
      setActionLoading(prev => ({ ...prev, [user.id]: false }));
    }
  }, [openActionDialog, addNotification]);

  const handleRemoveAdSync = useCallback(async (user) => {
    const displayName = user.username || user.email || user.id;
    openActionDialog(`Removing AD Sync: ${displayName}`);
    setActionLoading(prev => ({ ...prev, [user.id]: true }));
    try {
      await identityService.unlinkAdAccount(user.id);
      addNotification({ type: 'warning', title: 'AD Sync Removed', message: `Azure AD sync unlinked for ${displayName}.`, priority: 'normal' });
      setActionDialog(prev => ({
        ...prev,
        loading: false,
        success: true,
        details: [
          { label: 'User', value: displayName },
          { label: 'Operation', value: 'AD Sync Removed' },
          { label: 'Status', value: 'Azure AD link removed' },
        ],
      }));
      refreshUsers({ silent: true });
    } catch (err) {
      setActionDialog(prev => ({
        ...prev,
        loading: false,
        error: err.response?.data?.message || err.message || 'Failed to remove AD sync',
      }));
    } finally {
      setActionLoading(prev => ({ ...prev, [user.id]: false }));
    }
  }, [openActionDialog, addNotification, refreshUsers]);

  // ── Company user handlers ────────────────────────────────────────────────────

  const handleOpenCompanyUserEdit = useCallback((user) => {
    setCompanyUserToEdit(user);
    setCompanyUserEditForm({
      displayName: user.displayName || user.username || '',
      department: user.department || '',
      jobTitle: user.jobTitle || '',
    });
    setCompanyUserEditOpen(true);
  }, []);

  const handleCloseCompanyUserEdit = useCallback(() => {
    setCompanyUserEditOpen(false);
    setCompanyUserToEdit(null);
    setCompanyUserEditForm({ displayName: '', department: '', jobTitle: '' });
  }, []);

  const handleSaveCompanyUser = useCallback(async () => {
    if (!companyUserToEdit) return;
    const adId = companyUserToEdit.id; // Azure AD object ID
    setSavingCompanyUser(true);
    try {
      await adUserService.updateAdUser(adId, companyUserEditForm);
      addNotification({
        type: 'user',
        title: 'User Updated',
        message: `${companyUserToEdit.displayName || companyUserToEdit.username} was updated.`,
        priority: 'normal',
      });
      // Refresh company users list
      setCompanyUsers([]);
      setLoadingCompanyUsers(true);
      companyService.getCompanyUsers(selectedCompany.id)
        .then(res => {
          const list = res.data?.content || res.data?.data || res.data || [];
          setCompanyUsers(Array.isArray(list) ? list : []);
        })
        .catch(err => setCompanyUsersError(err.response?.data?.message || err.message || 'Failed to load'))
        .finally(() => setLoadingCompanyUsers(false));
      handleCloseCompanyUserEdit();
    } catch (err) {
      console.error('Failed to update company user:', err);
      toast.error(err.response?.data?.message || err.message || 'Failed to update user');
    } finally {
      setSavingCompanyUser(false);
    }
  }, [companyUserToEdit, companyUserEditForm, selectedCompany, addNotification, handleCloseCompanyUserEdit]);

  const handleOpenCompanyUserDelete = useCallback((user) => {
    setCompanyUserToDelete(user);
    setCompanyUserDeleteOpen(true);
  }, []);

  const handleConfirmCompanyUserDelete = useCallback(async () => {
    if (!companyUserToDelete) return;
    const adId = companyUserToDelete.id;
    setDeletingCompanyUser(true);
    try {
      await adUserService.deleteAdUser(adId);
      addNotification({
        type: 'warning',
        title: 'User Deleted',
        message: `${companyUserToDelete.displayName || companyUserToDelete.username} was deleted from Azure AD.`,
        priority: 'high',
      });
      setCompanyUsers(prev => prev.filter(u => u.id !== adId));
      setCompanyUserDeleteOpen(false);
      setCompanyUserToDelete(null);
    } catch (err) {
      console.error('Failed to delete company user:', err);
      toast.error(err.response?.data?.message || err.message || 'Failed to delete user');
    } finally {
      setDeletingCompanyUser(false);
    }
  }, [companyUserToDelete, addNotification]);

  // ── Microsoft user handlers ──────────────────────────────────────────────────

  const MS_ROLE_OPTIONS = [
    { value: 'IT_SUPPORT',  label: 'IT Support',        jobTitle: 'IT Support' },
    { value: 'ADMIN',       label: 'Admin',              jobTitle: 'Administrator' },
    { value: 'SUPER_ADMIN', label: 'SuperOps Admin',     jobTitle: 'Super Administrator' },
    { value: 'USER',        label: 'User',               jobTitle: 'User' },
  ];

  const handleOpenMsUserEdit = useCallback((user) => {
    setMsUserToEdit(user);
    setMsUserEditForm({
      firstName: user.firstName || '',
      lastName: user.lastName || '',
      role: user.role || 'USER',
    });
    setMsUserEditOpen(true);
  }, []);

  const handleSaveMsUser = useCallback(async () => {
    if (!msUserToEdit) return;
    setSavingMsUser(true);
    try {
      // 1. Update VegaOps User Service
      await updateUser(msUserToEdit.id, {
        firstName: msUserEditForm.firstName,
        lastName: msUserEditForm.lastName,
        role: msUserEditForm.role,
      });

      // 2. Sync jobTitle + displayName to Azure AD (best-effort — uses providerId = Azure AD Object ID)
      if (msUserToEdit.providerId) {
        const roleOption = MS_ROLE_OPTIONS.find(r => r.value === msUserEditForm.role);
        const displayName = [msUserEditForm.firstName, msUserEditForm.lastName].filter(Boolean).join(' ')
          || msUserToEdit.username;
        try {
          await adUserService.updateAdUser(msUserToEdit.providerId, {
            jobTitle: roleOption?.jobTitle || msUserEditForm.role,
            displayName,
          });
        } catch (adErr) {
          console.warn('Azure AD profile update failed (non-blocking):', adErr.message);
        }
      }

      addNotification({ type: 'user', title: 'User Updated', message: `Microsoft user "${msUserToEdit.email}" updated and synced to Azure AD.`, priority: 'normal' });
      setMsUserEditOpen(false);
      setMsUserToEdit(null);
    } catch (err) {
      console.error('Failed to update Microsoft user:', err);
      toast.error(err.response?.data?.message || err.message || 'Failed to update user');
    } finally {
      setSavingMsUser(false);
    }
  }, [msUserToEdit, msUserEditForm, updateUser, addNotification]);

  const handleOpenMsUserDelete = useCallback((user) => {
    setMsUserToDelete(user);
    setMsUserDeleteOpen(true);
  }, []);

  const handleConfirmMsUserDelete = useCallback(async () => {
    if (!msUserToDelete) return;
    setDeletingMsUser(true);
    try {
      await deleteUser(msUserToDelete.id);
      addNotification({ type: 'warning', title: 'User Deleted', message: `Microsoft user "${msUserToDelete.email}" removed from VegaOps.`, priority: 'high' });
      setMsUserDeleteOpen(false);
      setMsUserToDelete(null);
    } catch (err) {
      console.error('Failed to delete Microsoft user:', err);
      toast.error(err.response?.data?.message || err.message || 'Failed to delete user');
    } finally {
      setDeletingMsUser(false);
    }
  }, [msUserToDelete, deleteUser, addNotification]);

  // Filter to staff accounts (Admins & IT Support) — exclude Microsoft SSO users (shown in separate section)
  const STAFF_ROLES = ['ADMIN', 'SUPERADMIN', 'IT_SUPPORT', 'ROLE_ADMIN', 'ROLE_SUPERADMIN', 'ROLE_IT_SUPPORT'];
  const staffUsers = users?.filter(u => {
    if (u.authProvider === 'MICROSOFT') return false;
    const role = (u.role || '').toUpperCase();
    return STAFF_ROLES.some(r => role.includes(r.replace('ROLE_', '')));
  }) || users || [];

  // ── Cross-category search filter ────────────────────────────────────────────
  const applySearch = (list, q) => {
    if (!q) return list;
    const lq = q.toLowerCase();
    return list.filter(u =>
      [u.username, u.email, u.firstName, u.lastName, u.displayName,
       u.userPrincipalName, u.department, u.jobTitle, u.role, u.adUsername]
        .some(v => v && String(v).toLowerCase().includes(lq))
    );
  };

  // Microsoft / VegaNext users — registered via Microsoft SSO with @veganext.com domain
  const microsoftUsers = (users || []).filter(u =>
    u.authProvider === 'MICROSOFT' && u.email?.toLowerCase().endsWith('@veganext.com')
  );

  // All users (staff + microsoft + regular)
  const allUsers = users || [];

  // Calculate statistics from ALL users
  const weekAgo = new Date();
  weekAgo.setDate(weekAgo.getDate() - 7);
  const stats = {
    total: allUsers.length,
    staff: staffUsers.length,
    microsoftUsers: microsoftUsers.length,
    enabled: allUsers.filter(u => u.enabled !== false).length,
    disabled: allUsers.filter(u => u.enabled === false).length,
    emailVerified: allUsers.filter(u => u.emailVerified).length,
    mfaEnabled: allUsers.filter(u => u.mfaEnabled).length,
    adLinked: allUsers.filter(u => u.adLinked).length,
    recentUsers: allUsers.filter(u => {
      const created = u.createdAt ? new Date(u.createdAt) : null;
      return created && created > weekAgo;
    }).length,
  };

  // Chart filtered dataset
  const chartUsers = chartFilter === 'staff' ? staffUsers
    : chartFilter === 'microsoft' ? microsoftUsers
    : allUsers;

  // User breakdown donut (always uses allUsers for the composition chart)
  const userBreakdownData = [
    { name: 'Staff', value: staffUsers.length, color: COLORS.primary },
    { name: 'Microsoft', value: microsoftUsers.length, color: '#0078d4' },
    { name: 'Others', value: Math.max(0, allUsers.length - staffUsers.length - microsoftUsers.length), color: COLORS.success },
  ].filter(d => d.value > 0);

  // Role distribution (filtered)
  const roleDistribution = chartUsers.reduce((acc, user) => {
    const role = (user.role || 'USER').trim().toUpperCase().replace('ROLE_', '');
    acc[role] = (acc[role] || 0) + 1;
    return acc;
  }, {});

  const ROLE_LABEL = { IT_SUPPORT: 'IT Support', SUPERADMIN: 'Super Admin', ADMIN: 'Admin', USER: 'User', MANAGER: 'Manager' };
  const roleData = Object.entries(roleDistribution)
    .map(([name, value]) => ({
      name: ROLE_LABEL[name] || name,
      rawName: name,
      value,
      color: name.includes('SUPER') ? COLORS.danger
           : name.includes('ADMIN') ? COLORS.warning
           : name.includes('IT') || name.includes('SUPPORT') ? COLORS.info
           : name.includes('MANAGER') ? COLORS.purple
           : COLORS.success,
    }))
    .sort((a, b) => b.value - a.value);

  // Security radial data (filtered, percentages 0-100)
  const total = Math.max(chartUsers.length, 1);
  const activePct  = Math.round((chartUsers.filter(u => u.enabled !== false).length / total) * 100);
  const verifiedPct = Math.round((chartUsers.filter(u => u.emailVerified).length / total) * 100);
  const mfaPct     = Math.round((chartUsers.filter(u => u.mfaEnabled).length / total) * 100);
  const securityScore = Math.round((activePct + verifiedPct + mfaPct) / 3);

  const securityRadialData = [
    { name: 'Active',    value: activePct,   fill: COLORS.success },
    { name: 'Verified',  value: verifiedPct, fill: COLORS.info    },
    { name: 'MFA',       value: mfaPct,      fill: COLORS.purple  },
  ];

  const getRoleColor = (role) => {
    if (!role) return "blue-gray";
    if (role.includes("ADMIN")) return "red";
    if (role.includes("MANAGER")) return "amber";
    if (role.includes("TECH")) return "cyan";
    return "blue";
  };

  // ── Extra chart data ──────────────────────────────────────────────────────────

  const deptSource = selectedCompany ? companyUsers : allUsers;

  const deptDistribution = useMemo(() => {
    const counts = deptSource.reduce((acc, u) => {
      const dept = u.department || 'Unknown';
      acc[dept] = (acc[dept] || 0) + 1;
      return acc;
    }, {});
    return Object.entries(counts).map(([name, value]) => ({ name, value })).sort((a, b) => b.value - a.value).slice(0, 8);
  }, [deptSource]);

  const jobTitleDistribution = useMemo(() => {
    const counts = deptSource.reduce((acc, u) => {
      const title = u.jobTitle || 'Unknown';
      acc[title] = (acc[title] || 0) + 1;
      return acc;
    }, {});
    return Object.entries(counts).map(([name, value]) => ({ name, value })).sort((a, b) => b.value - a.value).slice(0, 8);
  }, [deptSource]);

  const statusChartData = useMemo(() => {
    const source = selectedCompany ? companyUsers : allUsers;
    const active   = source.filter(u => u.enabled !== false || u.status === 'ACTIVE').length;
    const disabled = source.filter(u => u.enabled === false || u.status === 'INACTIVE').length;
    const locked   = source.filter(u => u.status === 'LOCKED').length;
    const unknown  = source.filter(u => !u.status && u.enabled === undefined).length;
    return [
      { name: 'Active',   value: active,   fill: COLORS.success },
      { name: 'Disabled', value: disabled, fill: COLORS.danger  },
      { name: 'Locked',   value: locked,   fill: COLORS.warning },
      { name: 'Unknown',  value: unknown,  fill: '#6b7280'      },
    ].filter(d => d.value > 0);
  }, [selectedCompany, companyUsers, allUsers]);

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-[60vh]">
        <div className="flex flex-col items-center gap-4">
          <Spinner className="h-12 w-12" color="cyan" />
          <Typography variant="small" className="text-gray-500 dark:text-gray-400 font-medium animate-pulse">
            Loading users...
          </Typography>
        </div>
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-6 pb-8">
      {/* Header */}
      <div className={`flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 transition-all duration-500 ${mounted ? "opacity-100 translate-y-0" : "opacity-0 translate-y-4"}`}>
        <div>
          <Typography variant="h4" className="font-bold text-gray-900 dark:text-white">
            User Management
          </Typography>
          <Typography variant="small" className="text-gray-500 dark:text-gray-400 mt-1">
            Manage staff accounts, roles, and permissions
          </Typography>
        </div>
        <div className="flex items-center gap-3">
          <Button
            className="flex items-center gap-2 normal-case"
            style={{ backgroundColor: COLORS.primary }}
            onClick={() => handleOpenUserForm()}
          >
            <UserPlusIcon className="w-4 h-4" />
            Add Staff User
          </Button>
        </div>
      </div>

      {/* Error Alert */}
      {error && (
        <Alert
          color="red"
          className="rounded-xl"
          icon={<ExclamationTriangleIcon className="w-5 h-5" />}
        >
          {error}
        </Alert>
      )}

      {/* Stats Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard
          title="Total Users"
          value={stats.total}
          icon={UserGroupIcon}
          color={COLORS.primary}
          subtitle={`${stats.staff} staff · ${stats.microsoftUsers} Microsoft`}
          delay={100}
        />
        <StatCard
          title="Active Users"
          value={stats.enabled}
          icon={CheckCircleIcon}
          color={COLORS.success}
          subtitle={`${Math.round((stats.enabled / Math.max(stats.total, 1)) * 100)}% of total`}
          delay={200}
        />
        <StatCard
          title="MFA Protected"
          value={stats.mfaEnabled}
          icon={LockClosedIcon}
          color={COLORS.purple}
          subtitle={`${Math.round((stats.mfaEnabled / Math.max(stats.total, 1)) * 100)}% secured`}
          delay={300}
        />
        <StatCard
          title="Email Verified"
          value={stats.emailVerified}
          icon={ShieldCheckIcon}
          color={COLORS.info}
          subtitle={`${Math.round((stats.emailVerified / Math.max(stats.total, 1)) * 100)}% verified`}
          delay={400}
        />
      </div>

      {/* Charts Section */}
      {/* Filter Tabs */}
      <div className={`flex items-center gap-1 p-1 bg-gray-100 dark:bg-gray-800 rounded-xl w-fit transition-all duration-500 ${mounted ? "opacity-100 translate-y-0" : "opacity-0 translate-y-4"}`}>
        {[
          { key: 'all',       label: `All Users (${allUsers.length})` },
          { key: 'staff',     label: `Staff (${staffUsers.length})` },
          { key: 'microsoft', label: `Microsoft (${microsoftUsers.length})` },
        ].map(tab => (
          <button
            key={tab.key}
            onClick={() => setChartFilter(tab.key)}
            className={`px-4 py-1.5 rounded-lg text-sm font-medium transition-all duration-200 ${
              chartFilter === tab.key
                ? 'bg-white dark:bg-gray-700 text-gray-900 dark:text-white shadow-sm'
                : 'text-gray-500 dark:text-gray-400 hover:text-gray-700 dark:hover:text-gray-300'
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">

        {/* Chart 1 — User Breakdown Donut */}
        <GlassCard className={`transition-all duration-500 ${mounted ? "opacity-100 translate-y-0" : "opacity-0 translate-y-4"}`}>
          <div className="px-6 pt-5 pb-3 flex items-center justify-between">
            <div>
              <Typography variant="h6" className="font-bold text-gray-900 dark:text-white">User Breakdown</Typography>
              <Typography variant="small" className="text-gray-400 dark:text-gray-500 text-xs mt-0.5">All registered accounts</Typography>
            </div>
            <div className="w-8 h-8 rounded-xl flex items-center justify-center" style={{ backgroundColor: `${COLORS.primary}20` }}>
              <UserGroupIcon className="w-4 h-4" style={{ color: COLORS.primary }} />
            </div>
          </div>
          <div className="px-6 pb-5">
            <div className="relative">
              <ResponsiveContainer width="100%" height={210}>
                <PieChart>
                  <Pie
                    data={userBreakdownData}
                    cx="50%"
                    cy="48%"
                    innerRadius={58}
                    outerRadius={85}
                    paddingAngle={3}
                    dataKey="value"
                    isAnimationActive
                    animationDuration={900}
                    animationEasing="ease-out"
                    stroke="none"
                  >
                    {userBreakdownData.map((entry, i) => (
                      <Cell key={i} fill={entry.color} />
                    ))}
                  </Pie>
                  <RechartsTooltip
                    content={<CustomTooltip />}
                    cursor={false}
                  />
                </PieChart>
              </ResponsiveContainer>
              {/* Center label */}
              <div className="absolute inset-0 flex flex-col items-center justify-center pointer-events-none" style={{ top: '-10px' }}>
                <span className="text-3xl font-bold text-gray-900 dark:text-white leading-none">
                  <AnimatedCounter value={allUsers.length} />
                </span>
                <span className="text-xs text-gray-400 dark:text-gray-500 mt-1 font-medium">Total</span>
              </div>
            </div>
            {/* Legend */}
            <div className="flex flex-wrap justify-center gap-3 mt-2">
              {userBreakdownData.map((item, i) => (
                <div key={i} className="flex items-center gap-1.5">
                  <div className="w-2.5 h-2.5 rounded-full" style={{ backgroundColor: item.color }} />
                  <span className="text-xs text-gray-500 dark:text-gray-400">{item.name}</span>
                  <span className="text-xs font-semibold text-gray-700 dark:text-gray-300">{item.value}</span>
                </div>
              ))}
            </div>
          </div>
        </GlassCard>

        {/* Chart 2 — Role Distribution (animated horizontal bars) */}
        <GlassCard className={`transition-all duration-500 delay-100 ${mounted ? "opacity-100 translate-y-0" : "opacity-0 translate-y-4"}`}>
          <div className="px-6 pt-5 pb-3 flex items-center justify-between">
            <div>
              <Typography variant="h6" className="font-bold text-gray-900 dark:text-white">Role Distribution</Typography>
              <Typography variant="small" className="text-gray-400 dark:text-gray-500 text-xs mt-0.5">
                {chartFilter === 'all' ? 'All users' : chartFilter === 'staff' ? 'Staff only' : 'Microsoft users'}
              </Typography>
            </div>
            <div className="w-8 h-8 rounded-xl flex items-center justify-center" style={{ backgroundColor: `${COLORS.warning}20` }}>
              <ShieldCheckIcon className="w-4 h-4" style={{ color: COLORS.warning }} />
            </div>
          </div>
          <div className="px-6 pb-5">
            {roleData.length === 0 ? (
              <div className="flex items-center justify-center h-[210px] text-gray-400 dark:text-gray-600 text-sm">No data</div>
            ) : (
              <div className="space-y-3 mt-2">
                {roleData.map((role, i) => (
                  <div key={i}>
                    <div className="flex items-center justify-between mb-1">
                      <span className="text-xs font-medium text-gray-600 dark:text-gray-400">{role.name}</span>
                      <span className="text-xs font-bold text-gray-900 dark:text-white">{role.value}</span>
                    </div>
                    <div className="h-2 bg-gray-100 dark:bg-gray-800 rounded-full overflow-hidden">
                      <div
                        className="h-full rounded-full transition-all duration-700 ease-out"
                        style={{
                          width: mounted ? `${Math.round((role.value / Math.max(chartUsers.length, 1)) * 100)}%` : '0%',
                          backgroundColor: role.color,
                          transitionDelay: `${i * 80 + 200}ms`,
                          boxShadow: `0 0 8px ${role.color}60`,
                        }}
                      />
                    </div>
                  </div>
                ))}
                <div className="pt-3 border-t border-gray-100 dark:border-gray-800 flex items-center justify-between">
                  <span className="text-xs text-gray-400 dark:text-gray-500">Total in view</span>
                  <span className="text-sm font-bold text-gray-900 dark:text-white">
                    <AnimatedCounter value={chartUsers.length} />
                  </span>
                </div>
              </div>
            )}
          </div>
        </GlassCard>

        {/* Chart 3 — Security Score (modern SVG gauge) */}
        <SecurityScoreCard
          securityScore={securityScore}
          securityRadialData={securityRadialData}
          mounted={mounted}
          chartFilter={chartFilter}
          chartUsers={chartUsers}
        />

      </div>



      {/* ── Diversity Charts ──────────────────────────────────────────────── */}
      {(deptDistribution.length > 0 || statusChartData.length > 0 || jobTitleDistribution.length > 0) && (
        <div className="space-y-5">
          {/* Row 1 — Department (bar) + Account Status (donut) */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">

            {/* Department — horizontal bar */}
            <GlassCard className={`transition-all duration-500 delay-150 ${mounted ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-4'}`}>
              <div className="px-6 pt-5 pb-2 flex items-center justify-between">
                <div>
                  <p className="text-sm font-bold text-gray-900 dark:text-white">By Department</p>
                  <p className="text-xs text-gray-400 dark:text-gray-500 mt-0.5">{selectedCompany ? selectedCompany.displayName : 'All users'}</p>
                </div>
                <span className="w-8 h-8 rounded-xl flex items-center justify-center" style={{ backgroundColor: `${COLORS.info}18` }}>
                  <BuildingOfficeIcon className="w-4 h-4" style={{ color: COLORS.info }} />
                </span>
              </div>
              <div className="px-5 pb-5">
                {deptDistribution.length === 0 ? (
                  <div className="flex items-center justify-center h-40 text-gray-400 dark:text-gray-600 text-xs">No department data</div>
                ) : (
                  <div className="space-y-2.5 mt-2">
                    {deptDistribution.slice(0, 8).map((d, i) => {
                      const max = deptDistribution[0]?.value || 1;
                      const pct = Math.round((d.value / max) * 100);
                      const hue = [COLORS.info, COLORS.primary, COLORS.purple, COLORS.success, COLORS.warning, COLORS.cyan, COLORS.danger, '#f472b6'];
                      return (
                        <div key={i}>
                          <div className="flex items-center justify-between mb-1">
                            <span className="text-xs text-gray-600 dark:text-gray-400 truncate max-w-[60%]">{d.name}</span>
                            <span className="text-xs font-semibold text-gray-700 dark:text-gray-300 ml-2">{d.value}</span>
                          </div>
                          <div className="h-2 w-full rounded-full bg-gray-100 dark:bg-gray-800">
                            <div className="h-full rounded-full transition-all duration-700" style={{ width: `${pct}%`, background: hue[i % hue.length] }} />
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            </GlassCard>

            {/* Account Status — donut + legend */}
            <GlassCard className={`transition-all duration-500 delay-200 ${mounted ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-4'}`}>
              <div className="px-6 pt-5 pb-2 flex items-center justify-between">
                <div>
                  <p className="text-sm font-bold text-gray-900 dark:text-white">Account Status</p>
                  <p className="text-xs text-gray-400 dark:text-gray-500 mt-0.5">Active · Disabled · Locked · Unknown</p>
                </div>
                <span className="w-8 h-8 rounded-xl flex items-center justify-center" style={{ backgroundColor: `${COLORS.success}18` }}>
                  <CheckCircleIcon className="w-4 h-4" style={{ color: COLORS.success }} />
                </span>
              </div>
              <div className="px-5 pb-5 flex items-center gap-4">
                <div className="shrink-0" style={{ width: 140, height: 140 }}>
                  <ResponsiveContainer width="100%" height="100%">
                    <PieChart>
                      <Pie data={statusChartData} cx="50%" cy="50%" innerRadius={42} outerRadius={62} paddingAngle={3} dataKey="value" strokeWidth={0}>
                        {statusChartData.map((e, i) => <Cell key={i} fill={e.fill} />)}
                      </Pie>
                      <RechartsTooltip content={<CustomTooltip />} cursor={false} />
                    </PieChart>
                  </ResponsiveContainer>
                </div>
                <div className="flex-1 space-y-2">
                  {statusChartData.map((d, i) => (
                    <div key={i} className="flex items-center justify-between">
                      <div className="flex items-center gap-2">
                        <span className="w-2.5 h-2.5 rounded-full shrink-0" style={{ background: d.fill }} />
                        <span className="text-xs text-gray-600 dark:text-gray-400">{d.name}</span>
                      </div>
                      <span className="text-xs font-bold text-gray-800 dark:text-gray-200">{d.value}</span>
                    </div>
                  ))}
                </div>
              </div>
            </GlassCard>
          </div>

          {/* Row 2 — Job Title (bar) + Diversity line trend placeholder */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">

            {/* Job Title — horizontal bars */}
            <GlassCard className={`transition-all duration-500 delay-250 ${mounted ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-4'}`}>
              <div className="px-6 pt-5 pb-2 flex items-center justify-between">
                <div>
                  <p className="text-sm font-bold text-gray-900 dark:text-white">By Job Title</p>
                  <p className="text-xs text-gray-400 dark:text-gray-500 mt-0.5">{selectedCompany ? selectedCompany.displayName : 'All users'}</p>
                </div>
                <span className="w-8 h-8 rounded-xl flex items-center justify-center" style={{ backgroundColor: `${COLORS.purple}18` }}>
                  <CpuChipIcon className="w-4 h-4" style={{ color: COLORS.purple }} />
                </span>
              </div>
              <div className="px-5 pb-5">
                {jobTitleDistribution.length === 0 ? (
                  <div className="flex items-center justify-center h-40 text-gray-400 dark:text-gray-600 text-xs">No job title data</div>
                ) : (
                  <div className="space-y-2.5 mt-2">
                    {jobTitleDistribution.slice(0, 8).map((d, i) => {
                      const max = jobTitleDistribution[0]?.value || 1;
                      const pct = Math.round((d.value / max) * 100);
                      const purples = ['#a855f7','#8b5cf6','#7c3aed','#c084fc','#6366f1','#818cf8','#d946ef','#e879f9'];
                      return (
                        <div key={i}>
                          <div className="flex items-center justify-between mb-1">
                            <span className="text-xs text-gray-600 dark:text-gray-400 truncate max-w-[60%]">{d.name}</span>
                            <span className="text-xs font-semibold text-gray-700 dark:text-gray-300 ml-2">{d.value}</span>
                          </div>
                          <div className="h-2 w-full rounded-full bg-gray-100 dark:bg-gray-800">
                            <div className="h-full rounded-full transition-all duration-700" style={{ width: `${pct}%`, background: purples[i % purples.length] }} />
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            </GlassCard>

            {/* Diversity Breakdown — pie donut */}
            <GlassCard className={`transition-all duration-500 delay-300 ${mounted ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-4'}`}>
              <div className="px-6 pt-5 pb-2 flex items-center justify-between">
                <div>
                  <p className="text-sm font-bold text-gray-900 dark:text-white">User Diversity</p>
                  <p className="text-xs text-gray-400 dark:text-gray-500 mt-0.5">Staff · Microsoft SSO · Azure AD</p>
                </div>
                <span className="w-8 h-8 rounded-xl flex items-center justify-center" style={{ backgroundColor: `${COLORS.warning}18` }}>
                  <UserGroupIcon className="w-4 h-4" style={{ color: COLORS.warning }} />
                </span>
              </div>
              {(() => {
                const src = selectedCompany ? companyUsers : (users || []);
                const staff  = src.filter(u => !u.userPrincipalName && !u.adObjectGuid).length;
                const ms     = src.filter(u => u.email?.toLowerCase().includes('@veganext.com') || u.userPrincipalName).length;
                const adOnly = src.filter(u => u.adObjectGuid && !u.userPrincipalName).length;
                const other  = Math.max(0, src.length - staff - ms - adOnly);
                const divData = [
                  { name: 'Staff', value: staff, fill: COLORS.primary },
                  { name: 'Microsoft', value: ms, fill: '#0078d4' },
                  { name: 'Azure AD', value: adOnly, fill: COLORS.info },
                  ...(other > 0 ? [{ name: 'Other', value: other, fill: COLORS.success }] : []),
                ].filter(d => d.value > 0);
                return (
                  <div className="px-5 pb-5 flex items-center gap-4">
                    <div className="shrink-0" style={{ width: 140, height: 140 }}>
                      <ResponsiveContainer width="100%" height="100%">
                        <PieChart>
                          <Pie data={divData} cx="50%" cy="50%" innerRadius={42} outerRadius={62} paddingAngle={3} dataKey="value" strokeWidth={0}>
                            {divData.map((e, i) => <Cell key={i} fill={e.fill} />)}
                          </Pie>
                          <RechartsTooltip content={<CustomTooltip />} cursor={false} />
                        </PieChart>
                      </ResponsiveContainer>
                    </div>
                    <div className="flex-1 space-y-2">
                      {divData.map((d, i) => (
                        <div key={i} className="flex items-center justify-between">
                          <div className="flex items-center gap-2">
                            <span className="w-2.5 h-2.5 rounded-full shrink-0" style={{ background: d.fill }} />
                            <span className="text-xs text-gray-600 dark:text-gray-400">{d.name}</span>
                          </div>
                          <span className="text-xs font-bold text-gray-800 dark:text-gray-200">{d.value}</span>
                        </div>
                      ))}
                    </div>
                  </div>
                );
              })()}
            </GlassCard>
          </div>
        </div>
      )}
      {/* Users Table — unified with filter tabs */}
      <GlassCard className={`transition-all duration-500 ${mounted ? "opacity-100 translate-y-0" : "opacity-0 translate-y-4"}`}>

        {/* Tab navigation + Search bar */}
        <div className="border-b border-gray-200 dark:border-gray-800">
          {/* Search */}
          <div className="px-4 pt-4 pb-3">
            <div className="relative">
              <MagnifyingGlassIcon className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400 pointer-events-none" />
              <input
                type="text"
                value={userSearch}
                onChange={e => setUserSearch(e.target.value)}
                placeholder="Search all users — name, email, role, department, job title…"
                className="w-full pl-9 pr-9 py-2.5 text-sm rounded-xl border border-gray-200 dark:border-gray-700 bg-gray-50 dark:bg-gray-800/60 text-gray-900 dark:text-white placeholder-gray-400 dark:placeholder-gray-500 focus:outline-none focus:ring-2 focus:ring-blue-500/40 focus:border-blue-400 dark:focus:border-blue-500 transition-all"
              />
              {userSearch && (
                <button
                  onClick={() => setUserSearch('')}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600 dark:hover:text-gray-300 transition-colors"
                >
                  <XCircleIcon className="w-4 h-4" />
                </button>
              )}
            </div>
            {userSearch && (
              <p className="mt-1.5 text-xs text-gray-400 dark:text-gray-500">
                Showing results for <span className="font-semibold text-gray-600 dark:text-gray-300">"{userSearch}"</span> across all categories
              </p>
            )}
          </div>
          {/* Tabs + actions */}
          <div className="flex items-center gap-1 px-4 pb-3 overflow-x-auto">
            <Typography variant="h6" className="font-bold text-gray-900 dark:text-white mr-4 whitespace-nowrap hidden sm:block">Users</Typography>
            {[
              { key: 'staff',    label: 'Staff Accounts', filtered: applySearch(staffUsers, userSearch).length,     total: staffUsers.length,     color: COLORS.primary },
              { key: 'veganext', label: 'VegaNext',        filtered: applySearch(microsoftUsers, userSearch).length, total: microsoftUsers.length, color: '#0078d4' },
              { key: 'azure',    label: 'Azure AD',        filtered: applySearch(azureAdUsers, userSearch).length,   total: azureAdUsers.length,   color: COLORS.info },
              ...(selectedCompany ? [{ key: 'company', label: selectedCompany.displayName, filtered: applySearch(companyUsers, userSearch).length, total: companyUsers.length, color: COLORS.success }] : []),
            ].map(tab => (
              <button
                key={tab.key}
                onClick={() => setUserTableTab(tab.key)}
                className={`flex items-center gap-2 px-3.5 py-2 rounded-xl text-xs font-semibold whitespace-nowrap transition-all duration-200 ${
                  userTableTab === tab.key
                    ? 'bg-white dark:bg-gray-700 text-gray-900 dark:text-white shadow-sm'
                    : 'text-gray-500 dark:text-gray-400 hover:bg-white/60 dark:hover:bg-gray-700/60 hover:text-gray-700 dark:hover:text-gray-200'
                }`}
              >
                {tab.label}
                <span className="px-1.5 py-0.5 rounded-full text-[10px] font-bold border"
                  style={userTableTab === tab.key
                    ? { backgroundColor: tab.color, color: '#fff', borderColor: tab.color }
                    : { color: '#6b7280', borderColor: '#d1d5db', backgroundColor: 'transparent' }}>
                  {userSearch ? `${tab.filtered}/${tab.total}` : tab.total}
                </span>
              </button>
            ))}
            <div className="flex-1" />
            {userTableTab === 'staff' && (
              <div className="flex items-center gap-2 shrink-0">
                <Button size="sm" variant="text" className="flex items-center gap-1.5 normal-case text-xs" onClick={handleSyncUsers} disabled={syncingUsers}>
                  {syncingUsers ? <Spinner className="w-3 h-3" /> : <CloudArrowDownIcon className="w-3.5 h-3.5" />}
                  Sync
                </Button>
                <Button size="sm" className="flex items-center gap-1.5 normal-case text-xs" style={{ backgroundColor: COLORS.primary }} onClick={() => handleOpenUserForm()}>
                  <UserPlusIcon className="w-3.5 h-3.5" />Add Staff
                </Button>
              </div>
            )}
            {userTableTab === 'company' && selectedCompany && (
              <Button size="sm" className="flex items-center gap-1.5 normal-case text-xs shrink-0" style={{ backgroundColor: COLORS.primary }} onClick={() => setAddCompanyUserOpen(true)}>
                <UserPlusIcon className="w-3.5 h-3.5" />Add Staff
              </Button>
            )}
            {userTableTab === 'azure' && (
              <Button size="sm" variant="text" className="flex items-center gap-1.5 normal-case text-xs shrink-0" onClick={handleSyncFromAD} disabled={syncingFromAD}>
                {syncingFromAD ? <Spinner className="w-3 h-3" /> : <CloudArrowDownIcon className="w-3.5 h-3.5" />}
                Sync from AD
              </Button>
            )}
          </div>
        </div>

        {/* Staff Accounts Tab */}
        {userTableTab === 'staff' && (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[900px]">
              <thead>
                <tr className="bg-gray-50/50 dark:bg-gray-800/30">
                  <th className="px-6 py-4 text-left text-xs font-semibold text-gray-500 dark:text-gray-400 uppercase tracking-wider">User</th>
                  <th className="px-6 py-4 text-left text-xs font-semibold text-gray-500 dark:text-gray-400 uppercase tracking-wider">Role</th>
                  <th className="px-6 py-4 text-left text-xs font-semibold text-gray-500 dark:text-gray-400 uppercase tracking-wider">Status</th>
                  <th className="px-6 py-4 text-left text-xs font-semibold text-gray-500 dark:text-gray-400 uppercase tracking-wider">MFA</th>
                  <th className="px-6 py-4 text-left text-xs font-semibold text-gray-500 dark:text-gray-400 uppercase tracking-wider">Email Verified</th>
                  <th className="px-6 py-4 text-left text-xs font-semibold text-gray-500 dark:text-gray-400 uppercase tracking-wider">Joined</th>
                  <th className="px-6 py-4 text-center text-xs font-semibold text-gray-500 dark:text-gray-400 uppercase tracking-wider">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100 dark:divide-gray-800">
                {applySearch(staffUsers, userSearch).length > 0 ? (
                  applySearch(staffUsers, userSearch).map((user) => (
                    <tr key={user.id} className="hover:bg-gray-50/50 dark:hover:bg-gray-800/30 transition-colors">
                      <td className="px-6 py-4">
                        <div className="flex items-center gap-3">
                          <Avatar src={user.avatar || `https://ui-avatars.com/api/?name=${encodeURIComponent(user.username || "U")}&background=random`} alt={user.username} size="sm" className="border-2 border-gray-100 dark:border-gray-700" />
                          <div>
                            <Typography className="font-medium text-gray-900 dark:text-white text-sm">
                              {user.firstName && user.lastName ? `${user.firstName} ${user.lastName}` : user.username}
                            </Typography>
                            <Typography className="text-xs text-gray-500 dark:text-gray-400">{user.email}</Typography>
                          </div>
                        </div>
                      </td>
                      <td className="px-6 py-4">
                        <Chip value={(user.role || "USER").replace("ROLE_", "")} color={getRoleColor(user.role)} size="sm" className="w-fit text-xs" variant="ghost" />
                      </td>
                      <td className="px-6 py-4">
                        <div className="flex items-center gap-2">
                          {user.enabled !== false ? <CheckCircleIcon className="w-4 h-4 text-green-500" /> : <XCircleIcon className="w-4 h-4 text-red-500" />}
                          <span className={`text-sm ${user.enabled !== false ? "text-green-600 dark:text-green-400" : "text-red-600 dark:text-red-400"}`}>{user.enabled !== false ? "Active" : "Disabled"}</span>
                        </div>
                      </td>
                      <td className="px-6 py-4">
                        <div className="flex items-center gap-2">
                          {user.mfaEnabled ? <><LockClosedIcon className="w-4 h-4 text-cyan-500" /><span className="text-sm text-cyan-600 dark:text-cyan-400">Enabled</span></> : <><EyeIcon className="w-4 h-4 text-gray-400" /><span className="text-sm text-gray-500">Disabled</span></>}
                        </div>
                      </td>
                      <td className="px-6 py-4">
                        <div className="flex items-center gap-2">
                          {user.emailVerified ? <ShieldCheckIcon className="w-4 h-4 text-emerald-500" /> : <ClockIcon className="w-4 h-4 text-amber-500" />}
                          <span className={`text-sm ${user.emailVerified ? "text-emerald-600 dark:text-emerald-400" : "text-amber-600 dark:text-amber-400"}`}>{user.emailVerified ? "Verified" : "Pending"}</span>
                        </div>
                      </td>
                      <td className="px-6 py-4">
                        <div>
                          <p className="text-xs font-medium text-gray-700 dark:text-gray-300">
                            {user.createdTimestamp ? new Date(user.createdTimestamp).toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' }) : '—'}
                          </p>
                          <p className="text-[10px] text-gray-400 dark:text-gray-500 mt-0.5">
                            {user.createdTimestamp ? formatDistanceToNow(new Date(user.createdTimestamp)) + ' ago' : ''}
                          </p>
                        </div>
                      </td>
                      <td className="px-6 py-4">
                        <div className="flex items-center justify-center">
                          <UserActionsMenu
                            user={user}
                            onEdit={() => handleOpenUserForm(user)}
                            onDelete={() => handleDeleteClick(user)}
                            onLockAccount={() => handleLockAccount(user)}
                            onUnlockAccount={() => handleUnlockAccount(user)}
                            onGetStatus={() => handleOpenAdStatus(user)}
                            onResetPassword={() => handleResetPasswordClick(user)}
                            onSyncAD={() => handleSyncAD(user)}
                            onResetMfa={() => handleResetMfa(user)}
                            onRemoveAdSync={() => handleRemoveAdSync(user)}
                            loading={actionLoading[user.id]}
                          />
                        </div>
                      </td>
                    </tr>
                  ))
                ) : (
                  <tr>
                    <td colSpan="7" className="px-6 py-12 text-center">
                      <div className="flex flex-col items-center gap-3">
                        <div className="w-16 h-16 rounded-full bg-gray-100 dark:bg-gray-800 flex items-center justify-center"><UserGroupIcon className="w-8 h-8 text-gray-400" /></div>
                        <Typography className="text-gray-500 dark:text-gray-400">No users found</Typography>
                        <Button variant="text" size="sm" className="text-cyan-600 dark:text-cyan-400" onClick={() => handleOpenUserForm()}>Create your first user</Button>
                      </div>
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        )}

        {/* VegaNext / Microsoft SSO Tab */}
        {userTableTab === 'veganext' && (
          <div className="overflow-x-auto">
            {applySearch(microsoftUsers, userSearch).length === 0 ? (
              <div className="flex flex-col items-center justify-center py-16 gap-3">
                <div className="w-12 h-12 rounded-full bg-blue-50 dark:bg-blue-900/20 flex items-center justify-center">
                  <img src="https://upload.wikimedia.org/wikipedia/commons/4/44/Microsoft_logo.svg" className="h-6 w-6" alt="" />
                </div>
                <Typography className="text-gray-500 dark:text-gray-400 text-sm">No @veganext.com Microsoft SSO users found</Typography>
              </div>
            ) : (
              <table className="w-full min-w-[900px]">
                <thead>
                  <tr className="bg-gray-50/50 dark:bg-gray-800/30">
                    <th className="px-6 py-4 text-left text-xs font-semibold text-gray-500 dark:text-gray-400 uppercase tracking-wider">User</th>
                    <th className="px-6 py-4 text-left text-xs font-semibold text-gray-500 dark:text-gray-400 uppercase tracking-wider">Role</th>
                    <th className="px-6 py-4 text-left text-xs font-semibold text-gray-500 dark:text-gray-400 uppercase tracking-wider">Status</th>
                    <th className="px-6 py-4 text-left text-xs font-semibold text-gray-500 dark:text-gray-400 uppercase tracking-wider">MFA</th>
                    <th className="px-6 py-4 text-left text-xs font-semibold text-gray-500 dark:text-gray-400 uppercase tracking-wider">Provider</th>
                    <th className="px-6 py-4 text-left text-xs font-semibold text-gray-500 dark:text-gray-400 uppercase tracking-wider">Joined</th>
                    <th className="px-6 py-4 text-center text-xs font-semibold text-gray-500 dark:text-gray-400 uppercase tracking-wider">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100 dark:divide-gray-800">
                  {applySearch(microsoftUsers, userSearch).map((user) => (
                    <tr key={user.id} className="hover:bg-gray-50/50 dark:hover:bg-gray-800/30 transition-colors">
                      <td className="px-6 py-4">
                        <div className="flex items-center gap-3">
                          <div className="relative">
                            <Avatar src={user.avatar || `https://ui-avatars.com/api/?name=${encodeURIComponent((user.firstName && user.lastName) ? `${user.firstName}+${user.lastName}` : user.username || "U")}&background=0078d4&color=fff`} alt={user.username} size="sm" className="border-2 border-blue-100 dark:border-blue-900" />
                            <div className="absolute -bottom-1 -right-1 w-3.5 h-3.5 rounded-full bg-white dark:bg-gray-900 flex items-center justify-center shadow-sm"><div className="w-2.5 h-2.5 rounded-full bg-blue-500" /></div>
                          </div>
                          <div>
                            <Typography className="font-medium text-gray-900 dark:text-white text-sm">{user.firstName && user.lastName ? `${user.firstName} ${user.lastName}` : user.username}</Typography>
                            <Typography className="text-xs text-gray-500 dark:text-gray-400">{user.email}</Typography>
                          </div>
                        </div>
                      </td>
                      <td className="px-6 py-4"><Chip value={(user.role || "USER").replace("ROLE_", "")} color={getRoleColor(user.role)} size="sm" className="w-fit text-xs" variant="ghost" /></td>
                      <td className="px-6 py-4">
                        <div className="flex items-center gap-2">
                          {user.enabled !== false ? <CheckCircleIcon className="w-4 h-4 text-green-500" /> : <XCircleIcon className="w-4 h-4 text-red-500" />}
                          <span className={`text-sm ${user.enabled !== false ? "text-green-600 dark:text-green-400" : "text-red-600 dark:text-red-400"}`}>{user.enabled !== false ? "Active" : "Disabled"}</span>
                        </div>
                      </td>
                      <td className="px-6 py-4">
                        <div className="flex items-center gap-2">
                          {user.mfaEnabled ? <><LockClosedIcon className="w-4 h-4 text-cyan-500" /><span className="text-sm text-cyan-600 dark:text-cyan-400">Enabled</span></> : <><EyeIcon className="w-4 h-4 text-gray-400" /><span className="text-sm text-gray-500">Disabled</span></>}
                        </div>
                      </td>
                      <td className="px-6 py-4">
                        <div className="flex items-center gap-2">
                          <img src="https://upload.wikimedia.org/wikipedia/commons/4/44/Microsoft_logo.svg" className="h-4 w-4" alt="Microsoft" />
                          <span className="text-sm text-blue-600 dark:text-blue-400 font-medium">Microsoft SSO</span>
                        </div>
                      </td>
                      <td className="px-6 py-4"><Typography className="text-sm text-gray-600 dark:text-gray-400">{user.createdAt ? formatDistanceToNow(new Date(user.createdAt)) : "Unknown"}</Typography></td>
                      <td className="px-6 py-4">
                        <div className="flex items-center justify-center gap-1.5">
                          <button onClick={() => navigate(`/dashboard/user/${user.id}`)} className="flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium text-cyan-700 bg-cyan-50 hover:bg-cyan-100 dark:text-cyan-300 dark:bg-cyan-900 dark:hover:bg-cyan-800 rounded-lg transition-colors"><EyeIcon className="w-3.5 h-3.5" />View</button>
                          <button onClick={() => handleOpenMsUserEdit(user)} className="flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium text-blue-700 bg-blue-50 hover:bg-blue-100 dark:text-blue-300 dark:bg-blue-900 dark:hover:bg-blue-800 rounded-lg transition-colors"><PencilIcon className="w-3.5 h-3.5" />Edit</button>
                          <button onClick={() => handleOpenMsUserDelete(user)} className="flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium text-red-700 bg-red-50 hover:bg-red-100 dark:text-red-300 dark:bg-red-900 dark:hover:bg-red-800 rounded-lg transition-colors"><TrashIcon className="w-3.5 h-3.5" />Delete</button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </div>
        )}

        {/* Azure AD Users Tab */}
        {userTableTab === 'azure' && (
          <div className="overflow-x-auto">
            {loadingAzureUsers ? (
              <div className="flex items-center justify-center py-12 gap-3"><Spinner className="h-6 w-6" color="cyan" /><Typography className="text-gray-500 dark:text-gray-400 animate-pulse">Loading Azure AD users...</Typography></div>
            ) : applySearch(azureAdUsers, userSearch).length === 0 ? (
              <div className="flex flex-col items-center justify-center py-16 gap-3">
                <ShieldCheckIcon className="w-10 h-10 text-gray-300 dark:text-gray-600" />
                <Typography className="text-gray-500 dark:text-gray-400 text-sm">No Azure AD users found</Typography>
                <Typography variant="small" className="text-gray-400 dark:text-gray-500 text-xs max-w-sm text-center">Sync from Azure Active Directory to see users here. These are labeled as VegaNext Azure Users.</Typography>
              </div>
            ) : (
              <table className="w-full min-w-[900px]">
                <thead>
                  <tr className="bg-gray-50/50 dark:bg-gray-800/30">
                    <th className="px-6 py-4 text-left text-xs font-semibold text-gray-500 dark:text-gray-400 uppercase tracking-wider">
                      User <span className="ml-1.5 px-1.5 py-0.5 bg-blue-100 dark:bg-blue-900/30 text-blue-600 dark:text-blue-400 rounded text-[9px] font-bold normal-case">VegaNext Azure</span>
                    </th>
                    <th className="px-6 py-4 text-left text-xs font-semibold text-gray-500 dark:text-gray-400 uppercase tracking-wider">Department</th>
                    <th className="px-6 py-4 text-left text-xs font-semibold text-gray-500 dark:text-gray-400 uppercase tracking-wider">Job Title</th>
                    <th className="px-6 py-4 text-left text-xs font-semibold text-gray-500 dark:text-gray-400 uppercase tracking-wider">Status</th>
                    <th className="px-6 py-4 text-left text-xs font-semibold text-gray-500 dark:text-gray-400 uppercase tracking-wider">Type</th>
                    <th className="px-6 py-4 text-left text-xs font-semibold text-gray-500 dark:text-gray-400 uppercase tracking-wider">VegaOps</th>
                    <th className="px-6 py-4 text-center text-xs font-semibold text-gray-500 dark:text-gray-400 uppercase tracking-wider">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100 dark:divide-gray-800">
                  {applySearch(azureAdUsers, userSearch).map((adUser) => {
                    const displayName = adUser.displayName || adUser.userPrincipalName || '—';
                    const email = adUser.mail || adUser.userPrincipalName || '—';
                    const isEnabled = adUser.accountEnabled !== false;
                    const initials = displayName.split(' ').map(w => w[0]).join('').slice(0, 2).toUpperCase() || '?';
                    const hasVegaOps = !!(adUser.vegaOpsUser || adUser.vegaOpsUserId);
                    return (
                      <tr key={adUser.id} className="hover:bg-gray-50/50 dark:hover:bg-gray-800/30 transition-colors">
                        <td className="px-6 py-4">
                          <div className="flex items-center gap-3">
                            <div className="relative">
                              <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-blue-500 to-indigo-600 flex items-center justify-center shrink-0"><span className="text-xs font-bold text-white">{initials}</span></div>
                              <div className="absolute -bottom-1 -right-1 w-4 h-4 rounded-full bg-white dark:bg-gray-900 flex items-center justify-center shadow"><img src="https://upload.wikimedia.org/wikipedia/commons/4/44/Microsoft_logo.svg" className="h-2.5 w-2.5" alt="" /></div>
                            </div>
                            <div>
                              <Typography className="font-medium text-gray-900 dark:text-white text-sm">{displayName}</Typography>
                              <Typography className="text-xs text-gray-500 dark:text-gray-400 font-mono">{email}</Typography>
                            </div>
                          </div>
                        </td>
                        <td className="px-6 py-4"><Typography className="text-sm text-gray-600 dark:text-gray-400">{adUser.department || '—'}</Typography></td>
                        <td className="px-6 py-4"><Typography className="text-sm text-gray-600 dark:text-gray-400">{adUser.jobTitle || '—'}</Typography></td>
                        <td className="px-6 py-4">
                          <div className="flex items-center gap-2">
                            {isEnabled ? <CheckCircleIcon className="w-4 h-4 text-green-500" /> : <XCircleIcon className="w-4 h-4 text-red-500" />}
                            <span className={`text-sm ${isEnabled ? 'text-green-600 dark:text-green-400' : 'text-red-600 dark:text-red-400'}`}>{isEnabled ? 'Enabled' : 'Disabled'}</span>
                          </div>
                        </td>
                        <td className="px-6 py-4">
                          <span className={`px-2 py-0.5 rounded-full text-[10px] font-semibold ${adUser.userType === 'Guest' ? 'bg-amber-100 text-amber-700 dark:bg-amber-900/30 dark:text-amber-400' : 'bg-blue-100 text-blue-700 dark:bg-blue-900/30 dark:text-blue-400'}`}>{adUser.userType || 'Member'}</span>
                        </td>
                        <td className="px-6 py-4">
                          {hasVegaOps
                            ? <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-semibold bg-emerald-100 text-emerald-700 dark:bg-emerald-900/30 dark:text-emerald-400"><CheckCircleIcon className="w-3 h-3" />Linked</span>
                            : <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-semibold bg-gray-100 text-gray-500 dark:bg-gray-800 dark:text-gray-400"><ClockIcon className="w-3 h-3" />Not linked</span>}
                        </td>
                        <td className="px-6 py-4">
                          <div className="flex items-center justify-center">
                            <AzureAdActionsMenu
                              adUser={adUser}
                              loading={!!azureActionLoading[adUser.id]}
                              onEdit={() => handleOpenCompanyUserEdit({ ...adUser, displayName })}
                              onDelete={() => handleOpenCompanyUserDelete(adUser)}
                              onAddToStaff={() => handleAzureAddToStaff(adUser)}
                              onAddToCompany={() => handleAzureAddToCompany(adUser)}
                              onLock={() => handleAzureLock(adUser)}
                              onUnlock={() => handleAzureUnlock(adUser)}
                              onResetPassword={() => handleAzureResetPassword(adUser)}
                              onResetMfa={() => handleAzureResetMfa(adUser)}
                              onGetStatus={() => handleAzureGetStatus(adUser)}
                              onTerminateSessions={() => handleAzureTerminateSessions(adUser)}
                              onRestoreSession={() => handleAzureRestoreSession(adUser)}
                            />
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            )}
          </div>
        )}

        {/* Company Users Tab */}
        {userTableTab === 'company' && (
          <div className="overflow-x-auto">
            {!selectedCompany ? (
              <div className="flex flex-col items-center justify-center py-16 gap-3">
                <UserGroupIcon className="w-10 h-10 text-gray-300 dark:text-gray-600" />
                <Typography className="text-gray-500 dark:text-gray-400 text-sm">Select a company to view its users</Typography>
              </div>
            ) : loadingCompanyUsers ? (
              <div className="flex items-center justify-center py-12 gap-3"><Spinner className="h-6 w-6" color="cyan" /><Typography className="text-gray-500 dark:text-gray-400 animate-pulse">Loading users...</Typography></div>
            ) : companyUsersError ? (
              <Alert color="red" className="m-4 rounded-xl" icon={<ExclamationTriangleIcon className="w-5 h-5" />}>{companyUsersError}</Alert>
            ) : (
              <table className="w-full min-w-[900px]">
                <thead>
                  <tr className="bg-gray-50/50 dark:bg-gray-800/30">
                    <th className="px-6 py-4 text-left text-xs font-semibold text-gray-500 dark:text-gray-400 uppercase tracking-wider">User</th>
                    <th className="px-6 py-4 text-left text-xs font-semibold text-gray-500 dark:text-gray-400 uppercase tracking-wider">Department</th>
                    <th className="px-6 py-4 text-left text-xs font-semibold text-gray-500 dark:text-gray-400 uppercase tracking-wider">Job Title</th>
                    <th className="px-6 py-4 text-left text-xs font-semibold text-gray-500 dark:text-gray-400 uppercase tracking-wider">Status</th>
                    <th className="px-6 py-4 text-left text-xs font-semibold text-gray-500 dark:text-gray-400 uppercase tracking-wider">MFA</th>
                    <th className="px-6 py-4 text-left text-xs font-semibold text-gray-500 dark:text-gray-400 uppercase tracking-wider">AD Linked</th>
                    <th className="px-6 py-4 text-center text-xs font-semibold text-gray-500 dark:text-gray-400 uppercase tracking-wider">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100 dark:divide-gray-800">
                  {companyUsers.length > 0 ? (
                    applySearch(companyUsers, userSearch).map((user) => {
                      const isActive = user.status === 'ACTIVE';
                      const isLocked = user.status === 'LOCKED';
                      const statusColor = isActive ? 'text-green-600 dark:text-green-400' : isLocked ? 'text-red-600 dark:text-red-400' : 'text-gray-500 dark:text-gray-400';
                      const StatusIcon = isActive ? CheckCircleIcon : isLocked ? LockClosedIcon : XCircleIcon;
                      const initials = (user.displayName || user.username || '?').split(' ').map(w => w[0]).join('').slice(0, 2).toUpperCase();
                      return (
                        <tr key={user.id} className="hover:bg-gray-50/50 dark:hover:bg-gray-800/30 transition-colors">
                          <td className="px-6 py-4">
                            <div className="flex items-center gap-3">
                              <div className="w-9 h-9 rounded-xl bg-cyan-100 dark:bg-cyan-900/20 flex items-center justify-center shrink-0"><span className="text-xs font-bold text-cyan-700 dark:text-cyan-300">{initials}</span></div>
                              <div>
                                <Typography className="font-medium text-gray-900 dark:text-white text-sm">{user.displayName || user.username}</Typography>
                                <Typography className="text-xs text-gray-500 dark:text-gray-400">{user.email}</Typography>
                              </div>
                            </div>
                          </td>
                          <td className="px-6 py-4"><Typography className="text-sm text-gray-600 dark:text-gray-400">{user.department || '—'}</Typography></td>
                          <td className="px-6 py-4"><Typography className="text-sm text-gray-600 dark:text-gray-400">{user.jobTitle || '—'}</Typography></td>
                          <td className="px-6 py-4">
                            <div className="flex items-center gap-2">
                              <StatusIcon className={`w-4 h-4 ${statusColor}`} />
                              <span className={`text-sm capitalize ${statusColor}`}>{(user.status || 'Unknown').toLowerCase()}</span>
                            </div>
                          </td>
                          <td className="px-6 py-4">
                            <div className="flex items-center gap-2">
                              {user.mfaEnabled ? <><LockClosedIcon className="w-4 h-4 text-cyan-500" /><span className="text-sm text-cyan-600 dark:text-cyan-400">On</span></> : <><EyeIcon className="w-4 h-4 text-gray-400" /><span className="text-sm text-gray-500">Off</span></>}
                            </div>
                          </td>
                          <td className="px-6 py-4">
                            <div className="flex items-center gap-2">
                              {user.adLinked ? <><ShieldCheckIcon className="w-4 h-4 text-emerald-500" /><span className="text-sm text-emerald-600 dark:text-emerald-400">Linked</span></> : <><ClockIcon className="w-4 h-4 text-amber-500" /><span className="text-sm text-amber-600 dark:text-amber-400">Not linked</span></>}
                            </div>
                          </td>
                          <td className="px-6 py-4">
                            <div className="flex items-center justify-center gap-1.5">
                              <button onClick={() => navigate(`/dashboard/user/${user.id}`)} className="flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium text-cyan-700 bg-cyan-50 hover:bg-cyan-100 dark:text-cyan-300 dark:bg-cyan-900/20 dark:hover:bg-cyan-900/40 rounded-lg transition-colors"><EyeIcon className="w-3.5 h-3.5" />View</button>
                              <button onClick={() => handleOpenCompanyUserEdit(user)} className="flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium text-blue-700 bg-blue-50 hover:bg-blue-100 dark:text-blue-300 dark:bg-blue-900/20 dark:hover:bg-blue-900/40 rounded-lg transition-colors"><PencilIcon className="w-3.5 h-3.5" />Edit</button>
                              <button onClick={() => handleOpenCompanyUserDelete(user)} className="flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium text-red-700 bg-red-50 hover:bg-red-100 dark:text-red-300 dark:bg-red-900/20 dark:hover:bg-red-900/40 rounded-lg transition-colors"><TrashIcon className="w-3.5 h-3.5" />Delete</button>
                            </div>
                          </td>
                        </tr>
                      );
                    })
                  ) : (
                    <tr>
                      <td colSpan="7" className="px-6 py-12 text-center">
                        <div className="flex flex-col items-center gap-3">
                          <div className="w-16 h-16 rounded-full bg-gray-100 dark:bg-gray-800 flex items-center justify-center"><UserGroupIcon className="w-8 h-8 text-gray-400" /></div>
                          <Typography className="text-gray-500 dark:text-gray-400">No users in {selectedCompany?.displayName}</Typography>
                        </div>
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            )}
          </div>
        )}

      </GlassCard>

      {/* Action Progress Dialog */}
      <ActionProgressDialog
        open={actionDialog.open}
        onClose={closeActionDialog}
        title={actionDialog.title}
        loading={actionDialog.loading}
        success={actionDialog.success}
        error={actionDialog.error}
        details={actionDialog.details}
      />

      {/* Delete Confirmation Dialog */}
      {deleteDialogOpen && (
        <div className="fixed inset-0 z-[300] flex items-center justify-center p-4 bg-black/40 backdrop-blur-[2px]" onClick={() => !deleting && setDeleteDialogOpen(false)}>
          <div className="w-full max-w-sm rounded-2xl bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-700 shadow-2xl overflow-hidden" onClick={e => e.stopPropagation()}>
            <div className="px-5 py-4 flex items-center gap-3 border-b border-red-100 dark:border-red-900/30 bg-red-50/60 dark:bg-red-900/10">
              <div className="w-8 h-8 rounded-xl bg-red-100 dark:bg-red-900/40 flex items-center justify-center shrink-0">
                <TrashIcon className="w-4 h-4 text-red-600 dark:text-red-400" />
              </div>
              <p className="font-semibold text-sm text-red-700 dark:text-red-300">Delete User</p>
            </div>
            <div className="px-5 py-5">
              <p className="text-sm text-gray-600 dark:text-gray-300 leading-relaxed">
                Are you sure you want to permanently delete <span className="font-semibold text-gray-900 dark:text-white">{userToDelete?.username}</span>? This action cannot be undone.
              </p>
            </div>
            <div className="px-5 pb-4 flex justify-end gap-2">
              <button onClick={() => setDeleteDialogOpen(false)} disabled={deleting} className="px-4 py-2 rounded-xl text-sm font-medium text-gray-600 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-800 transition-colors disabled:opacity-50">Cancel</button>
              <button onClick={handleConfirmDelete} disabled={deleting} className="flex items-center gap-1.5 px-4 py-2 rounded-xl text-sm font-semibold bg-red-500 hover:bg-red-600 text-white transition-colors disabled:opacity-60">
                {deleting ? <Spinner className="w-3.5 h-3.5" /> : <TrashIcon className="w-3.5 h-3.5" />}
                Delete
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Add Staff User Wizard (only for new users; edit still uses inline form) */}
      {!userToEdit && (
        <AddUserWizard
          open={userFormOpen}
          onClose={handleCloseUserForm}
          onSuccess={() => { refreshUsers({ silent: true }); handleCloseUserForm(); }}
        />
      )}

      {/* Add Staff to Company — wizard pre-scoped to selectedCompany */}
      <AddUserWizard
        open={addCompanyUserOpen}
        onClose={() => setAddCompanyUserOpen(false)}
        onSuccess={() => {
          setAddCompanyUserOpen(false);
          // Refresh company user list
          setCompanyUsers([]);
          setLoadingCompanyUsers(true);
          if (selectedCompany?.id) {
            companyService.getCompanyUsers(selectedCompany.id)
              .then(res => {
                const list = res.data?.content || res.data?.data || res.data || [];
                setCompanyUsers(Array.isArray(list) ? list : []);
              })
              .catch(err => setCompanyUsersError(err.response?.data?.message || err.message || 'Failed to load'))
              .finally(() => setLoadingCompanyUsers(false));
          } else {
            setLoadingCompanyUsers(false);
          }
        }}
        companyId={selectedCompany?.id}
        companyName={selectedCompany?.displayName}
      />

      {/* Edit Company User Dialog */}
      {companyUserEditOpen && (
        <div className="fixed inset-0 z-[300] flex items-center justify-center p-4 bg-black/40 backdrop-blur-[2px]" onClick={() => !savingCompanyUser && handleCloseCompanyUserEdit()}>
          <div className="w-full max-w-md rounded-2xl bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-700 shadow-2xl overflow-hidden" onClick={e => e.stopPropagation()}>
            <div className="px-5 py-4 flex items-center justify-between border-b border-gray-100 dark:border-gray-800 bg-blue-50/60 dark:bg-blue-950/20">
              <div className="flex items-center gap-2.5">
                <div className="w-8 h-8 rounded-xl bg-blue-100 dark:bg-blue-900/40 flex items-center justify-center"><PencilIcon className="w-4 h-4 text-blue-600 dark:text-blue-400" /></div>
                <div>
                  <p className="font-semibold text-sm text-gray-900 dark:text-white">Edit User</p>
                  {companyUserToEdit && <p className="text-[10px] text-gray-500 dark:text-gray-400">{companyUserToEdit.displayName || companyUserToEdit.username}</p>}
                </div>
              </div>
              <button onClick={() => !savingCompanyUser && handleCloseCompanyUserEdit()} className="p-1.5 rounded-lg text-gray-400 hover:text-gray-600 dark:hover:text-gray-200 hover:bg-gray-100 dark:hover:bg-gray-800 transition-colors"><XCircleIcon className="w-4 h-4" /></button>
            </div>
            <div className="px-5 py-5 space-y-4">
              <div>
                <label className="block text-xs font-medium text-gray-600 dark:text-gray-400 mb-1.5">Display Name</label>
                <input value={companyUserEditForm.displayName} onChange={(e) => setCompanyUserEditForm(prev => ({ ...prev, displayName: e.target.value }))} className="w-full px-3 py-2.5 rounded-xl bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 text-sm text-gray-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-blue-400/50 transition" placeholder="Display Name" />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-medium text-gray-600 dark:text-gray-400 mb-1.5">Department</label>
                  <input value={companyUserEditForm.department} onChange={(e) => setCompanyUserEditForm(prev => ({ ...prev, department: e.target.value }))} className="w-full px-3 py-2.5 rounded-xl bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 text-sm text-gray-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-blue-400/50 transition" placeholder="Department" />
                </div>
                <div>
                  <label className="block text-xs font-medium text-gray-600 dark:text-gray-400 mb-1.5">Job Title</label>
                  <input value={companyUserEditForm.jobTitle} onChange={(e) => setCompanyUserEditForm(prev => ({ ...prev, jobTitle: e.target.value }))} className="w-full px-3 py-2.5 rounded-xl bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 text-sm text-gray-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-blue-400/50 transition" placeholder="Job Title" />
                </div>
              </div>
              <div className="px-3 py-2.5 rounded-xl bg-blue-50 dark:bg-blue-900/20 border border-blue-100 dark:border-blue-800/40 text-xs text-blue-700 dark:text-blue-400">
                Changes sync to Azure AD profile and local identity store.
              </div>
            </div>
            <div className="px-5 py-4 border-t border-gray-100 dark:border-gray-800 flex items-center justify-end gap-2">
              <button onClick={handleCloseCompanyUserEdit} disabled={savingCompanyUser} className="px-4 py-2 text-xs font-medium text-gray-600 dark:text-gray-400 hover:text-gray-800 dark:hover:text-gray-200 transition-colors">Cancel</button>
              <button onClick={handleSaveCompanyUser} disabled={savingCompanyUser} className="flex items-center gap-2 px-4 py-2 text-xs font-semibold rounded-xl bg-blue-600 hover:bg-blue-700 disabled:opacity-50 text-white transition-colors">
                {savingCompanyUser ? <ArrowPathIcon className="w-3.5 h-3.5 animate-spin" /> : <CheckCircleIcon className="w-3.5 h-3.5" />}
                {savingCompanyUser ? 'Saving…' : 'Save Changes'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Delete Company User Confirmation Dialog */}
      {companyUserDeleteOpen && (
        <div className="fixed inset-0 z-[300] flex items-center justify-center p-4 bg-black/40 backdrop-blur-[2px]" onClick={() => !deletingCompanyUser && setCompanyUserDeleteOpen(false)}>
          <div className="w-full max-w-sm rounded-2xl bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-700 shadow-2xl overflow-hidden" onClick={e => e.stopPropagation()}>
            <div className="px-5 py-4 flex items-center gap-3 border-b border-red-100 dark:border-red-900/30 bg-red-50/60 dark:bg-red-950/20">
              <div className="w-8 h-8 rounded-xl bg-red-100 dark:bg-red-900/40 flex items-center justify-center shrink-0"><TrashIcon className="w-4 h-4 text-red-600 dark:text-red-400" /></div>
              <p className="font-semibold text-sm text-gray-900 dark:text-white">Delete Azure AD User</p>
            </div>
            <div className="px-5 py-5 space-y-3">
              <p className="text-sm text-gray-700 dark:text-gray-300">Permanently delete <strong className="text-gray-900 dark:text-white">{companyUserToDelete?.displayName || companyUserToDelete?.username}</strong> from Azure AD?</p>
              <div className="px-3 py-2.5 rounded-xl bg-red-50 dark:bg-red-900/20 border border-red-100 dark:border-red-800/40 text-xs text-red-600 dark:text-red-400">
                This removes the user from Azure AD and all company groups. This cannot be undone.
              </div>
            </div>
            <div className="px-5 py-4 border-t border-gray-100 dark:border-gray-800 flex items-center justify-end gap-2">
              <button onClick={() => setCompanyUserDeleteOpen(false)} disabled={deletingCompanyUser} className="px-4 py-2 text-xs font-medium text-gray-600 dark:text-gray-400 hover:text-gray-800 dark:hover:text-gray-200 transition-colors">Cancel</button>
              <button onClick={handleConfirmCompanyUserDelete} disabled={deletingCompanyUser} className="flex items-center gap-2 px-4 py-2 text-xs font-semibold rounded-xl bg-red-600 hover:bg-red-700 disabled:opacity-50 text-white transition-colors">
                {deletingCompanyUser ? <ArrowPathIcon className="w-3.5 h-3.5 animate-spin" /> : <TrashIcon className="w-3.5 h-3.5" />}
                {deletingCompanyUser ? 'Deleting…' : 'Delete from Azure AD'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Edit User (Staff) Dialog */}
      {userToEdit && userFormOpen && (
        <div className="fixed inset-0 z-[300] flex items-center justify-center p-4 bg-black/40 backdrop-blur-[2px]" onClick={() => !savingUser && handleCloseUserForm()}>
          <div className="w-full max-w-md rounded-2xl bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-700 shadow-2xl overflow-hidden" onClick={e => e.stopPropagation()}>
            <div className="px-5 py-4 flex items-center justify-between border-b border-gray-100 dark:border-gray-800 bg-cyan-50/60 dark:bg-cyan-950/20">
              <div className="flex items-center gap-2.5">
                <div className="w-8 h-8 rounded-xl bg-cyan-100 dark:bg-cyan-900/40 flex items-center justify-center"><UserCircleIcon className="w-4 h-4 text-cyan-600 dark:text-cyan-400" /></div>
                <div>
                  <p className="font-semibold text-sm text-gray-900 dark:text-white">Edit Staff User</p>
                  <p className="text-[10px] text-gray-500 dark:text-gray-400">{userToEdit.username}</p>
                </div>
              </div>
              <button onClick={() => !savingUser && handleCloseUserForm()} className="p-1.5 rounded-lg text-gray-400 hover:text-gray-600 dark:hover:text-gray-200 hover:bg-gray-100 dark:hover:bg-gray-800 transition-colors"><XCircleIcon className="w-4 h-4" /></button>
            </div>
            <div className="px-5 py-5 space-y-4">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-medium text-gray-600 dark:text-gray-400 mb-1.5">Username</label>
                  <input value={formData.username} disabled className="w-full px-3 py-2.5 rounded-xl bg-gray-50 dark:bg-gray-800/50 border border-gray-200 dark:border-gray-700 text-sm text-gray-500 dark:text-gray-500 cursor-not-allowed" />
                </div>
                <div>
                  <label className="block text-xs font-medium text-gray-600 dark:text-gray-400 mb-1.5">Email</label>
                  <input type="email" value={formData.email} onChange={(e) => setFormData(prev => ({ ...prev, email: e.target.value }))} className="w-full px-3 py-2.5 rounded-xl bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 text-sm text-gray-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-cyan-400/50 transition" />
                </div>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-medium text-gray-600 dark:text-gray-400 mb-1.5">First Name</label>
                  <input value={formData.firstName} onChange={(e) => setFormData(prev => ({ ...prev, firstName: e.target.value }))} className="w-full px-3 py-2.5 rounded-xl bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 text-sm text-gray-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-cyan-400/50 transition" placeholder="First Name" />
                </div>
                <div>
                  <label className="block text-xs font-medium text-gray-600 dark:text-gray-400 mb-1.5">Last Name</label>
                  <input value={formData.lastName} onChange={(e) => setFormData(prev => ({ ...prev, lastName: e.target.value }))} className="w-full px-3 py-2.5 rounded-xl bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 text-sm text-gray-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-cyan-400/50 transition" placeholder="Last Name" />
                </div>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-medium text-gray-600 dark:text-gray-400 mb-1.5">Role</label>
                  <select value={formData.role} onChange={(e) => setFormData(prev => ({ ...prev, role: e.target.value }))} className="w-full px-3 py-2.5 rounded-xl bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 text-sm text-gray-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-cyan-400/50 transition">
                    <option value="IT_SUPPORT">IT Support</option>
                    <option value="ADMIN">Admin</option>
                    <option value="SUPERADMIN">Super Admin</option>
                  </select>
                </div>
                <div className="flex items-center gap-3 pt-5">
                  <button type="button" onClick={() => setFormData(prev => ({ ...prev, enabled: !prev.enabled }))} className={`relative w-10 h-5 rounded-full transition-colors ${formData.enabled ? 'bg-cyan-500' : 'bg-gray-300 dark:bg-gray-600'}`}>
                    <span className={`absolute top-0.5 left-0.5 w-4 h-4 rounded-full bg-white shadow transition-transform ${formData.enabled ? 'translate-x-5' : 'translate-x-0'}`} />
                  </button>
                  <span className="text-xs text-gray-600 dark:text-gray-400">{formData.enabled ? 'Enabled' : 'Disabled'}</span>
                </div>
              </div>
            </div>
            <div className="px-5 py-4 border-t border-gray-100 dark:border-gray-800 flex items-center justify-end gap-2">
              <button onClick={handleCloseUserForm} disabled={savingUser} className="px-4 py-2 text-xs font-medium text-gray-600 dark:text-gray-400 hover:text-gray-800 dark:hover:text-gray-200 transition-colors">Cancel</button>
              <button onClick={handleSaveUser} disabled={savingUser || !formData.username || !formData.email} className="flex items-center gap-2 px-4 py-2 text-xs font-semibold rounded-xl bg-cyan-600 hover:bg-cyan-700 disabled:opacity-50 text-white transition-colors">
                {savingUser ? <ArrowPathIcon className="w-3.5 h-3.5 animate-spin" /> : <CheckCircleIcon className="w-3.5 h-3.5" />}
                {savingUser ? 'Saving…' : 'Update User'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* AD Operation Dialogs */}
      {selectedUserForAd && (
        <>
          <LinkAdDialog
            open={linkAdDialogOpen}
            onClose={() => setLinkAdDialogOpen(false)}
            userId={selectedUserForAd.id}
            username={selectedUserForAd.username}
            onSuccess={handleAdOperationSuccess}
          />

          <UnlinkAdDialog
            open={unlinkAdDialogOpen}
            onClose={() => setUnlinkAdDialogOpen(false)}
            userId={selectedUserForAd.id}
            username={selectedUserForAd.username}
            adUsername={selectedUserForAd.adUsername}
            onSuccess={handleAdOperationSuccess}
          />
        </>
      )}

      {selectedUserForStatus && (
        <AdStatusDialog
          open={adStatusDialogOpen}
          onClose={() => { setAdStatusDialogOpen(false); }}
          userIdentifier={selectedUserForStatus.userPrincipalName || selectedUserForStatus.username || selectedUserForStatus.email || selectedUserForStatus.id}
          username={selectedUserForStatus.username}
        />
      )}

      {/* Edit Microsoft User Dialog */}
      {msUserEditOpen && (
        <div className="fixed inset-0 z-[300] flex items-center justify-center p-4 bg-black/40 backdrop-blur-[2px]" onClick={() => !savingMsUser && setMsUserEditOpen(false)}>
          <div className="w-full max-w-md rounded-2xl bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-700 shadow-2xl overflow-hidden" onClick={e => e.stopPropagation()}>
            <div className="px-5 py-4 flex items-center justify-between border-b border-gray-100 dark:border-gray-800 bg-blue-50/60 dark:bg-blue-950/20">
              <div className="flex items-center gap-2.5">
                <div className="w-8 h-8 rounded-xl bg-blue-100 dark:bg-blue-900/40 flex items-center justify-center">
                  <img src="https://upload.wikimedia.org/wikipedia/commons/4/44/Microsoft_logo.svg" className="h-4 w-4" alt="" />
                </div>
                <div>
                  <p className="font-semibold text-sm text-gray-900 dark:text-white">Edit Microsoft / VegaNext User</p>
                  <p className="text-[10px] text-gray-500 dark:text-gray-400">{msUserToEdit?.email}</p>
                </div>
              </div>
              <button onClick={() => !savingMsUser && setMsUserEditOpen(false)} className="p-1.5 rounded-lg text-gray-400 hover:text-gray-600 dark:hover:text-gray-200 hover:bg-gray-100 dark:hover:bg-gray-800 transition-colors"><XCircleIcon className="w-4 h-4" /></button>
            </div>
            <div className="px-5 py-5 space-y-4">
              <div className="flex items-start gap-2 px-3 py-2.5 rounded-xl bg-blue-50 dark:bg-blue-900/20 border border-blue-100 dark:border-blue-800/40 text-xs text-blue-700 dark:text-blue-400">
                <img src="https://upload.wikimedia.org/wikipedia/commons/4/44/Microsoft_logo.svg" className="h-3.5 w-3.5 mt-0.5 shrink-0" alt="" />
                Role and name changes sync to Azure AD jobTitle + displayName.
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-medium text-gray-600 dark:text-gray-400 mb-1.5">First Name</label>
                  <input value={msUserEditForm.firstName} onChange={(e) => setMsUserEditForm(prev => ({ ...prev, firstName: e.target.value }))} className="w-full px-3 py-2.5 rounded-xl bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 text-sm text-gray-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-blue-400/50 transition" placeholder="First Name" />
                </div>
                <div>
                  <label className="block text-xs font-medium text-gray-600 dark:text-gray-400 mb-1.5">Last Name</label>
                  <input value={msUserEditForm.lastName} onChange={(e) => setMsUserEditForm(prev => ({ ...prev, lastName: e.target.value }))} className="w-full px-3 py-2.5 rounded-xl bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 text-sm text-gray-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-blue-400/50 transition" placeholder="Last Name" />
                </div>
              </div>
              <div>
                <label className="block text-xs font-medium text-gray-600 dark:text-gray-400 mb-2">Role — syncs to Azure AD</label>
                <div className="grid grid-cols-2 gap-2">
                  {MS_ROLE_OPTIONS.map(opt => (
                    <button key={opt.value} type="button" onClick={() => setMsUserEditForm(prev => ({ ...prev, role: opt.value }))}
                      className={`flex items-center gap-2 px-3 py-2.5 rounded-xl border text-xs font-medium transition-all ${msUserEditForm.role === opt.value ? 'border-blue-500 bg-blue-50 dark:bg-blue-900/30 text-blue-700 dark:text-blue-300' : 'border-gray-200 dark:border-gray-700 text-gray-600 dark:text-gray-400 hover:border-blue-300 dark:hover:border-blue-700'}`}>
                      <div className={`w-2 h-2 rounded-full shrink-0 ${msUserEditForm.role === opt.value ? 'bg-blue-500' : 'bg-gray-300 dark:bg-gray-600'}`} />
                      <span>{opt.label}</span>
                      <span className="ml-auto text-[9px] text-gray-400">{opt.jobTitle}</span>
                    </button>
                  ))}
                </div>
              </div>
              {msUserToEdit?.providerId && (
                <div className="px-3 py-2 rounded-xl bg-gray-50 dark:bg-gray-800/50 border border-gray-100 dark:border-gray-800">
                  <p className="text-[10px] text-gray-400 dark:text-gray-500 font-mono">Azure AD ID: {msUserToEdit.providerId}</p>
                </div>
              )}
            </div>
            <div className="px-5 py-4 border-t border-gray-100 dark:border-gray-800 flex items-center justify-end gap-2">
              <button onClick={() => setMsUserEditOpen(false)} disabled={savingMsUser} className="px-4 py-2 text-xs font-medium text-gray-600 dark:text-gray-400 hover:text-gray-800 dark:hover:text-gray-200 transition-colors">Cancel</button>
              <button onClick={handleSaveMsUser} disabled={savingMsUser} className="flex items-center gap-2 px-4 py-2 text-xs font-semibold rounded-xl text-white disabled:opacity-50 transition-colors" style={{ backgroundColor: COLORS.secondary }}>
                {savingMsUser ? <ArrowPathIcon className="w-3.5 h-3.5 animate-spin" /> : <CheckCircleIcon className="w-3.5 h-3.5" />}
                {savingMsUser ? 'Saving…' : 'Save & Sync to Azure AD'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Delete Microsoft User Confirmation Dialog */}
      {msUserDeleteOpen && (
        <div className="fixed inset-0 z-[300] flex items-center justify-center p-4 bg-black/40 backdrop-blur-[2px]" onClick={() => !deletingMsUser && setMsUserDeleteOpen(false)}>
          <div className="w-full max-w-sm rounded-2xl bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-700 shadow-2xl overflow-hidden" onClick={e => e.stopPropagation()}>
            <div className="px-5 py-4 flex items-center gap-3 border-b border-red-100 dark:border-red-900/30 bg-red-50/60 dark:bg-red-950/20">
              <div className="w-8 h-8 rounded-xl bg-red-100 dark:bg-red-900/40 flex items-center justify-center shrink-0"><ExclamationTriangleIcon className="w-4 h-4 text-red-600 dark:text-red-400" /></div>
              <p className="font-semibold text-sm text-gray-900 dark:text-white">Remove Microsoft User</p>
            </div>
            <div className="px-5 py-5 space-y-3">
              <p className="text-sm text-gray-700 dark:text-gray-300">Remove <strong className="text-gray-900 dark:text-white">{msUserToDelete?.firstName && msUserToDelete?.lastName ? `${msUserToDelete.firstName} ${msUserToDelete.lastName}` : msUserToDelete?.email}</strong> from VegaOps?</p>
              <div className="px-3 py-2.5 rounded-xl bg-amber-50 dark:bg-amber-900/20 border border-amber-100 dark:border-amber-800/40 text-xs text-amber-700 dark:text-amber-400">
                This removes the VegaOps account only. Their Azure AD account in VegaNext remains unchanged.
              </div>
            </div>
            <div className="px-5 py-4 border-t border-gray-100 dark:border-gray-800 flex items-center justify-end gap-2">
              <button onClick={() => setMsUserDeleteOpen(false)} disabled={deletingMsUser} className="px-4 py-2 text-xs font-medium text-gray-600 dark:text-gray-400 hover:text-gray-800 dark:hover:text-gray-200 transition-colors">Cancel</button>
              <button onClick={handleConfirmMsUserDelete} disabled={deletingMsUser} className="flex items-center gap-2 px-4 py-2 text-xs font-semibold rounded-xl bg-red-600 hover:bg-red-700 disabled:opacity-50 text-white transition-colors">
                {deletingMsUser ? <ArrowPathIcon className="w-3.5 h-3.5 animate-spin" /> : <TrashIcon className="w-3.5 h-3.5" />}
                {deletingMsUser ? 'Removing…' : 'Remove from VegaOps'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Add to Company Modal */}
      {addToCompanyOpen && (
        <div className="fixed inset-0 z-[300] flex items-center justify-center p-4 bg-black/40 backdrop-blur-[2px]" onClick={() => !addToCompanyLoading && setAddToCompanyOpen(false)}>
          <div className="w-full max-w-md rounded-2xl bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-700 shadow-2xl overflow-hidden" onClick={e => e.stopPropagation()}>
            {/* Header */}
            <div className="px-5 py-4 flex items-center gap-3 border-b border-indigo-100 dark:border-indigo-900/30 bg-indigo-50/60 dark:bg-indigo-950/20">
              <div className="w-8 h-8 rounded-xl bg-indigo-100 dark:bg-indigo-900/40 flex items-center justify-center shrink-0">
                <BuildingOfficeIcon className="w-4 h-4 text-indigo-600 dark:text-indigo-400" />
              </div>
              <div>
                <p className="font-semibold text-sm text-gray-900 dark:text-white">Add to Company</p>
                <p className="text-xs text-gray-500 dark:text-gray-400 truncate max-w-[280px]">
                  {addToCompanyAdUser?.displayName || addToCompanyAdUser?.userPrincipalName}
                </p>
              </div>
            </div>
            {/* Body */}
            <div className="px-5 py-5 space-y-4">
              {selectedCompany ? (
                <div className="px-4 py-3 rounded-xl bg-indigo-50 dark:bg-indigo-900/20 border border-indigo-100 dark:border-indigo-800/40">
                  <p className="text-xs text-indigo-700 dark:text-indigo-300 font-medium">Company already selected:</p>
                  <p className="text-sm font-semibold text-indigo-900 dark:text-indigo-100 mt-0.5">{selectedCompany.displayName || selectedCompany.name}</p>
                  <p className="text-xs text-indigo-500 dark:text-indigo-400 mt-0.5">This user will be added to the selected company.</p>
                </div>
              ) : (
                <div className="space-y-2">
                  <label className="block text-xs font-medium text-gray-700 dark:text-gray-300">Select Company</label>
                  {loadingAllCompanies ? (
                    <div className="flex items-center gap-2 text-xs text-gray-500 py-2">
                      <ArrowPathIcon className="w-3.5 h-3.5 animate-spin" />Loading companies…
                    </div>
                  ) : (
                    <select
                      value={addToCompanySelectedId}
                      onChange={e => setAddToCompanySelectedId(e.target.value)}
                      className="w-full px-3 py-2.5 text-sm rounded-xl border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800 text-gray-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-indigo-400"
                    >
                      <option value="">— Choose a company —</option>
                      {allCompanies.map(c => (
                        <option key={c.id} value={c.id}>{c.displayName || c.name}</option>
                      ))}
                    </select>
                  )}
                </div>
              )}
              <div className="px-3 py-2.5 rounded-xl bg-blue-50 dark:bg-blue-900/20 border border-blue-100 dark:border-blue-800/40 text-xs text-blue-700 dark:text-blue-400">
                User will be registered in VegaOps with role <strong>USER</strong> and a temporary password. A welcome email will be sent.
              </div>
            </div>
            {/* Footer */}
            <div className="px-5 py-4 border-t border-gray-100 dark:border-gray-800 flex items-center justify-end gap-2">
              <button onClick={() => setAddToCompanyOpen(false)} disabled={addToCompanyLoading} className="px-4 py-2 text-xs font-medium text-gray-600 dark:text-gray-400 hover:text-gray-800 dark:hover:text-gray-200 transition-colors">Cancel</button>
              <button
                onClick={handleConfirmAddToCompany}
                disabled={addToCompanyLoading || (!selectedCompany && !addToCompanySelectedId)}
                className="flex items-center gap-2 px-4 py-2 text-xs font-semibold rounded-xl bg-indigo-600 hover:bg-indigo-700 disabled:opacity-50 text-white transition-colors"
              >
                {addToCompanyLoading ? <ArrowPathIcon className="w-3.5 h-3.5 animate-spin" /> : <BuildingOfficeIcon className="w-3.5 h-3.5" />}
                {addToCompanyLoading ? 'Adding…' : 'Add to Company'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export default Identity;
