import React, { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import {
  AreaChart, Area, BarChart, Bar, PieChart, Pie, Cell,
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

// ─── Custom Chart Tooltip ─────────────────────────────────────────────────────
function ChartTip({ active, payload, label }) {
  if (!active || !payload?.length) return null;
  return (
    <div className="bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-xl shadow-2xl p-3 text-sm min-w-[120px]">
      {label && <p className="font-medium text-gray-600 dark:text-gray-300 mb-2 text-xs">{label}</p>}
      {payload.map((e, i) => (
        <div key={i} className="flex items-center gap-2">
          <div className="w-2 h-2 rounded-full shrink-0" style={{ background: e.color }} />
          <span className="text-gray-500 dark:text-gray-400 text-xs">{e.name}:</span>
          <span className="font-bold text-gray-900 dark:text-white">{e.value}</span>
        </div>
      ))}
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
  const [directTicketStats, setDirectTicketStats] = useState(null);
  const [recentTickets, setRecentTickets] = useState([]);
  const [mounted, setMounted]             = useState(false);
  const [showVerifyWarning, setShowVerifyWarning] = useState(false);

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
    }
  }, [isUserRole]);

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
        <div className="relative rounded-2xl border border-cyan-200 dark:border-cyan-800 bg-gradient-to-r from-cyan-50/80 via-sky-50 to-blue-50/60 dark:from-cyan-950/30 dark:via-sky-950/20 dark:to-blue-950/20 p-5 shadow-sm">
          <button
            onClick={clearCompany}
            className="absolute top-3 right-3 p-1.5 rounded-lg text-gray-400 hover:text-gray-600 dark:hover:text-gray-300 hover:bg-white/60 dark:hover:bg-white/5 transition-colors"
          >
            <XMarkIcon className="w-4 h-4" />
          </button>
          <div className="flex flex-col sm:flex-row items-start sm:items-center gap-4">
            <div className="flex items-center gap-3">
              <div className="w-12 h-12 rounded-xl flex items-center justify-center text-white font-bold text-lg shadow-lg" style={{ background: selectedCompanyColor }}>
                {(selectedCompany.displayName || '?').split(' ').map(w => w[0]).join('').slice(0, 2).toUpperCase()}
              </div>
              <div>
                <p className="font-bold text-gray-900 dark:text-white">{selectedCompany.displayName}</p>
                <p className="text-xs text-gray-500 dark:text-gray-400">
                  {selectedCompany.domain && `${selectedCompany.domain} · `}
                  {selectedCompany.userCount ?? 0} {(selectedCompany.userCount ?? 0) === 1 ? 'user' : 'users'} · {selectedCompany.status}
                </p>
              </div>
            </div>
            <div className="sm:ml-auto flex gap-2 flex-wrap">
              {(user?.role === 'ADMIN' || user?.role === 'SUPERADMIN') && (
                <button
                  onClick={() => guardedNavigate('/dashboard/identity')}
                  className="flex items-center gap-1.5 text-xs font-semibold px-4 py-2 rounded-xl text-white transition-all hover:opacity-90 active:scale-[0.97]"
                  style={{ background: selectedCompanyColor }}
                >
                  View Staff Users
                </button>
              )}
              <button
                onClick={() => guardedNavigate('/dashboard/companies')}
                className="flex items-center gap-1.5 text-xs font-semibold px-4 py-2 rounded-xl border-2 transition-all hover:opacity-90 active:scale-[0.97]"
                style={{ color: selectedCompanyColor, borderColor: selectedCompanyColor, background: `${selectedCompanyColor}18` }}
              >
                Manage Company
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

      {/* ── Stats Bar ───────────────────────────────────────────────────── */}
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

      {/* ── Company Cards Grid ──────────────────────────────────────────── */}
      {(companies.length > 0 || loadingCompanies) && (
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

      {/* ── Charts Row ──────────────────────────────────────────────────── */}
      <div className={`grid grid-cols-1 lg:grid-cols-3 gap-6 transition-all duration-500 delay-300 ${mounted ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-4'}`}>

        {/* Users per Company — bar */}
        <div className="lg:col-span-2 rounded-2xl bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-800 shadow-sm">
          <div className="px-6 py-5 border-b border-gray-100 dark:border-gray-800">
            <SectionHeader title="Users per Company" color={C.cyan} />
          </div>
          <div className="p-6">
            {usersByCompany.length > 0 ? (
              <ResponsiveContainer width="100%" height={220}>
                <BarChart data={usersByCompany} barSize={32} margin={{ top: 4, right: 4, bottom: 4, left: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="rgba(100,116,139,0.1)" vertical={false} />
                  <XAxis dataKey="name" stroke="#94a3b8" fontSize={12} tickLine={false} axisLine={false} />
                  <YAxis stroke="#94a3b8" fontSize={11} tickLine={false} axisLine={false} allowDecimals={false} />
                  <Tooltip content={<ChartTip />} />
                  <Bar dataKey="users" name="Users" radius={[8, 8, 0, 0]}>
                    {usersByCompany.map((e, i) => <Cell key={i} fill={e.fill} />)}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            ) : (
              <div className="flex flex-col items-center justify-center h-[220px] text-gray-400 dark:text-gray-600">
                <BuildingOfficeIcon className="w-10 h-10 mb-2 opacity-30" />
                <p className="text-sm">{loadingCompanies ? 'Loading...' : 'No companies yet'}</p>
              </div>
            )}
          </div>
        </div>

        {/* Ticket Status — donut */}
        <div className="rounded-2xl bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-800 shadow-sm">
          <div className="px-6 py-5 border-b border-gray-100 dark:border-gray-800">
            <SectionHeader title="Ticket Status" color={C.warning} />
          </div>
          <div className="p-6">
            {ticketStatusData.length > 0 ? (
              <ResponsiveContainer width="100%" height={220}>
                <PieChart>
                  <Pie
                    data={ticketStatusData} cx="50%" cy="45%"
                    innerRadius={58} outerRadius={88}
                    paddingAngle={3} dataKey="value" strokeWidth={0}
                  >
                    {ticketStatusData.map((e, i) => <Cell key={i} fill={e.color} />)}
                  </Pie>
                  <Tooltip content={<ChartTip />} />
                  <Legend
                    verticalAlign="bottom" height={32} iconType="circle"
                    formatter={v => <span className="text-[11px] text-gray-600 dark:text-gray-400">{v}</span>}
                  />
                </PieChart>
              </ResponsiveContainer>
            ) : (
              <div className="flex flex-col items-center justify-center h-[220px] text-gray-400 dark:text-gray-600">
                <TicketIcon className="w-10 h-10 mb-2 opacity-30" />
                <p className="text-sm">{dashLoading ? 'Loading...' : 'No ticket data'}</p>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* ── Ticket Trend Area Chart ─────────────────────────────────────── */}
      {timelineData.length > 0 && (
        <div className={`rounded-2xl bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-800 shadow-sm transition-all duration-500 delay-400 ${mounted ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-4'}`}>
          <div className="px-6 py-5 border-b border-gray-100 dark:border-gray-800 flex items-center justify-between">
            <SectionHeader title="Ticket Activity — Last 7 Days" color={C.success} />
          </div>
          <div className="p-6">
            <ResponsiveContainer width="100%" height={200}>
              <AreaChart data={timelineData} margin={{ top: 4, right: 4, bottom: 4, left: 0 }}>
                <defs>
                  <linearGradient id="gOpened" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%"  stopColor={C.primary} stopOpacity={0.25} />
                    <stop offset="95%" stopColor={C.primary} stopOpacity={0} />
                  </linearGradient>
                  <linearGradient id="gResolved" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%"  stopColor={C.success} stopOpacity={0.25} />
                    <stop offset="95%" stopColor={C.success} stopOpacity={0} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="rgba(100,116,139,0.12)" />
                <XAxis dataKey="date" stroke="#94a3b8" fontSize={11} tickLine={false} />
                <YAxis stroke="#94a3b8" fontSize={11} tickLine={false} axisLine={false} allowDecimals={false} />
                <Tooltip content={<ChartTip />} />
                <Area type="monotone" dataKey="Opened"   stroke={C.primary} strokeWidth={2.5} fill="url(#gOpened)"   dot={{ r: 3, fill: C.primary   }} activeDot={{ r: 5 }} />
                <Area type="monotone" dataKey="Resolved" stroke={C.success} strokeWidth={2.5} fill="url(#gResolved)" dot={{ r: 3, fill: C.success }} activeDot={{ r: 5 }} />
                <Legend verticalAlign="top" height={28} iconType="circle" formatter={v => <span className="text-xs text-gray-600 dark:text-gray-400">{v}</span>} />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>
      )}

      {/* ── Security Overview ───────────────────────────────────────────── */}
      <div className={`grid grid-cols-1 md:grid-cols-3 gap-4 transition-all duration-500 delay-500 ${mounted ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-4'}`}>

        {/* Managed Devices — cyan/sky */}
        <div className="relative overflow-hidden rounded-2xl bg-gradient-to-br from-cyan-500 to-sky-600 p-6 text-white shadow-md shadow-cyan-500/25 dark:shadow-cyan-900/40">
          <div className="absolute top-0 right-0 w-32 h-32 rounded-full bg-white/5 -translate-y-8 translate-x-8" />
          <ShieldCheckIcon className="w-8 h-8 mb-3 opacity-90" />
          <p className="text-3xl font-extrabold">{assetStats?.totalAssets ?? '—'}</p>
          <p className="text-sm font-medium opacity-80 mt-1">Managed Devices</p>
          <div className="mt-4 flex items-center gap-3">
            <button onClick={() => guardedNavigate('/dashboard/assets?filter=active')} className="text-xs font-semibold text-white/80 hover:text-white flex items-center gap-1 transition-colors">
              Active <ArrowRightIcon className="w-3 h-3" />
            </button>
            <span className="text-white/30">·</span>
            <button onClick={() => guardedNavigate('/dashboard/assets')} className="text-xs font-semibold text-white/80 hover:text-white flex items-center gap-1 transition-colors">
              All <ArrowRightIcon className="w-3 h-3" />
            </button>
          </div>
        </div>

        {/* Staff Users — blue/indigo */}
        <div className="relative overflow-hidden rounded-2xl bg-gradient-to-br from-blue-500 to-indigo-600 p-6 text-white shadow-md shadow-blue-500/25 dark:shadow-blue-900/40">
          <div className="absolute top-0 right-0 w-32 h-32 rounded-full bg-white/5 -translate-y-8 translate-x-8" />
          <UsersIcon className="w-8 h-8 mb-3 opacity-90" />
          <p className="text-3xl font-extrabold">{totalUsers}</p>
          <p className="text-sm font-medium opacity-80 mt-1">Staff Users Managed</p>
          <div className="mt-4 flex items-center gap-3">
            {(user?.role === 'ADMIN' || user?.role === 'SUPERADMIN') && (
              <button onClick={() => guardedNavigate('/dashboard/identity')} className="text-xs font-semibold text-white/80 hover:text-white flex items-center gap-1 transition-colors">
                Identity <ArrowRightIcon className="w-3 h-3" />
              </button>
            )}
            <span className="text-white/30">·</span>
            <button onClick={() => guardedNavigate('/dashboard/companies')} className="text-xs font-semibold text-white/80 hover:text-white flex items-center gap-1 transition-colors">
              {companies.length} {companies.length === 1 ? 'Company' : 'Companies'} <ArrowRightIcon className="w-3 h-3" />
            </button>
          </div>
        </div>

        {/* Total Tickets — amber/orange */}
        <div className="relative overflow-hidden rounded-2xl bg-gradient-to-br from-amber-500 to-orange-500 p-6 text-white shadow-md shadow-amber-500/25 dark:shadow-amber-900/40">
          <div className="absolute top-0 right-0 w-32 h-32 rounded-full bg-white/5 -translate-y-8 translate-x-8" />
          <TicketIcon className="w-8 h-8 mb-3 opacity-90" />
          <p className="text-3xl font-extrabold">
            {directTicketStats ? (directTicketStats.totalTickets ?? directTicketStats.total ?? '—') : (ticketStats.totalTickets ?? '—')}
          </p>
          <p className="text-sm font-medium opacity-80 mt-1">Total Tickets</p>
          <div className="mt-4 flex items-center gap-3">
            <button onClick={() => guardedNavigate('/dashboard/tickets')} className="text-xs font-semibold text-white/80 hover:text-white flex items-center gap-1 transition-colors">
              All tickets <ArrowRightIcon className="w-3 h-3" />
            </button>
            {(ticketStats.openTickets ?? 0) > 0 && (
              <>
                <span className="text-white/30">·</span>
                <span className="text-xs font-semibold text-white/90">{ticketStats.openTickets} open</span>
              </>
            )}
          </div>
        </div>
      </div>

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
