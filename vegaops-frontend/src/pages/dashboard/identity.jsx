import React, { useState, useEffect, useCallback } from "react";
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
} from "@heroicons/react/24/solid";
import {
  LinkAdDialog,
  UnlinkAdDialog,
  AdStatusDialog,
} from "@/components/admin/IdentityDialogs";
import { AddUserWizard } from "@/components/admin/AddUserWizard";
import { adUserService } from "@/services/adUserService";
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

// Action Progress Dialog — shows progress/result for AD operations
function ActionProgressDialog({ open, onClose, title, loading, success, error, details }) {
  return (
    <Dialog open={open} handler={() => !loading && onClose()} size="sm">
      <DialogHeader className="flex items-center gap-3">
        {loading ? (
          <Spinner className="h-5 w-5" color="cyan" />
        ) : success ? (
          <CheckCircleIcon className="w-6 h-6 text-green-500" />
        ) : error ? (
          <XCircleIcon className="w-6 h-6 text-red-500" />
        ) : null}
        <span className={loading ? "text-gray-700 dark:text-gray-200" : success ? "text-green-600" : "text-red-600"}>
          {title}
        </span>
      </DialogHeader>
      <DialogBody>
        {loading && (
          <div className="flex flex-col items-center gap-4 py-4">
            <div className="w-full bg-gray-200 dark:bg-gray-700 rounded-full h-2 overflow-hidden">
              <div className="h-full bg-cyan-500 rounded-full animate-pulse" style={{ width: "70%" }} />
            </div>
            <Typography variant="small" className="text-gray-500 dark:text-gray-400 animate-pulse">
              Processing request...
            </Typography>
          </div>
        )}
        {!loading && success && (
          <div className="space-y-3">
            <Alert color="green" className="flex items-center gap-2 rounded-lg">
              <CheckCircleIcon className="w-5 h-5" />
              Operation completed successfully
            </Alert>
            {details && details.length > 0 && (
              <div className="bg-gray-50 dark:bg-gray-800 rounded-lg p-4 space-y-2">
                {details.map((item, i) => (
                  <div key={i} className="flex justify-between items-center text-sm">
                    <span className="text-gray-500 dark:text-gray-400">{item.label}</span>
                    <span className="font-medium text-gray-900 dark:text-white">{item.value}</span>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}
        {!loading && error && (
          <div className="space-y-3">
            <Alert color="red" className="flex items-center gap-2 rounded-lg">
              <ExclamationTriangleIcon className="w-5 h-5" />
              {error}
            </Alert>
          </div>
        )}
      </DialogBody>
      <DialogFooter>
        <Button
          variant={loading ? "text" : "filled"}
          color={success ? "green" : error ? "red" : "gray"}
          onClick={onClose}
          disabled={loading}
          className="flex items-center gap-2"
        >
          {loading ? "Please wait..." : "Close"}
        </Button>
      </DialogFooter>
    </Dialog>
  );
}

// User Actions Menu Component - Optimized with React.memo
const UserActionsMenu = React.memo(({
  user,
  onEdit,
  onDelete,
  onLockAccount,
  onUnlockAccount,
  onGetStatus,
  onResetPassword,
  onSyncAD,
  loading
}) => {
  const isEnabled = user.enabled !== false;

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
  // Only re-render if user.enabled or loading changes
  return prevProps.user.enabled === nextProps.user.enabled &&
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

  // Chart filter: 'all' | 'staff' | 'microsoft'
  const [chartFilter, setChartFilter] = useState('all');

  useEffect(() => {
    setMounted(true);
  }, []);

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
    openActionDialog(`Syncing AD Info: ${displayName}`);
    setActionLoading(prev => ({ ...prev, [user.id]: true }));
    try {
      const result = await syncAdInfo(user.id, displayName);
      addNotification({ type: 'user', title: 'AD Info Synced', message: `Azure AD info synced for ${displayName}.`, priority: 'normal' });
      const details = [
        { label: "User", value: displayName },
        { label: "Operation", value: "AD Info Synced" },
      ];
      if (result?.message) {
        details.push({ label: "Source", value: result.message.replace("AD info synced successfully via ", "") });
      }
      setActionDialog(prev => ({
        ...prev,
        loading: false,
        success: true,
        details,
      }));
    } catch (err) {
      setActionDialog(prev => ({
        ...prev,
        loading: false,
        error: err.response?.data?.message || err.message || "Failed to sync AD info",
      }));
    } finally {
      setActionLoading(prev => ({ ...prev, [user.id]: false }));
    }
  }, [syncAdInfo, openActionDialog]);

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

      {/* Users Table — company users when company selected, staff otherwise */}
      {selectedCompany ? (
        <GlassCard
          key={selectedCompany.id}
          className={`transition-all duration-500 ${mounted ? "opacity-100 translate-y-0" : "opacity-0 translate-y-4"}`}
        >
          <div className="p-6 border-b border-gray-200 dark:border-gray-800 flex items-center justify-between">
            <div>
              <Typography variant="h6" className="font-bold text-gray-900 dark:text-white flex items-center gap-2">
                <div className="w-1 h-5 rounded-full" style={{ backgroundColor: COLORS.primary }} />
                {selectedCompany.displayName} — Staff
              </Typography>
              {!loadingCompanyUsers && (
                <Typography variant="small" className="text-gray-500 dark:text-gray-400 mt-0.5">
                  {companyUsers.length} user{companyUsers.length !== 1 ? 's' : ''}
                  {companyUsers.filter(u => u.status === 'ACTIVE').length > 0 && (
                    <span className="ml-2 text-green-600 dark:text-green-400">
                      · {companyUsers.filter(u => u.status === 'ACTIVE').length} active
                    </span>
                  )}
                  {companyUsers.filter(u => u.adLinked).length > 0 && (
                    <span className="ml-2 text-cyan-600 dark:text-cyan-400">
                      · {companyUsers.filter(u => u.adLinked).length} AD linked
                    </span>
                  )}
                </Typography>
              )}
            </div>
            <div className="flex items-center gap-2">
              <Button
                size="sm"
                className="flex items-center gap-1.5 normal-case"
                style={{ backgroundColor: COLORS.primary }}
                onClick={() => setAddCompanyUserOpen(true)}
              >
                <UserPlusIcon className="w-4 h-4" />
                Add Staff
              </Button>
            </div>
          </div>
          <div className="overflow-x-auto">
            {loadingCompanyUsers ? (
              <div className="flex items-center justify-center py-12 gap-3">
                <Spinner className="h-6 w-6" color="cyan" />
                <Typography className="text-gray-500 dark:text-gray-400 animate-pulse">Loading users...</Typography>
              </div>
            ) : companyUsersError ? (
              <Alert color="red" className="m-4 rounded-xl" icon={<ExclamationTriangleIcon className="w-5 h-5" />}>
                {companyUsersError}
              </Alert>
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
                    companyUsers.map((user) => {
                      const isActive = user.status === 'ACTIVE';
                      const isLocked = user.status === 'LOCKED';
                      const statusColor = isActive ? 'text-green-600 dark:text-green-400'
                        : isLocked ? 'text-red-600 dark:text-red-400'
                        : 'text-gray-500 dark:text-gray-400';
                      const StatusIcon = isActive ? CheckCircleIcon : isLocked ? LockClosedIcon : XCircleIcon;
                      const initials = (user.displayName || user.username || '?').split(' ').map(w => w[0]).join('').slice(0, 2).toUpperCase();
                      return (
                        <tr key={user.id} className="hover:bg-gray-50/50 dark:hover:bg-gray-800/30 transition-colors">
                          <td className="px-6 py-4">
                            <div className="flex items-center gap-3">
                              <div className="w-9 h-9 rounded-xl bg-cyan-100 dark:bg-cyan-900/20 flex items-center justify-center shrink-0">
                                <span className="text-xs font-bold text-cyan-700 dark:text-cyan-300">{initials}</span>
                              </div>
                              <div>
                                <Typography className="font-medium text-gray-900 dark:text-white text-sm">
                                  {user.displayName || user.username}
                                </Typography>
                                <Typography className="text-xs text-gray-500 dark:text-gray-400">{user.email}</Typography>
                              </div>
                            </div>
                          </td>
                          <td className="px-6 py-4">
                            <Typography className="text-sm text-gray-600 dark:text-gray-400">{user.department || '—'}</Typography>
                          </td>
                          <td className="px-6 py-4">
                            <Typography className="text-sm text-gray-600 dark:text-gray-400">{user.jobTitle || '—'}</Typography>
                          </td>
                          <td className="px-6 py-4">
                            <div className="flex items-center gap-2">
                              <StatusIcon className={`w-4 h-4 ${statusColor}`} />
                              <span className={`text-sm capitalize ${statusColor}`}>{(user.status || 'Unknown').toLowerCase()}</span>
                            </div>
                          </td>
                          <td className="px-6 py-4">
                            <div className="flex items-center gap-2">
                              {user.mfaEnabled ? (
                                <><LockClosedIcon className="w-4 h-4 text-cyan-500" /><span className="text-sm text-cyan-600 dark:text-cyan-400">On</span></>
                              ) : (
                                <><EyeIcon className="w-4 h-4 text-gray-400" /><span className="text-sm text-gray-500">Off</span></>
                              )}
                            </div>
                          </td>
                          <td className="px-6 py-4">
                            <div className="flex items-center gap-2">
                              {user.adLinked ? (
                                <><ShieldCheckIcon className="w-4 h-4 text-emerald-500" /><span className="text-sm text-emerald-600 dark:text-emerald-400">Linked</span></>
                              ) : (
                                <><ClockIcon className="w-4 h-4 text-amber-500" /><span className="text-sm text-amber-600 dark:text-amber-400">Not linked</span></>
                              )}
                            </div>
                          </td>
                          <td className="px-6 py-4">
                            <div className="flex items-center justify-center gap-1.5">
                              <button
                                onClick={() => navigate(`/dashboard/user/${user.id}`)}
                                className="flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium text-cyan-700 bg-cyan-50 hover:bg-cyan-100 dark:text-cyan-300 dark:bg-cyan-900/20 dark:hover:bg-cyan-900/40 rounded-lg transition-colors"
                              >
                                <EyeIcon className="w-3.5 h-3.5" />
                                View
                              </button>
                              <button
                                onClick={() => handleOpenCompanyUserEdit(user)}
                                className="flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium text-blue-700 bg-blue-50 hover:bg-blue-100 dark:text-blue-300 dark:bg-blue-900/20 dark:hover:bg-blue-900/40 rounded-lg transition-colors"
                              >
                                <PencilIcon className="w-3.5 h-3.5" />
                                Edit
                              </button>
                              <button
                                onClick={() => handleOpenCompanyUserDelete(user)}
                                className="flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium text-red-700 bg-red-50 hover:bg-red-100 dark:text-red-300 dark:bg-red-900/20 dark:hover:bg-red-900/40 rounded-lg transition-colors"
                              >
                                <TrashIcon className="w-3.5 h-3.5" />
                                Delete
                              </button>
                            </div>
                          </td>
                        </tr>
                      );
                    })
                  ) : (
                    <tr>
                      <td colSpan="7" className="px-6 py-12 text-center">
                        <div className="flex flex-col items-center gap-3">
                          <div className="w-16 h-16 rounded-full bg-gray-100 dark:bg-gray-800 flex items-center justify-center">
                            <UserGroupIcon className="w-8 h-8 text-gray-400" />
                          </div>
                          <Typography className="text-gray-500 dark:text-gray-400">
                            No users in {selectedCompany.displayName}
                          </Typography>
                        </div>
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            )}
          </div>
        </GlassCard>
      ) : (
        <GlassCard className={`transition-all duration-500 ${mounted ? "opacity-100 translate-y-0" : "opacity-0 translate-y-4"}`}>
          <div className="p-6 border-b border-gray-200 dark:border-gray-800">
            <Typography variant="h6" className="font-bold text-gray-900 dark:text-white flex items-center gap-2">
              <div className="w-1 h-5 rounded-full" style={{ backgroundColor: COLORS.primary }} />
              Staff Accounts (Admins &amp; IT Support)
            </Typography>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full min-w-[900px]">
              <thead>
                <tr className="bg-gray-50/50 dark:bg-gray-800/30">
                  <th className="px-6 py-4 text-left text-xs font-semibold text-gray-500 dark:text-gray-400 uppercase tracking-wider">
                    User
                  </th>
                  <th className="px-6 py-4 text-left text-xs font-semibold text-gray-500 dark:text-gray-400 uppercase tracking-wider">
                    Role
                  </th>
                  <th className="px-6 py-4 text-left text-xs font-semibold text-gray-500 dark:text-gray-400 uppercase tracking-wider">
                    Status
                  </th>
                  <th className="px-6 py-4 text-left text-xs font-semibold text-gray-500 dark:text-gray-400 uppercase tracking-wider">
                    MFA
                  </th>
                  <th className="px-6 py-4 text-left text-xs font-semibold text-gray-500 dark:text-gray-400 uppercase tracking-wider">
                    Email Verified
                  </th>
                  <th className="px-6 py-4 text-left text-xs font-semibold text-gray-500 dark:text-gray-400 uppercase tracking-wider">
                    Joined
                  </th>
                  <th className="px-6 py-4 text-center text-xs font-semibold text-gray-500 dark:text-gray-400 uppercase tracking-wider">
                    Actions
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100 dark:divide-gray-800">
                {staffUsers?.length > 0 ? (
                  staffUsers.map((user) => (
                    <tr
                      key={user.id}
                      className="hover:bg-gray-50/50 dark:hover:bg-gray-800/30 transition-colors"
                    >
                      <td className="px-6 py-4">
                        <div className="flex items-center gap-3">
                          <Avatar
                            src={user.avatar || `https://ui-avatars.com/api/?name=${encodeURIComponent(user.username || "U")}&background=random`}
                            alt={user.username}
                            size="sm"
                            className="border-2 border-gray-100 dark:border-gray-700"
                          />
                          <div>
                            <Typography className="font-medium text-gray-900 dark:text-white text-sm">
                              {user.firstName && user.lastName
                                ? `${user.firstName} ${user.lastName}`
                                : user.username}
                            </Typography>
                            <Typography className="text-xs text-gray-500 dark:text-gray-400">
                              {user.email}
                            </Typography>
                          </div>
                        </div>
                      </td>
                      <td className="px-6 py-4">
                        <Chip
                          value={(user.role || "USER").replace("ROLE_", "")}
                          color={getRoleColor(user.role)}
                          size="sm"
                          className="w-fit text-xs"
                          variant="ghost"
                        />
                      </td>
                      <td className="px-6 py-4">
                        <div className="flex items-center gap-2">
                          {user.enabled !== false ? (
                            <CheckCircleIcon className="w-4 h-4 text-green-500" />
                          ) : (
                            <XCircleIcon className="w-4 h-4 text-red-500" />
                          )}
                          <span className={`text-sm ${user.enabled !== false ? "text-green-600 dark:text-green-400" : "text-red-600 dark:text-red-400"}`}>
                            {user.enabled !== false ? "Active" : "Disabled"}
                          </span>
                        </div>
                      </td>
                      <td className="px-6 py-4">
                        <div className="flex items-center gap-2">
                          {user.mfaEnabled ? (
                            <>
                              <LockClosedIcon className="w-4 h-4 text-cyan-500" />
                              <span className="text-sm text-cyan-600 dark:text-cyan-400">Enabled</span>
                            </>
                          ) : (
                            <>
                              <EyeIcon className="w-4 h-4 text-gray-400" />
                              <span className="text-sm text-gray-500">Disabled</span>
                            </>
                          )}
                        </div>
                      </td>
                      <td className="px-6 py-4">
                        <div className="flex items-center gap-2">
                          {user.emailVerified ? (
                            <ShieldCheckIcon className="w-4 h-4 text-emerald-500" />
                          ) : (
                            <ClockIcon className="w-4 h-4 text-amber-500" />
                          )}
                          <span className={`text-sm ${user.emailVerified ? "text-emerald-600 dark:text-emerald-400" : "text-amber-600 dark:text-amber-400"}`}>
                            {user.emailVerified ? "Verified" : "Pending"}
                          </span>
                        </div>
                      </td>
                      <td className="px-6 py-4">
                        <Typography className="text-sm text-gray-600 dark:text-gray-400">
                          {user.createdTimestamp
                            ? formatDistanceToNow(new Date(user.createdTimestamp))
                            : "Unknown"}
                        </Typography>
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
                        <div className="w-16 h-16 rounded-full bg-gray-100 dark:bg-gray-800 flex items-center justify-center">
                          <UserGroupIcon className="w-8 h-8 text-gray-400" />
                        </div>
                        <Typography className="text-gray-500 dark:text-gray-400">
                          No users found
                        </Typography>
                        <Button
                          variant="text"
                          size="sm"
                          className="text-cyan-600 dark:text-cyan-400"
                          onClick={() => handleOpenUserForm()}
                        >
                          Create your first user
                        </Button>
                      </div>
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </GlassCard>
      )}

      {/* Microsoft / VegaNext Users Section */}
      {microsoftUsers.length > 0 && (
        <GlassCard className={`transition-all duration-500 ${mounted ? "opacity-100 translate-y-0" : "opacity-0 translate-y-4"}`}>
          <div className="p-6 border-b border-gray-200 dark:border-gray-800 flex items-center justify-between">
            <div>
              <Typography variant="h6" className="font-bold text-gray-900 dark:text-white flex items-center gap-2">
                <div className="w-1 h-5 rounded-full bg-blue-500" />
                Microsoft / VegaNext Users
                <span className="inline-flex items-center gap-1 px-2 py-0.5 text-xs font-medium text-blue-700 dark:text-blue-300 bg-blue-50 dark:bg-blue-900 rounded-full border border-blue-200 dark:border-blue-700">
                  <img src="https://upload.wikimedia.org/wikipedia/commons/4/44/Microsoft_logo.svg" className="h-3 w-3" alt="" />
                  @veganext.com
                </span>
              </Typography>
              <Typography variant="small" className="text-gray-500 dark:text-gray-400 mt-0.5">
                {microsoftUsers.length} user{microsoftUsers.length !== 1 ? 's' : ''} registered via Microsoft SSO
              </Typography>
            </div>
          </div>
          <div className="overflow-x-auto">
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
                {microsoftUsers.map((user) => (
                  <tr key={user.id} className="hover:bg-gray-50/50 dark:hover:bg-gray-800/30 transition-colors">
                    <td className="px-6 py-4">
                      <div className="flex items-center gap-3">
                        <div className="relative">
                          <Avatar
                            src={user.avatar || `https://ui-avatars.com/api/?name=${encodeURIComponent((user.firstName && user.lastName) ? `${user.firstName}+${user.lastName}` : user.username || "U")}&background=0078d4&color=fff`}
                            alt={user.username}
                            size="sm"
                            className="border-2 border-blue-100 dark:border-blue-900"
                          />
                          <div className="absolute -bottom-1 -right-1 w-3.5 h-3.5 rounded-full bg-white dark:bg-gray-900 flex items-center justify-center shadow-sm">
                            <div className="w-2.5 h-2.5 rounded-full bg-blue-500" />
                          </div>
                        </div>
                        <div>
                          <Typography className="font-medium text-gray-900 dark:text-white text-sm">
                            {user.firstName && user.lastName ? `${user.firstName} ${user.lastName}` : user.username}
                          </Typography>
                          <Typography className="text-xs text-gray-500 dark:text-gray-400">{user.email}</Typography>
                        </div>
                      </div>
                    </td>
                    <td className="px-6 py-4">
                      <Chip
                        value={(user.role || "USER").replace("ROLE_", "")}
                        color={getRoleColor(user.role)}
                        size="sm"
                        className="w-fit text-xs"
                        variant="ghost"
                      />
                    </td>
                    <td className="px-6 py-4">
                      <div className="flex items-center gap-2">
                        {user.enabled !== false ? (
                          <CheckCircleIcon className="w-4 h-4 text-green-500" />
                        ) : (
                          <XCircleIcon className="w-4 h-4 text-red-500" />
                        )}
                        <span className={`text-sm ${user.enabled !== false ? "text-green-600 dark:text-green-400" : "text-red-600 dark:text-red-400"}`}>
                          {user.enabled !== false ? "Active" : "Disabled"}
                        </span>
                      </div>
                    </td>
                    <td className="px-6 py-4">
                      <div className="flex items-center gap-2">
                        {user.mfaEnabled ? (
                          <><LockClosedIcon className="w-4 h-4 text-cyan-500" /><span className="text-sm text-cyan-600 dark:text-cyan-400">Enabled</span></>
                        ) : (
                          <><EyeIcon className="w-4 h-4 text-gray-400" /><span className="text-sm text-gray-500">Disabled</span></>
                        )}
                      </div>
                    </td>
                    <td className="px-6 py-4">
                      <div className="flex items-center gap-2">
                        <img src="https://upload.wikimedia.org/wikipedia/commons/4/44/Microsoft_logo.svg" className="h-4 w-4" alt="Microsoft" />
                        <span className="text-sm text-blue-600 dark:text-blue-400 font-medium">Microsoft SSO</span>
                      </div>
                    </td>
                    <td className="px-6 py-4">
                      <Typography className="text-sm text-gray-600 dark:text-gray-400">
                        {user.createdAt ? formatDistanceToNow(new Date(user.createdAt)) : "Unknown"}
                      </Typography>
                    </td>
                    <td className="px-6 py-4">
                      <div className="flex items-center justify-center gap-1.5">
                        <button
                          onClick={() => navigate(`/dashboard/user/${user.id}`)}
                          className="flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium text-cyan-700 bg-cyan-50 hover:bg-cyan-100 dark:text-cyan-300 dark:bg-cyan-900 dark:hover:bg-cyan-800 rounded-lg transition-colors"
                        >
                          <EyeIcon className="w-3.5 h-3.5" />
                          View
                        </button>
                        <button
                          onClick={() => navigate(`/dashboard/identity/ms-user/${user.id}/edit`)}
                          className="flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium text-blue-700 bg-blue-50 hover:bg-blue-100 dark:text-blue-300 dark:bg-blue-900 dark:hover:bg-blue-800 rounded-lg transition-colors"
                        >
                          <PencilIcon className="w-3.5 h-3.5" />
                          Edit
                        </button>
                        <button
                          onClick={() => handleOpenMsUserDelete(user)}
                          className="flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium text-red-700 bg-red-50 hover:bg-red-100 dark:text-red-300 dark:bg-red-900 dark:hover:bg-red-800 rounded-lg transition-colors"
                        >
                          <TrashIcon className="w-3.5 h-3.5" />
                          Delete
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </GlassCard>
      )}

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
      <Dialog
        open={deleteDialogOpen}
        handler={() => !deleting && setDeleteDialogOpen(false)}
        size="sm"
      >
        <DialogHeader className="flex items-center gap-3 text-red-600">
          <ExclamationTriangleIcon className="w-6 h-6" />
          Delete User
        </DialogHeader>
        <DialogBody>
          <Typography className="text-gray-600 dark:text-gray-300">
            Are you sure you want to delete <strong>{userToDelete?.username}</strong>?
            This action cannot be undone.
          </Typography>
        </DialogBody>
        <DialogFooter className="flex gap-3">
          <Button
            variant="text"
            color="gray"
            onClick={() => setDeleteDialogOpen(false)}
            disabled={deleting}
          >
            Cancel
          </Button>
          <Button
            color="red"
            onClick={handleConfirmDelete}
            loading={deleting ? true : undefined}
            className="flex items-center gap-2"
          >
            <TrashIcon className="w-4 h-4" />
            Delete
          </Button>
        </DialogFooter>
      </Dialog>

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
          companyService.getCompanyUsers(selectedCompany.id)
            .then(res => {
              const list = res.data?.content || res.data?.data || res.data || [];
              setCompanyUsers(Array.isArray(list) ? list : []);
            })
            .catch(err => setCompanyUsersError(err.response?.data?.message || err.message || 'Failed to load'))
            .finally(() => setLoadingCompanyUsers(false));
        }}
        companyId={selectedCompany?.id}
        companyName={selectedCompany?.displayName}
      />

      {/* Edit Company User Dialog */}
      <Dialog
        open={companyUserEditOpen}
        handler={handleCloseCompanyUserEdit}
        size="md"
      >
        <DialogHeader className="flex items-center gap-3 text-blue-600">
          <PencilIcon className="w-6 h-6" />
          Edit User
          {companyUserToEdit && (
            <span className="text-sm font-normal text-gray-500 ml-1">
              — {companyUserToEdit.displayName || companyUserToEdit.username}
            </span>
          )}
        </DialogHeader>
        <DialogBody>
          <div className="space-y-4">
            <div>
              <label className="block text-xs font-medium text-gray-700 dark:text-gray-300 mb-1">Display Name</label>
              <Input
                label="Display Name"
                value={companyUserEditForm.displayName}
                onChange={(e) => setCompanyUserEditForm(prev => ({ ...prev, displayName: e.target.value }))}
              />
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div>
                <Input
                  label="Department"
                  value={companyUserEditForm.department}
                  onChange={(e) => setCompanyUserEditForm(prev => ({ ...prev, department: e.target.value }))}
                />
              </div>
              <div>
                <Input
                  label="Job Title"
                  value={companyUserEditForm.jobTitle}
                  onChange={(e) => setCompanyUserEditForm(prev => ({ ...prev, jobTitle: e.target.value }))}
                />
              </div>
            </div>
            <div className="p-3 rounded-xl bg-blue-50 dark:bg-blue-900/10 border border-blue-200 dark:border-blue-800">
              <Typography variant="small" className="text-blue-700 dark:text-blue-400 text-xs">
                Changes will be applied to the user's Azure AD profile and synced to the local identity store.
              </Typography>
            </div>
          </div>
        </DialogBody>
        <DialogFooter className="flex gap-3">
          <Button variant="text" color="gray" onClick={handleCloseCompanyUserEdit} disabled={savingCompanyUser}>
            Cancel
          </Button>
          <Button
            color="blue"
            onClick={handleSaveCompanyUser}
            loading={savingCompanyUser ? true : undefined}
            className="flex items-center gap-2"
          >
            <CheckCircleIcon className="w-4 h-4" />
            Save Changes
          </Button>
        </DialogFooter>
      </Dialog>

      {/* Delete Company User Confirmation Dialog */}
      <Dialog
        open={companyUserDeleteOpen}
        handler={() => !deletingCompanyUser && setCompanyUserDeleteOpen(false)}
        size="sm"
      >
        <DialogHeader className="flex items-center gap-3 text-red-600">
          <ExclamationTriangleIcon className="w-6 h-6" />
          Delete Azure AD User
        </DialogHeader>
        <DialogBody>
          <Typography className="text-gray-600 dark:text-gray-300">
            Are you sure you want to permanently delete{' '}
            <strong>{companyUserToDelete?.displayName || companyUserToDelete?.username}</strong> from Azure AD?
          </Typography>
          <Typography variant="small" className="text-red-500 dark:text-red-400 mt-2">
            This will remove the user from Azure AD and all associated company groups. This action cannot be undone.
          </Typography>
        </DialogBody>
        <DialogFooter className="flex gap-3">
          <Button
            variant="text"
            color="gray"
            onClick={() => setCompanyUserDeleteOpen(false)}
            disabled={deletingCompanyUser}
          >
            Cancel
          </Button>
          <Button
            color="red"
            onClick={handleConfirmCompanyUserDelete}
            loading={deletingCompanyUser ? true : undefined}
            className="flex items-center gap-2"
          >
            <TrashIcon className="w-4 h-4" />
            Delete from Azure AD
          </Button>
        </DialogFooter>
      </Dialog>

      {/* Edit User Dialog (for existing users) */}
      {userToEdit && (
        <Dialog
          open={userFormOpen}
          handler={handleCloseUserForm}
          size="md"
        >
          <DialogHeader className="flex items-center gap-3 text-cyan-600">
            <UserCircleIcon className="w-6 h-6" />
            Edit User
          </DialogHeader>
          <DialogBody>
            <div className="space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <Input
                  label="Username"
                  value={formData.username}
                  onChange={(e) => setFormData(prev => ({ ...prev, username: e.target.value }))}
                  disabled={!!userToEdit}
                  required
                />
                <Input
                  type="email"
                  label="Email"
                  value={formData.email}
                  onChange={(e) => setFormData(prev => ({ ...prev, email: e.target.value }))}
                  required
                />
              </div>
              <div className="grid grid-cols-2 gap-4">
                <Input
                  label="First Name"
                  value={formData.firstName}
                  onChange={(e) => setFormData(prev => ({ ...prev, firstName: e.target.value }))}
                />
                <Input
                  label="Last Name"
                  value={formData.lastName}
                  onChange={(e) => setFormData(prev => ({ ...prev, lastName: e.target.value }))}
                />
              </div>
              <div className="grid grid-cols-2 gap-4">
                <select
                  className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-md
                             bg-white dark:bg-gray-800 text-gray-900 dark:text-white
                             focus:outline-none focus:ring-2 focus:ring-cyan-500"
                  value={formData.role}
                  onChange={(e) => setFormData(prev => ({ ...prev, role: e.target.value }))}
                >
                  <option value="IT_SUPPORT">IT Support</option>
                  <option value="ADMIN">Admin</option>
                  <option value="SUPERADMIN">Super Admin</option>
                </select>
                <div className="flex items-center gap-2">
                  <Checkbox
                    checked={formData.enabled}
                    onChange={(e) => setFormData(prev => ({ ...prev, enabled: e.target.checked }))}
                  />
                  <Typography className="text-sm text-gray-600 dark:text-gray-400">
                    Account Enabled
                  </Typography>
                </div>
              </div>
            </div>
          </DialogBody>
          <DialogFooter className="flex gap-3">
            <Button
              variant="text"
              color="gray"
              onClick={handleCloseUserForm}
              disabled={savingUser}
            >
              Cancel
            </Button>
            <Button
              color="cyan"
              onClick={handleSaveUser}
              loading={savingUser ? true : undefined}
              disabled={!formData.username || !formData.email}
              className="flex items-center gap-2"
            >
              <CheckCircleIcon className="w-4 h-4" />
              Update User
            </Button>
          </DialogFooter>
        </Dialog>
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
      <Dialog open={msUserEditOpen} handler={() => !savingMsUser && setMsUserEditOpen(false)} size="md">
        <DialogHeader className="flex items-center gap-3 text-blue-600">
          <img src="https://upload.wikimedia.org/wikipedia/commons/4/44/Microsoft_logo.svg" className="h-5 w-5" alt="" />
          Edit Microsoft / VegaNext User
        </DialogHeader>
        <DialogBody>
          <div className="space-y-4">
            {/* Azure AD sync notice */}
            <div className="flex items-start gap-2 p-3 bg-blue-50 dark:bg-blue-900 rounded-lg border border-blue-200 dark:border-blue-700">
              <img src="https://upload.wikimedia.org/wikipedia/commons/4/44/Microsoft_logo.svg" className="h-4 w-4 mt-0.5 shrink-0" alt="" />
              <Typography variant="small" className="text-blue-700 dark:text-blue-300">
                Role and display name changes will be synced to the user's Azure AD profile (jobTitle + displayName).
              </Typography>
            </div>

            <div className="grid grid-cols-2 gap-4">
              <Input
                label="First Name"
                value={msUserEditForm.firstName}
                onChange={(e) => setMsUserEditForm(prev => ({ ...prev, firstName: e.target.value }))}
              />
              <Input
                label="Last Name"
                value={msUserEditForm.lastName}
                onChange={(e) => setMsUserEditForm(prev => ({ ...prev, lastName: e.target.value }))}
              />
            </div>

            <div>
              <Typography variant="small" className="font-medium text-gray-700 dark:text-gray-300 mb-2">
                Role (synced bidirectionally to Azure AD)
              </Typography>
              <div className="grid grid-cols-2 gap-2">
                {MS_ROLE_OPTIONS.map(opt => (
                  <button
                    key={opt.value}
                    type="button"
                    onClick={() => setMsUserEditForm(prev => ({ ...prev, role: opt.value }))}
                    className={`flex items-center gap-2 px-4 py-3 rounded-xl border-2 text-sm font-medium transition-all ${
                      msUserEditForm.role === opt.value
                        ? 'border-blue-500 bg-blue-50 dark:bg-blue-900 text-blue-700 dark:text-blue-300'
                        : 'border-gray-200 dark:border-gray-700 text-gray-600 dark:text-gray-400 hover:border-blue-300 dark:hover:border-blue-700'
                    }`}
                  >
                    <div className={`w-2 h-2 rounded-full ${msUserEditForm.role === opt.value ? 'bg-blue-500' : 'bg-gray-300 dark:bg-gray-600'}`} />
                    <span>{opt.label}</span>
                    <span className="ml-auto text-[10px] text-gray-400 dark:text-gray-500">{opt.jobTitle}</span>
                  </button>
                ))}
              </div>
            </div>

            <div className="p-3 bg-gray-50 dark:bg-gray-800 rounded-lg">
              <Typography variant="small" className="text-gray-500 dark:text-gray-400">
                <strong>Email:</strong> {msUserToEdit?.email}
              </Typography>
              {msUserToEdit?.providerId && (
                <Typography variant="small" className="text-gray-400 dark:text-gray-500 mt-1">
                  <strong>Azure AD ID:</strong> {msUserToEdit.providerId}
                </Typography>
              )}
            </div>
          </div>
        </DialogBody>
        <DialogFooter className="flex gap-3">
          <Button variant="text" color="gray" onClick={() => setMsUserEditOpen(false)} disabled={savingMsUser}>
            Cancel
          </Button>
          <Button
            style={{ backgroundColor: COLORS.secondary }}
            onClick={handleSaveMsUser}
            loading={savingMsUser ? true : undefined}
            className="flex items-center gap-2"
          >
            <CheckCircleIcon className="w-4 h-4" />
            Save & Sync to Azure AD
          </Button>
        </DialogFooter>
      </Dialog>

      {/* Delete Microsoft User Confirmation Dialog */}
      <Dialog open={msUserDeleteOpen} handler={() => !deletingMsUser && setMsUserDeleteOpen(false)} size="sm">
        <DialogHeader className="flex items-center gap-3 text-red-600">
          <ExclamationTriangleIcon className="w-6 h-6" />
          Remove Microsoft User
        </DialogHeader>
        <DialogBody>
          <Typography className="text-gray-600 dark:text-gray-300">
            Remove <strong>{msUserToDelete?.firstName && msUserToDelete?.lastName
              ? `${msUserToDelete.firstName} ${msUserToDelete.lastName}`
              : msUserToDelete?.email}</strong> from VegaOps?
          </Typography>
          <Typography variant="small" className="text-amber-600 dark:text-amber-400 mt-2">
            This removes the user's VegaOps account. Their Azure AD account in VegaNext will remain unchanged.
          </Typography>
        </DialogBody>
        <DialogFooter className="flex gap-3">
          <Button variant="text" color="gray" onClick={() => setMsUserDeleteOpen(false)} disabled={deletingMsUser}>
            Cancel
          </Button>
          <Button
            color="red"
            onClick={handleConfirmMsUserDelete}
            loading={deletingMsUser ? true : undefined}
            className="flex items-center gap-2"
          >
            <TrashIcon className="w-4 h-4" />
            Remove from VegaOps
          </Button>
        </DialogFooter>
      </Dialog>
    </div>
  );
}

export default Identity;
