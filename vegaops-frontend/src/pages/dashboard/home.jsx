import React, { useState, useEffect, useCallback } from "react";
import { useNavigate } from "react-router-dom";
import {
  AreaChart,
  Area,
  BarChart,
  Bar,
  PieChart,
  Pie,
  Cell,
  LineChart,
  Line,
  RadialBarChart,
  RadialBar,
  ComposedChart,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  Legend,
} from "recharts";
import { Typography, Button, Spinner } from "@material-tailwind/react";
import {
  BuildingOfficeIcon,
  UsersIcon,
  ComputerDesktopIcon,
  TicketIcon,
  XMarkIcon,
  EyeIcon,
  CheckCircleIcon,
  ShieldCheckIcon,
  ArrowRightIcon,
  ArrowPathIcon,
  ExclamationTriangleIcon,
  EnvelopeIcon,
} from "@heroicons/react/24/solid";
import { useAuth } from "@/contexts/AuthContext";
import { useCompany } from "@/contexts/CompanyContext";
import { assetService } from "@/services/assetService";
import { companyService } from "@/services/companyService";
import { useDashboardData } from "@/hooks/useDashboardData";
import { ticketService } from "@/services/ticketService";

// ─── Palette ──────────────────────────────────────────────────────────────────
const C = {
  primary: "#0ea5e9",
  success: "#10b981",
  warning: "#f59e0b",
  danger: "#ef4444",
  purple: "#8b5cf6",
  cyan: "#06b6d4",
  orange: "#f97316",
  pink: "#ec4899",
};
const COMPANY_PALETTE = [
  C.cyan,
  C.success,
  C.warning,
  C.purple,
  C.orange,
  C.primary,
  C.pink,
  C.danger,
];

// ─── Animated Counter ─────────────────────────────────────────────────────────
function AnimatedCounter({ value = 0, duration = 900 }) {
  const [count, setCount] = useState(0);
  useEffect(() => {
    if (!value) {
      setCount(0);
      return;
    }
    const steps = 40;
    const inc = value / steps;
    let cur = 0;
    const t = setInterval(() => {
      cur = Math.min(cur + inc, value);
      setCount(Math.floor(cur));
      if (cur >= value) clearInterval(t);
    }, duration / steps);
    return () => clearInterval(t);
  }, [value, duration]);
  return <>{count.toLocaleString()}</>;
}

// ─── Stat Card ───────────────────────────────────────────────────────────────
function StatCard({
  title,
  value,
  icon: Icon,
  color,
  subtitle,
  loading,
  onClick,
  onSubtitleClick,
}) {
  return (
    <div
      onClick={onClick}
      className={`relative overflow-hidden rounded-2xl border border-gray-200 bg-white p-6 shadow-sm dark:border-gray-800 dark:bg-gray-900 ${onClick ? "cursor-pointer hover:shadow-md" : ""} transition-all duration-200`}
    >
      <div className="flex items-start justify-between">
        <div>
          <p className="text-xs font-semibold uppercase tracking-wider text-gray-400 dark:text-gray-500">
            {title}
          </p>
          <p className="mt-2 text-3xl font-bold text-gray-900 dark:text-white">
            {loading ? (
              <span className="text-gray-200 dark:text-gray-700">—</span>
            ) : (
              <AnimatedCounter value={value} />
            )}
          </p>
          {subtitle && (
            <p
              onClick={
                onSubtitleClick
                  ? (e) => {
                      e.stopPropagation();
                      onSubtitleClick();
                    }
                  : undefined
              }
              className={`mt-1 text-xs ${onSubtitleClick ? "cursor-pointer font-semibold underline-offset-2 hover:underline" : "text-gray-500 dark:text-gray-500"}`}
              style={onSubtitleClick ? { color } : undefined}
            >
              {subtitle}
            </p>
          )}
        </div>
        <div
          className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl"
          style={{ background: `${color}18` }}
        >
          <Icon className="h-6 w-6" style={{ color }} />
        </div>
      </div>
      <div
        className="absolute bottom-0 left-0 h-0.5 w-full"
        style={{ background: `linear-gradient(90deg, ${color}, transparent)` }}
      />
    </div>
  );
}

// ─── Company Card ─────────────────────────────────────────────────────────────
function CompanyCard({ company, idx, onView }) {
  const color = COMPANY_PALETTE[idx % COMPANY_PALETTE.length];
  const initials = (company.displayName || "?")
    .split(" ")
    .map((w) => w[0])
    .join("")
    .slice(0, 2)
    .toUpperCase();
  const isActive = company.status === "ACTIVE";
  return (
    <div className="group rounded-2xl border border-gray-200 bg-white p-5 shadow-sm transition-all duration-200 hover:border-gray-300 hover:shadow-lg dark:border-gray-800 dark:bg-gray-900 dark:hover:border-gray-700">
      <div className="mb-4 flex items-center gap-3">
        <div
          className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl text-sm font-bold text-white"
          style={{ background: color }}
        >
          {initials}
        </div>
        <div className="min-w-0 flex-1">
          <p className="truncate text-sm font-semibold leading-tight text-gray-900 dark:text-white">
            {company.displayName}
          </p>
          {company.domain && (
            <p className="truncate text-xs text-gray-500 dark:text-gray-400">
              {company.domain}
            </p>
          )}
        </div>
        <span
          className={`shrink-0 rounded-full px-2 py-0.5 text-[10px] font-bold tracking-wide ${
            isActive
              ? "bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-400"
              : "bg-gray-100 text-gray-500 dark:bg-gray-800 dark:text-gray-400"
          }`}
        >
          {isActive ? "ACTIVE" : "OFF"}
        </span>
      </div>

      <div className="flex items-center gap-3">
        <div
          className="flex flex-1 items-center gap-1.5 text-sm"
          style={{ color }}
        >
          <UsersIcon className="h-4 w-4" />
          <span className="font-bold text-gray-900 dark:text-white">
            {company.userCount ?? 0}
          </span>
          <span className="text-xs text-gray-500">
            {(company.userCount ?? 0) === 1 ? "user" : "users"}
          </span>
        </div>
        <button
          onClick={() => onView(company)}
          className="flex items-center gap-1 rounded-xl px-3 py-1.5 text-xs font-semibold transition-colors"
          style={{ color, background: `${color}30` }}
        >
          <EyeIcon className="h-3 w-3" /> View
        </button>
      </div>

      {company.description && (
        <p className="mt-3 line-clamp-2 text-[11px] text-gray-400 dark:text-gray-600">
          {company.description}
        </p>
      )}
    </div>
  );
}

// ─── Premium Chart Tooltip ────────────────────────────────────────────────────
function ChartTip({ active, payload, label }) {
  if (!active || !payload?.length) return null;
  return (
    <div className="min-w-[140px] rounded-2xl border border-gray-200/50 bg-white/95 p-4 text-sm shadow-2xl backdrop-blur-xl dark:border-gray-700/50 dark:bg-gray-800/95">
      {label && (
        <p className="mb-2.5 text-xs font-semibold uppercase tracking-wide text-gray-800 dark:text-gray-200">
          {label}
        </p>
      )}
      {payload.map((e, i) => (
        <div key={i} className="flex items-center justify-between gap-4 py-0.5">
          <div className="flex items-center gap-2">
            <div
              className="h-2.5 w-2.5 shrink-0 rounded-full ring-2 ring-white/50 dark:ring-gray-700/50"
              style={{ background: e.color }}
            />
            <span className="text-xs text-gray-500 dark:text-gray-400">
              {e.name}
            </span>
          </div>
          <span className="text-sm font-bold tabular-nums text-gray-900 dark:text-white">
            {typeof e.value === "number" ? e.value.toLocaleString() : e.value}
          </span>
        </div>
      ))}
    </div>
  );
}

// ─── Mini Sparkline (inline trend indicator) ─────────────────────────────────
function Sparkline({ data, color, height = 32, width = 80 }) {
  if (!data?.length) return null;
  return (
    <ResponsiveContainer width={width} height={height}>
      <AreaChart data={data} margin={{ top: 2, right: 2, bottom: 2, left: 2 }}>
        <defs>
          <linearGradient
            id={`spark-${color.replace("#", "")}`}
            x1="0"
            y1="0"
            x2="0"
            y2="1"
          >
            <stop offset="0%" stopColor={color} stopOpacity={0.3} />
            <stop offset="100%" stopColor={color} stopOpacity={0} />
          </linearGradient>
        </defs>
        <Area
          type="monotone"
          dataKey="v"
          stroke={color}
          strokeWidth={1.5}
          fill={`url(#spark-${color.replace("#", "")})`}
          dot={false}
        />
      </AreaChart>
    </ResponsiveContainer>
  );
}

// ─── Radial Progress Ring ────────────────────────────────────────────────────
function ProgressRing({ value, max, color, label, sublabel, size = 120 }) {
  const pct = max > 0 ? Math.round((value / max) * 100) : 0;
  const data = [{ name: label, value: pct, fill: color }];
  return (
    <div className="flex flex-col items-center gap-1">
      <div style={{ width: size, height: size }} className="relative">
        <RadialBarChart
          cx="50%"
          cy="50%"
          innerRadius="72%"
          outerRadius="100%"
          barSize={8}
          data={data}
          startAngle={90}
          endAngle={-270}
        >
          <RadialBar
            background={{ fill: "rgba(148,163,184,0.1)" }}
            clockWise
            dataKey="value"
            cornerRadius={10}
          />
        </RadialBarChart>
        <div className="absolute inset-0 flex flex-col items-center justify-center">
          <span className="text-xl font-extrabold tabular-nums text-gray-900 dark:text-white">
            {pct}%
          </span>
        </div>
      </div>
      <p className="text-center text-xs font-semibold text-gray-700 dark:text-gray-300">
        {label}
      </p>
      {sublabel && (
        <p className="text-center text-[10px] text-gray-400 dark:text-gray-500">
          {sublabel}
        </p>
      )}
    </div>
  );
}

// ─── Glass Panel wrapper ─────────────────────────────────────────────────────
function GlassPanel({ children, className = "", noPad = false }) {
  return (
    <div
      className={`rounded-2xl border border-gray-200/80 bg-white shadow-sm transition-shadow duration-300 hover:shadow-md dark:border-gray-800 dark:bg-gray-900 ${noPad ? "" : "p-6"} ${className}`}
    >
      {children}
    </div>
  );
}

// ─── Section Header ───────────────────────────────────────────────────────────
function SectionHeader({ title, color = C.cyan, action, actionLabel }) {
  return (
    <div className="mb-4 flex items-center justify-between">
      <h2 className="flex items-center gap-2 text-base font-bold text-gray-900 dark:text-white">
        <span
          className="inline-block h-5 w-1 rounded-full"
          style={{ background: color }}
        />
        {title}
      </h2>
      {action && (
        <button
          onClick={action}
          className="flex items-center gap-1 text-xs font-semibold transition-colors"
          style={{ color }}
        >
          {actionLabel} <ArrowRightIcon className="h-3 w-3" />
        </button>
      )}
    </div>
  );
}

// ─── Email Verification Banner ────────────────────────────────────────────────
function EmailVerificationBanner() {
  const { user, resendVerification } = useAuth();
  const [sent, setSent] = useState(false);
  const [sending, setSending] = useState(false);

  if (user?.emailVerified !== false) return null;

  const handleResend = async () => {
    setSending(true);
    await resendVerification(user.email);
    setSending(false);
    setSent(true);
  };

  return (
    <div className="flex items-start gap-4 rounded-2xl border border-amber-200 bg-amber-50 p-5 shadow-sm dark:border-amber-700/50 dark:bg-amber-900/10">
      <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-amber-100 dark:bg-amber-800/30">
        <ExclamationTriangleIcon className="h-5 w-5 text-amber-600 dark:text-amber-400" />
      </div>
      <div className="min-w-0 flex-1">
        <p className="text-sm font-semibold text-amber-800 dark:text-amber-300">
          Verify your email address to continue
        </p>
        <p className="mt-1 text-xs text-amber-700 dark:text-amber-400">
          A verification link was sent to{" "}
          <span className="font-medium">{user?.email}</span>. Check your inbox
          and click the link to activate your account. Until then, access to
          platform features is restricted.
        </p>
        {!sent ? (
          <button
            onClick={handleResend}
            disabled={sending}
            className="mt-3 flex items-center gap-1.5 text-xs font-semibold text-amber-700 transition-colors hover:text-amber-900 disabled:opacity-60 dark:text-amber-300 dark:hover:text-amber-100"
          >
            <EnvelopeIcon className="h-3.5 w-3.5" />
            {sending ? "Sending…" : "Resend verification email"}
          </button>
        ) : (
          <p className="mt-3 flex items-center gap-1.5 text-xs font-semibold text-green-600 dark:text-green-400">
            <CheckCircleIcon className="h-3.5 w-3.5" />
            Verification email sent! Check your inbox.
          </p>
        )}
      </div>
    </div>
  );
}

// ─── User Home (for USER role) ────────────────────────────────────────────────
function UserHome({ user }) {
  const navigate = useNavigate();
  const [recentTickets, setRecentTickets] = useState([]);
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  useEffect(() => {
    ticketService
      .getMySubmittedTickets(0, 5)
      .then((r) => setRecentTickets(r.content || r.data?.content || []))
      .catch(() => {});
  }, []);

  const ticketStatusColors = {
    OPEN: "bg-red-100 text-red-700",
    IN_PROGRESS: "bg-amber-100 text-amber-700",
    RESOLVED: "bg-green-100 text-green-700",
    CLOSED: "bg-gray-100 text-gray-600",
  };

  return (
    <div className="flex flex-col gap-6 pb-10">
      {/* Email verification banner */}
      <EmailVerificationBanner />

      {/* Welcome */}
      <div
        className={`duration-400 transition-all ${mounted ? "translate-y-0 opacity-100" : "translate-y-4 opacity-0"}`}
      >
        <Typography
          variant="h4"
          className="font-extrabold tracking-tight text-gray-900 dark:text-white"
        >
          {user?.firstName ? `Hello, ${user.firstName} 👋` : "Welcome"}
        </Typography>
        <Typography
          variant="small"
          className="mt-1 text-gray-400 dark:text-gray-500"
        >
          {new Date().toLocaleDateString("en-US", {
            weekday: "long",
            year: "numeric",
            month: "long",
            day: "numeric",
          })}
        </Typography>
      </div>

      {/* Quick Actions */}
      <div
        className={`duration-400 grid grid-cols-2 gap-4 transition-all delay-100 ${mounted ? "translate-y-0 opacity-100" : "translate-y-4 opacity-0"}`}
      >
        <button
          onClick={() => navigate("/dashboard/tickets")}
          className="group flex flex-col items-start gap-2 rounded-2xl border border-gray-200 bg-white p-5 shadow-sm transition-all hover:shadow-md dark:border-gray-800 dark:bg-gray-900"
        >
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-amber-50 dark:bg-amber-900/20">
            <TicketIcon className="h-5 w-5 text-amber-500" />
          </div>
          <p className="text-sm font-semibold text-gray-900 dark:text-white">
            My Tickets
          </p>
          <p className="text-xs text-gray-400">
            Create or track support requests
          </p>
        </button>
        <button
          onClick={() => navigate("/dashboard/my-device")}
          className="group flex flex-col items-start gap-2 rounded-2xl border border-gray-200 bg-white p-5 shadow-sm transition-all hover:shadow-md dark:border-gray-800 dark:bg-gray-900"
        >
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-cyan-50 dark:bg-cyan-900/20">
            <ComputerDesktopIcon className="h-5 w-5 text-cyan-500" />
          </div>
          <p className="text-sm font-semibold text-gray-900 dark:text-white">
            My Device
          </p>
          <p className="text-xs text-gray-400">View your assigned hardware</p>
        </button>
      </div>

      {/* Recent Tickets */}
      <div
        className={`duration-400 rounded-2xl border border-gray-200 bg-white shadow-sm transition-all delay-200 dark:border-gray-800 dark:bg-gray-900 ${mounted ? "translate-y-0 opacity-100" : "translate-y-4 opacity-0"}`}
      >
        <div className="flex items-center justify-between border-b border-gray-100 px-5 py-4 dark:border-gray-800">
          <h2 className="flex items-center gap-2 text-sm font-bold text-gray-900 dark:text-white">
            <span className="inline-block h-4 w-1 rounded-full bg-amber-400" />
            My Recent Tickets
          </h2>
          <button
            onClick={() => navigate("/dashboard/tickets")}
            className="flex items-center gap-1 text-xs font-semibold text-amber-500 hover:text-amber-600"
          >
            View all <ArrowRightIcon className="h-3 w-3" />
          </button>
        </div>
        {recentTickets.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-10 text-gray-400 dark:text-gray-600">
            <TicketIcon className="mb-2 h-8 w-8 opacity-30" />
            <p className="text-sm">No tickets yet</p>
            <button
              onClick={() => navigate("/dashboard/tickets")}
              className="mt-3 text-xs font-semibold text-amber-500 hover:text-amber-600"
            >
              Create your first ticket →
            </button>
          </div>
        ) : (
          <div className="divide-y divide-gray-100 dark:divide-gray-800/60">
            {recentTickets.map((ticket) => (
              <div
                key={ticket.id}
                className="flex cursor-pointer items-center gap-4 px-5 py-3.5 transition-colors hover:bg-gray-50 dark:hover:bg-gray-800/30"
                onClick={() => navigate("/dashboard/tickets")}
              >
                <TicketIcon className="h-4 w-4 shrink-0 text-gray-300 dark:text-gray-600" />
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-medium text-gray-900 dark:text-white">
                    {ticket.title || ticket.subject || "Untitled"}
                  </p>
                  <p className="text-xs text-gray-400">
                    {ticket.createdAt
                      ? new Date(ticket.createdAt).toLocaleDateString()
                      : ""}
                  </p>
                </div>
                <span
                  className={`shrink-0 rounded-full px-2 py-0.5 text-[11px] font-bold ${ticketStatusColors[ticket.status] || ticketStatusColors.OPEN}`}
                >
                  {(ticket.status || "OPEN").replace(/_/g, " ")}
                </span>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Help Cards */}
      <div
        className={`duration-400 grid grid-cols-1 gap-4 transition-all delay-300 sm:grid-cols-3 ${mounted ? "translate-y-0 opacity-100" : "translate-y-4 opacity-0"}`}
      >
        {[
          {
            label: "VPN Issues",
            desc: "Connectivity & access problems",
            color: "#0ea5e9",
          },
          {
            label: "Password Reset",
            desc: "Reset or change your password",
            color: "#8b5cf6",
          },
          {
            label: "MFA Setup",
            desc: "Configure multi-factor auth",
            color: "#10b981",
          },
        ].map(({ label, desc, color }) => (
          <button
            key={label}
            onClick={() => navigate("/dashboard/tickets")}
            className="flex flex-col items-start gap-1.5 rounded-2xl border border-gray-200 bg-white p-4 text-left shadow-sm transition-all hover:shadow-md dark:border-gray-800 dark:bg-gray-900"
          >
            <div
              className="mb-1 h-1.5 w-8 rounded-full"
              style={{ background: color }}
            />
            <p className="text-sm font-semibold text-gray-900 dark:text-white">
              {label}
            </p>
            <p className="text-xs text-gray-400">{desc}</p>
            <p className="mt-1 text-xs font-medium" style={{ color }}>
              Create ticket →
            </p>
          </button>
        ))}
      </div>
    </div>
  );
}

// ─── Main Component ───────────────────────────────────────────────────────────
export function Home() {
  const { user } = useAuth();
  const { selectedCompany, clearCompany, companies, loadingCompanies } =
    useCompany();
  const navigate = useNavigate();
  const {
    stats,
    timeline,
    charts,
    loading: dashLoading,
    refresh,
  } = useDashboardData(30000);

  const [assetStats, setAssetStats] = useState(null);
  const [assetByStatus, setAssetByStatus] = useState([]);
  const [assetByType, setAssetByType] = useState([]);
  const [assetTrends, setAssetTrends] = useState([]);
  const [directTicketStats, setDirectTicketStats] = useState(null);
  const [recentTickets, setRecentTickets] = useState([]);
  const [mounted, setMounted] = useState(false);
  const [showVerifyWarning, setShowVerifyWarning] = useState(false);

  // ── Company-specific dashboard data ──────────────────────────────────────
  const [companyStats, setCompanyStats] = useState({
    users: null,
    totalTickets: null,
    openTickets: null,
    assets: null,
  });
  const [companyTicketStatusData, setCompanyTicketStatusData] = useState([]);
  const [companyTicketTrend, setCompanyTicketTrend] = useState([]);
  const [loadingCompanyStats, setLoadingCompanyStats] = useState(false);

  // Navigate only if email is verified, otherwise show the warning
  const guardedNavigate = (path) => {
    if (user?.emailVerified === false) {
      setShowVerifyWarning(true);
      return;
    }
    navigate(path);
  };

  useEffect(() => {
    setMounted(true);
  }, []);

  useEffect(() => {
    assetService
      .getStats()
      .then((r) => setAssetStats(r.data || r))
      .catch(() => {});
    ticketService
      .getMySubmittedTickets(0, 6)
      .then((r) => setRecentTickets(r.content || r.data?.content || []))
      .catch(() => {});
    // Direct ticket stats — guaranteed live count from ticket service
    ticketService
      .getTicketStats()
      .then((r) => setDirectTicketStats(r?.data || r))
      .catch(() => {});
    // Additional asset analytics
    assetService
      .getAssetsByStatusStats()
      .then((r) => {
        const d = r?.data || r || {};
        setAssetByStatus(
          Object.entries(d)
            .map(([name, value]) => ({
              name: name.replace(/_/g, " "),
              value,
              fill:
                name === "ACTIVE"
                  ? C.success
                  : name === "STOCK"
                    ? C.primary
                    : name === "MAINTENANCE"
                      ? C.warning
                      : name === "RETIRED"
                        ? "#64748b"
                        : C.purple,
            }))
            .filter((d) => d.value > 0),
        );
      })
      .catch(() => {});
    assetService
      .getAssetsByTypeStats()
      .then((r) => {
        const d = r?.data || r || {};
        setAssetByType(
          Object.entries(d)
            .map(([name, value], i) => ({
              name: name.replace(/_/g, " "),
              value,
              fill: [
                C.cyan,
                C.success,
                C.warning,
                C.purple,
                C.orange,
                C.pink,
                C.danger,
                C.primary,
              ][i % 8],
            }))
            .filter((d) => d.value > 0),
        );
      })
      .catch(() => {});
    assetService
      .getAssetTrends(30)
      .then((r) => {
        const d = r?.data || r || [];
        setAssetTrends(
          Array.isArray(d)
            ? d.map((item) => ({
                date: item.date
                  ? new Date(item.date).toLocaleDateString("en-US", {
                      month: "short",
                      day: "numeric",
                    })
                  : "",
                total: item.total || item.count || 0,
                new: item.newAssets || item.created || 0,
              }))
            : [],
        );
      })
      .catch(() => {});
  }, []);

  // ── Company-specific stats loader ─────────────────────────────────────────
  const COMPANY_STATUS_CHART_COLORS = {
    NEW: "#3b82f6",
    ASSIGNED: "#6366f1",
    WORK_IN_PROGRESS: "#a855f7",
    RESOLVED: "#10b981",
    CLOSED: "#6b7280",
    CANCELLED: "#ef4444",
  };

  const loadCompanyStats = useCallback(() => {
    if (!selectedCompany?.id) {
      setCompanyStats({
        users: null,
        totalTickets: null,
        openTickets: null,
        assets: null,
      });
      setCompanyTicketStatusData([]);
      setCompanyTicketTrend([]);
      return;
    }
    setLoadingCompanyStats(true);
    Promise.allSettled([
      companyService.getCompanyUsers(selectedCompany.id),
      selectedCompany.superOpsClientId
        ? ticketService.getTicketsByClient(
            selectedCompany.superOpsClientId,
            0,
            100,
          )
        : Promise.resolve(null),
      assetService.fetchAllAssets(),
    ])
      .then(([usersRes, ticketsRes, assetsRes]) => {
        const users =
          usersRes.status === "fulfilled" && Array.isArray(usersRes.value?.data)
            ? usersRes.value.data
            : [];
        const ticketData =
          ticketsRes.status === "fulfilled" ? ticketsRes.value : null;
        const tickets = ticketData?.content || [];
        const totalTickets = ticketData?.totalElements ?? tickets.length;
        const openTickets = tickets.filter(
          (t) => !["RESOLVED", "CLOSED", "CANCELLED"].includes(t.status),
        ).length;
        const allAssets =
          assetsRes.status === "fulfilled" && Array.isArray(assetsRes.value)
            ? assetsRes.value
            : [];
        const companyAssets = allAssets.filter(
          (a) =>
            (selectedCompany.superOpsClientId &&
              a.superOpsClientId === selectedCompany.superOpsClientId) ||
            (selectedCompany.displayName &&
              a.superOpsClientName?.toLowerCase() ===
                selectedCompany.displayName.toLowerCase()),
        );
        const statusCounts = {};
        tickets.forEach((t) => {
          if (t.status)
            statusCounts[t.status] = (statusCounts[t.status] || 0) + 1;
        });
        const statusData = Object.entries(statusCounts).map(
          ([status, count]) => ({
            name: status.replace(/_/g, " "),
            value: count,
            color: COMPANY_STATUS_CHART_COLORS[status] || "#6b7280",
          }),
        );
        const now = new Date();
        const dayMap = {};
        for (let i = 6; i >= 0; i--) {
          const d = new Date(now);
          d.setDate(d.getDate() - i);
          const key = d.toLocaleDateString("en-US", {
            month: "short",
            day: "numeric",
          });
          dayMap[key] = { date: key, Opened: 0, Resolved: 0 };
        }
        tickets.forEach((t) => {
          if (t.createdAt) {
            const k = new Date(t.createdAt).toLocaleDateString("en-US", {
              month: "short",
              day: "numeric",
            });
            if (dayMap[k]) dayMap[k].Opened += 1;
          }
          if (t.resolvedAt) {
            const k = new Date(t.resolvedAt).toLocaleDateString("en-US", {
              month: "short",
              day: "numeric",
            });
            if (dayMap[k]) dayMap[k].Resolved += 1;
          }
        });
        setCompanyStats({
          users: users.length,
          totalTickets,
          openTickets,
          assets: companyAssets.length,
        });
        setCompanyTicketStatusData(statusData);
        setCompanyTicketTrend(Object.values(dayMap));
      })
      .catch(() => {})
      .finally(() => setLoadingCompanyStats(false));
  }, [
    selectedCompany?.id,
    selectedCompany?.superOpsClientId,
    selectedCompany?.displayName,
  ]);

  useEffect(() => {
    loadCompanyStats();
    const id = setInterval(loadCompanyStats, 60000);
    return () => clearInterval(id);
  }, [loadCompanyStats]);

  // ── Derived data ─────────────────────────────────────────────────────────
  const statsPayload = stats?.data?.data || stats?.data || stats || {};
  const dashTicketStats = statsPayload.ticketStats || {};
  // directTicketStats is the guaranteed source; dashboard hook is fallback
  const ticketStats = directTicketStats || dashTicketStats;
  const totalUsers = companies.reduce((s, c) => s + (c.userCount || 0), 0);
  const activeComps = companies.filter((c) => c.status === "ACTIVE").length;
  const selectedCompanyIdx = selectedCompany
    ? companies.findIndex((c) => c.id === selectedCompany.id)
    : 0;
  const selectedCompanyColor =
    COMPANY_PALETTE[
      selectedCompanyIdx >= 0 ? selectedCompanyIdx % COMPANY_PALETTE.length : 0
    ];

  const usersByCompany = companies.map((c, i) => ({
    name: c.displayName.split(" ")[0],
    full: c.displayName,
    users: c.userCount || 0,
    fill: COMPANY_PALETTE[i % COMPANY_PALETTE.length],
  }));

  // Premium derived data — company health radial, resolution rate, etc.
  const resolvedCount = ticketStats.resolvedTickets || 0;
  const totalTicketCount = ticketStats.totalTickets || 0;
  const resolutionRate =
    totalTicketCount > 0
      ? Math.round((resolvedCount / totalTicketCount) * 100)
      : 0;
  const inProgressCount = ticketStats.inProgressTickets || 0;
  const openCount = ticketStats.openTickets || 0;

  const companyHealthData = companies.slice(0, 6).map((c, i) => {
    const score = Math.min(
      100,
      Math.round(
        ((c.userCount || 0) / Math.max(totalUsers, 1)) * 200 +
          (c.status === "ACTIVE" ? 40 : 0),
      ),
    );
    return {
      name: c.displayName.split(" ")[0],
      health: score,
      fill: COMPANY_PALETTE[i % COMPANY_PALETTE.length],
    };
  });

  const workloadData = [
    { name: "Open", value: openCount, fill: C.danger },
    { name: "In Progress", value: inProgressCount, fill: C.warning },
    { name: "Resolved", value: resolvedCount, fill: C.success },
  ].filter((d) => d.value > 0);

  const ticketStatusData = (() => {
    const dist = charts?.statusDistribution || [];
    if (dist.length) {
      return dist
        .map((item) => ({
          name: (item.status || item.name || "").replace(/_/g, " "),
          value: item.count || item.value || 0,
          color:
            item.status === "OPEN"
              ? C.danger
              : item.status === "IN_PROGRESS"
                ? C.warning
                : item.status === "RESOLVED"
                  ? C.success
                  : C.purple,
        }))
        .filter((d) => d.value > 0);
    }
    // fallback from ticketStats
    return [
      { name: "Open", value: ticketStats.openTickets || 0, color: C.danger },
      {
        name: "In Progress",
        value: ticketStats.inProgressTickets || 0,
        color: C.warning,
      },
      {
        name: "Resolved",
        value: ticketStats.resolvedTickets || 0,
        color: C.success,
      },
    ].filter((d) => d.value > 0);
  })();

  const timelineData = (timeline?.dailyStats || []).map((d) => ({
    date: d.date
      ? new Date(d.date).toLocaleDateString("en-US", {
          month: "short",
          day: "numeric",
        })
      : d.date,
    Opened: d.created || d.total || 0,
    Resolved: d.resolved || d.closed || 0,
  }));

  const today = new Date().toLocaleDateString("en-US", {
    weekday: "long",
    year: "numeric",
    month: "long",
    day: "numeric",
  });

  const ticketStatusColors = {
    OPEN: "bg-red-100 text-red-700 dark:bg-red-900/20 dark:text-red-400",
    IN_PROGRESS:
      "bg-amber-100 text-amber-700 dark:bg-amber-900/20 dark:text-amber-400",
    RESOLVED:
      "bg-green-100 text-green-700 dark:bg-green-900/20 dark:text-green-400",
    CLOSED: "bg-gray-100 text-gray-600 dark:bg-gray-800 dark:text-gray-400",
  };

  return (
    <>
      <div className="flex flex-col gap-7 pb-10">
        {/* ── Email verification banner ───────────────────────────────────── */}
        <EmailVerificationBanner />

        {/* ── Company selection banner ────────────────────────────────────── */}
        {selectedCompany && (
          <div
            className="relative overflow-hidden rounded-2xl shadow-2xl"
            style={{
              background:
                "linear-gradient(135deg, #1e293b 0%, #312e81 55%, #1e293b 100%)",
            }}
          >
            {/* Subtle dot grid */}
            <div
              className="pointer-events-none absolute inset-0 opacity-[0.06]"
              style={{
                backgroundImage:
                  "radial-gradient(circle, #ffffff 1px, transparent 1px)",
                backgroundSize: "22px 22px",
              }}
            />
            {/* Glow orbs */}
            <div
              className="pointer-events-none absolute -right-16 -top-16 h-72 w-72 rounded-full opacity-30 blur-3xl"
              style={{ background: selectedCompanyColor }}
            />
            <div
              className="pointer-events-none absolute -bottom-16 -left-16 h-48 w-48 rounded-full blur-3xl"
              style={{ background: "rgba(6,182,212,0.2)" }}
            />

            {/* Close button */}
            <button
              onClick={clearCompany}
              className="absolute right-3 top-3 z-20 rounded-lg p-1.5 transition-colors"
              style={{ color: "rgba(255,255,255,0.6)" }}
              onMouseEnter={(e) => (e.currentTarget.style.color = "#fff")}
              onMouseLeave={(e) =>
                (e.currentTarget.style.color = "rgba(255,255,255,0.6)")
              }
            >
              <XMarkIcon className="h-4 w-4" />
            </button>

            <div className="relative z-10 p-5 sm:p-6">
              {/* ─── Top row: avatar + name + stats ───────────────────────────── */}
              <div className="flex items-start gap-4 pr-8">
                {/* Glowing company avatar */}
                <div className="relative shrink-0">
                  <div
                    className="absolute inset-0 rounded-xl opacity-60 blur-md"
                    style={{ background: selectedCompanyColor }}
                  />
                  <div
                    className="relative flex h-12 w-12 items-center justify-center rounded-xl text-base font-bold shadow-lg"
                    style={{ background: selectedCompanyColor, color: "#fff" }}
                  >
                    {(selectedCompany.displayName || "?")
                      .split(" ")
                      .map((w) => w[0])
                      .join("")
                      .slice(0, 2)
                      .toUpperCase()}
                  </div>
                </div>

                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <p
                      className="text-base font-bold leading-tight"
                      style={{ color: "#fff" }}
                    >
                      {selectedCompany.displayName}
                    </p>
                    <span
                      className="inline-flex items-center gap-0.5 rounded-full border px-1.5 py-0.5 text-[10px] font-semibold"
                      style={
                        selectedCompany.status === "ACTIVE"
                          ? {
                              background: "rgba(16,185,129,0.2)",
                              color: "#6ee7b7",
                              borderColor: "rgba(52,211,153,0.3)",
                            }
                          : {
                              background: "rgba(107,114,128,0.2)",
                              color: "#9ca3af",
                              borderColor: "rgba(107,114,128,0.3)",
                            }
                      }
                    >
                      {selectedCompany.status === "ACTIVE"
                        ? "● Active"
                        : "○ Inactive"}
                    </span>
                    {selectedCompany.source === "SUPEROPS" && (
                      <span
                        className="inline-flex items-center gap-0.5 rounded-full px-1.5 py-0.5 text-[10px] font-semibold"
                        style={{
                          background: "rgba(99,102,241,0.3)",
                          color: "#c7d2fe",
                          border: "1px solid rgba(129,140,248,0.3)",
                        }}
                      >
                        SuperOps
                      </span>
                    )}
                  </div>
                  {selectedCompany.domain && (
                    <p
                      className="mt-0.5 text-xs"
                      style={{ color: "rgba(203,213,225,0.85)" }}
                    >
                      {selectedCompany.domain}
                    </p>
                  )}

                  {/* Inline stat pills */}
                  <div className="mt-2 flex flex-wrap items-center gap-2">
                    {[
                      {
                        label: "Users",
                        value: companyStats.users,
                        color: "#67e8f9",
                        icon: (
                          <UsersIcon
                            className="h-3 w-3"
                            style={{ color: "#22d3ee" }}
                          />
                        ),
                      },
                      {
                        label: "Tickets",
                        value: companyStats.totalTickets,
                        color: "#a5b4fc",
                        icon: (
                          <TicketIcon
                            className="h-3 w-3"
                            style={{ color: "#818cf8" }}
                          />
                        ),
                      },
                      {
                        label: "Open",
                        value: companyStats.openTickets,
                        color: "#fcd34d",
                        icon: (
                          <TicketIcon
                            className="h-3 w-3"
                            style={{ color: "#f59e0b" }}
                          />
                        ),
                      },
                      {
                        label: "Assets",
                        value: companyStats.assets,
                        color: "#6ee7b7",
                        icon: (
                          <ComputerDesktopIcon
                            className="h-3 w-3"
                            style={{ color: "#10b981" }}
                          />
                        ),
                      },
                    ].map(({ label, value, color, icon }) => (
                      <span
                        key={label}
                        className="inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-xs"
                        style={{
                          background: "rgba(255,255,255,0.1)",
                          border: "1px solid rgba(255,255,255,0.18)",
                        }}
                      >
                        {icon}
                        <span style={{ color: "rgba(203,213,225,0.9)" }}>
                          {label}:
                        </span>
                        {loadingCompanyStats ? (
                          <span
                            className="inline-block h-2 w-4 animate-pulse rounded"
                            style={{ background: "rgba(255,255,255,0.2)" }}
                          />
                        ) : (
                          <span className="font-bold" style={{ color }}>
                            {value ?? "—"}
                          </span>
                        )}
                      </span>
                    ))}
                    <button
                      onClick={loadCompanyStats}
                      title="Refresh"
                      className="rounded p-1 transition-colors"
                      style={{ color: "rgba(203,213,225,0.8)" }}
                    >
                      <ArrowPathIcon className="h-3 w-3" />
                    </button>
                  </div>
                </div>
              </div>

              {/* ─── Action buttons ────────────────────────────────────────────── */}
              <div className="mt-4 flex flex-wrap items-center gap-2">
                {(user?.role === "ADMIN" || user?.role === "SUPERADMIN") && (
                  <button
                    onClick={() => guardedNavigate("/dashboard/identity")}
                    className="flex items-center gap-1.5 rounded-xl px-4 py-2 text-xs font-semibold shadow-lg transition-all hover:brightness-110 active:scale-[0.97]"
                    style={{ background: selectedCompanyColor, color: "#fff" }}
                  >
                    <UsersIcon className="h-3.5 w-3.5" />
                    Manage Users
                  </button>
                )}
                <button
                  onClick={() =>
                    guardedNavigate(
                      `/dashboard/companies/${selectedCompany.id}`,
                    )
                  }
                  className="flex items-center gap-1.5 rounded-xl px-4 py-2 text-xs font-semibold transition-all active:scale-[0.97]"
                  style={{
                    background: "rgba(255,255,255,0.15)",
                    border: "1px solid rgba(255,255,255,0.28)",
                    color: "#fff",
                  }}
                  onMouseEnter={(e) =>
                    (e.currentTarget.style.background =
                      "rgba(255,255,255,0.25)")
                  }
                  onMouseLeave={(e) =>
                    (e.currentTarget.style.background =
                      "rgba(255,255,255,0.15)")
                  }
                >
                  <BuildingOfficeIcon className="h-3.5 w-3.5" />
                  Manage Company
                </button>
                <button
                  onClick={() => guardedNavigate("/dashboard/companies")}
                  className="flex items-center gap-1.5 rounded-xl px-3 py-2 text-xs font-medium transition-colors"
                  style={{ color: "rgba(226,232,240,0.9)" }}
                  onMouseEnter={(e) => (e.currentTarget.style.color = "#fff")}
                  onMouseLeave={(e) =>
                    (e.currentTarget.style.color = "rgba(226,232,240,0.9)")
                  }
                >
                  All Companies
                  <ArrowRightIcon className="ml-0.5 h-3 w-3" />
                </button>
              </div>
            </div>
          </div>
        )}

        {/* ── Greeting ────────────────────────────────────────────────────── */}
        <div
          className={`transition-all duration-500 ${mounted ? "translate-y-0 opacity-100" : "translate-y-4 opacity-0"}`}
        >
          <Typography
            variant="h4"
            className="font-extrabold tracking-tight text-gray-900 dark:text-white"
          >
            {user?.firstName
              ? `Welcome back, ${user.firstName} 👋`
              : "Operations Center"}
          </Typography>
          <Typography
            variant="small"
            className="mt-1 text-gray-400 dark:text-gray-500"
          >
            {today}
          </Typography>
        </div>

        {/* ── Stats Bar (global — hidden when company selected) ───────────── */}
        {!selectedCompany && (
          <div
            className={`grid grid-cols-2 gap-4 transition-all delay-100 duration-500 xl:grid-cols-4 ${mounted ? "translate-y-0 opacity-100" : "translate-y-4 opacity-0"}`}
          >
            <StatCard
              title="Companies"
              value={companies.length}
              icon={BuildingOfficeIcon}
              color={C.cyan}
              subtitle={`${activeComps} active`}
              loading={loadingCompanies}
              onClick={() => guardedNavigate("/dashboard/companies")}
            />
            <StatCard
              title="Total Users"
              value={totalUsers}
              icon={UsersIcon}
              color={C.primary}
              subtitle="Across all companies"
              loading={loadingCompanies}
              onClick={() =>
                guardedNavigate(
                  user?.role === "ADMIN" || user?.role === "SUPERADMIN"
                    ? "/dashboard/identity"
                    : "/dashboard/companies",
                )
              }
            />
            <StatCard
              title="Assets"
              value={assetStats?.totalAssets ?? assetStats?.total ?? 0}
              icon={ComputerDesktopIcon}
              color={C.success}
              subtitle={`${assetStats?.activeAssets ?? 0} active`}
              onClick={() => guardedNavigate("/dashboard/assets")}
              onSubtitleClick={() =>
                guardedNavigate("/dashboard/assets?filter=active")
              }
            />
            <StatCard
              title="Open Tickets"
              value={ticketStats.openTickets ?? 0}
              icon={TicketIcon}
              color={C.warning}
              subtitle={`${ticketStats.totalTickets ?? 0} total`}
              loading={dashLoading}
              onClick={() => guardedNavigate("/dashboard/tickets")}
            />
          </div>
        )}

        {/* ── Company Cards Grid (hidden when company selected) ──────────── */}
        {!selectedCompany && (companies.length > 0 || loadingCompanies) && (
          <div
            className={`transition-all delay-200 duration-500 ${mounted ? "translate-y-0 opacity-100" : "translate-y-4 opacity-0"}`}
          >
            <SectionHeader
              title="Company Overview"
              color={C.cyan}
              action={() => guardedNavigate("/dashboard/companies")}
              actionLabel="Manage companies"
            />
            {loadingCompanies ? (
              <div className="flex items-center justify-center gap-3 py-12">
                <Spinner className="h-6 w-6" color="cyan" />
                <span className="text-sm text-gray-500 dark:text-gray-400">
                  Loading companies...
                </span>
              </div>
            ) : (
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3">
                {companies.map((company, i) => (
                  <CompanyCard
                    key={company.id}
                    company={company}
                    idx={i}
                    onView={() =>
                      guardedNavigate(`/dashboard/companies/${company.id}`)
                    }
                  />
                ))}
              </div>
            )}
          </div>
        )}

        {/* ══════════════════════════════════════════════════════════════════
           PREMIUM ANALYTICS — COMPANY INTELLIGENCE
           ══════════════════════════════════════════════════════════════════ */}
        {!selectedCompany && (
          <div
            className={`space-y-6 transition-all delay-300 duration-500 ${mounted ? "translate-y-0 opacity-100" : "translate-y-4 opacity-0"}`}
          >
            {/* ── ROW 1: KPI Gauges + Users per Company ─────────────────────── */}
            <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
              {/* KPI Radial Gauges */}
              <GlassPanel className="lg:col-span-4">
                <SectionHeader title="Performance Pulse" color={C.purple} />
                <div className="mt-2 flex items-center justify-around">
                  <ProgressRing
                    value={resolvedCount}
                    max={totalTicketCount}
                    color={C.success}
                    label="Resolution"
                    sublabel={`${resolvedCount}/${totalTicketCount}`}
                  />
                  <ProgressRing
                    value={activeComps}
                    max={companies.length}
                    color={C.cyan}
                    label="Active Cos."
                    sublabel={`${activeComps} of ${companies.length}`}
                  />
                  <ProgressRing
                    value={assetStats?.activeAssets ?? 0}
                    max={assetStats?.totalAssets ?? 1}
                    color={C.primary}
                    label="Active Assets"
                    sublabel={`${assetStats?.activeAssets ?? 0}/${assetStats?.totalAssets ?? 0}`}
                    size={110}
                  />
                </div>
              </GlassPanel>

              {/* Users per Company — sophisticated bar */}
              <GlassPanel className="lg:col-span-8" noPad>
                <div className="flex items-center justify-between border-b border-gray-100 px-6 py-5 dark:border-gray-800">
                  <SectionHeader
                    title="Company Workforce Distribution"
                    color={C.cyan}
                  />
                  <span className="text-xs font-medium text-gray-400 dark:text-gray-500">
                    {totalUsers} total users
                  </span>
                </div>
                <div className="p-6">
                  {usersByCompany.length > 0 ? (
                    <ResponsiveContainer width="100%" height={240}>
                      <ComposedChart
                        data={usersByCompany}
                        barSize={28}
                        margin={{ top: 8, right: 16, bottom: 4, left: 0 }}
                      >
                        <defs>
                          {usersByCompany.map((e, i) => (
                            <linearGradient
                              key={i}
                              id={`gBar${i}`}
                              x1="0"
                              y1="0"
                              x2="0"
                              y2="1"
                            >
                              <stop
                                offset="0%"
                                stopColor={e.fill}
                                stopOpacity={1}
                              />
                              <stop
                                offset="100%"
                                stopColor={e.fill}
                                stopOpacity={0.6}
                              />
                            </linearGradient>
                          ))}
                        </defs>
                        <CartesianGrid
                          strokeDasharray="3 3"
                          stroke="rgba(100,116,139,0.08)"
                          vertical={false}
                        />
                        <XAxis
                          dataKey="name"
                          stroke="#94a3b8"
                          fontSize={11}
                          tickLine={false}
                          axisLine={false}
                        />
                        <YAxis
                          stroke="#94a3b8"
                          fontSize={11}
                          tickLine={false}
                          axisLine={false}
                          allowDecimals={false}
                        />
                        <Tooltip content={<ChartTip />} />
                        <Bar
                          dataKey="users"
                          name="Users"
                          radius={[10, 10, 0, 0]}
                        >
                          {usersByCompany.map((e, i) => (
                            <Cell key={i} fill={`url(#gBar${i})`} />
                          ))}
                        </Bar>
                        <Line
                          type="monotone"
                          dataKey="users"
                          name="Trend"
                          stroke={C.purple}
                          strokeWidth={2}
                          strokeDasharray="6 3"
                          dot={false}
                        />
                      </ComposedChart>
                    </ResponsiveContainer>
                  ) : (
                    <div className="flex h-[240px] flex-col items-center justify-center text-gray-400 dark:text-gray-600">
                      <BuildingOfficeIcon className="mb-2 h-10 w-10 opacity-30" />
                      <p className="text-sm">
                        {loadingCompanies ? "Loading..." : "No companies yet"}
                      </p>
                    </div>
                  )}
                </div>
              </GlassPanel>
            </div>

            {/* ── ROW 2: Ticket Status Donut + Ticket Activity Trend ────────── */}
            <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
              {/* Ticket Workload — donut with center stat */}
              <GlassPanel className="lg:col-span-4" noPad>
                <div className="border-b border-gray-100 px-6 py-5 dark:border-gray-800">
                  <SectionHeader title="Ticket Workload" color={C.warning} />
                </div>
                <div className="flex flex-col items-center p-6">
                  {workloadData.length > 0 ? (
                    <>
                      <div className="relative">
                        <ResponsiveContainer width={200} height={200}>
                          <PieChart>
                            <Pie
                              data={workloadData}
                              cx="50%"
                              cy="50%"
                              innerRadius={65}
                              outerRadius={92}
                              paddingAngle={4}
                              dataKey="value"
                              strokeWidth={0}
                            >
                              {workloadData.map((e, i) => (
                                <Cell key={i} fill={e.fill} />
                              ))}
                            </Pie>
                            <Tooltip content={<ChartTip />} />
                          </PieChart>
                        </ResponsiveContainer>
                        <div className="absolute inset-0 flex flex-col items-center justify-center">
                          <span className="text-3xl font-extrabold text-gray-900 dark:text-white">
                            {totalTicketCount}
                          </span>
                          <span className="text-[10px] font-medium uppercase tracking-wider text-gray-400">
                            Total
                          </span>
                        </div>
                      </div>
                      <div className="mt-3 flex items-center gap-4">
                        {workloadData.map((d, i) => (
                          <div key={i} className="flex items-center gap-1.5">
                            <div
                              className="h-2 w-2 rounded-full"
                              style={{ background: d.fill }}
                            />
                            <span className="text-[11px] text-gray-500 dark:text-gray-400">
                              {d.name}
                            </span>
                            <span className="text-[11px] font-bold text-gray-700 dark:text-gray-300">
                              {d.value}
                            </span>
                          </div>
                        ))}
                      </div>
                    </>
                  ) : (
                    <div className="flex h-[200px] flex-col items-center justify-center text-gray-400">
                      <TicketIcon className="mb-2 h-10 w-10 opacity-30" />
                      <p className="text-sm">
                        {dashLoading ? "Loading..." : "No ticket data"}
                      </p>
                    </div>
                  )}
                </div>
              </GlassPanel>

              {/* Ticket Activity Trend — gradient area */}
              <GlassPanel className="lg:col-span-8" noPad>
                <div className="flex items-center justify-between border-b border-gray-100 px-6 py-5 dark:border-gray-800">
                  <SectionHeader
                    title="Ticket Activity — Last 7 Days"
                    color={C.success}
                  />
                  <div className="flex items-center gap-3">
                    {[
                      { label: "Opened", color: C.primary },
                      { label: "Resolved", color: C.success },
                    ].map((l) => (
                      <span
                        key={l.label}
                        className="flex items-center gap-1.5 text-[11px] text-gray-400"
                      >
                        <span
                          className="inline-block h-1 w-3 rounded-full"
                          style={{ background: l.color }}
                        />
                        {l.label}
                      </span>
                    ))}
                  </div>
                </div>
                <div className="p-6">
                  {timelineData.length > 0 ? (
                    <ResponsiveContainer width="100%" height={240}>
                      <AreaChart
                        data={timelineData}
                        margin={{ top: 4, right: 8, bottom: 4, left: 0 }}
                      >
                        <defs>
                          <linearGradient
                            id="gOpened"
                            x1="0"
                            y1="0"
                            x2="0"
                            y2="1"
                          >
                            <stop
                              offset="0%"
                              stopColor={C.primary}
                              stopOpacity={0.3}
                            />
                            <stop
                              offset="100%"
                              stopColor={C.primary}
                              stopOpacity={0}
                            />
                          </linearGradient>
                          <linearGradient
                            id="gResolved"
                            x1="0"
                            y1="0"
                            x2="0"
                            y2="1"
                          >
                            <stop
                              offset="0%"
                              stopColor={C.success}
                              stopOpacity={0.3}
                            />
                            <stop
                              offset="100%"
                              stopColor={C.success}
                              stopOpacity={0}
                            />
                          </linearGradient>
                        </defs>
                        <CartesianGrid
                          strokeDasharray="3 3"
                          stroke="rgba(100,116,139,0.08)"
                        />
                        <XAxis
                          dataKey="date"
                          stroke="#94a3b8"
                          fontSize={11}
                          tickLine={false}
                          axisLine={false}
                        />
                        <YAxis
                          stroke="#94a3b8"
                          fontSize={11}
                          tickLine={false}
                          axisLine={false}
                          allowDecimals={false}
                        />
                        <Tooltip content={<ChartTip />} />
                        <Area
                          type="monotone"
                          dataKey="Opened"
                          stroke={C.primary}
                          strokeWidth={2.5}
                          fill="url(#gOpened)"
                          dot={{
                            r: 3,
                            fill: C.primary,
                            strokeWidth: 2,
                            stroke: "#fff",
                          }}
                          activeDot={{ r: 6, strokeWidth: 3, stroke: "#fff" }}
                        />
                        <Area
                          type="monotone"
                          dataKey="Resolved"
                          stroke={C.success}
                          strokeWidth={2.5}
                          fill="url(#gResolved)"
                          dot={{
                            r: 3,
                            fill: C.success,
                            strokeWidth: 2,
                            stroke: "#fff",
                          }}
                          activeDot={{ r: 6, strokeWidth: 3, stroke: "#fff" }}
                        />
                      </AreaChart>
                    </ResponsiveContainer>
                  ) : (
                    <div className="flex h-[240px] flex-col items-center justify-center text-gray-400">
                      <TicketIcon className="mb-2 h-8 w-8 opacity-30" />
                      <p className="text-sm">No timeline data yet</p>
                    </div>
                  )}
                </div>
              </GlassPanel>
            </div>

            {/* ── ROW 3: Company Health Radial + Asset Types + Priority ──────── */}
            <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
              {/* Company Health Score — radial bar chart */}
              {companyHealthData.length > 0 && (
                <GlassPanel className="lg:col-span-5" noPad>
                  <div className="border-b border-gray-100 px-6 py-5 dark:border-gray-800">
                    <SectionHeader
                      title="Company Health Index"
                      color={C.cyan}
                    />
                  </div>
                  <div className="p-6">
                    <ResponsiveContainer width="100%" height={260}>
                      <RadialBarChart
                        cx="50%"
                        cy="50%"
                        innerRadius="20%"
                        outerRadius="95%"
                        barSize={14}
                        data={companyHealthData}
                        startAngle={180}
                        endAngle={-180}
                      >
                        <RadialBar
                          background={{ fill: "rgba(148,163,184,0.08)" }}
                          dataKey="health"
                          cornerRadius={8}
                          label={{
                            position: "insideStart",
                            fill: "#fff",
                            fontSize: 10,
                            fontWeight: 700,
                          }}
                        />
                        <Tooltip content={<ChartTip />} />
                        <Legend
                          iconType="circle"
                          verticalAlign="bottom"
                          height={36}
                          formatter={(v) => (
                            <span className="text-[11px] text-gray-600 dark:text-gray-400">
                              {v}
                            </span>
                          )}
                        />
                      </RadialBarChart>
                    </ResponsiveContainer>
                  </div>
                </GlassPanel>
              )}

              {/* Asset Status + Type — stacked */}
              <div
                className={`${companyHealthData.length > 0 ? "lg:col-span-7" : "lg:col-span-12"} grid grid-cols-1 gap-6 md:grid-cols-2`}
              >
                {/* Asset Status — modern donut */}
                {assetByStatus.length > 0 && (
                  <GlassPanel noPad>
                    <div className="border-b border-gray-100 px-6 py-5 dark:border-gray-800">
                      <SectionHeader title="Asset Status" color={C.success} />
                    </div>
                    <div className="flex flex-col items-center p-4">
                      <div className="relative">
                        <ResponsiveContainer width={180} height={180}>
                          <PieChart>
                            <Pie
                              data={assetByStatus}
                              cx="50%"
                              cy="50%"
                              innerRadius={55}
                              outerRadius={80}
                              paddingAngle={4}
                              dataKey="value"
                              strokeWidth={0}
                            >
                              {assetByStatus.map((e, i) => (
                                <Cell key={i} fill={e.fill} />
                              ))}
                            </Pie>
                            <Tooltip content={<ChartTip />} />
                          </PieChart>
                        </ResponsiveContainer>
                        <div className="absolute inset-0 flex flex-col items-center justify-center">
                          <span className="text-2xl font-extrabold text-gray-900 dark:text-white">
                            {assetStats?.totalAssets ?? 0}
                          </span>
                          <span className="text-[9px] font-medium uppercase tracking-wider text-gray-400">
                            Devices
                          </span>
                        </div>
                      </div>
                      <div className="mt-2 flex flex-wrap justify-center gap-x-4 gap-y-1">
                        {assetByStatus.map((d, i) => (
                          <div key={i} className="flex items-center gap-1.5">
                            <div
                              className="h-2 w-2 rounded-full"
                              style={{ background: d.fill }}
                            />
                            <span className="text-[10px] text-gray-500 dark:text-gray-400">
                              {d.name}{" "}
                              <strong className="text-gray-700 dark:text-gray-300">
                                {d.value}
                              </strong>
                            </span>
                          </div>
                        ))}
                      </div>
                    </div>
                  </GlassPanel>
                )}

                {/* Asset Types — horizontal bars */}
                {assetByType.length > 0 && (
                  <GlassPanel noPad>
                    <div className="border-b border-gray-100 px-6 py-5 dark:border-gray-800">
                      <SectionHeader title="Asset Types" color={C.orange} />
                    </div>
                    <div className="space-y-3 p-5">
                      {assetByType.map((d, i) => {
                        const max = Math.max(
                          ...assetByType.map((x) => x.value),
                          1,
                        );
                        const pct = Math.round((d.value / max) * 100);
                        return (
                          <div key={i}>
                            <div className="mb-1 flex items-center justify-between">
                              <span className="flex items-center gap-1.5 text-xs text-gray-600 dark:text-gray-400">
                                <span
                                  className="h-2 w-2 rounded-sm"
                                  style={{ background: d.fill }}
                                />
                                {d.name}
                              </span>
                              <span className="text-xs font-bold tabular-nums text-gray-800 dark:text-gray-200">
                                {d.value}
                              </span>
                            </div>
                            <div className="h-2 w-full overflow-hidden rounded-full bg-gray-100 dark:bg-gray-800">
                              <div
                                className="h-full rounded-full transition-all duration-700 ease-out"
                                style={{
                                  width: `${pct}%`,
                                  background: `linear-gradient(90deg, ${d.fill}, ${d.fill}99)`,
                                }}
                              />
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </GlassPanel>
                )}
              </div>
            </div>

            {/* ── ROW 4: Asset Growth Trend + Ticket Priority ───────────────── */}
            <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
              {/* Asset Growth — sleek area */}
              {assetTrends.length > 0 && (
                <GlassPanel className="lg:col-span-8" noPad>
                  <div className="flex items-center justify-between border-b border-gray-100 px-6 py-5 dark:border-gray-800">
                    <SectionHeader
                      title="Asset Growth — Last 30 Days"
                      color={C.purple}
                    />
                    <div className="flex items-center gap-3">
                      {[
                        { label: "Total", color: C.purple },
                        { label: "New", color: C.success },
                      ].map((l) => (
                        <span
                          key={l.label}
                          className="flex items-center gap-1.5 text-[11px] text-gray-400"
                        >
                          <span
                            className="inline-block h-1 w-3 rounded-full"
                            style={{ background: l.color }}
                          />
                          {l.label}
                        </span>
                      ))}
                    </div>
                  </div>
                  <div className="p-6">
                    <ResponsiveContainer width="100%" height={220}>
                      <AreaChart
                        data={assetTrends}
                        margin={{ top: 4, right: 8, bottom: 4, left: 0 }}
                      >
                        <defs>
                          <linearGradient
                            id="gAssetTotal"
                            x1="0"
                            y1="0"
                            x2="0"
                            y2="1"
                          >
                            <stop
                              offset="0%"
                              stopColor={C.purple}
                              stopOpacity={0.3}
                            />
                            <stop
                              offset="100%"
                              stopColor={C.purple}
                              stopOpacity={0}
                            />
                          </linearGradient>
                        </defs>
                        <CartesianGrid
                          strokeDasharray="3 3"
                          stroke="rgba(100,116,139,0.08)"
                        />
                        <XAxis
                          dataKey="date"
                          stroke="#94a3b8"
                          fontSize={11}
                          tickLine={false}
                          axisLine={false}
                        />
                        <YAxis
                          stroke="#94a3b8"
                          fontSize={11}
                          tickLine={false}
                          axisLine={false}
                          allowDecimals={false}
                        />
                        <Tooltip content={<ChartTip />} />
                        <Area
                          type="monotone"
                          dataKey="total"
                          name="Total Assets"
                          stroke={C.purple}
                          strokeWidth={2.5}
                          fill="url(#gAssetTotal)"
                          dot={{
                            r: 3,
                            fill: C.purple,
                            strokeWidth: 2,
                            stroke: "#fff",
                          }}
                          activeDot={{ r: 6, strokeWidth: 3, stroke: "#fff" }}
                        />
                        <Line
                          type="monotone"
                          dataKey="new"
                          name="New"
                          stroke={C.success}
                          strokeWidth={2}
                          dot={{ r: 2, fill: C.success }}
                        />
                      </AreaChart>
                    </ResponsiveContainer>
                  </div>
                </GlassPanel>
              )}

              {/* Ticket Priority — styled progress bars */}
              {directTicketStats && (
                <GlassPanel
                  className={
                    assetTrends.length > 0 ? "lg:col-span-4" : "lg:col-span-12"
                  }
                  noPad
                >
                  <div className="border-b border-gray-100 px-6 py-5 dark:border-gray-800">
                    <SectionHeader
                      title="Priority Breakdown"
                      color={C.danger}
                    />
                  </div>
                  <div className="space-y-4 p-6">
                    {[
                      {
                        name: "Critical",
                        value: directTicketStats.criticalTickets || 0,
                        color: C.danger,
                        icon: "🔴",
                      },
                      {
                        name: "High",
                        value: directTicketStats.highTickets || 0,
                        color: C.orange,
                        icon: "🟠",
                      },
                      {
                        name: "Medium",
                        value: directTicketStats.mediumTickets || 0,
                        color: C.warning,
                        icon: "🟡",
                      },
                      {
                        name: "Low",
                        value: directTicketStats.lowTickets || 0,
                        color: C.success,
                        icon: "🟢",
                      },
                    ].map((d, i) => {
                      const total = directTicketStats.totalTickets || 1;
                      const pct = Math.round((d.value / total) * 100);
                      return (
                        <div key={i}>
                          <div className="mb-1.5 flex items-center justify-between">
                            <span className="flex items-center gap-1.5 text-xs font-medium text-gray-600 dark:text-gray-400">
                              <span
                                className="h-2.5 w-2.5 rounded-full"
                                style={{ background: d.color }}
                              />
                              {d.name}
                            </span>
                            <div className="flex items-center gap-2">
                              <span className="text-xs font-bold tabular-nums text-gray-800 dark:text-gray-200">
                                {d.value}
                              </span>
                              <span className="text-[10px] tabular-nums text-gray-400">
                                {pct}%
                              </span>
                            </div>
                          </div>
                          <div className="h-2.5 w-full overflow-hidden rounded-full bg-gray-100 dark:bg-gray-800">
                            <div
                              className="h-full rounded-full transition-all duration-1000 ease-out"
                              style={{
                                width: `${pct}%`,
                                background: `linear-gradient(90deg, ${d.color}cc, ${d.color})`,
                              }}
                            />
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </GlassPanel>
              )}
            </div>

            {/* ── ROW 5: Hero Gradient Cards ─────────────────────────────────── */}
            <div className="grid grid-cols-1 gap-5 md:grid-cols-3">
              {/* Managed Devices */}
              <div
                className="relative overflow-hidden rounded-2xl p-6 text-white shadow-lg"
                style={{
                  background: "linear-gradient(135deg, #0891b2, #0284c7)",
                }}
              >
                <div className="absolute right-0 top-0 h-40 w-40 -translate-y-12 translate-x-12 rounded-full bg-white/[0.07]" />
                <div className="absolute bottom-0 left-0 h-24 w-24 -translate-x-8 translate-y-8 rounded-full bg-white/[0.05]" />
                <ShieldCheckIcon className="mb-3 h-8 w-8 opacity-90" />
                <p className="text-3xl font-extrabold">
                  {assetStats?.totalAssets ?? "—"}
                </p>
                <p className="mt-1 text-sm font-medium opacity-80">
                  Managed Devices
                </p>
                <div className="mt-4 flex items-center gap-3">
                  <button
                    onClick={() =>
                      guardedNavigate("/dashboard/assets?filter=active")
                    }
                    className="flex items-center gap-1 text-xs font-semibold text-white/80 transition-colors hover:text-white"
                  >
                    Active <ArrowRightIcon className="h-3 w-3" />
                  </button>
                  <span className="text-white/30">·</span>
                  <button
                    onClick={() => guardedNavigate("/dashboard/assets")}
                    className="flex items-center gap-1 text-xs font-semibold text-white/80 transition-colors hover:text-white"
                  >
                    All <ArrowRightIcon className="h-3 w-3" />
                  </button>
                </div>
              </div>

              {/* Staff Users */}
              <div
                className="relative overflow-hidden rounded-2xl p-6 text-white shadow-lg"
                style={{
                  background: "linear-gradient(135deg, #4f46e5, #7c3aed)",
                }}
              >
                <div className="absolute right-0 top-0 h-40 w-40 -translate-y-12 translate-x-12 rounded-full bg-white/[0.07]" />
                <div className="absolute bottom-0 left-0 h-24 w-24 -translate-x-8 translate-y-8 rounded-full bg-white/[0.05]" />
                <UsersIcon className="mb-3 h-8 w-8 opacity-90" />
                <p className="text-3xl font-extrabold">{totalUsers}</p>
                <p className="mt-1 text-sm font-medium opacity-80">
                  Staff Users Managed
                </p>
                <div className="mt-4 flex items-center gap-3">
                  {(user?.role === "ADMIN" || user?.role === "SUPERADMIN") && (
                    <button
                      onClick={() => guardedNavigate("/dashboard/identity")}
                      className="flex items-center gap-1 text-xs font-semibold text-white/80 transition-colors hover:text-white"
                    >
                      Identity <ArrowRightIcon className="h-3 w-3" />
                    </button>
                  )}
                  <span className="text-white/30">·</span>
                  <button
                    onClick={() => guardedNavigate("/dashboard/companies")}
                    className="flex items-center gap-1 text-xs font-semibold text-white/80 transition-colors hover:text-white"
                  >
                    {companies.length}{" "}
                    {companies.length === 1 ? "Company" : "Companies"}{" "}
                    <ArrowRightIcon className="h-3 w-3" />
                  </button>
                </div>
              </div>

              {/* Total Tickets */}
              <div
                className="relative overflow-hidden rounded-2xl p-6 text-white shadow-lg"
                style={{
                  background: "linear-gradient(135deg, #d97706, #ea580c)",
                }}
              >
                <div className="absolute right-0 top-0 h-40 w-40 -translate-y-12 translate-x-12 rounded-full bg-white/[0.07]" />
                <div className="absolute bottom-0 left-0 h-24 w-24 -translate-x-8 translate-y-8 rounded-full bg-white/[0.05]" />
                <TicketIcon className="mb-3 h-8 w-8 opacity-90" />
                <p className="text-3xl font-extrabold">
                  {directTicketStats
                    ? (directTicketStats.totalTickets ?? "—")
                    : (ticketStats.totalTickets ?? "—")}
                </p>
                <p className="mt-1 text-sm font-medium opacity-80">
                  Total Tickets
                </p>
                <div className="mt-4 flex items-center gap-3">
                  <button
                    onClick={() => guardedNavigate("/dashboard/tickets")}
                    className="flex items-center gap-1 text-xs font-semibold text-white/80 transition-colors hover:text-white"
                  >
                    All tickets <ArrowRightIcon className="h-3 w-3" />
                  </button>
                  {(ticketStats.openTickets ?? 0) > 0 && (
                    <>
                      <span className="text-white/30">·</span>
                      <span className="text-xs font-semibold text-white/90">
                        {ticketStats.openTickets} open
                      </span>
                    </>
                  )}
                </div>
              </div>
            </div>
          </div>
        )}

        {/* ── Recent Tickets ──────────────────────────────────────────────── */}
        {recentTickets.length > 0 && (
          <div
            className={`rounded-2xl border border-gray-200 bg-white shadow-sm transition-all delay-500 duration-500 dark:border-gray-800 dark:bg-gray-900 ${mounted ? "translate-y-0 opacity-100" : "translate-y-4 opacity-0"}`}
          >
            <div className="border-b border-gray-100 px-6 py-5 dark:border-gray-800">
              <SectionHeader
                title="Recent Tickets"
                color={C.warning}
                action={() => guardedNavigate("/dashboard/tickets")}
                actionLabel="View all"
              />
            </div>
            <div className="divide-y divide-gray-100 dark:divide-gray-800/60">
              {recentTickets.map((ticket) => (
                <div
                  key={ticket.id}
                  className="flex cursor-pointer items-center gap-4 px-6 py-3.5 transition-colors hover:bg-gray-50 dark:hover:bg-gray-800/40"
                  onClick={() => guardedNavigate("/dashboard/tickets")}
                >
                  <TicketIcon className="h-4 w-4 shrink-0 text-gray-300 dark:text-gray-600" />
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-medium text-gray-900 dark:text-white">
                      {ticket.title || ticket.subject || "Untitled"}
                    </p>
                    <p className="text-xs text-gray-400 dark:text-gray-500">
                      {ticket.createdAt
                        ? new Date(ticket.createdAt).toLocaleDateString()
                        : ""}
                      {ticket.priority && ` · ${ticket.priority}`}
                    </p>
                  </div>
                  <span
                    className={`shrink-0 rounded-full px-2 py-0.5 text-[11px] font-bold ${ticketStatusColors[ticket.status] || ticketStatusColors.OPEN}`}
                  >
                    {(ticket.status || "OPEN").replace(/_/g, " ")}
                  </span>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* ── Company Analytics ───────────────────────────────────────────── */}
        {selectedCompany && (
          <div
            className={`space-y-4 transition-all duration-500 ${mounted ? "translate-y-0 opacity-100" : "translate-y-4 opacity-0"}`}
          >
            {/* Section header */}
            <div className="flex items-center justify-between">
              <h2 className="flex items-center gap-2 text-base font-bold text-gray-900 dark:text-white">
                <span
                  className="inline-block h-5 w-1 rounded-full"
                  style={{ background: selectedCompanyColor }}
                />
                {selectedCompany.displayName} — Analytics
              </h2>
              <button
                onClick={loadCompanyStats}
                className="flex items-center gap-1 text-xs font-medium text-gray-400 transition-colors hover:text-gray-700 dark:hover:text-gray-200"
              >
                <ArrowPathIcon className="h-3.5 w-3.5" />
                Refresh
              </button>
            </div>

            {loadingCompanyStats ? (
              <div className="flex items-center justify-center py-16">
                <Spinner className="h-6 w-6 text-cyan-500" />
              </div>
            ) : (
              <div className="grid grid-cols-1 gap-5 lg:grid-cols-3">
                {/* ── Ticket Status — horizontal bar chart ── */}
                <div className="overflow-hidden rounded-2xl border border-gray-200 bg-white shadow-sm dark:border-gray-800 dark:bg-gray-900 lg:col-span-1">
                  <div className="flex items-center justify-between border-b border-gray-100 px-5 py-4 dark:border-gray-800">
                    <h3 className="flex items-center gap-2 text-sm font-bold text-gray-900 dark:text-white">
                      <span className="inline-block h-4 w-1 rounded-full bg-amber-400" />
                      Ticket Status
                    </h3>
                    <span className="text-xs text-gray-400">
                      {companyStats.totalTickets ?? 0} total
                    </span>
                  </div>
                  <div className="p-5">
                    {companyTicketStatusData.length > 0 ? (
                      <div className="space-y-2.5">
                        {companyTicketStatusData.map((d, i) => {
                          const total = companyTicketStatusData.reduce(
                            (s, x) => s + x.value,
                            0,
                          );
                          const pct =
                            total > 0 ? Math.round((d.value / total) * 100) : 0;
                          return (
                            <div key={i}>
                              <div className="mb-1 flex items-center justify-between">
                                <span className="flex items-center gap-1.5 text-xs text-gray-600 dark:text-gray-400">
                                  <span
                                    className="h-2 w-2 shrink-0 rounded-full"
                                    style={{ background: d.color }}
                                  />
                                  {d.name}
                                </span>
                                <span className="text-xs font-semibold text-gray-700 dark:text-gray-300">
                                  {d.value}
                                </span>
                              </div>
                              <div className="h-1.5 w-full overflow-hidden rounded-full bg-gray-100 dark:bg-gray-800">
                                <div
                                  className="h-full rounded-full transition-all duration-700"
                                  style={{
                                    width: `${pct}%`,
                                    background: d.color,
                                  }}
                                />
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    ) : (
                      <div className="flex flex-col items-center justify-center py-8 text-gray-400 dark:text-gray-600">
                        <TicketIcon className="mb-2 h-8 w-8 opacity-30" />
                        <p className="text-xs">
                          {selectedCompany.superOpsClientId
                            ? "No ticket data"
                            : "No SuperOps client"}
                        </p>
                      </div>
                    )}
                  </div>
                </div>

                {/* ── Ticket Trend — area chart ── */}
                <div className="overflow-hidden rounded-2xl border border-gray-200 bg-white shadow-sm dark:border-gray-800 dark:bg-gray-900 lg:col-span-2">
                  <div className="flex items-center justify-between border-b border-gray-100 px-5 py-4 dark:border-gray-800">
                    <h3 className="flex items-center gap-2 text-sm font-bold text-gray-900 dark:text-white">
                      <span className="inline-block h-4 w-1 rounded-full bg-indigo-400" />
                      Ticket Trend — Last 7 Days
                    </h3>
                    <div className="flex items-center gap-3 text-[11px] text-gray-400">
                      <span className="flex items-center gap-1">
                        <span className="inline-block h-0.5 w-2 rounded bg-indigo-500" />
                        Opened
                      </span>
                      <span className="flex items-center gap-1">
                        <span className="bg-emerald-500 inline-block h-0.5 w-2 rounded" />
                        Resolved
                      </span>
                    </div>
                  </div>
                  <div className="p-5">
                    <ResponsiveContainer width="100%" height={180}>
                      <AreaChart
                        data={companyTicketTrend}
                        margin={{ top: 4, right: 4, bottom: 0, left: -20 }}
                      >
                        <defs>
                          <linearGradient
                            id="gCOpened"
                            x1="0"
                            y1="0"
                            x2="0"
                            y2="1"
                          >
                            <stop
                              offset="5%"
                              stopColor="#6366f1"
                              stopOpacity={0.25}
                            />
                            <stop
                              offset="95%"
                              stopColor="#6366f1"
                              stopOpacity={0}
                            />
                          </linearGradient>
                          <linearGradient
                            id="gCResolved"
                            x1="0"
                            y1="0"
                            x2="0"
                            y2="1"
                          >
                            <stop
                              offset="5%"
                              stopColor="#10b981"
                              stopOpacity={0.25}
                            />
                            <stop
                              offset="95%"
                              stopColor="#10b981"
                              stopOpacity={0}
                            />
                          </linearGradient>
                        </defs>
                        <CartesianGrid
                          strokeDasharray="3 3"
                          stroke="rgba(100,116,139,0.1)"
                          vertical={false}
                        />
                        <XAxis
                          dataKey="date"
                          stroke="#94a3b8"
                          fontSize={11}
                          tickLine={false}
                          axisLine={false}
                        />
                        <YAxis
                          stroke="#94a3b8"
                          fontSize={11}
                          tickLine={false}
                          axisLine={false}
                          allowDecimals={false}
                        />
                        <Tooltip content={<ChartTip />} />
                        <Area
                          type="monotone"
                          dataKey="Opened"
                          stroke="#6366f1"
                          strokeWidth={2.5}
                          fill="url(#gCOpened)"
                          dot={{ r: 3, fill: "#6366f1" }}
                          activeDot={{ r: 5 }}
                        />
                        <Area
                          type="monotone"
                          dataKey="Resolved"
                          stroke="#10b981"
                          strokeWidth={2.5}
                          fill="url(#gCResolved)"
                          dot={{ r: 3, fill: "#10b981" }}
                          activeDot={{ r: 5 }}
                        />
                      </AreaChart>
                    </ResponsiveContainer>
                  </div>
                </div>

                {/* ── Users & Assets summary cards ── */}
                <div className="grid grid-cols-2 gap-4 sm:grid-cols-4 lg:col-span-3">
                  {[
                    {
                      label: "Company Users",
                      value: companyStats.users,
                      icon: UsersIcon,
                      color: "#6366f1",
                      sub: "registered in this company",
                      path: "/dashboard/identity",
                    },
                    {
                      label: "Total Tickets",
                      value: companyStats.totalTickets,
                      icon: TicketIcon,
                      color: C.warning,
                      sub: "all time",
                      path: "/dashboard/tickets",
                    },
                    {
                      label: "Open Tickets",
                      value: companyStats.openTickets,
                      icon: TicketIcon,
                      color: C.danger,
                      sub: "need attention",
                      path: "/dashboard/tickets",
                    },
                    {
                      label: "Managed Assets",
                      value: companyStats.assets,
                      icon: ComputerDesktopIcon,
                      color: C.success,
                      sub: "devices assigned",
                      path: "/dashboard/assets",
                    },
                  ].map(({ label, value, icon: Icon, color, sub, path }) => (
                    <button
                      key={label}
                      onClick={() => guardedNavigate(path)}
                      className="group relative overflow-hidden rounded-2xl border border-gray-200 bg-white p-5 text-left shadow-sm transition-all hover:shadow-md dark:border-gray-800 dark:bg-gray-900"
                    >
                      <div className="flex items-start justify-between">
                        <div>
                          <p className="text-[10px] font-semibold uppercase tracking-wider text-gray-400 dark:text-gray-500">
                            {label}
                          </p>
                          <p className="mt-1.5 text-2xl font-bold text-gray-900 dark:text-white">
                            {value ?? (
                              <span className="text-gray-300 dark:text-gray-700">
                                —
                              </span>
                            )}
                          </p>
                          <p className="mt-0.5 text-[10px] text-gray-400">
                            {sub}
                          </p>
                        </div>
                        <div
                          className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl"
                          style={{ background: `${color}18` }}
                        >
                          <Icon
                            className="w-4.5 h-4.5 h-5 w-5"
                            style={{ color }}
                          />
                        </div>
                      </div>
                      <div
                        className="absolute bottom-0 left-0 h-0.5 w-full"
                        style={{
                          background: `linear-gradient(90deg, ${color}, transparent)`,
                        }}
                      />
                    </button>
                  ))}
                </div>
              </div>
            )}
          </div>
        )}
      </div>

      {/* Email verification warning modal (triggered by guardedNavigate) */}
      {showVerifyWarning && (
        <div
          className="fixed inset-0 z-[200] flex items-center justify-center bg-black/50 p-4 backdrop-blur-sm"
          onClick={() => setShowVerifyWarning(false)}
        >
          <div
            className="w-full max-w-sm rounded-2xl border border-gray-200 bg-white p-6 shadow-2xl dark:border-gray-700 dark:bg-gray-900"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex flex-col items-center gap-4 text-center">
              <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-amber-100 dark:bg-amber-900/30">
                <ExclamationTriangleIcon className="h-7 w-7 text-amber-500" />
              </div>
              <div>
                <p className="text-base font-bold text-gray-900 dark:text-white">
                  Email Verification Required
                </p>
                <p className="mt-2 text-sm leading-relaxed text-gray-500 dark:text-gray-400">
                  Please verify your email address to access this feature.
                </p>
              </div>
              <div className="flex w-full items-center justify-center gap-2 rounded-xl bg-amber-50 px-4 py-2.5 text-xs text-amber-600 dark:bg-amber-900/20 dark:text-amber-400">
                <EnvelopeIcon className="h-4 w-4 shrink-0" />
                <span>Check your inbox for the verification link</span>
              </div>
              <button
                onClick={() => setShowVerifyWarning(false)}
                className="w-full rounded-xl bg-[#1a6386] py-2.5 text-sm font-semibold text-white transition-colors hover:bg-[#165370]"
              >
                Got it
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}

export default Home;
