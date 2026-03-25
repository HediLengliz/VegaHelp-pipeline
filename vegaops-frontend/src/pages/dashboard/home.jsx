import React, { useState, useEffect, useCallback } from "react";
import { useNavigate } from "react-router-dom";
import {
  AreaChart, Area, BarChart, Bar, PieChart, Pie, Cell,
  LineChart, Line, RadialBarChart, RadialBar, ComposedChart,
  XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Legend,
} from "recharts";
import { Typography, Button, Spinner } from "@material-tailwind/react";
import {
  BuildingOfficeIcon, UsersIcon, ComputerDesktopIcon, TicketIcon,
  XMarkIcon, EyeIcon, CheckCircleIcon, ShieldCheckIcon,
  ArrowRightIcon, ArrowPathIcon, ExclamationTriangleIcon, EnvelopeIcon,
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
  danger:  "#ef4444",
  purple:  "#8b5cf6",
  cyan:    "#06b6d4",
  orange:  "#f97316",
  pink:    "#ec4899",
};
const COMPANY_PALETTE = [C.cyan, C.success, C.warning, C.purple, C.orange, C.primary, C.pink, C.danger];

// ─── Animated Counter ─────────────────────────────────────────────────────────
function AnimatedCounter({ value = 0, duration = 900 }) {
  const [count, setCount] = useState(0);
  useEffect(() => {
    if (!value) { setCount(0); return; }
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
function StatCard({ title, value, icon: Icon, color, subtitle, loading, onClick, onSubtitleClick }) {
  return (
    <div
      onClick={onClick}
      className={`relative overflow-hidden rounded-2xl bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-800 shadow-sm p-6 ${onClick ? 'cursor-pointer hover:shadow-md' : ''} transition-all duration-200`}
    >
      <div className="flex items-start justify-between">
        <div>
          <p className="text-xs font-semibold uppercase tracking-wider text-gray-400 dark:text-gray-500">{title}</p>
          <p className="text-3xl font-bold text-gray-900 dark:text-white mt-2">
            {loading ? <span className="text-gray-200 dark:text-gray-700">—</span> : <AnimatedCounter value={value} />}
          </p>
          {subtitle && (
            <p
              onClick={onSubtitleClick ? (e) => { e.stopPropagation(); onSubtitleClick(); } : undefined}
              className={`text-xs mt-1 ${onSubtitleClick ? 'font-semibold underline-offset-2 hover:underline cursor-pointer' : 'text-gray-500 dark:text-gray-500'}`}
              style={onSubtitleClick ? { color } : undefined}
            >
              {subtitle}
            </p>
          )}
        </div>
        <div className="w-12 h-12 rounded-xl flex items-center justify-center shrink-0" style={{ background: `${color}18` }}>
          <Icon className="w-6 h-6" style={{ color }} />
        </div>
      </div>
      <div className="absolute bottom-0 left-0 h-0.5 w-full" style={{ background: `linear-gradient(90deg, ${color}, transparent)` }} />
    </div>
  );
}

// ─── Company Card ─────────────────────────────────────────────────────────────
function CompanyCard({ company, idx, onView }) {
  const color = COMPANY_PALETTE[idx % COMPANY_PALETTE.length];
  const initials = (company.displayName || '?').split(' ').map(w => w[0]).join('').slice(0, 2).toUpperCase();
  const isActive = company.status === 'ACTIVE';
  return (
    <div className="group rounded-2xl bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-800 shadow-sm p-5 hover:shadow-lg hover:border-gray-300 dark:hover:border-gray-700 transition-all duration-200">
      <div className="flex items-center gap-3 mb-4">
        <div className="w-11 h-11 rounded-xl flex items-center justify-center text-white text-sm font-bold shrink-0" style={{ background: color }}>
          {initials}
        </div>
        <div className="flex-1 min-w-0">
          <p className="font-semibold text-gray-900 dark:text-white text-sm leading-tight truncate">{company.displayName}</p>
          {company.domain && <p className="text-xs text-gray-500 dark:text-gray-400 truncate">{company.domain}</p>}
        </div>
        <span className={`shrink-0 px-2 py-0.5 rounded-full text-[10px] font-bold tracking-wide ${
          isActive ? 'bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-400'
                   : 'bg-gray-100 text-gray-500 dark:bg-gray-800 dark:text-gray-400'
        }`}>
          {isActive ? 'ACTIVE' : 'OFF'}
        </span>
      </div>

      <div className="flex items-center gap-3">
        <div className="flex-1 flex items-center gap-1.5 text-sm" style={{ color }}>
          <UsersIcon className="w-4 h-4" />
          <span className="font-bold text-gray-900 dark:text-white">{company.userCount ?? 0}</span>
          <span className="text-xs text-gray-500">{(company.userCount ?? 0) === 1 ? 'user' : 'users'}</span>
        </div>
        <button
          onClick={() => onView(company)}
          className="flex items-center gap-1 text-xs font-semibold px-3 py-1.5 rounded-xl transition-colors"
          style={{ color, background: `${color}30` }}
        >
          <EyeIcon className="w-3 h-3" /> View
        </button>
      </div>

      {company.description && (
        <p className="text-[11px] text-gray-400 dark:text-gray-600 mt-3 line-clamp-2">{company.description}</p>
      )}
    </div>
  );
}

// ─── Premium Chart Tooltip ────────────────────────────────────────────────────
function ChartTip({ active, payload, label }) {
  if (!active || !payload?.length) return null;
  return (
    <div className="bg-white/95 dark:bg-gray-800/95 backdrop-blur-xl border border-gray-200/50 dark:border-gray-700/50 rounded-2xl shadow-2xl p-4 text-sm min-w-[140px]">
      {label && <p className="font-semibold text-gray-800 dark:text-gray-200 mb-2.5 text-xs tracking-wide uppercase">{label}</p>}
      {payload.map((e, i) => (
        <div key={i} className="flex items-center justify-between gap-4 py-0.5">
          <div className="flex items-center gap-2">
            <div className="w-2.5 h-2.5 rounded-full shrink-0 ring-2 ring-white/50 dark:ring-gray-700/50" style={{ background: e.color }} />
            <span className="text-gray-500 dark:text-gray-400 text-xs">{e.name}</span>
          </div>
          <span className="font-bold text-gray-900 dark:text-white text-sm tabular-nums">{typeof e.value === 'number' ? e.value.toLocaleString() : e.value}</span>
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
          <linearGradient id={`spark-${color.replace('#','')}`} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor={color} stopOpacity={0.3} />
            <stop offset="100%" stopColor={color} stopOpacity={0} />
          </linearGradient>
        </defs>
        <Area type="monotone" dataKey="v" stroke={color} strokeWidth={1.5} fill={`url(#spark-${color.replace('#','')})`} dot={false} />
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
        <RadialBarChart cx="50%" cy="50%" innerRadius="72%" outerRadius="100%" barSize={8} data={data} startAngle={90} endAngle={-270}>
          <RadialBar background={{ fill: 'rgba(148,163,184,0.1)' }} clockWise dataKey="value" cornerRadius={10} />
        </RadialBarChart>
        <div className="absolute inset-0 flex flex-col items-center justify-center">
          <span className="text-xl font-extrabold text-gray-900 dark:text-white tabular-nums">{pct}%</span>
        </div>
      </div>
      <p className="text-xs font-semibold text-gray-700 dark:text-gray-300 text-center">{label}</p>
      {sublabel && <p className="text-[10px] text-gray-400 dark:text-gray-500 text-center">{sublabel}</p>}
    </div>
  );
}

// ─── Glass Panel wrapper ─────────────────────────────────────────────────────
function GlassPanel({ children, className = "", noPad = false }) {
  return (
    <div className={`rounded-2xl bg-white dark:bg-gray-900 border border-gray-200/80 dark:border-gray-800 shadow-sm hover:shadow-md transition-shadow duration-300 ${noPad ? '' : 'p-6'} ${className}`}>
      {children}
    </div>
  );
}

// ─── Section Header ───────────────────────────────────────────────────────────
function SectionHeader({ title, color = C.cyan, action, actionLabel }) {
  return (
    <div className="flex items-center justify-between mb-4">
      <h2 className="flex items-center gap-2 text-base font-bold text-gray-900 dark:text-white">
        <span className="w-1 h-5 rounded-full inline-block" style={{ background: color }} />
        {title}
      </h2>
      {action && (
        <button onClick={action} className="flex items-center gap-1 text-xs font-semibold transition-colors" style={{ color }}>
          {actionLabel} <ArrowRightIcon className="w-3 h-3" />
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
    <div className="flex items-start gap-4 rounded-2xl border border-amber-200 dark:border-amber-700/50 bg-amber-50 dark:bg-amber-900/10 p-5 shadow-sm">
      <div className="shrink-0 w-10 h-10 rounded-xl bg-amber-100 dark:bg-amber-800/30 flex items-center justify-center">
        <ExclamationTriangleIcon className="w-5 h-5 text-amber-600 dark:text-amber-400" />
      </div>
      <div className="flex-1 min-w-0">
        <p className="font-semibold text-amber-800 dark:text-amber-300 text-sm">
          Verify your email address to continue
        </p>
        <p className="text-xs text-amber-700 dark:text-amber-400 mt-1">
          A verification link was sent to <span className="font-medium">{user?.email}</span>.
          Check your inbox and click the link to activate your account. Until then, access to platform features is restricted.
        </p>
        {!sent ? (
          <button
            onClick={handleResend}
            disabled={sending}
            className="mt-3 flex items-center gap-1.5 text-xs font-semibold text-amber-700 dark:text-amber-300 hover:text-amber-900 dark:hover:text-amber-100 transition-colors disabled:opacity-60"
          >
            <EnvelopeIcon className="w-3.5 h-3.5" />
            {sending ? "Sending…" : "Resend verification email"}
          </button>
        ) : (
          <p className="mt-3 flex items-center gap-1.5 text-xs font-semibold text-green-600 dark:text-green-400">
            <CheckCircleIcon className="w-3.5 h-3.5" />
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

  useEffect(() => { setMounted(true); }, []);

  useEffect(() => {
    ticketService.getMySubmittedTickets(0, 5)
      .then(r => setRecentTickets(r.content || r.data?.content || []))
      .catch(() => {});
  }, []);

  const ticketStatusColors = {
    OPEN: 'bg-red-100 text-red-700',
    IN_PROGRESS: 'bg-amber-100 text-amber-700',
    RESOLVED: 'bg-green-100 text-green-700',
    CLOSED: 'bg-gray-100 text-gray-600',
  };

  return (
    <div className="flex flex-col gap-6 pb-10">
      {/* Email verification banner */}
      <EmailVerificationBanner />

      {/* Welcome */}
      <div className={`transition-all duration-400 ${mounted ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-4'}`}>
        <Typography variant="h4" className="font-extrabold text-gray-900 dark:text-white tracking-tight">
          {user?.firstName ? `Hello, ${user.firstName} 👋` : 'Welcome'}
        </Typography>
        <Typography variant="small" className="text-gray-400 dark:text-gray-500 mt-1">
          {new Date().toLocaleDateString('en-US', { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' })}
        </Typography>
      </div>

      {/* Quick Actions */}
      <div className={`grid grid-cols-2 gap-4 transition-all duration-400 delay-100 ${mounted ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-4'}`}>
        <button
          onClick={() => navigate('/dashboard/tickets')}
          className="flex flex-col items-start gap-2 p-5 rounded-2xl bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-800 shadow-sm hover:shadow-md transition-all group"
        >
          <div className="w-10 h-10 rounded-xl bg-amber-50 dark:bg-amber-900/20 flex items-center justify-center">
            <TicketIcon className="w-5 h-5 text-amber-500" />
          </div>
          <p className="font-semibold text-gray-900 dark:text-white text-sm">My Tickets</p>
          <p className="text-xs text-gray-400">Create or track support requests</p>
        </button>
        <button
          onClick={() => navigate('/dashboard/my-device')}
          className="flex flex-col items-start gap-2 p-5 rounded-2xl bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-800 shadow-sm hover:shadow-md transition-all group"
        >
          <div className="w-10 h-10 rounded-xl bg-cyan-50 dark:bg-cyan-900/20 flex items-center justify-center">
            <ComputerDesktopIcon className="w-5 h-5 text-cyan-500" />
          </div>
          <p className="font-semibold text-gray-900 dark:text-white text-sm">My Device</p>
          <p className="text-xs text-gray-400">View your assigned hardware</p>
        </button>
      </div>

      {/* Recent Tickets */}
      <div className={`rounded-2xl bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-800 shadow-sm transition-all duration-400 delay-200 ${mounted ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-4'}`}>
        <div className="px-5 py-4 border-b border-gray-100 dark:border-gray-800 flex items-center justify-between">
          <h2 className="flex items-center gap-2 text-sm font-bold text-gray-900 dark:text-white">
            <span className="w-1 h-4 rounded-full bg-amber-400 inline-block" />
            My Recent Tickets
          </h2>
          <button onClick={() => navigate('/dashboard/tickets')} className="text-xs font-semibold text-amber-500 hover:text-amber-600 flex items-center gap-1">
            View all <ArrowRightIcon className="w-3 h-3" />
          </button>
        </div>
        {recentTickets.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-10 text-gray-400 dark:text-gray-600">
            <TicketIcon className="w-8 h-8 mb-2 opacity-30" />
            <p className="text-sm">No tickets yet</p>
            <button onClick={() => navigate('/dashboard/tickets')} className="mt-3 text-xs font-semibold text-amber-500 hover:text-amber-600">
              Create your first ticket →
            </button>
          </div>
        ) : (
          <div className="divide-y divide-gray-100 dark:divide-gray-800/60">
            {recentTickets.map(ticket => (
              <div key={ticket.id} className="flex items-center gap-4 px-5 py-3.5 hover:bg-gray-50 dark:hover:bg-gray-800/30 transition-colors cursor-pointer" onClick={() => navigate('/dashboard/tickets')}>
                <TicketIcon className="w-4 h-4 text-gray-300 dark:text-gray-600 shrink-0" />
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-medium text-gray-900 dark:text-white truncate">{ticket.title || ticket.subject || 'Untitled'}</p>
                  <p className="text-xs text-gray-400">{ticket.createdAt ? new Date(ticket.createdAt).toLocaleDateString() : ''}</p>
                </div>
                <span className={`shrink-0 text-[11px] font-bold px-2 py-0.5 rounded-full ${ticketStatusColors[ticket.status] || ticketStatusColors.OPEN}`}>
                  {(ticket.status || 'OPEN').replace(/_/g, ' ')}
                </span>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Help Cards */}
      <div className={`grid grid-cols-1 sm:grid-cols-3 gap-4 transition-all duration-400 delay-300 ${mounted ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-4'}`}>
        {[
          { label: 'VPN Issues', desc: 'Connectivity & access problems', color: '#0ea5e9' },
          { label: 'Password Reset', desc: 'Reset or change your password', color: '#8b5cf6' },
          { label: 'MFA Setup', desc: 'Configure multi-factor auth', color: '#10b981' },
        ].map(({ label, desc, color }) => (
          <button
            key={label}
            onClick={() => navigate('/dashboard/tickets')}
            className="flex flex-col items-start gap-1.5 p-4 rounded-2xl bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-800 shadow-sm hover:shadow-md transition-all text-left"
          >
            <div className="h-1.5 w-8 rounded-full mb-1" style={{ background: color }} />
            <p className="text-sm font-semibold text-gray-900 dark:text-white">{label}</p>
            <p className="text-xs text-gray-400">{desc}</p>
            <p className="text-xs font-medium mt-1" style={{ color }}>Create ticket →</p>
          </button>
        ))}
      </div>
    </div>
  );
}

// ─── Main Component ───────────────────────────────────────────────────────────
export function Home() {
  const { user } = useAuth();
  const { selectedCompany, clearCompany, companies, loadingCompanies } = useCompany();
  const navigate = useNavigate();
  const isUserRole = !user || user?.role === 'USER';
  const { stats, timeline, charts, loading: dashLoading, refresh } = useDashboardData(30000, { skip: isUserRole });

  const [assetStats, setAssetStats]       = useState(null);
  const [assetByStatus, setAssetByStatus] = useState([]);
  const [assetByType, setAssetByType]     = useState([]);
  const [assetTrends, setAssetTrends]     = useState([]);
  const [directTicketStats, setDirectTicketStats] = useState(null);
  const [recentTickets, setRecentTickets] = useState([]);
  const [mounted, setMounted]             = useState(false);
  const [showVerifyWarning, setShowVerifyWarning] = useState(false);

  // ── Company-specific dashboard data ──────────────────────────────────────
  const [companyStats, setCompanyStats] = useState({ users: null, totalTickets: null, openTickets: null, assets: null });
  const [companyTicketStatusData, setCompanyTicketStatusData] = useState([]);
  const [companyTicketTrend, setCompanyTicketTrend] = useState([]);
  const [loadingCompanyStats, setLoadingCompanyStats] = useState(false);

  // Navigate only if email is verified, otherwise show the warning
  const guardedNavigate = (path) => {
    if (user?.emailVerified === false) { setShowVerifyWarning(true); return; }
    navigate(path);
  };

  useEffect(() => { setMounted(true); }, []);

  useEffect(() => {
    assetService.getStats()
      .then(r => setAssetStats(r.data || r))
      .catch(() => {});
    ticketService.getMySubmittedTickets(0, 6)
      .then(r => setRecentTickets(r.content || r.data?.content || []))
      .catch(() => {});
    // Direct ticket stats — guaranteed live count from ticket service
    if (!isUserRole) {
      ticketService.getTicketStats()
        .then(r => setDirectTicketStats(r?.data || r))
        .catch(() => {});
      // Additional asset analytics
      assetService.getAssetsByStatusStats()
        .then(r => {
          const d = r?.data || r || {};
          setAssetByStatus(Object.entries(d).map(([name, value]) => ({
            name: name.replace(/_/g, " "),
            value,
            fill: name === "ACTIVE" ? C.success : name === "STOCK" ? C.primary : name === "MAINTENANCE" ? C.warning : name === "RETIRED" ? "#64748b" : C.purple,
          })).filter(d => d.value > 0));
        }).catch(() => {});
      assetService.getAssetsByTypeStats()
        .then(r => {
          const d = r?.data || r || {};
          setAssetByType(Object.entries(d).map(([name, value], i) => ({
            name: name.replace(/_/g, " "),
            value,
            fill: [C.cyan, C.success, C.warning, C.purple, C.orange, C.pink, C.danger, C.primary][i % 8],
          })).filter(d => d.value > 0));
        }).catch(() => {});
      assetService.getAssetTrends(30)
        .then(r => {
          const d = r?.data || r || [];
          setAssetTrends(Array.isArray(d) ? d.map(item => ({
            date: item.date ? new Date(item.date).toLocaleDateString("en-US", { month: "short", day: "numeric" }) : "",
            total: item.total || item.count || 0,
            new: item.newAssets || item.created || 0,
          })) : []);
        }).catch(() => {});
    }
  }, [isUserRole]);

  // ── Company-specific stats loader ─────────────────────────────────────────
  const COMPANY_STATUS_CHART_COLORS = {
    NEW: '#3b82f6', ASSIGNED: '#6366f1', WORK_IN_PROGRESS: '#a855f7',
    RESOLVED: '#10b981', CLOSED: '#6b7280', CANCELLED: '#ef4444',
  };

  const loadCompanyStats = useCallback(() => {
    if (!selectedCompany?.id) {
      setCompanyStats({ users: null, totalTickets: null, openTickets: null, assets: null });
      setCompanyTicketStatusData([]);
      setCompanyTicketTrend([]);
      return;
    }
    setLoadingCompanyStats(true);
    Promise.allSettled([
      companyService.getCompanyUsers(selectedCompany.id),
      selectedCompany.superOpsClientId
        ? ticketService.getTicketsByClient(selectedCompany.superOpsClientId, 0, 100)
        : Promise.resolve(null),
      assetService.fetchAllAssets(),
    ]).then(([usersRes, ticketsRes, assetsRes]) => {
      const users = usersRes.status === 'fulfilled' && Array.isArray(usersRes.value?.data)
        ? usersRes.value.data : [];
      const ticketData = ticketsRes.status === 'fulfilled' ? ticketsRes.value : null;
      const tickets = ticketData?.content || [];
      const totalTickets = ticketData?.totalElements ?? tickets.length;
      const openTickets = tickets.filter(
        (t) => !['RESOLVED', 'CLOSED', 'CANCELLED'].includes(t.status)
      ).length;
      const allAssets = assetsRes.status === 'fulfilled' && Array.isArray(assetsRes.value)
        ? assetsRes.value : [];
      const companyAssets = allAssets.filter(
        (a) =>
          (selectedCompany.superOpsClientId && a.superOpsClientId === selectedCompany.superOpsClientId) ||
          (selectedCompany.displayName && a.superOpsClientName?.toLowerCase() === selectedCompany.displayName.toLowerCase())
      );
      const statusCounts = {};
      tickets.forEach((t) => {
        if (t.status) statusCounts[t.status] = (statusCounts[t.status] || 0) + 1;
      });
      const statusData = Object.entries(statusCounts).map(([status, count]) => ({
        name: status.replace(/_/g, ' '),
        value: count,
        color: COMPANY_STATUS_CHART_COLORS[status] || '#6b7280',
      }));
      const now = new Date();
      const dayMap = {};
      for (let i = 6; i >= 0; i--) {
        const d = new Date(now);
        d.setDate(d.getDate() - i);
        const key = d.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
        dayMap[key] = { date: key, Opened: 0, Resolved: 0 };
      }
      tickets.forEach((t) => {
        if (t.createdAt) {
          const k = new Date(t.createdAt).toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
          if (dayMap[k]) dayMap[k].Opened += 1;
        }
        if (t.resolvedAt) {
          const k = new Date(t.resolvedAt).toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
          if (dayMap[k]) dayMap[k].Resolved += 1;
        }
      });
      setCompanyStats({ users: users.length, totalTickets, openTickets, assets: companyAssets.length });
      setCompanyTicketStatusData(statusData);
      setCompanyTicketTrend(Object.values(dayMap));
    }).catch(() => {}).finally(() => setLoadingCompanyStats(false));
  }, [selectedCompany?.id, selectedCompany?.superOpsClientId, selectedCompany?.displayName]);

  useEffect(() => {
    loadCompanyStats();
    const id = setInterval(loadCompanyStats, 60000);
    return () => clearInterval(id);
  }, [loadCompanyStats]);

  // ── Derived data ─────────────────────────────────────────────────────────
  const statsPayload  = stats?.data?.data || stats?.data || stats || {};
  const dashTicketStats = statsPayload.ticketStats || {};
  // directTicketStats is the guaranteed source; dashboard hook is fallback
  const ticketStats = directTicketStats || dashTicketStats;
  const totalUsers    = companies.reduce((s, c) => s + (c.userCount || 0), 0);
  const activeComps   = companies.filter(c => c.status === 'ACTIVE').length;
  const selectedCompanyIdx = selectedCompany ? companies.findIndex(c => c.id === selectedCompany.id) : 0;
  const selectedCompanyColor = COMPANY_PALETTE[selectedCompanyIdx >= 0 ? selectedCompanyIdx % COMPANY_PALETTE.length : 0];

  const usersByCompany = companies.map((c, i) => ({
    name:  c.displayName.split(' ')[0],
    full:  c.displayName,
    users: c.userCount || 0,
    fill:  COMPANY_PALETTE[i % COMPANY_PALETTE.length],
  }));

  // Premium derived data — company health radial, resolution rate, etc.
  const resolvedCount = ticketStats.resolvedTickets || 0;
  const totalTicketCount = ticketStats.totalTickets || 0;
  const resolutionRate = totalTicketCount > 0 ? Math.round((resolvedCount / totalTicketCount) * 100) : 0;
  const inProgressCount = ticketStats.inProgressTickets || 0;
  const openCount = ticketStats.openTickets || 0;

  const companyHealthData = companies.slice(0, 6).map((c, i) => {
    const score = Math.min(100, Math.round(((c.userCount || 0) / Math.max(totalUsers, 1)) * 200 + (c.status === 'ACTIVE' ? 40 : 0)));
    return { name: c.displayName.split(' ')[0], health: score, fill: COMPANY_PALETTE[i % COMPANY_PALETTE.length] };
  });

  const workloadData = [
    { name: 'Open', value: openCount, fill: C.danger },
    { name: 'In Progress', value: inProgressCount, fill: C.warning },
    { name: 'Resolved', value: resolvedCount, fill: C.success },
  ].filter(d => d.value > 0);

  const ticketStatusData = (() => {
    const dist = charts?.statusDistribution || [];
    if (dist.length) {
      return dist.map(item => ({
        name:  (item.status || item.name || '').replace(/_/g, ' '),
        value: item.count || item.value || 0,
        color: item.status === 'OPEN' ? C.danger : item.status === 'IN_PROGRESS' ? C.warning
             : item.status === 'RESOLVED' ? C.success : C.purple,
      })).filter(d => d.value > 0);
    }
    // fallback from ticketStats
    return [
      { name: 'Open',        value: ticketStats.openTickets || 0,       color: C.danger  },
      { name: 'In Progress', value: ticketStats.inProgressTickets || 0,  color: C.warning },
      { name: 'Resolved',    value: ticketStats.resolvedTickets || 0,    color: C.success },
    ].filter(d => d.value > 0);
  })();

  const timelineData = (timeline?.dailyStats || []).map(d => ({
    date:     d.date ? new Date(d.date).toLocaleDateString('en-US', { month: 'short', day: 'numeric' }) : d.date,
    Opened:   d.created || d.total || 0,
    Resolved: d.resolved || d.closed || 0,
  }));

  const today = new Date().toLocaleDateString('en-US', {
    weekday: 'long', year: 'numeric', month: 'long', day: 'numeric',
  });

  const ticketStatusColors = {
    OPEN: 'bg-red-100 text-red-700 dark:bg-red-900/20 dark:text-red-400',
    IN_PROGRESS: 'bg-amber-100 text-amber-700 dark:bg-amber-900/20 dark:text-amber-400',
    RESOLVED: 'bg-green-100 text-green-700 dark:bg-green-900/20 dark:text-green-400',
    CLOSED: 'bg-gray-100 text-gray-600 dark:bg-gray-800 dark:text-gray-400',
  };

  // USER role sees a simplified personal dashboard
  if (user?.role === 'USER') return <UserHome user={user} />;

  return (
    <>
    <div className="flex flex-col gap-7 pb-10">

      {/* ── Email verification banner ───────────────────────────────────── */}
      <EmailVerificationBanner />

      {/* ── Company selection banner ────────────────────────────────────── */}
      {selectedCompany && (
        <div
          className="relative overflow-hidden rounded-2xl shadow-2xl"
          style={{ background: 'linear-gradient(135deg, #1e293b 0%, #312e81 55%, #1e293b 100%)' }}
        >
          {/* Subtle dot grid */}
          <div
            className="absolute inset-0 opacity-[0.06] pointer-events-none"
            style={{ backgroundImage: 'radial-gradient(circle, #ffffff 1px, transparent 1px)', backgroundSize: '22px 22px' }}
          />
          {/* Glow orbs */}
          <div
            className="absolute -top-16 -right-16 w-72 h-72 rounded-full blur-3xl pointer-events-none opacity-30"
            style={{ background: selectedCompanyColor }}
          />
          <div className="absolute -bottom-16 -left-16 w-48 h-48 rounded-full blur-3xl pointer-events-none" style={{ background: 'rgba(6,182,212,0.2)' }} />

          {/* Close button */}
          <button
            onClick={clearCompany}
            className="absolute top-3 right-3 z-20 p-1.5 rounded-lg transition-colors"
            style={{ color: 'rgba(255,255,255,0.6)' }}
            onMouseEnter={e => e.currentTarget.style.color = '#fff'}
            onMouseLeave={e => e.currentTarget.style.color = 'rgba(255,255,255,0.6)'}
          >
            <XMarkIcon className="w-4 h-4" />
          </button>

          <div className="relative z-10 p-5 sm:p-6">
            {/* ─── Top row: avatar + name + stats ───────────────────────────── */}
            <div className="flex items-start gap-4 pr-8">
              {/* Glowing company avatar */}
              <div className="relative shrink-0">
                <div className="absolute inset-0 rounded-xl blur-md opacity-60" style={{ background: selectedCompanyColor }} />
                <div
                  className="relative w-12 h-12 rounded-xl flex items-center justify-center font-bold text-base shadow-lg"
                  style={{ background: selectedCompanyColor, color: '#fff' }}
                >
                  {(selectedCompany.displayName || '?').split(' ').map(w => w[0]).join('').slice(0, 2).toUpperCase()}
                </div>
              </div>

              <div className="flex-1 min-w-0">
                <div className="flex items-center gap-2 flex-wrap">
                  <p className="font-bold text-base leading-tight" style={{ color: '#fff' }}>{selectedCompany.displayName}</p>
                  <span
                    className="inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded-full text-[10px] font-semibold border"
                    style={selectedCompany.status === 'ACTIVE'
                      ? { background: 'rgba(16,185,129,0.2)', color: '#6ee7b7', borderColor: 'rgba(52,211,153,0.3)' }
                      : { background: 'rgba(107,114,128,0.2)', color: '#9ca3af', borderColor: 'rgba(107,114,128,0.3)' }
                    }
                  >
                    {selectedCompany.status === 'ACTIVE' ? '● Active' : '○ Inactive'}
                  </span>
                  {selectedCompany.source === 'SUPEROPS' && (
                    <span className="inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded-full text-[10px] font-semibold" style={{ background: 'rgba(99,102,241,0.3)', color: '#c7d2fe', border: '1px solid rgba(129,140,248,0.3)' }}>
                      SuperOps
                    </span>
                  )}
                </div>
                {selectedCompany.domain && (
                  <p className="text-xs mt-0.5" style={{ color: 'rgba(203,213,225,0.85)' }}>{selectedCompany.domain}</p>
                )}

                {/* Inline stat pills */}
                <div className="mt-2 flex items-center gap-2 flex-wrap">
                  {[
                    { label: 'Users',   value: companyStats.users,        color: '#67e8f9', icon: <UsersIcon className="w-3 h-3" style={{ color: '#22d3ee' }} /> },
                    { label: 'Tickets', value: companyStats.totalTickets, color: '#a5b4fc', icon: <TicketIcon className="w-3 h-3" style={{ color: '#818cf8' }} /> },
                    { label: 'Open',    value: companyStats.openTickets,  color: '#fcd34d', icon: <TicketIcon className="w-3 h-3" style={{ color: '#f59e0b' }} /> },
                    { label: 'Assets',  value: companyStats.assets,       color: '#6ee7b7', icon: <ComputerDesktopIcon className="w-3 h-3" style={{ color: '#10b981' }} /> },
                  ].map(({ label, value, color, icon }) => (
                    <span key={label} className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs" style={{ background: 'rgba(255,255,255,0.1)', border: '1px solid rgba(255,255,255,0.18)' }}>
                      {icon}
                      <span style={{ color: 'rgba(203,213,225,0.9)' }}>{label}:</span>
                      {loadingCompanyStats
                        ? <span className="w-4 h-2 rounded animate-pulse inline-block" style={{ background: 'rgba(255,255,255,0.2)' }} />
                        : <span className="font-bold" style={{ color }}>{value ?? '—'}</span>
                      }
                    </span>
                  ))}
                  <button
                    onClick={loadCompanyStats}
                    title="Refresh"
                    className="p-1 rounded transition-colors"
                    style={{ color: 'rgba(203,213,225,0.8)' }}
                  >
                    <ArrowPathIcon className="w-3 h-3" />
                  </button>
                </div>
              </div>
            </div>

            {/* ─── Action buttons ────────────────────────────────────────────── */}
            <div className="mt-4 flex items-center gap-2 flex-wrap">
              {(user?.role === 'ADMIN' || user?.role === 'SUPERADMIN') && (
                <button
                  onClick={() => guardedNavigate('/dashboard/identity')}
                  className="flex items-center gap-1.5 text-xs font-semibold px-4 py-2 rounded-xl shadow-lg transition-all hover:brightness-110 active:scale-[0.97]"
                  style={{ background: selectedCompanyColor, color: '#fff' }}
                >
                  <UsersIcon className="w-3.5 h-3.5" />
                  Manage Users
                </button>
              )}
              <button
                onClick={() => guardedNavigate(`/dashboard/companies/${selectedCompany.id}`)}
                className="flex items-center gap-1.5 text-xs font-semibold px-4 py-2 rounded-xl transition-all active:scale-[0.97]"
                style={{ background: 'rgba(255,255,255,0.15)', border: '1px solid rgba(255,255,255,0.28)', color: '#fff' }}
                onMouseEnter={e => e.currentTarget.style.background = 'rgba(255,255,255,0.25)'}
                onMouseLeave={e => e.currentTarget.style.background = 'rgba(255,255,255,0.15)'}
              >
                <BuildingOfficeIcon className="w-3.5 h-3.5" />
                Manage Company
              </button>
              <button
                onClick={() => guardedNavigate('/dashboard/companies')}
                className="flex items-center gap-1.5 text-xs font-medium px-3 py-2 rounded-xl transition-colors"
                style={{ color: 'rgba(226,232,240,0.9)' }}
                onMouseEnter={e => e.currentTarget.style.color = '#fff'}
                onMouseLeave={e => e.currentTarget.style.color = 'rgba(226,232,240,0.9)'}
              >
                All Companies
                <ArrowRightIcon className="w-3 h-3 ml-0.5" />
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ── Greeting ────────────────────────────────────────────────────── */}
      <div className={`transition-all duration-500 ${mounted ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-4'}`}>
        <Typography variant="h4" className="font-extrabold text-gray-900 dark:text-white tracking-tight">
          {user?.firstName ? `Welcome back, ${user.firstName} 👋` : 'Operations Center'}
        </Typography>
        <Typography variant="small" className="text-gray-400 dark:text-gray-500 mt-1">{today}</Typography>
      </div>

      {/* ── Stats Bar (global — hidden when company selected) ───────────── */}
      {!selectedCompany && (
        <div className={`grid grid-cols-2 xl:grid-cols-4 gap-4 transition-all duration-500 delay-100 ${mounted ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-4'}`}>
          <StatCard
            title="Companies" value={companies.length} icon={BuildingOfficeIcon} color={C.cyan}
            subtitle={`${activeComps} active`} loading={loadingCompanies}
            onClick={() => guardedNavigate('/dashboard/companies')}
          />
          <StatCard
            title="Total Users" value={totalUsers} icon={UsersIcon} color={C.primary}
            subtitle="Across all companies" loading={loadingCompanies}
            onClick={() => guardedNavigate((user?.role === 'ADMIN' || user?.role === 'SUPERADMIN') ? '/dashboard/identity' : '/dashboard/companies')}
          />
          <StatCard
            title="Assets" value={assetStats?.totalAssets ?? assetStats?.total ?? 0}
            icon={ComputerDesktopIcon} color={C.success}
            subtitle={`${assetStats?.activeAssets ?? 0} active`}
            onClick={() => guardedNavigate('/dashboard/assets')}
            onSubtitleClick={() => guardedNavigate('/dashboard/assets?filter=active')}
          />
          <StatCard
            title="Open Tickets" value={ticketStats.openTickets ?? 0}
            icon={TicketIcon} color={C.warning}
            subtitle={`${ticketStats.totalTickets ?? 0} total`} loading={dashLoading}
            onClick={() => guardedNavigate('/dashboard/tickets')}
          />
        </div>
      )}

      {/* ── Company Cards Grid (hidden when company selected) ──────────── */}
      {!selectedCompany && (companies.length > 0 || loadingCompanies) && (
        <div className={`transition-all duration-500 delay-200 ${mounted ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-4'}`}>
          <SectionHeader
            title="Company Overview"
            color={C.cyan}
            action={() => guardedNavigate('/dashboard/companies')}
            actionLabel="Manage companies"
          />
          {loadingCompanies ? (
            <div className="flex items-center justify-center py-12 gap-3">
              <Spinner className="h-6 w-6" color="cyan" />
              <span className="text-gray-500 dark:text-gray-400 text-sm">Loading companies...</span>
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-4">
              {companies.map((company, i) => (
                <CompanyCard
                  key={company.id}
                  company={company}
                  idx={i}
                  onView={() => guardedNavigate(`/dashboard/companies/${company.id}`)}
                />
              ))}
            </div>
          )}
        </div>
      )}

      {/* ══════════════════════════════════════════════════════════════════
           PREMIUM ANALYTICS — COMPANY INTELLIGENCE
           ══════════════════════════════════════════════════════════════════ */}
      {!selectedCompany && <div className={`space-y-6 transition-all duration-500 delay-300 ${mounted ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-4'}`}>

        {/* ── ROW 1: KPI Gauges + Users per Company ─────────────────────── */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">

          {/* KPI Radial Gauges */}
          <GlassPanel className="lg:col-span-4">
            <SectionHeader title="Performance Pulse" color={C.purple} />
            <div className="flex items-center justify-around mt-2">
              <ProgressRing value={resolvedCount} max={totalTicketCount} color={C.success} label="Resolution" sublabel={`${resolvedCount}/${totalTicketCount}`} />
              <ProgressRing value={activeComps} max={companies.length} color={C.cyan} label="Active Cos." sublabel={`${activeComps} of ${companies.length}`} />
              <ProgressRing value={assetStats?.activeAssets ?? 0} max={assetStats?.totalAssets ?? 1} color={C.primary} label="Active Assets" sublabel={`${assetStats?.activeAssets ?? 0}/${assetStats?.totalAssets ?? 0}`} size={110} />
            </div>
          </GlassPanel>

          {/* Users per Company — sophisticated bar */}
          <GlassPanel className="lg:col-span-8" noPad>
            <div className="px-6 py-5 border-b border-gray-100 dark:border-gray-800 flex items-center justify-between">
              <SectionHeader title="Company Workforce Distribution" color={C.cyan} />
              <span className="text-xs text-gray-400 dark:text-gray-500 font-medium">{totalUsers} total users</span>
            </div>
            <div className="p-6">
              {usersByCompany.length > 0 ? (
                <ResponsiveContainer width="100%" height={240}>
                  <ComposedChart data={usersByCompany} barSize={28} margin={{ top: 8, right: 16, bottom: 4, left: 0 }}>
                    <defs>
                      {usersByCompany.map((e, i) => (
                        <linearGradient key={i} id={`gBar${i}`} x1="0" y1="0" x2="0" y2="1">
                          <stop offset="0%" stopColor={e.fill} stopOpacity={1} />
                          <stop offset="100%" stopColor={e.fill} stopOpacity={0.6} />
                        </linearGradient>
                      ))}
                    </defs>
                    <CartesianGrid strokeDasharray="3 3" stroke="rgba(100,116,139,0.08)" vertical={false} />
                    <XAxis dataKey="name" stroke="#94a3b8" fontSize={11} tickLine={false} axisLine={false} />
                    <YAxis stroke="#94a3b8" fontSize={11} tickLine={false} axisLine={false} allowDecimals={false} />
                    <Tooltip content={<ChartTip />} />
                    <Bar dataKey="users" name="Users" radius={[10, 10, 0, 0]}>
                      {usersByCompany.map((e, i) => <Cell key={i} fill={`url(#gBar${i})`} />)}
                    </Bar>
                    <Line type="monotone" dataKey="users" name="Trend" stroke={C.purple} strokeWidth={2} strokeDasharray="6 3" dot={false} />
                  </ComposedChart>
                </ResponsiveContainer>
              ) : (
                <div className="flex flex-col items-center justify-center h-[240px] text-gray-400 dark:text-gray-600">
                  <BuildingOfficeIcon className="w-10 h-10 mb-2 opacity-30" />
                  <p className="text-sm">{loadingCompanies ? 'Loading...' : 'No companies yet'}</p>
                </div>
              )}
            </div>
          </GlassPanel>
        </div>

        {/* ── ROW 2: Ticket Status Donut + Ticket Activity Trend ────────── */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">

          {/* Ticket Workload — donut with center stat */}
          <GlassPanel className="lg:col-span-4" noPad>
            <div className="px-6 py-5 border-b border-gray-100 dark:border-gray-800">
              <SectionHeader title="Ticket Workload" color={C.warning} />
            </div>
            <div className="p-6 flex flex-col items-center">
              {workloadData.length > 0 ? (
                <>
                  <div className="relative">
                    <ResponsiveContainer width={200} height={200}>
                      <PieChart>
                        <Pie data={workloadData} cx="50%" cy="50%" innerRadius={65} outerRadius={92} paddingAngle={4} dataKey="value" strokeWidth={0}>
                          {workloadData.map((e, i) => <Cell key={i} fill={e.fill} />)}
                        </Pie>
                        <Tooltip content={<ChartTip />} />
                      </PieChart>
                    </ResponsiveContainer>
                    <div className="absolute inset-0 flex flex-col items-center justify-center">
                      <span className="text-3xl font-extrabold text-gray-900 dark:text-white">{totalTicketCount}</span>
                      <span className="text-[10px] font-medium text-gray-400 uppercase tracking-wider">Total</span>
                    </div>
                  </div>
                  <div className="flex items-center gap-4 mt-3">
                    {workloadData.map((d, i) => (
                      <div key={i} className="flex items-center gap-1.5">
                        <div className="w-2 h-2 rounded-full" style={{ background: d.fill }} />
                        <span className="text-[11px] text-gray-500 dark:text-gray-400">{d.name}</span>
                        <span className="text-[11px] font-bold text-gray-700 dark:text-gray-300">{d.value}</span>
                      </div>
                    ))}
                  </div>
                </>
              ) : (
                <div className="flex flex-col items-center justify-center h-[200px] text-gray-400">
                  <TicketIcon className="w-10 h-10 mb-2 opacity-30" />
                  <p className="text-sm">{dashLoading ? 'Loading...' : 'No ticket data'}</p>
                </div>
              )}
            </div>
          </GlassPanel>

          {/* Ticket Activity Trend — gradient area */}
          <GlassPanel className="lg:col-span-8" noPad>
            <div className="px-6 py-5 border-b border-gray-100 dark:border-gray-800 flex items-center justify-between">
              <SectionHeader title="Ticket Activity — Last 7 Days" color={C.success} />
              <div className="flex items-center gap-3">
                {[{ label: 'Opened', color: C.primary }, { label: 'Resolved', color: C.success }].map(l => (
                  <span key={l.label} className="flex items-center gap-1.5 text-[11px] text-gray-400">
                    <span className="w-3 h-1 rounded-full inline-block" style={{ background: l.color }} />
                    {l.label}
                  </span>
                ))}
              </div>
            </div>
            <div className="p-6">
              {timelineData.length > 0 ? (
                <ResponsiveContainer width="100%" height={240}>
                  <AreaChart data={timelineData} margin={{ top: 4, right: 8, bottom: 4, left: 0 }}>
                    <defs>
                      <linearGradient id="gOpened" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="0%" stopColor={C.primary} stopOpacity={0.3} />
                        <stop offset="100%" stopColor={C.primary} stopOpacity={0} />
                      </linearGradient>
                      <linearGradient id="gResolved" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="0%" stopColor={C.success} stopOpacity={0.3} />
                        <stop offset="100%" stopColor={C.success} stopOpacity={0} />
                      </linearGradient>
                    </defs>
                    <CartesianGrid strokeDasharray="3 3" stroke="rgba(100,116,139,0.08)" />
                    <XAxis dataKey="date" stroke="#94a3b8" fontSize={11} tickLine={false} axisLine={false} />
                    <YAxis stroke="#94a3b8" fontSize={11} tickLine={false} axisLine={false} allowDecimals={false} />
                    <Tooltip content={<ChartTip />} />
                    <Area type="monotone" dataKey="Opened" stroke={C.primary} strokeWidth={2.5} fill="url(#gOpened)" dot={{ r: 3, fill: C.primary, strokeWidth: 2, stroke: '#fff' }} activeDot={{ r: 6, strokeWidth: 3, stroke: '#fff' }} />
                    <Area type="monotone" dataKey="Resolved" stroke={C.success} strokeWidth={2.5} fill="url(#gResolved)" dot={{ r: 3, fill: C.success, strokeWidth: 2, stroke: '#fff' }} activeDot={{ r: 6, strokeWidth: 3, stroke: '#fff' }} />
                  </AreaChart>
                </ResponsiveContainer>
              ) : (
                <div className="flex flex-col items-center justify-center h-[240px] text-gray-400">
                  <TicketIcon className="w-8 h-8 mb-2 opacity-30" />
                  <p className="text-sm">No timeline data yet</p>
                </div>
              )}
            </div>
          </GlassPanel>
        </div>

        {/* ── ROW 3: Company Health Radial + Asset Types + Priority ──────── */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">

          {/* Company Health Score — radial bar chart */}
          {companyHealthData.length > 0 && (
            <GlassPanel className="lg:col-span-5" noPad>
              <div className="px-6 py-5 border-b border-gray-100 dark:border-gray-800">
                <SectionHeader title="Company Health Index" color={C.cyan} />
              </div>
              <div className="p-6">
                <ResponsiveContainer width="100%" height={260}>
                  <RadialBarChart cx="50%" cy="50%" innerRadius="20%" outerRadius="95%" barSize={14} data={companyHealthData} startAngle={180} endAngle={-180}>
                    <RadialBar background={{ fill: 'rgba(148,163,184,0.08)' }} dataKey="health" cornerRadius={8} label={{ position: 'insideStart', fill: '#fff', fontSize: 10, fontWeight: 700 }} />
                    <Tooltip content={<ChartTip />} />
                    <Legend iconType="circle" verticalAlign="bottom" height={36} formatter={v => <span className="text-[11px] text-gray-600 dark:text-gray-400">{v}</span>} />
                  </RadialBarChart>
                </ResponsiveContainer>
              </div>
            </GlassPanel>
          )}

          {/* Asset Status + Type — stacked */}
          <div className={`${companyHealthData.length > 0 ? 'lg:col-span-7' : 'lg:col-span-12'} grid grid-cols-1 md:grid-cols-2 gap-6`}>

            {/* Asset Status — modern donut */}
            {assetByStatus.length > 0 && (
              <GlassPanel noPad>
                <div className="px-6 py-5 border-b border-gray-100 dark:border-gray-800">
                  <SectionHeader title="Asset Status" color={C.success} />
                </div>
                <div className="p-4 flex flex-col items-center">
                  <div className="relative">
                    <ResponsiveContainer width={180} height={180}>
                      <PieChart>
                        <Pie data={assetByStatus} cx="50%" cy="50%" innerRadius={55} outerRadius={80} paddingAngle={4} dataKey="value" strokeWidth={0}>
                          {assetByStatus.map((e, i) => <Cell key={i} fill={e.fill} />)}
                        </Pie>
                        <Tooltip content={<ChartTip />} />
                      </PieChart>
                    </ResponsiveContainer>
                    <div className="absolute inset-0 flex flex-col items-center justify-center">
                      <span className="text-2xl font-extrabold text-gray-900 dark:text-white">{assetStats?.totalAssets ?? 0}</span>
                      <span className="text-[9px] font-medium text-gray-400 uppercase tracking-wider">Devices</span>
                    </div>
                  </div>
                  <div className="flex flex-wrap gap-x-4 gap-y-1 justify-center mt-2">
                    {assetByStatus.map((d, i) => (
                      <div key={i} className="flex items-center gap-1.5">
                        <div className="w-2 h-2 rounded-full" style={{ background: d.fill }} />
                        <span className="text-[10px] text-gray-500 dark:text-gray-400">{d.name} <strong className="text-gray-700 dark:text-gray-300">{d.value}</strong></span>
                      </div>
                    ))}
                  </div>
                </div>
              </GlassPanel>
            )}

            {/* Asset Types — horizontal bars */}
            {assetByType.length > 0 && (
              <GlassPanel noPad>
                <div className="px-6 py-5 border-b border-gray-100 dark:border-gray-800">
                  <SectionHeader title="Asset Types" color={C.orange} />
                </div>
                <div className="p-5 space-y-3">
                  {assetByType.map((d, i) => {
                    const max = Math.max(...assetByType.map(x => x.value), 1);
                    const pct = Math.round((d.value / max) * 100);
                    return (
                      <div key={i}>
                        <div className="flex items-center justify-between mb-1">
                          <span className="text-xs text-gray-600 dark:text-gray-400 flex items-center gap-1.5">
                            <span className="w-2 h-2 rounded-sm" style={{ background: d.fill }} />
                            {d.name}
                          </span>
                          <span className="text-xs font-bold text-gray-800 dark:text-gray-200 tabular-nums">{d.value}</span>
                        </div>
                        <div className="h-2 w-full rounded-full bg-gray-100 dark:bg-gray-800 overflow-hidden">
                          <div className="h-full rounded-full transition-all duration-700 ease-out" style={{ width: `${pct}%`, background: `linear-gradient(90deg, ${d.fill}, ${d.fill}99)` }} />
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
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">

          {/* Asset Growth — sleek area */}
          {assetTrends.length > 0 && (
            <GlassPanel className="lg:col-span-8" noPad>
              <div className="px-6 py-5 border-b border-gray-100 dark:border-gray-800 flex items-center justify-between">
                <SectionHeader title="Asset Growth — Last 30 Days" color={C.purple} />
                <div className="flex items-center gap-3">
                  {[{ label: 'Total', color: C.purple }, { label: 'New', color: C.success }].map(l => (
                    <span key={l.label} className="flex items-center gap-1.5 text-[11px] text-gray-400">
                      <span className="w-3 h-1 rounded-full inline-block" style={{ background: l.color }} />
                      {l.label}
                    </span>
                  ))}
                </div>
              </div>
              <div className="p-6">
                <ResponsiveContainer width="100%" height={220}>
                  <AreaChart data={assetTrends} margin={{ top: 4, right: 8, bottom: 4, left: 0 }}>
                    <defs>
                      <linearGradient id="gAssetTotal" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="0%" stopColor={C.purple} stopOpacity={0.3} />
                        <stop offset="100%" stopColor={C.purple} stopOpacity={0} />
                      </linearGradient>
                    </defs>
                    <CartesianGrid strokeDasharray="3 3" stroke="rgba(100,116,139,0.08)" />
                    <XAxis dataKey="date" stroke="#94a3b8" fontSize={11} tickLine={false} axisLine={false} />
                    <YAxis stroke="#94a3b8" fontSize={11} tickLine={false} axisLine={false} allowDecimals={false} />
                    <Tooltip content={<ChartTip />} />
                    <Area type="monotone" dataKey="total" name="Total Assets" stroke={C.purple} strokeWidth={2.5} fill="url(#gAssetTotal)" dot={{ r: 3, fill: C.purple, strokeWidth: 2, stroke: '#fff' }} activeDot={{ r: 6, strokeWidth: 3, stroke: '#fff' }} />
                    <Line type="monotone" dataKey="new" name="New" stroke={C.success} strokeWidth={2} dot={{ r: 2, fill: C.success }} />
                  </AreaChart>
                </ResponsiveContainer>
              </div>
            </GlassPanel>
          )}

          {/* Ticket Priority — styled progress bars */}
          {directTicketStats && (
            <GlassPanel className={assetTrends.length > 0 ? "lg:col-span-4" : "lg:col-span-12"} noPad>
              <div className="px-6 py-5 border-b border-gray-100 dark:border-gray-800">
                <SectionHeader title="Priority Breakdown" color={C.danger} />
              </div>
              <div className="p-6 space-y-4">
                {[
                  { name: "Critical", value: directTicketStats.criticalTickets || 0, color: C.danger, icon: "🔴" },
                  { name: "High", value: directTicketStats.highTickets || 0, color: C.orange, icon: "🟠" },
                  { name: "Medium", value: directTicketStats.mediumTickets || 0, color: C.warning, icon: "🟡" },
                  { name: "Low", value: directTicketStats.lowTickets || 0, color: C.success, icon: "🟢" },
                ].map((d, i) => {
                  const total = (directTicketStats.totalTickets || 1);
                  const pct = Math.round((d.value / total) * 100);
                  return (
                    <div key={i}>
                      <div className="flex items-center justify-between mb-1.5">
                        <span className="text-xs font-medium text-gray-600 dark:text-gray-400 flex items-center gap-1.5">
                          <span className="w-2.5 h-2.5 rounded-full" style={{ background: d.color }} />
                          {d.name}
                        </span>
                        <div className="flex items-center gap-2">
                          <span className="text-xs font-bold text-gray-800 dark:text-gray-200 tabular-nums">{d.value}</span>
                          <span className="text-[10px] text-gray-400 tabular-nums">{pct}%</span>
                        </div>
                      </div>
                      <div className="h-2.5 w-full rounded-full bg-gray-100 dark:bg-gray-800 overflow-hidden">
                        <div className="h-full rounded-full transition-all duration-1000 ease-out" style={{ width: `${pct}%`, background: `linear-gradient(90deg, ${d.color}cc, ${d.color})` }} />
                      </div>
                    </div>
                  );
                })}
              </div>
            </GlassPanel>
          )}
        </div>

        {/* ── ROW 5: Hero Gradient Cards ─────────────────────────────────── */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
          {/* Managed Devices */}
          <div className="relative overflow-hidden rounded-2xl p-6 text-white shadow-lg" style={{ background: 'linear-gradient(135deg, #0891b2, #0284c7)' }}>
            <div className="absolute top-0 right-0 w-40 h-40 rounded-full bg-white/[0.07] -translate-y-12 translate-x-12" />
            <div className="absolute bottom-0 left-0 w-24 h-24 rounded-full bg-white/[0.05] translate-y-8 -translate-x-8" />
            <ShieldCheckIcon className="w-8 h-8 mb-3 opacity-90" />
            <p className="text-3xl font-extrabold">{assetStats?.totalAssets ?? '—'}</p>
            <p className="text-sm font-medium opacity-80 mt-1">Managed Devices</p>
            <div className="mt-4 flex items-center gap-3">
              <button onClick={() => guardedNavigate('/dashboard/assets?filter=active')} className="text-xs font-semibold text-white/80 hover:text-white flex items-center gap-1 transition-colors">Active <ArrowRightIcon className="w-3 h-3" /></button>
              <span className="text-white/30">·</span>
              <button onClick={() => guardedNavigate('/dashboard/assets')} className="text-xs font-semibold text-white/80 hover:text-white flex items-center gap-1 transition-colors">All <ArrowRightIcon className="w-3 h-3" /></button>
            </div>
          </div>

          {/* Staff Users */}
          <div className="relative overflow-hidden rounded-2xl p-6 text-white shadow-lg" style={{ background: 'linear-gradient(135deg, #4f46e5, #7c3aed)' }}>
            <div className="absolute top-0 right-0 w-40 h-40 rounded-full bg-white/[0.07] -translate-y-12 translate-x-12" />
            <div className="absolute bottom-0 left-0 w-24 h-24 rounded-full bg-white/[0.05] translate-y-8 -translate-x-8" />
            <UsersIcon className="w-8 h-8 mb-3 opacity-90" />
            <p className="text-3xl font-extrabold">{totalUsers}</p>
            <p className="text-sm font-medium opacity-80 mt-1">Staff Users Managed</p>
            <div className="mt-4 flex items-center gap-3">
              {(user?.role === 'ADMIN' || user?.role === 'SUPERADMIN') && (
                <button onClick={() => guardedNavigate('/dashboard/identity')} className="text-xs font-semibold text-white/80 hover:text-white flex items-center gap-1 transition-colors">Identity <ArrowRightIcon className="w-3 h-3" /></button>
              )}
              <span className="text-white/30">·</span>
              <button onClick={() => guardedNavigate('/dashboard/companies')} className="text-xs font-semibold text-white/80 hover:text-white flex items-center gap-1 transition-colors">{companies.length} {companies.length === 1 ? 'Company' : 'Companies'} <ArrowRightIcon className="w-3 h-3" /></button>
            </div>
          </div>

          {/* Total Tickets */}
          <div className="relative overflow-hidden rounded-2xl p-6 text-white shadow-lg" style={{ background: 'linear-gradient(135deg, #d97706, #ea580c)' }}>
            <div className="absolute top-0 right-0 w-40 h-40 rounded-full bg-white/[0.07] -translate-y-12 translate-x-12" />
            <div className="absolute bottom-0 left-0 w-24 h-24 rounded-full bg-white/[0.05] translate-y-8 -translate-x-8" />
            <TicketIcon className="w-8 h-8 mb-3 opacity-90" />
            <p className="text-3xl font-extrabold">{directTicketStats ? (directTicketStats.totalTickets ?? '—') : (ticketStats.totalTickets ?? '—')}</p>
            <p className="text-sm font-medium opacity-80 mt-1">Total Tickets</p>
            <div className="mt-4 flex items-center gap-3">
              <button onClick={() => guardedNavigate('/dashboard/tickets')} className="text-xs font-semibold text-white/80 hover:text-white flex items-center gap-1 transition-colors">All tickets <ArrowRightIcon className="w-3 h-3" /></button>
              {(ticketStats.openTickets ?? 0) > 0 && <>
                <span className="text-white/30">·</span>
                <span className="text-xs font-semibold text-white/90">{ticketStats.openTickets} open</span>
              </>}
            </div>
          </div>
        </div>
      </div>}

      {/* ── Recent Tickets ──────────────────────────────────────────────── */}
      {recentTickets.length > 0 && (
        <div className={`rounded-2xl bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-800 shadow-sm transition-all duration-500 delay-500 ${mounted ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-4'}`}>
          <div className="px-6 py-5 border-b border-gray-100 dark:border-gray-800">
            <SectionHeader
              title="Recent Tickets"
              color={C.warning}
              action={() => guardedNavigate('/dashboard/tickets')}
              actionLabel="View all"
            />
          </div>
          <div className="divide-y divide-gray-100 dark:divide-gray-800/60">
            {recentTickets.map(ticket => (
              <div
                key={ticket.id}
                className="flex items-center gap-4 px-6 py-3.5 hover:bg-gray-50 dark:hover:bg-gray-800/40 transition-colors cursor-pointer"
                onClick={() => guardedNavigate('/dashboard/tickets')}
              >
                <TicketIcon className="w-4 h-4 text-gray-300 dark:text-gray-600 shrink-0" />
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-medium text-gray-900 dark:text-white truncate">
                    {ticket.title || ticket.subject || 'Untitled'}
                  </p>
                  <p className="text-xs text-gray-400 dark:text-gray-500">
                    {ticket.createdAt ? new Date(ticket.createdAt).toLocaleDateString() : ''}
                    {ticket.priority && ` · ${ticket.priority}`}
                  </p>
                </div>
                <span className={`shrink-0 text-[11px] font-bold px-2 py-0.5 rounded-full ${ticketStatusColors[ticket.status] || ticketStatusColors.OPEN}`}>
                  {(ticket.status || 'OPEN').replace(/_/g, ' ')}
                </span>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* ── Company Analytics ───────────────────────────────────────────── */}
      {selectedCompany && (
        <div className={`space-y-4 transition-all duration-500 ${mounted ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-4'}`}>
          {/* Section header */}
          <div className="flex items-center justify-between">
            <h2 className="flex items-center gap-2 text-base font-bold text-gray-900 dark:text-white">
              <span className="w-1 h-5 rounded-full inline-block" style={{ background: selectedCompanyColor }} />
              {selectedCompany.displayName} — Analytics
            </h2>
            <button
              onClick={loadCompanyStats}
              className="flex items-center gap-1 text-xs font-medium text-gray-400 hover:text-gray-700 dark:hover:text-gray-200 transition-colors"
            >
              <ArrowPathIcon className="w-3.5 h-3.5" />
              Refresh
            </button>
          </div>

          {loadingCompanyStats ? (
            <div className="flex items-center justify-center py-16">
              <Spinner className="w-6 h-6 text-cyan-500" />
            </div>
          ) : (
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">

              {/* ── Ticket Status — horizontal bar chart ── */}
              <div className="lg:col-span-1 rounded-2xl bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-800 shadow-sm overflow-hidden">
                <div className="px-5 py-4 border-b border-gray-100 dark:border-gray-800 flex items-center justify-between">
                  <h3 className="flex items-center gap-2 text-sm font-bold text-gray-900 dark:text-white">
                    <span className="w-1 h-4 rounded-full bg-amber-400 inline-block" />
                    Ticket Status
                  </h3>
                  <span className="text-xs text-gray-400">{companyStats.totalTickets ?? 0} total</span>
                </div>
                <div className="p-5">
                  {companyTicketStatusData.length > 0 ? (
                    <div className="space-y-2.5">
                      {companyTicketStatusData.map((d, i) => {
                        const total = companyTicketStatusData.reduce((s, x) => s + x.value, 0);
                        const pct = total > 0 ? Math.round((d.value / total) * 100) : 0;
                        return (
                          <div key={i}>
                            <div className="flex items-center justify-between mb-1">
                              <span className="text-xs text-gray-600 dark:text-gray-400 flex items-center gap-1.5">
                                <span className="w-2 h-2 rounded-full shrink-0" style={{ background: d.color }} />
                                {d.name}
                              </span>
                              <span className="text-xs font-semibold text-gray-700 dark:text-gray-300">{d.value}</span>
                            </div>
                            <div className="h-1.5 w-full rounded-full bg-gray-100 dark:bg-gray-800 overflow-hidden">
                              <div
                                className="h-full rounded-full transition-all duration-700"
                                style={{ width: `${pct}%`, background: d.color }}
                              />
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  ) : (
                    <div className="flex flex-col items-center justify-center py-8 text-gray-400 dark:text-gray-600">
                      <TicketIcon className="w-8 h-8 mb-2 opacity-30" />
                      <p className="text-xs">{selectedCompany.superOpsClientId ? 'No ticket data' : 'No SuperOps client'}</p>
                    </div>
                  )}
                </div>
              </div>

              {/* ── Ticket Trend — area chart ── */}
              <div className="lg:col-span-2 rounded-2xl bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-800 shadow-sm overflow-hidden">
                <div className="px-5 py-4 border-b border-gray-100 dark:border-gray-800 flex items-center justify-between">
                  <h3 className="flex items-center gap-2 text-sm font-bold text-gray-900 dark:text-white">
                    <span className="w-1 h-4 rounded-full bg-indigo-400 inline-block" />
                    Ticket Trend — Last 7 Days
                  </h3>
                  <div className="flex items-center gap-3 text-[11px] text-gray-400">
                    <span className="flex items-center gap-1"><span className="w-2 h-0.5 bg-indigo-500 inline-block rounded" />Opened</span>
                    <span className="flex items-center gap-1"><span className="w-2 h-0.5 bg-emerald-500 inline-block rounded" />Resolved</span>
                  </div>
                </div>
                <div className="p-5">
                  <ResponsiveContainer width="100%" height={180}>
                    <AreaChart data={companyTicketTrend} margin={{ top: 4, right: 4, bottom: 0, left: -20 }}>
                      <defs>
                        <linearGradient id="gCOpened" x1="0" y1="0" x2="0" y2="1">
                          <stop offset="5%"  stopColor="#6366f1" stopOpacity={0.25} />
                          <stop offset="95%" stopColor="#6366f1" stopOpacity={0} />
                        </linearGradient>
                        <linearGradient id="gCResolved" x1="0" y1="0" x2="0" y2="1">
                          <stop offset="5%"  stopColor="#10b981" stopOpacity={0.25} />
                          <stop offset="95%" stopColor="#10b981" stopOpacity={0} />
                        </linearGradient>
                      </defs>
                      <CartesianGrid strokeDasharray="3 3" stroke="rgba(100,116,139,0.1)" vertical={false} />
                      <XAxis dataKey="date" stroke="#94a3b8" fontSize={11} tickLine={false} axisLine={false} />
                      <YAxis stroke="#94a3b8" fontSize={11} tickLine={false} axisLine={false} allowDecimals={false} />
                      <Tooltip content={<ChartTip />} />
                      <Area type="monotone" dataKey="Opened"   stroke="#6366f1" strokeWidth={2.5} fill="url(#gCOpened)"   dot={{ r: 3, fill: '#6366f1' }}   activeDot={{ r: 5 }} />
                      <Area type="monotone" dataKey="Resolved" stroke="#10b981" strokeWidth={2.5} fill="url(#gCResolved)" dot={{ r: 3, fill: '#10b981' }} activeDot={{ r: 5 }} />
                    </AreaChart>
                  </ResponsiveContainer>
                </div>
              </div>

              {/* ── Users & Assets summary cards ── */}
              <div className="lg:col-span-3 grid grid-cols-2 sm:grid-cols-4 gap-4">
                {[
                  {
                    label: 'Company Users',
                    value: companyStats.users,
                    icon: UsersIcon,
                    color: '#6366f1',
                    sub: 'registered in this company',
                    path: '/dashboard/identity',
                  },
                  {
                    label: 'Total Tickets',
                    value: companyStats.totalTickets,
                    icon: TicketIcon,
                    color: C.warning,
                    sub: 'all time',
                    path: '/dashboard/tickets',
                  },
                  {
                    label: 'Open Tickets',
                    value: companyStats.openTickets,
                    icon: TicketIcon,
                    color: C.danger,
                    sub: 'need attention',
                    path: '/dashboard/tickets',
                  },
                  {
                    label: 'Managed Assets',
                    value: companyStats.assets,
                    icon: ComputerDesktopIcon,
                    color: C.success,
                    sub: 'devices assigned',
                    path: '/dashboard/assets',
                  },
                ].map(({ label, value, icon: Icon, color, sub, path }) => (
                  <button
                    key={label}
                    onClick={() => guardedNavigate(path)}
                    className="relative overflow-hidden text-left rounded-2xl bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-800 shadow-sm p-5 hover:shadow-md transition-all group"
                  >
                    <div className="flex items-start justify-between">
                      <div>
                        <p className="text-[10px] font-semibold uppercase tracking-wider text-gray-400 dark:text-gray-500">{label}</p>
                        <p className="text-2xl font-bold text-gray-900 dark:text-white mt-1.5">
                          {value ?? <span className="text-gray-300 dark:text-gray-700">—</span>}
                        </p>
                        <p className="text-[10px] text-gray-400 mt-0.5">{sub}</p>
                      </div>
                      <div className="w-9 h-9 rounded-xl flex items-center justify-center shrink-0" style={{ background: `${color}18` }}>
                        <Icon className="w-4.5 h-4.5 w-5 h-5" style={{ color }} />
                      </div>
                    </div>
                    <div className="absolute bottom-0 left-0 h-0.5 w-full" style={{ background: `linear-gradient(90deg, ${color}, transparent)` }} />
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
        className="fixed inset-0 z-[200] flex items-center justify-center p-4 bg-black/50 backdrop-blur-sm"
        onClick={() => setShowVerifyWarning(false)}
      >
        <div
          className="w-full max-w-sm rounded-2xl bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-700 shadow-2xl p-6"
          onClick={(e) => e.stopPropagation()}
        >
          <div className="flex flex-col items-center text-center gap-4">
            <div className="w-14 h-14 rounded-2xl bg-amber-100 dark:bg-amber-900/30 flex items-center justify-center">
              <ExclamationTriangleIcon className="w-7 h-7 text-amber-500" />
            </div>
            <div>
              <p className="font-bold text-gray-900 dark:text-white text-base">Email Verification Required</p>
              <p className="text-sm text-gray-500 dark:text-gray-400 mt-2 leading-relaxed">
                Please verify your email address to access this feature.
              </p>
            </div>
            <div className="flex items-center gap-2 text-xs text-amber-600 dark:text-amber-400 bg-amber-50 dark:bg-amber-900/20 rounded-xl px-4 py-2.5 w-full justify-center">
              <EnvelopeIcon className="w-4 h-4 shrink-0" />
              <span>Check your inbox for the verification link</span>
            </div>
            <button
              onClick={() => setShowVerifyWarning(false)}
              className="w-full py-2.5 rounded-xl bg-[#1a6386] hover:bg-[#165370] text-white text-sm font-semibold transition-colors"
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
