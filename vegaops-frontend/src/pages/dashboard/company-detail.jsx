import React, { useState, useEffect, useCallback, useMemo } from 'react';
import { useParams, useNavigate, useSearchParams } from 'react-router-dom';
import { Typography, Spinner } from '@material-tailwind/react';
import {
  BuildingOfficeIcon,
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
} from '@heroicons/react/24/solid';
import { companyService } from '@/services/companyService';
import { ticketService } from '@/services/ticketService';
import { getAuditsByEntity } from '@/services/auditService';
import { assetService } from '@/services/assetService';
import { useAuth } from '@/contexts/AuthContext';
import { toast } from 'react-hot-toast';

// ─── Tab IDs ──────────────────────────────────────────────────────────────────
const TABS = [
  { id: 'tickets',  label: 'Tickets',  Icon: TicketIcon },
  { id: 'users',    label: 'Users',    Icon: UsersIcon },
  { id: 'audits',   label: 'Audits',   Icon: ClipboardDocumentCheckIcon },
  { id: 'assets',   label: 'Assets',   Icon: ComputerDesktopIcon },
];

// ─── Status badge ─────────────────────────────────────────────────────────────
function StatusBadge({ status }) {
  const active = status === 'ACTIVE';
  return (
    <span className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs font-medium ${
      active
        ? 'bg-emerald-100 text-emerald-700 dark:bg-emerald-900/30 dark:text-emerald-400'
        : 'bg-gray-100 text-gray-500 dark:bg-gray-800 dark:text-gray-400'
    }`}>
      {active
        ? <CheckCircleIcon className="w-3 h-3" />
        : <XCircleIcon className="w-3 h-3" />}
      {status || 'UNKNOWN'}
    </span>
  );
}

// ─── Ticket row ───────────────────────────────────────────────────────────────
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
          <Typography variant="small" className="font-semibold text-gray-900 dark:text-white text-xs">
            {ticket.ticketNumber}
          </Typography>
          <span className={`px-2 py-0.5 rounded-full text-[10px] font-semibold ${priorityClass}`}>
            {ticket.priority}
          </span>
          <span className={`px-2 py-0.5 rounded-full text-[10px] font-semibold ${statusClass}`}>
            {ticket.status?.replace(/_/g, ' ')}
          </span>
        </div>
        <Typography variant="small" className="text-gray-700 dark:text-gray-300 text-xs mt-0.5 truncate">
          {ticket.subject}
        </Typography>
      </div>
      <Typography variant="small" className="text-gray-400 text-xs shrink-0 hidden sm:block">
        {ticket.createdAt ? new Date(ticket.createdAt).toLocaleDateString() : '—'}
      </Typography>
      <ChevronRightIcon className="w-4 h-4 text-gray-400 shrink-0" />
    </div>
  );
}

// ─── User row ─────────────────────────────────────────────────────────────────
function UserRow({ user, onClick }) {
  const initials = ((user.firstName?.[0] || '') + (user.lastName?.[0] || '') || user.username?.[0] || '?').toUpperCase();
  return (
    <div
      className="flex items-center gap-3 px-4 py-3 border-b border-gray-100 dark:border-gray-800 hover:bg-gray-50 dark:hover:bg-gray-800/40 cursor-pointer transition-colors last:border-0"
      onClick={onClick}
    >
      <div className="w-8 h-8 rounded-full bg-gradient-to-br from-cyan-500 to-blue-600 flex items-center justify-center text-white text-xs font-bold shrink-0">
        {initials}
      </div>
      <div className="flex-1 min-w-0">
        <Typography variant="small" className="font-semibold text-gray-900 dark:text-white text-xs">
          {user.firstName} {user.lastName}
          {user.source === 'SUPEROPS' && (
            <span className="ml-1.5 inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded-full text-[10px] font-medium bg-indigo-100 text-indigo-700 dark:bg-indigo-900/30 dark:text-indigo-400">
              <LinkIcon className="w-2.5 h-2.5" />
              SuperOps
            </span>
          )}
        </Typography>
        <Typography variant="small" className="text-gray-500 text-xs truncate">
          {user.email}
        </Typography>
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
        <Typography variant="small" className="font-semibold text-gray-900 dark:text-white text-xs">
          {audit.actionType?.replace(/_/g, ' ')}
        </Typography>
        <Typography variant="small" className="text-gray-500 text-xs truncate">
          {audit.details || audit.description || '—'}
        </Typography>
        <Typography variant="small" className="text-gray-400 text-xs mt-0.5">
          {audit.performedBy || audit.userId || '—'} · {audit.timestamp ? new Date(audit.timestamp).toLocaleString() : '—'}
        </Typography>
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
          <Typography variant="small" className="font-semibold text-gray-900 dark:text-white text-xs">
            {asset.hostname || asset.name || 'Unknown'}
          </Typography>
          {asset.serialNumber && (
            <span className="text-gray-400 dark:text-gray-500 text-[10px] font-mono hidden sm:inline">
              {asset.serialNumber}
            </span>
          )}
        </div>
        <Typography variant="small" className="text-gray-500 dark:text-gray-400 text-xs truncate">
          {[asset.model, asset.superOpsLoggedInUser].filter(Boolean).join(' · ') || (asset.assetType || '—')}
        </Typography>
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
          <span className="text-gray-400 dark:text-gray-500 text-[10px] mt-0.5 block">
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
      <Typography variant="small" className="text-gray-500 text-xs">
        Page {page + 1} of {totalPages}
      </Typography>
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
        <Typography variant="h6" className="text-gray-500 dark:text-gray-400 font-medium">
          No SuperOps Client Linked
        </Typography>
        <Typography variant="small" className="text-gray-400 dark:text-gray-500 mt-1">
          This company has no SuperOps client ID. Tickets synced from SuperOps will appear here once linked.
        </Typography>
      </div>
    );
  }

  if (loading) return (
    <div className="flex justify-center py-16"><Spinner className="w-6 h-6 text-cyan-500" /></div>
  );

  if (!data.content?.length) return (
    <div className="flex flex-col items-center justify-center py-16 text-center px-6">
      <TicketIcon className="w-10 h-10 text-gray-300 dark:text-gray-600 mb-3" />
      <Typography variant="small" className="text-gray-500 dark:text-gray-400">No tickets found for this company.</Typography>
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
    <div className="flex justify-center py-16"><Spinner className="w-6 h-6 text-cyan-500" /></div>
  );

  if (!users.length) return (
    <div className="flex flex-col items-center justify-center py-16 text-center px-6">
      <UsersIcon className="w-10 h-10 text-gray-300 dark:text-gray-600 mb-3" />
      <Typography variant="small" className="text-gray-500 dark:text-gray-400">No users found for this company.</Typography>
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
      // Silently show empty — audits may not be tagged by company
      setData({ content: [], totalPages: 0 });
    } finally {
      setLoading(false);
    }
  }, [company?.id]);

  useEffect(() => { load(page); }, [load, page]);

  if (loading) return (
    <div className="flex justify-center py-16"><Spinner className="w-6 h-6 text-cyan-500" /></div>
  );

  if (!data.content?.length) return (
    <div className="flex flex-col items-center justify-center py-16 text-center px-6">
      <ClipboardDocumentCheckIcon className="w-10 h-10 text-gray-300 dark:text-gray-600 mb-3" />
      <Typography variant="small" className="text-gray-500 dark:text-gray-400">No audit records for this company yet.</Typography>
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
const ASSETS_PAGE_SIZE = 20;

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

  const filtered = useMemo(() => {
    return allAssets.filter((a) => {
      if (company.superOpsClientId && a.superOpsClientId === company.superOpsClientId) return true;
      if (company.displayName && a.superOpsClientName?.toLowerCase() === company.displayName.toLowerCase()) return true;
      return false;
    });
  }, [allAssets, company]);

  const totalPages = Math.ceil(filtered.length / ASSETS_PAGE_SIZE);
  const pageItems  = filtered.slice(page * ASSETS_PAGE_SIZE, (page + 1) * ASSETS_PAGE_SIZE);

  if (loading) return (
    <div className="flex justify-center py-16"><Spinner className="w-6 h-6 text-cyan-500" /></div>
  );

  if (!company.superOpsClientId) return (
    <div className="flex flex-col items-center justify-center py-16 text-center px-6">
      <ExclamationTriangleIcon className="w-10 h-10 text-gray-300 dark:text-gray-600 mb-3" />
      <Typography variant="h6" className="text-gray-500 dark:text-gray-400 font-medium">
        No SuperOps Client Linked
      </Typography>
      <Typography variant="small" className="text-gray-400 dark:text-gray-500 mt-1 max-w-xs">
        Link this company to a SuperOps client to see its managed devices here.
      </Typography>
    </div>
  );

  if (!filtered.length) return (
    <div className="flex flex-col items-center justify-center py-16 text-center px-6">
      <ComputerDesktopIcon className="w-10 h-10 text-gray-300 dark:text-gray-600 mb-3" />
      <Typography variant="small" className="text-gray-500 dark:text-gray-400">No assets found for this company.</Typography>
    </div>
  );

  return (
    <>
      <div className="px-4 py-2 bg-gray-50 dark:bg-gray-800/40 border-b border-gray-100 dark:border-gray-800">
        <Typography variant="small" className="text-gray-500 dark:text-gray-400 text-xs">
          {filtered.length} device{filtered.length !== 1 ? 's' : ''} managed for {company.displayName}
        </Typography>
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
  const { user }         = useAuth();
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

  if (loading) return (
    <div className="flex justify-center items-center min-h-[60vh]">
      <Spinner className="w-8 h-8 text-cyan-500" />
    </div>
  );

  if (!company) return (
    <div className="flex flex-col items-center justify-center min-h-[60vh] gap-4">
      <ExclamationTriangleIcon className="w-12 h-12 text-gray-300" />
      <Typography variant="h6" className="text-gray-500">Company not found</Typography>
      <button
        onClick={() => navigate('/dashboard/companies')}
        className="text-sm text-cyan-600 hover:underline"
      >
        Back to Companies
      </button>
    </div>
  );

  const initials = company.displayName
    ?.split(' ').map((w) => w[0]).join('').slice(0, 2).toUpperCase() || '??';

  return (
    <div className="space-y-6 max-w-5xl mx-auto">
      {/* Back button */}
      <button
        onClick={() => navigate('/dashboard/companies')}
        className="flex items-center gap-1.5 text-sm text-gray-500 hover:text-gray-800 dark:hover:text-gray-200 transition-colors"
      >
        <ArrowLeftIcon className="w-4 h-4" />
        Back to Companies
      </button>

      {/* Company header */}
      <div className="bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-800 rounded-2xl p-6 flex items-start gap-5 shadow-sm">
        <div className="w-16 h-16 rounded-2xl bg-gradient-to-br from-cyan-500 to-blue-600 flex items-center justify-center text-white font-bold text-lg shrink-0">
          {initials}
        </div>
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-3 flex-wrap">
            <Typography variant="h5" className="font-bold text-gray-900 dark:text-white">
              {company.displayName}
            </Typography>
            <StatusBadge status={company.status} />
            {company.source === 'SUPEROPS' && (
              <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs font-semibold bg-indigo-100 text-indigo-700 dark:bg-indigo-900/30 dark:text-indigo-400 border border-indigo-200 dark:border-indigo-800">
                <LinkIcon className="w-3 h-3" />
                SuperOps
              </span>
            )}
          </div>
          <div className="mt-1 flex items-center gap-4 flex-wrap text-sm text-gray-500 dark:text-gray-400">
            {company.domain && <span>{company.domain}</span>}
            {company.description && <span className="truncate max-w-sm">{company.description}</span>}
          </div>
          <div className="mt-2 flex items-center gap-4 flex-wrap text-xs text-gray-400">
            <span>{company.userCount ?? 0} users</span>
            {company.superOpsClientId && (
              <span className="text-indigo-400">SuperOps ID: {company.superOpsClientId}</span>
            )}
            {company.adGroupId && (
              <span className="text-blue-400">AD Group linked</span>
            )}
          </div>
        </div>
      </div>

      {/* Tabs */}
      <div className="bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-800 rounded-2xl overflow-hidden shadow-sm">
        {/* Tab header */}
        <div className="flex border-b border-gray-200 dark:border-gray-800 overflow-x-auto">
          {TABS.map(({ id: tabId, label, Icon }) => (
            <button
              key={tabId}
              onClick={() => setActiveTab(tabId)}
              className={`flex items-center gap-2 px-5 py-3.5 text-sm font-medium shrink-0 border-b-2 transition-colors ${
                activeTab === tabId
                  ? 'border-cyan-500 text-cyan-600 dark:text-cyan-400 bg-cyan-50/50 dark:bg-cyan-900/10'
                  : 'border-transparent text-gray-500 dark:text-gray-400 hover:text-gray-700 dark:hover:text-gray-200 hover:bg-gray-50 dark:hover:bg-gray-800/40'
              }`}
            >
              <Icon className="w-4 h-4" />
              {label}
            </button>
          ))}
        </div>

        {/* Tab content */}
        <div className="divide-y-0">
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
