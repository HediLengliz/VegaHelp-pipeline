import React, { useState, useEffect, useCallback, useMemo } from 'react';
import { useParams, useNavigate, useSearchParams } from 'react-router-dom';
import { Typography, Spinner } from '@material-tailwind/react';
import {
  TicketIcon,
  UsersIcon,
  ClipboardDocumentCheckIcon,
  ComputerDesktopIcon,
  ArrowLeftIcon,
  LinkIcon,
  CheckCircleIcon,
  XCircleIcon,
  ChevronRightIcon,
  ExclamationTriangleIcon,
  ShieldCheckIcon,
  ArrowPathIcon,
} from '@heroicons/react/24/solid';
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  ResponsiveContainer,
  Cell,
} from 'recharts';
import { companyService } from '@/services/companyService';
import { ticketService } from '@/services/ticketService';
import { getAuditsByEntity } from '@/services/auditService';
import { assetService } from '@/services/assetService';
import { useAuth } from '@/contexts/AuthContext';
import { toast } from 'react-hot-toast';

// ─── Colour maps ──────────────────────────────────────────────────────────────
const PRIORITY_COLORS = {
  CRITICAL: 'bg-red-100 text-red-700 dark:bg-red-900/30 dark:text-red-400',
  HIGH:     'bg-orange-100 text-orange-700 dark:bg-orange-900/30 dark:text-orange-400',
  MEDIUM:   'bg-yellow-100 text-yellow-700 dark:bg-yellow-900/30 dark:text-yellow-400',
  LOW:      'bg-gray-100 text-gray-600 dark:bg-gray-800 dark:text-gray-400',
};

const STATUS_COLORS = {
  NEW:              'bg-blue-100 text-blue-700',
  ASSIGNED:         'bg-indigo-100 text-indigo-700',
  WORK_IN_PROGRESS: 'bg-purple-100 text-purple-700',
  RESOLVED:         'bg-emerald-100 text-emerald-700',
  CLOSED:           'bg-gray-100 text-gray-600',
  CANCELLED:        'bg-red-100 text-red-600',
};

const STATUS_CHART_COLORS = {
  NEW:              '#3b82f6',
  ASSIGNED:         '#6366f1',
  WORK_IN_PROGRESS: '#a855f7',
  RESOLVED:         '#10b981',
  CLOSED:           '#6b7280',
  CANCELLED:        '#ef4444',
};

const ASSETS_PAGE_SIZE = 20;

// ─── Status Badge ──────────────────────────────────────────────────────────────
function StatusBadge({ status, dark }) {
  const active = status === 'ACTIVE';
  if (dark) {
    return (
      <span className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs font-medium border ${
        active
          ? 'bg-emerald-500/20 text-emerald-300 border-emerald-400/30'
          : 'bg-gray-500/20 text-gray-400 border-gray-500/30'
      }`}>
        {active ? <CheckCircleIcon className="w-3 h-3" /> : <XCircleIcon className="w-3 h-3" />}
        {status || 'UNKNOWN'}
      </span>
    );
  }
  return (
    <span className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs font-medium ${
      active
        ? 'bg-emerald-100 text-emerald-700 dark:bg-emerald-900/30 dark:text-emerald-400'
        : 'bg-gray-100 text-gray-500 dark:bg-gray-800 dark:text-gray-400'
    }`}>
      {active ? <CheckCircleIcon className="w-3 h-3" /> : <XCircleIcon className="w-3 h-3" />}
      {status || 'UNKNOWN'}
    </span>
  );
}

// ─── useBannerChart hook (ticket status distribution only) ────────────────────
function useBannerChart(company) {
  const [ticketStatusData, setTicketStatusData] = useState([]);
  const [loading, setLoading]                   = useState(false);

  const refresh = useCallback(async () => {
    if (!company?.superOpsClientId) return;
    setLoading(true);
    try {
      const res = await ticketService.getTicketsByClient(company.superOpsClientId, 0, 100);
      const tickets = res?.content || [];
      const counts = {};
      tickets.forEach((t) => {
        if (t.status) counts[t.status] = (counts[t.status] || 0) + 1;
      });
      setTicketStatusData(
        Object.entries(counts).map(([status, value]) => ({
          name:  status.replace(/_/g, ' '),
          value,
          fill:  STATUS_CHART_COLORS[status] || '#6b7280',
        }))
      );
    } catch {
      // silently ignore
    } finally {
      setLoading(false);
    }
  }, [company?.superOpsClientId]);

  useEffect(() => {
    refresh();
    const id = setInterval(refresh, 60000);
    return () => clearInterval(id);
  }, [refresh]);

  return { ticketStatusData, loading, refresh };
}

// ─── Company Banner ────────────────────────────────────────────────────────────
function CompanyBanner({ company, ticketStatusData, onRefresh }) {
  const initials = company.displayName
    ?.split(' ').map((w) => w[0]).join('').slice(0, 2).toUpperCase() || '??';

  return (
    <div className="relative overflow-hidden rounded-2xl shadow-2xl">
      <div className="absolute inset-0 bg-gradient-to-br from-slate-800 via-indigo-900 to-slate-900" />
      <div
        className="absolute inset-0 opacity-[0.07]"
        style={{
          backgroundImage: 'radial-gradient(circle, #ffffff 1px, transparent 1px)',
          backgroundSize: '22px 22px',
        }}
      />
      <div className="absolute -top-16 -right-16 w-72 h-72 bg-indigo-500/25 rounded-full blur-3xl pointer-events-none" />
      <div className="absolute -bottom-16 -left-16 w-56 h-56 bg-cyan-500/20 rounded-full blur-3xl pointer-events-none" />

      <div className="relative z-10 p-6 sm:p-8">
        <div className="flex items-start gap-5 flex-wrap">
          {/* Glowing avatar */}
          <div className="relative shrink-0">
            <div className="absolute inset-0 rounded-2xl bg-gradient-to-br from-cyan-400 to-indigo-500 blur-lg opacity-70" />
            <div className="relative w-16 h-16 rounded-2xl bg-gradient-to-br from-cyan-500 to-indigo-600 flex items-center justify-center text-white font-bold text-xl shadow-xl">
              {initials}
            </div>
          </div>

          <div className="flex-1 min-w-0">
            <div className="flex items-center gap-3 flex-wrap">
              <h2 className="text-xl sm:text-2xl font-bold text-white">{company.displayName}</h2>
              <StatusBadge status={company.status} dark />
              {company.source === 'SUPEROPS' && (
                <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs font-semibold bg-indigo-500/30 text-indigo-200 border border-indigo-400/30">
                  <LinkIcon className="w-3 h-3" />
                  SuperOps
                </span>
              )}
              {company.adGroupId && (
                <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs font-semibold bg-blue-500/30 text-blue-200 border border-blue-400/30">
                  <ShieldCheckIcon className="w-3 h-3" />
                  Azure AD
                </span>
              )}
            </div>

            <div className="mt-1 flex items-center gap-3 flex-wrap text-sm text-slate-400">
              {company.domain && <span>{company.domain}</span>}
              {company.description && (
                <span className="truncate max-w-sm hidden sm:inline">{company.description}</span>
              )}
              {company.superOpsClientId && (
                <span className="text-indigo-400 text-xs">SuperOps ID: {company.superOpsClientId}</span>
              )}
              {company.adGroupId && (
                <span className="text-blue-400 text-xs">AD Group linked</span>
              )}
            </div>

            {/* Refresh chart data button */}
            <button
              onClick={onRefresh}
              title="Refresh chart data"
              className="mt-2 p-1.5 rounded-lg text-slate-500 hover:text-white hover:bg-white/10 transition-colors"
            >
              <ArrowPathIcon className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>

        {/* Ticket status mini chart */}
        {ticketStatusData.length > 0 && (
          <div className="mt-5 pt-4 border-t border-white/10">
            <p className="text-[10px] font-semibold text-slate-400 uppercase tracking-widest mb-2">
              Ticket Status Distribution
            </p>
            <div className="h-28">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={ticketStatusData} margin={{ top: 2, right: 4, bottom: 0, left: -20 }}>
                  <XAxis
                    dataKey="name"
                    tick={{ fill: '#94a3b8', fontSize: 10 }}
                    axisLine={false}
                    tickLine={false}
                  />
                  <YAxis
                    tick={{ fill: '#94a3b8', fontSize: 10 }}
                    axisLine={false}
                    tickLine={false}
                    allowDecimals={false}
                  />
                  <Tooltip
                    contentStyle={{
                      background: '#0f172a',
                      border: '1px solid #1e293b',
                      borderRadius: 8,
                      color: '#f1f5f9',
                      fontSize: 12,
                    }}
                    cursor={{ fill: 'rgba(255,255,255,0.04)' }}
                  />
                  <Bar dataKey="value" radius={[4, 4, 0, 0]} maxBarSize={40}>
                    {ticketStatusData.map((entry, i) => (
                      <Cell key={i} fill={entry.fill} />
                    ))}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

// ─── Ticket row ───────────────────────────────────────────────────────────────
function TicketRow({ ticket, onClick }) {
  const priorityClass = PRIORITY_COLORS[ticket.priority] || PRIORITY_COLORS.LOW;
  const statusClass   = STATUS_COLORS[ticket.status]   || 'bg-gray-100 text-gray-600';
  return (
    <div
      className="flex items-center gap-3 px-4 py-3 border-b border-gray-100 dark:border-gray-800 hover:bg-gray-50 dark:hover:bg-gray-800/40 cursor-pointer transition-colors last:border-0"
      onClick={onClick}
    >
      <div className="flex-1 min-w-0">
        <div className="flex items-center gap-2 flex-wrap">
          <span className="text-xs font-semibold text-gray-900 dark:text-white">
            {ticket.ticketNumber}
          </span>
          <span className={`px-2 py-0.5 rounded-full text-[10px] font-semibold ${priorityClass}`}>
            {ticket.priority}
          </span>
          <span className={`px-2 py-0.5 rounded-full text-[10px] font-semibold ${statusClass}`}>
            {ticket.status?.replace(/_/g, ' ')}
          </span>
        </div>
        <p className="text-xs text-gray-700 dark:text-gray-300 mt-0.5 truncate">{ticket.subject}</p>
      </div>
      <span className="text-xs text-gray-400 shrink-0 hidden sm:block">
        {ticket.createdAt ? new Date(ticket.createdAt).toLocaleDateString() : '—'}
      </span>
      <ChevronRightIcon className="w-4 h-4 text-gray-400 shrink-0" />
    </div>
  );
}

// ─── User row ─────────────────────────────────────────────────────────────────
function UserRow({ user, onClick }) {
  const initials = (
    (user.firstName?.[0] || '') + (user.lastName?.[0] || '') ||
    user.username?.[0] || '?'
  ).toUpperCase();
  return (
    <div
      className="flex items-center gap-3 px-4 py-3 border-b border-gray-100 dark:border-gray-800 hover:bg-gray-50 dark:hover:bg-gray-800/40 cursor-pointer transition-colors last:border-0"
      onClick={onClick}
    >
      <div className="w-8 h-8 rounded-full bg-gradient-to-br from-cyan-500 to-blue-600 flex items-center justify-center text-white text-xs font-bold shrink-0">
        {initials}
      </div>
      <div className="flex-1 min-w-0">
        <p className="text-xs font-semibold text-gray-900 dark:text-white">
          {user.firstName} {user.lastName}
          {user.source === 'SUPEROPS' && (
            <span className="ml-1.5 inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded-full text-[10px] font-medium bg-indigo-100 text-indigo-700 dark:bg-indigo-900/30 dark:text-indigo-400">
              <LinkIcon className="w-2.5 h-2.5" />
              SuperOps
            </span>
          )}
        </p>
        <p className="text-xs text-gray-500 truncate">{user.email}</p>
      </div>
      <span className={`px-2 py-0.5 rounded-full text-[10px] font-medium shrink-0 ${
        user.status === 'ACTIVE'
          ? 'bg-emerald-100 text-emerald-700 dark:bg-emerald-900/30 dark:text-emerald-400'
          : 'bg-gray-100 text-gray-500'
      }`}>
        {user.role || user.status || 'USER'}
      </span>
      <ChevronRightIcon className="w-4 h-4 text-gray-400 shrink-0" />
    </div>
  );
}

// ─── Audit row ────────────────────────────────────────────────────────────────
function AuditRow({ audit }) {
  return (
    <div className="flex items-start gap-3 px-4 py-3 border-b border-gray-100 dark:border-gray-800 last:border-0">
      <div className="w-8 h-8 rounded-full bg-yellow-100 dark:bg-yellow-900/30 flex items-center justify-center shrink-0 mt-0.5">
        <ClipboardDocumentCheckIcon className="w-4 h-4 text-yellow-600 dark:text-yellow-400" />
      </div>
      <div className="flex-1 min-w-0">
        <p className="text-xs font-semibold text-gray-900 dark:text-white">
          {audit.actionType?.replace(/_/g, ' ')}
        </p>
        <p className="text-xs text-gray-500 truncate">{audit.details || audit.description || '—'}</p>
        <p className="text-[10px] text-gray-400 mt-0.5">
          {audit.performedBy || audit.userId || '—'} ·{' '}
          {audit.timestamp ? new Date(audit.timestamp).toLocaleString() : '—'}
        </p>
      </div>
    </div>
  );
}

// ─── Asset row ────────────────────────────────────────────────────────────────
function AssetRow({ asset, onClick }) {
  const isOnline = asset.status === 'ACTIVE' || asset.status === 'ONLINE';
  return (
    <div
      className="flex items-center gap-3 px-4 py-3 border-b border-gray-100 dark:border-gray-800 hover:bg-gray-50 dark:hover:bg-gray-800/40 cursor-pointer transition-colors last:border-0"
      onClick={onClick}
    >
      <div className="w-8 h-8 rounded-lg bg-blue-100 dark:bg-blue-900/30 flex items-center justify-center shrink-0">
        <ComputerDesktopIcon className="w-4 h-4 text-blue-600 dark:text-blue-400" />
      </div>
      <div className="flex-1 min-w-0">
        <div className="flex items-center gap-2">
          <p className="text-xs font-semibold text-gray-900 dark:text-white">
            {asset.hostname || asset.name || 'Unknown'}
          </p>
          {asset.serialNumber && (
            <span className="text-gray-400 dark:text-gray-500 text-[10px] font-mono hidden sm:inline">
              {asset.serialNumber}
            </span>
          )}
        </div>
        <p className="text-xs text-gray-500 dark:text-gray-400 truncate">
          {[asset.model, asset.superOpsLoggedInUser].filter(Boolean).join(' · ') ||
            asset.assetType || '—'}
        </p>
      </div>
      <div className="shrink-0 text-right">
        <span className={`px-2 py-0.5 rounded-full text-[10px] font-medium block ${
          isOnline
            ? 'bg-emerald-100 text-emerald-700 dark:bg-emerald-900/30 dark:text-emerald-400'
            : 'bg-gray-100 text-gray-500 dark:bg-gray-800 dark:text-gray-400'
        }`}>
          {asset.status || '—'}
        </span>
        {asset.superOpsLastCommunicatedTime && (
          <span className="text-[10px] text-gray-400 mt-0.5 block">
            {new Date(asset.superOpsLastCommunicatedTime).toLocaleDateString()}
          </span>
        )}
      </div>
      <ChevronRightIcon className="w-4 h-4 text-gray-400 shrink-0" />
    </div>
  );
}

// ─── Paginator ────────────────────────────────────────────────────────────────
function Paginator({ page, totalPages, onPrev, onNext }) {
  if (totalPages <= 1) return null;
  return (
    <div className="flex items-center justify-between px-4 py-3 border-t border-gray-100 dark:border-gray-800">
      <button
        onClick={onPrev}
        disabled={page === 0}
        className="px-3 py-1.5 text-xs font-medium rounded-lg border border-gray-200 dark:border-gray-700 text-gray-600 dark:text-gray-400 hover:bg-gray-50 dark:hover:bg-gray-800 disabled:opacity-40 transition-colors"
      >
        Previous
      </button>
      <span className="text-xs text-gray-500">
        Page {page + 1} of {totalPages}
      </span>
      <button
        onClick={onNext}
        disabled={page + 1 >= totalPages}
        className="px-3 py-1.5 text-xs font-medium rounded-lg border border-gray-200 dark:border-gray-700 text-gray-600 dark:text-gray-400 hover:bg-gray-50 dark:hover:bg-gray-800 disabled:opacity-40 transition-colors"
      >
        Next
      </button>
    </div>
  );
}

// ─── Tickets Tab ──────────────────────────────────────────────────────────────
function TicketsTab({ company }) {
  const navigate = useNavigate();
  const [data, setData]       = useState({ content: [], totalPages: 0 });
  const [page, setPage]       = useState(0);
  const [loading, setLoading] = useState(false);

  const load = useCallback(async (p) => {
    if (!company?.superOpsClientId) return;
    setLoading(true);
    try {
      const res = await ticketService.getTicketsByClient(company.superOpsClientId, p, 20);
      setData(res || { content: [], totalPages: 0 });
    } catch {
      toast.error('Failed to load tickets');
    } finally {
      setLoading(false);
    }
  }, [company?.superOpsClientId]);

  useEffect(() => { load(page); }, [load, page]);

  if (!company?.superOpsClientId) {
    return (
      <div className="flex flex-col items-center justify-center py-16 text-center px-6">
        <ExclamationTriangleIcon className="w-10 h-10 text-gray-300 dark:text-gray-600 mb-3" />
        <p className="text-sm font-medium text-gray-500 dark:text-gray-400">No SuperOps Client Linked</p>
        <p className="text-xs text-gray-400 dark:text-gray-500 mt-1">
          Tickets synced from SuperOps will appear here once linked.
        </p>
      </div>
    );
  }

  if (loading) return (
    <div className="flex justify-center py-16">
      <Spinner className="w-6 h-6 text-cyan-500" />
    </div>
  );

  if (!data.content?.length) return (
    <div className="flex flex-col items-center justify-center py-16 text-center px-6">
      <TicketIcon className="w-10 h-10 text-gray-300 dark:text-gray-600 mb-3" />
      <p className="text-sm text-gray-500 dark:text-gray-400">No tickets found for this company.</p>
    </div>
  );

  return (
    <>
      {data.content.map((t) => (
        <TicketRow
          key={t.id}
          ticket={t}
          onClick={() => navigate(`/dashboard/tickets/${t.id}`)}
        />
      ))}
      <Paginator
        page={page}
        totalPages={data.totalPages}
        onPrev={() => setPage((p) => p - 1)}
        onNext={() => setPage((p) => p + 1)}
      />
    </>
  );
}

// ─── Users Tab ────────────────────────────────────────────────────────────────
function UsersTab({ company }) {
  const navigate = useNavigate();
  const [users, setUsers]     = useState([]);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (!company?.id) return;
    setLoading(true);
    companyService.getCompanyUsers(company.id)
      .then((res) => setUsers(Array.isArray(res?.data) ? res.data : []))
      .catch(() => toast.error('Failed to load users'))
      .finally(() => setLoading(false));
  }, [company?.id]);

  if (loading) return (
    <div className="flex justify-center py-16">
      <Spinner className="w-6 h-6 text-cyan-500" />
    </div>
  );

  if (!users.length) return (
    <div className="flex flex-col items-center justify-center py-16 text-center px-6">
      <UsersIcon className="w-10 h-10 text-gray-300 dark:text-gray-600 mb-3" />
      <p className="text-sm text-gray-500 dark:text-gray-400">No users found for this company.</p>
    </div>
  );

  return users.map((u) => (
    <UserRow
      key={u.id}
      user={u}
      onClick={() => navigate(`/dashboard/user/${u.id}`)}
    />
  ));
}

// ─── Audits Tab ───────────────────────────────────────────────────────────────
function AuditsTab({ company }) {
  const [data, setData]       = useState({ content: [], totalPages: 0 });
  const [page, setPage]       = useState(0);
  const [loading, setLoading] = useState(false);

  const load = useCallback(async (p) => {
    if (!company?.id) return;
    setLoading(true);
    try {
      const res = await getAuditsByEntity('COMPANY', company.id, p, 20);
      setData(res || { content: [], totalPages: 0 });
    } catch {
      setData({ content: [], totalPages: 0 });
    } finally {
      setLoading(false);
    }
  }, [company?.id]);

  useEffect(() => { load(page); }, [load, page]);

  if (loading) return (
    <div className="flex justify-center py-16">
      <Spinner className="w-6 h-6 text-cyan-500" />
    </div>
  );

  if (!data.content?.length) return (
    <div className="flex flex-col items-center justify-center py-16 text-center px-6">
      <ClipboardDocumentCheckIcon className="w-10 h-10 text-gray-300 dark:text-gray-600 mb-3" />
      <p className="text-sm text-gray-500 dark:text-gray-400">No audit records for this company yet.</p>
    </div>
  );

  return (
    <>
      {data.content.map((a) => <AuditRow key={a.id} audit={a} />)}
      <Paginator
        page={page}
        totalPages={data.totalPages}
        onPrev={() => setPage((p) => p - 1)}
        onNext={() => setPage((p) => p + 1)}
      />
    </>
  );
}

// ─── Assets Tab ───────────────────────────────────────────────────────────────
function AssetsTab({ company }) {
  const navigate = useNavigate();
  const [allAssets, setAllAssets] = useState([]);
  const [loading, setLoading]     = useState(false);
  const [page, setPage]           = useState(0);

  useEffect(() => {
    setLoading(true);
    assetService.fetchAllAssets()
      .then((data) => setAllAssets(Array.isArray(data) ? data : []))
      .catch(() => toast.error('Failed to load assets'))
      .finally(() => setLoading(false));
  }, []);

  const filtered = useMemo(() => allAssets.filter((a) => {
    if (company.superOpsClientId && a.superOpsClientId === company.superOpsClientId) return true;
    if (company.displayName && a.superOpsClientName?.toLowerCase() === company.displayName.toLowerCase()) return true;
    return false;
  }), [allAssets, company]);

  const totalPages = Math.ceil(filtered.length / ASSETS_PAGE_SIZE);
  const pageItems  = filtered.slice(page * ASSETS_PAGE_SIZE, (page + 1) * ASSETS_PAGE_SIZE);

  if (loading) return (
    <div className="flex justify-center py-16">
      <Spinner className="w-6 h-6 text-cyan-500" />
    </div>
  );

  if (!company.superOpsClientId) return (
    <div className="flex flex-col items-center justify-center py-16 text-center px-6">
      <ExclamationTriangleIcon className="w-10 h-10 text-gray-300 dark:text-gray-600 mb-3" />
      <p className="text-sm font-medium text-gray-500 dark:text-gray-400">No SuperOps Client Linked</p>
      <p className="text-xs text-gray-400 dark:text-gray-500 mt-1 max-w-xs">
        Link this company to a SuperOps client to see its managed devices here.
      </p>
    </div>
  );

  if (!filtered.length) return (
    <div className="flex flex-col items-center justify-center py-16 text-center px-6">
      <ComputerDesktopIcon className="w-10 h-10 text-gray-300 dark:text-gray-600 mb-3" />
      <p className="text-sm text-gray-500 dark:text-gray-400">No assets found for this company.</p>
    </div>
  );

  return (
    <>
      <div className="px-4 py-2 bg-gray-50 dark:bg-gray-800/40 border-b border-gray-100 dark:border-gray-800">
        <span className="text-xs text-gray-500 dark:text-gray-400">
          {filtered.length} device{filtered.length !== 1 ? 's' : ''} managed for {company.displayName}
        </span>
      </div>
      {pageItems.map((a) => (
        <AssetRow
          key={a.id}
          asset={a}
          onClick={() => navigate(`/dashboard/assets/${a.id}`)}
        />
      ))}
      <Paginator
        page={page}
        totalPages={totalPages}
        onPrev={() => setPage((p) => p - 1)}
        onNext={() => setPage((p) => p + 1)}
      />
    </>
  );
}

// ─── Main Page ────────────────────────────────────────────────────────────────
export function CompanyDetail() {
  const { id }           = useParams();
  const navigate         = useNavigate();
  const [searchParams]   = useSearchParams();

  const [company, setCompany]     = useState(null);
  const [loading, setLoading]     = useState(true);
  const [activeTab, setActiveTab] = useState(searchParams.get('tab') || 'tickets');

  useEffect(() => {
    setLoading(true);
    companyService.getCompany(id)
      .then((res) => setCompany(res?.data || null))
      .catch(() => toast.error('Failed to load company'))
      .finally(() => setLoading(false));
  }, [id]);

  const { ticketStatusData, refresh } = useBannerChart(company);

  const tabs = useMemo(() => [
    { id: 'tickets', label: 'Tickets',  Icon: TicketIcon },
    { id: 'users',   label: 'Users',    Icon: UsersIcon },
    { id: 'audits',  label: 'Audits',   Icon: ClipboardDocumentCheckIcon },
    { id: 'assets',  label: 'Assets',   Icon: ComputerDesktopIcon },
  ], []);

  if (loading) return (
    <div className="flex justify-center items-center min-h-[60vh]">
      <Spinner className="w-8 h-8 text-cyan-500" />
    </div>
  );

  if (!company) return (
    <div className="flex flex-col items-center justify-center min-h-[60vh] gap-4">
      <ExclamationTriangleIcon className="w-12 h-12 text-gray-300" />
      <p className="text-gray-500 font-medium">Company not found</p>
      <button
        onClick={() => navigate('/dashboard/companies')}
        className="text-sm text-cyan-600 hover:underline"
      >
        Back to Companies
      </button>
    </div>
  );

  return (
    <div className="space-y-5 max-w-5xl mx-auto">
      {/* Back button */}
      <button
        onClick={() => navigate('/dashboard/companies')}
        className="flex items-center gap-1.5 text-sm text-gray-500 hover:text-gray-800 dark:hover:text-gray-200 transition-colors"
      >
        <ArrowLeftIcon className="w-4 h-4" />
        Back to Companies
      </button>

      {/* Modern gradient banner */}
      <CompanyBanner
        company={company}
        ticketStatusData={ticketStatusData}
        onRefresh={refresh}
      />

      {/* Enhanced Tabs card */}
      <div className="bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-800 rounded-2xl overflow-hidden shadow-sm">
        <div className="flex border-b border-gray-200 dark:border-gray-800 overflow-x-auto scrollbar-none">
          {tabs.map(({ id: tabId, label, Icon }) => {
            const isActive = activeTab === tabId;
            return (
              <button
                key={tabId}
                onClick={() => setActiveTab(tabId)}
                className={`relative flex items-center gap-2 px-5 py-3.5 text-sm font-medium shrink-0 border-b-2 transition-all duration-150 ${
                  isActive
                    ? 'border-cyan-500 text-cyan-600 dark:text-cyan-400 bg-gradient-to-b from-cyan-50/60 to-transparent dark:from-cyan-900/10'
                    : 'border-transparent text-gray-500 dark:text-gray-400 hover:text-gray-700 dark:hover:text-gray-200 hover:bg-gray-50 dark:hover:bg-gray-800/40'
                }`}
              >
                <Icon className="w-4 h-4" />
                <span>{label}</span>
              </button>
            );
          })}
        </div>

        <div>
          {activeTab === 'tickets' && <TicketsTab company={company} />}
          {activeTab === 'users'   && <UsersTab   company={company} />}
          {activeTab === 'audits'  && <AuditsTab  company={company} />}
          {activeTab === 'assets'  && <AssetsTab  company={company} />}
        </div>
      </div>
    </div>
  );
}

export default CompanyDetail;
