import React, { useState, useEffect, useCallback } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { Typography, Spinner, Button } from '@material-tailwind/react';
import {
  ArrowLeftIcon,
  ShieldCheckIcon,
  LockClosedIcon,
  LockOpenIcon,
  KeyIcon,
  ArrowPathIcon,
  ComputerDesktopIcon,
  TicketIcon,
  IdentificationIcon,
  CheckCircleIcon,
  XCircleIcon,
  ClipboardDocumentIcon,
  ExclamationTriangleIcon,
  LinkIcon,
  MagnifyingGlassIcon,
} from '@heroicons/react/24/solid';
import { companyService } from '@/services/companyService';
import { identityService } from '@/services/identityService';
import { assetService } from '@/services/assetService';
import { getAllTickets } from '@/services/ticketService';
import { AdStatusDialog } from '@/components/admin/IdentityDialogs';
import api from '@/services/api';
import { toast } from 'react-hot-toast';

// ─── Helpers ──────────────────────────────────────────────────────────────────
function StatusBadge({ status }) {
  const map = {
    ACTIVE:           { bg: 'bg-green-100 dark:bg-green-900/30', text: 'text-green-700 dark:text-green-400', dot: 'bg-green-500' },
    LOCKED:           { bg: 'bg-red-100 dark:bg-red-900/30',     text: 'text-red-700 dark:text-red-400',     dot: 'bg-red-500'   },
    DISABLED:         { bg: 'bg-gray-100 dark:bg-gray-800',      text: 'text-gray-600 dark:text-gray-400',   dot: 'bg-gray-400'  },
    PASSWORD_EXPIRED: { bg: 'bg-yellow-100 dark:bg-yellow-900/30', text: 'text-yellow-700 dark:text-yellow-400', dot: 'bg-yellow-500' },
  };
  const style = map[status] || map.DISABLED;
  return (
    <span className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold ${style.bg} ${style.text}`}>
      <span className={`w-1.5 h-1.5 rounded-full ${style.dot}`} />
      {status || 'UNKNOWN'}
    </span>
  );
}

function MfaBadge({ enabled }) {
  return enabled ? (
    <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold bg-blue-100 dark:bg-blue-900/30 text-blue-700 dark:text-blue-400">
      <ShieldCheckIcon className="w-3 h-3" /> MFA On
    </span>
  ) : (
    <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold bg-gray-100 dark:bg-gray-800 text-gray-500 dark:text-gray-400">
      MFA Off
    </span>
  );
}

function AdLinkBadge({ linked }) {
  return linked ? (
    <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold bg-cyan-100 dark:bg-cyan-900/30 text-cyan-700 dark:text-cyan-400">
      <LinkIcon className="w-3 h-3" /> AD Linked
    </span>
  ) : (
    <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold bg-orange-100 dark:bg-orange-900/30 text-orange-700 dark:text-orange-400">
      <ExclamationTriangleIcon className="w-3 h-3" /> Not Linked
    </span>
  );
}

function CopyBox({ label, value }) {
  const [copied, setCopied] = useState(false);
  const copy = () => {
    navigator.clipboard.writeText(value).then(() => {
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    });
  };
  return (
    <div className="flex items-center gap-2 p-3 bg-gray-50 dark:bg-gray-800 rounded-xl border border-gray-200 dark:border-gray-700">
      <div className="flex-1 min-w-0">
        <Typography variant="small" className="text-gray-500 text-xs">{label}</Typography>
        <Typography variant="small" className="font-mono font-semibold text-gray-900 dark:text-white text-sm break-all mt-0.5">
          {value}
        </Typography>
      </div>
      <button
        onClick={copy}
        className="shrink-0 p-2 rounded-lg hover:bg-gray-200 dark:hover:bg-gray-700 transition-colors"
        title="Copy"
      >
        {copied ? (
          <CheckCircleIcon className="w-4 h-4 text-green-500" />
        ) : (
          <ClipboardDocumentIcon className="w-4 h-4 text-gray-400" />
        )}
      </button>
    </div>
  );
}

// ─── Identity Tab ─────────────────────────────────────────────────────────────
function IdentityTab({ user }) {
  const identifier = user.userPrincipalName || user.email || user.username;
  const [result, setResult]           = useState(null);   // { type: 'success'|'error', message, data? }
  const [loading, setLoading]         = useState(null);   // action name currently loading
  const [adDialogOpen, setAdDialogOpen] = useState(false);

  const run = useCallback(async (actionName, fn) => {
    setLoading(actionName);
    setResult(null);
    try {
      const res = await fn();
      const msg = res?.message || `${actionName} completed successfully`;
      setResult({ type: 'success', message: msg, data: res });
    } catch (err) {
      const msg = err?.response?.data?.message || err?.message || `${actionName} failed`;
      setResult({ type: 'error', message: msg });
    } finally {
      setLoading(null);
    }
  }, []);

  // Actions that run inline and show a result banner
  const inlineActions = [
    {
      name: 'Unlock',
      icon: LockOpenIcon,
      color: 'bg-green-50 text-green-700 hover:bg-green-100 dark:bg-green-900/20 dark:text-green-400 dark:hover:bg-green-900/30 border border-green-200 dark:border-green-800',
      fn: () => identityService.unlockAccount({ userIdentifier: identifier, reason: 'Management console unlock', ticketNumber: null }),
    },
    {
      name: 'Lock',
      icon: LockClosedIcon,
      color: 'bg-red-50 text-red-700 hover:bg-red-100 dark:bg-red-900/20 dark:text-red-400 dark:hover:bg-red-900/30 border border-red-200 dark:border-red-800',
      fn: () => identityService.lockAccount(identifier),
    },
    {
      name: 'Reset Password',
      icon: KeyIcon,
      color: 'bg-yellow-50 text-yellow-700 hover:bg-yellow-100 dark:bg-yellow-900/20 dark:text-yellow-400 dark:hover:bg-yellow-900/30 border border-yellow-200 dark:border-yellow-800',
      fn: () => identityService.resetPassword({
        userIdentifier: identifier,
        generateTemporaryPassword: true,
        requireChange: true,
        reason: 'Management console reset',
      }),
    },
    {
      name: 'Reset MFA',
      icon: ShieldCheckIcon,
      color: 'bg-purple-50 text-purple-700 hover:bg-purple-100 dark:bg-purple-900/20 dark:text-purple-400 dark:hover:bg-purple-900/30 border border-purple-200 dark:border-purple-800',
      fn: () => identityService.resetMfa({ userIdentifier: identifier, reason: 'Management console MFA reset', ticketNumber: null }),
    },
    {
      name: 'Terminate Sessions',
      icon: ArrowPathIcon,
      color: 'bg-orange-50 text-orange-700 hover:bg-orange-100 dark:bg-orange-900/20 dark:text-orange-400 dark:hover:bg-orange-900/30 border border-orange-200 dark:border-orange-800',
      fn: () => identityService.terminateAllSessions(identifier),
    },
  ];

  return (
    <div className="space-y-5">
      {/* AD link info */}
      {!user.adLinked && (
        <div className="flex items-start gap-3 p-4 bg-amber-50 dark:bg-amber-900/10 border border-amber-200 dark:border-amber-800 rounded-xl">
          <ExclamationTriangleIcon className="w-5 h-5 text-amber-600 dark:text-amber-400 shrink-0 mt-0.5" />
          <Typography variant="small" className="text-amber-800 dark:text-amber-300 text-xs">
            <strong>No Azure AD account linked.</strong> Actions will use the username/email as the identifier. Link an AD account on the Identity page for full AD operations.
          </Typography>
        </div>
      )}

      {/* ── Get Status — opens full popup dialog ── */}
      <div>
        <Typography variant="small" className="font-semibold text-gray-700 dark:text-gray-300 text-xs uppercase tracking-wider mb-3">
          Azure AD Status
        </Typography>
        <button
          onClick={() => setAdDialogOpen(true)}
          className="flex items-center gap-2 px-5 py-2.5 rounded-xl text-sm font-semibold
            bg-blue-600 text-white hover:bg-blue-700 active:bg-blue-800
            shadow-sm hover:shadow-md transition-all duration-150"
        >
          <MagnifyingGlassIcon className="w-4 h-4" />
          Get User Status
        </button>
      </div>

      <div className="border-t border-gray-100 dark:border-gray-800" />

      {/* ── Quick Actions (inline result) ── */}
      <div>
        <Typography variant="small" className="font-semibold text-gray-700 dark:text-gray-300 text-xs uppercase tracking-wider mb-3">
          Quick Actions
        </Typography>
        <div className="flex flex-wrap gap-2">
          {inlineActions.map(({ name, icon: Icon, color, fn }) => {
            const disabled = loading === name;
            return (
              <button
                key={name}
                disabled={disabled}
                onClick={() => run(name, fn)}
                className={`flex items-center gap-2 px-4 py-2 rounded-xl text-sm font-medium transition-all duration-150 ${color}
                  ${disabled ? 'opacity-40 cursor-not-allowed' : 'cursor-pointer shadow-sm hover:shadow'}`}
              >
                {loading === name ? <Spinner className="h-3.5 w-3.5" /> : <Icon className="w-3.5 h-3.5" />}
                {name}
              </button>
            );
          })}
        </div>
      </div>

      {/* Inline Result Banner */}
      {result && (
        <div className={`p-4 rounded-xl border ${
          result.type === 'success'
            ? 'bg-green-50 dark:bg-green-900/10 border-green-200 dark:border-green-800'
            : 'bg-red-50 dark:bg-red-900/10 border-red-200 dark:border-red-800'
        }`}>
          <div className="flex items-start gap-2">
            {result.type === 'success'
              ? <CheckCircleIcon className="w-4 h-4 text-green-600 dark:text-green-400 shrink-0 mt-0.5" />
              : <XCircleIcon className="w-4 h-4 text-red-600 dark:text-red-400 shrink-0 mt-0.5" />
            }
            <Typography variant="small" className={`text-sm ${
              result.type === 'success' ? 'text-green-800 dark:text-green-300' : 'text-red-800 dark:text-red-300'
            }`}>
              {result.message}
            </Typography>
          </div>

          {result.data?.temporaryPassword && (
            <div className="mt-3">
              <CopyBox label="Temporary Password (share securely)" value={result.data.temporaryPassword} />
              <Typography variant="small" className="text-orange-700 dark:text-orange-400 text-xs mt-2">
                User must change this password on next login.
              </Typography>
            </div>
          )}
        </div>
      )}

      {/* User Info IDs */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        {user.userPrincipalName && <CopyBox label="User Principal Name (UPN)" value={user.userPrincipalName} />}
        {user.adObjectId && <CopyBox label="Azure AD Object ID" value={user.adObjectId} />}
        {user.email && <CopyBox label="Email" value={user.email} />}
        {user.username && <CopyBox label="Username" value={user.username} />}
      </div>

      {/* AD Status Full Detail Dialog */}
      <AdStatusDialog
        open={adDialogOpen}
        onClose={() => setAdDialogOpen(false)}
        userIdentifier={identifier}
        username={user.displayName || user.username}
      />
    </div>
  );
}

// ─── Assets Tab ───────────────────────────────────────────────────────────────
function AssetsTab({ user }) {
  const [assets, setAssets] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    assetService.getAllAssets(0, 200)
      .then((res) => {
        if (!active) return;
        const all = res?.content || res?.data?.content || res?.data || [];
        // Filter by assignedTo matching username or email
        const userAssets = all.filter((a) =>
          a.assignedTo === user.username ||
          a.assignedTo === user.email ||
          a.assignedUserEmail === user.email
        );
        setAssets(userAssets);
      })
      .catch(() => { if (active) setAssets([]); })
      .finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, [user.username, user.email]);

  if (loading) return (
    <div className="flex items-center justify-center py-16 gap-2">
      <Spinner className="h-5 w-5" color="cyan" />
      <Typography variant="small" className="text-gray-500">Loading assets...</Typography>
    </div>
  );

  if (assets.length === 0) return (
    <div className="flex flex-col items-center justify-center py-16">
      <ComputerDesktopIcon className="w-12 h-12 text-gray-300 dark:text-gray-600 mb-3" />
      <Typography variant="h6" className="text-gray-500 dark:text-gray-400 text-sm">No assets registered</Typography>
      <Typography variant="small" className="text-gray-400 text-xs text-center mt-1 max-w-xs">
        No devices are currently assigned to {user.displayName || user.username}.
      </Typography>
    </div>
  );

  return (
    <div className="overflow-x-auto rounded-xl border border-gray-200 dark:border-gray-800">
      <table className="w-full text-sm text-left">
        <thead className="bg-gray-50 dark:bg-gray-800/50">
          <tr>
            {['Hostname', 'OS', 'Status', 'Health', 'Last Sync'].map((h) => (
              <th key={h} className="px-4 py-3 text-xs font-semibold text-gray-500 uppercase tracking-wider">{h}</th>
            ))}
          </tr>
        </thead>
        <tbody className="divide-y divide-gray-100 dark:divide-gray-800">
          {assets.map((asset) => (
            <tr key={asset.id} className="hover:bg-gray-50 dark:hover:bg-gray-800/30 transition-colors">
              <td className="px-4 py-3 font-medium text-gray-900 dark:text-white text-xs">{asset.hostname || asset.name || '—'}</td>
              <td className="px-4 py-3 text-gray-600 dark:text-gray-300 text-xs">{asset.osName || asset.operatingSystem || '—'}</td>
              <td className="px-4 py-3">
                <span className={`px-2 py-0.5 rounded-full text-xs font-medium ${
                  asset.status === 'DEPLOYED' ? 'bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-400' : 'bg-gray-100 text-gray-600'
                }`}>
                  {asset.status || '—'}
                </span>
              </td>
              <td className="px-4 py-3 text-xs text-gray-600 dark:text-gray-300">
                {asset.batteryHealth != null ? `${asset.batteryHealth}%` : '—'}
              </td>
              <td className="px-4 py-3 text-xs text-gray-500">
                {asset.lastSyncDate ? new Date(asset.lastSyncDate).toLocaleDateString() : '—'}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

// ─── Tickets Tab ──────────────────────────────────────────────────────────────
function TicketsTab({ user }) {
  const [tickets, setTickets] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    getAllTickets(0, 200)
      .then((res) => {
        if (!active) return;
        const all = res?.content || res?.data?.content || res?.data || [];
        const userTickets = all.filter((t) =>
          t.reporterEmail === user.email ||
          t.assigneeEmail === user.email ||
          t.createdBy === user.username
        );
        setTickets(userTickets);
      })
      .catch(() => { if (active) setTickets([]); })
      .finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, [user.email, user.username]);

  if (loading) return (
    <div className="flex items-center justify-center py-16 gap-2">
      <Spinner className="h-5 w-5" color="cyan" />
      <Typography variant="small" className="text-gray-500">Loading tickets...</Typography>
    </div>
  );

  if (tickets.length === 0) return (
    <div className="flex flex-col items-center justify-center py-16">
      <TicketIcon className="w-12 h-12 text-gray-300 dark:text-gray-600 mb-3" />
      <Typography variant="h6" className="text-gray-500 dark:text-gray-400 text-sm">No tickets found</Typography>
      <Typography variant="small" className="text-gray-400 text-xs text-center mt-1 max-w-xs">
        No tickets are associated with {user.displayName || user.username}.
      </Typography>
    </div>
  );

  const priorityColors = {
    HIGH:     'bg-red-100 text-red-700 dark:bg-red-900/30 dark:text-red-400',
    MEDIUM:   'bg-yellow-100 text-yellow-700 dark:bg-yellow-900/30 dark:text-yellow-400',
    LOW:      'bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-400',
    CRITICAL: 'bg-red-200 text-red-800 dark:bg-red-900/50 dark:text-red-300',
  };

  const statusColors = {
    OPEN:        'bg-blue-100 text-blue-700 dark:bg-blue-900/30 dark:text-blue-400',
    IN_PROGRESS: 'bg-yellow-100 text-yellow-700 dark:bg-yellow-900/30 dark:text-yellow-400',
    RESOLVED:    'bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-400',
    CLOSED:      'bg-gray-100 text-gray-600 dark:bg-gray-800 dark:text-gray-400',
  };

  return (
    <div className="overflow-x-auto rounded-xl border border-gray-200 dark:border-gray-800">
      <table className="w-full text-sm text-left">
        <thead className="bg-gray-50 dark:bg-gray-800/50">
          <tr>
            {['ID', 'Title', 'Priority', 'Status', 'Created'].map((h) => (
              <th key={h} className="px-4 py-3 text-xs font-semibold text-gray-500 uppercase tracking-wider">{h}</th>
            ))}
          </tr>
        </thead>
        <tbody className="divide-y divide-gray-100 dark:divide-gray-800">
          {tickets.map((ticket) => (
            <tr key={ticket.id} className="hover:bg-gray-50 dark:hover:bg-gray-800/30 transition-colors">
              <td className="px-4 py-3 text-xs text-gray-500 font-mono">#{ticket.id?.toString().slice(0, 8)}</td>
              <td className="px-4 py-3 text-xs font-medium text-gray-900 dark:text-white max-w-[200px] truncate">{ticket.title || ticket.subject || '—'}</td>
              <td className="px-4 py-3">
                <span className={`px-2 py-0.5 rounded-full text-xs font-medium ${priorityColors[ticket.priority] || 'bg-gray-100 text-gray-600'}`}>
                  {ticket.priority || '—'}
                </span>
              </td>
              <td className="px-4 py-3">
                <span className={`px-2 py-0.5 rounded-full text-xs font-medium ${statusColors[ticket.status] || 'bg-gray-100 text-gray-600'}`}>
                  {ticket.status || '—'}
                </span>
              </td>
              <td className="px-4 py-3 text-xs text-gray-500">
                {ticket.createdAt ? new Date(ticket.createdAt).toLocaleDateString() : '—'}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

// ─── BitLocker Tab ────────────────────────────────────────────────────────────
function BitLockerTab({ user }) {
  const [machines, setMachines] = useState([]);
  const [loading, setLoading] = useState(true);
  const [keyResult, setKeyResult] = useState({});   // { [machineId]: { loading, key, error } }

  useEffect(() => {
    let active = true;
    api.get('/bitlocker/machines')
      .then((res) => {
        if (!active) return;
        const all = res?.data?.content || res?.data || [];
        const userMachines = all.filter((m) =>
          m.assignedUser === user.username ||
          m.assignedUserEmail === user.email ||
          m.hostname?.toLowerCase().includes((user.username || '').toLowerCase())
        );
        setMachines(userMachines);
      })
      .catch(() => { if (active) setMachines([]); })
      .finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, [user.username, user.email]);

  const retrieveKey = async (machine) => {
    const id = machine.id;
    setKeyResult((prev) => ({ ...prev, [id]: { loading: true, key: null, error: null } }));
    try {
      const res = await api.get(`/bitlocker/key/${machine.hostname || machine.computerName}`);
      const key = res?.data?.recoveryKey || res?.data?.key || res?.data;
      setKeyResult((prev) => ({ ...prev, [id]: { loading: false, key: String(key), error: null } }));
    } catch (err) {
      const msg = err?.response?.data?.message || 'Failed to retrieve key';
      setKeyResult((prev) => ({ ...prev, [id]: { loading: false, key: null, error: msg } }));
    }
  };

  if (loading) return (
    <div className="flex items-center justify-center py-16 gap-2">
      <Spinner className="h-5 w-5" color="cyan" />
      <Typography variant="small" className="text-gray-500">Loading BitLocker data...</Typography>
    </div>
  );

  if (machines.length === 0) return (
    <div className="flex flex-col items-center justify-center py-16">
      <KeyIcon className="w-12 h-12 text-gray-300 dark:text-gray-600 mb-3" />
      <Typography variant="h6" className="text-gray-500 dark:text-gray-400 text-sm">No managed devices</Typography>
      <Typography variant="small" className="text-gray-400 text-xs text-center mt-1 max-w-xs">
        No BitLocker-managed devices are associated with {user.displayName || user.username}.
      </Typography>
    </div>
  );

  return (
    <div className="space-y-3">
      {machines.map((machine) => {
        const kr = keyResult[machine.id] || {};
        const isEncrypted = machine.encryptionStatus === 'ENCRYPTED' || machine.bitlockerEnabled;
        return (
          <div
            key={machine.id}
            className="bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-800 rounded-xl p-4"
          >
            <div className="flex items-start justify-between gap-4 flex-wrap">
              <div className="flex items-center gap-3">
                <ComputerDesktopIcon className="w-8 h-8 text-gray-400 shrink-0" />
                <div>
                  <Typography variant="small" className="font-semibold text-gray-900 dark:text-white text-sm">
                    {machine.hostname || machine.computerName || machine.machineName || 'Unknown Device'}
                  </Typography>
                  <span className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs font-medium mt-1 ${
                    isEncrypted
                      ? 'bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-400'
                      : 'bg-red-100 text-red-700 dark:bg-red-900/30 dark:text-red-400'
                  }`}>
                    <KeyIcon className="w-3 h-3" />
                    {isEncrypted ? 'Encrypted' : 'Not Encrypted'}
                  </span>
                </div>
              </div>
              <div className="flex items-center gap-2 flex-wrap">
                <button
                  disabled={kr.loading}
                  onClick={() => retrieveKey(machine)}
                  className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium bg-cyan-50 text-cyan-700 hover:bg-cyan-100 dark:bg-cyan-900/20 dark:text-cyan-400 dark:hover:bg-cyan-900/30 border border-cyan-200 dark:border-cyan-800 transition-colors disabled:opacity-40"
                >
                  {kr.loading ? <Spinner className="h-3 w-3" /> : <KeyIcon className="w-3.5 h-3.5" />}
                  Retrieve Key
                </button>
              </div>
            </div>

            {/* Key Result */}
            {kr.key && (
              <div className="mt-3">
                <div className="p-3 bg-yellow-50 dark:bg-yellow-900/10 border border-yellow-200 dark:border-yellow-800 rounded-lg mb-2">
                  <Typography variant="small" className="text-yellow-800 dark:text-yellow-400 text-xs">
                    Handle recovery keys with care. Do not share over insecure channels.
                  </Typography>
                </div>
                <CopyBox label="BitLocker Recovery Key" value={kr.key} />
              </div>
            )}
            {kr.error && (
              <div className="mt-2 p-3 bg-red-50 dark:bg-red-900/10 border border-red-200 dark:border-red-800 rounded-lg">
                <Typography variant="small" className="text-red-700 dark:text-red-400 text-xs">{kr.error}</Typography>
              </div>
            )}
          </div>
        );
      })}
    </div>
  );
}

// ─── Tab Navigation ───────────────────────────────────────────────────────────
const TABS = [
  { key: 'identity', label: 'Identity', icon: IdentificationIcon },
  { key: 'assets',   label: 'Assets',   icon: ComputerDesktopIcon },
  { key: 'tickets',  label: 'Tickets',  icon: TicketIcon },
  { key: 'bitlocker',label: 'BitLocker',icon: KeyIcon },
];

// ─── Main Page ────────────────────────────────────────────────────────────────
export function UserDetail() {
  const { userId } = useParams();
  const navigate   = useNavigate();
  const [user, setUser]       = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError]     = useState(null);
  const [activeTab, setActiveTab] = useState('identity');

  useEffect(() => {
    let active = true;
    setLoading(true);
    setError(null);
    companyService.getUserSummary(userId)
      .then((res) => {
        if (active) setUser(res?.data || null);
      })
      .catch((err) => {
        if (active) setError(err?.response?.data?.message || 'User not found');
      })
      .finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, [userId]);

  if (loading) return (
    <div className="flex items-center justify-center min-h-[60vh] gap-3">
      <Spinner className="h-7 w-7" color="cyan" />
      <Typography className="text-gray-500">Loading user...</Typography>
    </div>
  );

  if (error || !user) return (
    <div className="flex flex-col items-center justify-center min-h-[60vh] gap-4">
      <XCircleIcon className="w-14 h-14 text-red-400" />
      <Typography variant="h6" className="text-gray-600 dark:text-gray-300">{error || 'User not found'}</Typography>
      <Button size="sm" variant="outlined" onClick={() => navigate(-1)} className="normal-case rounded-xl">
        Go Back
      </Button>
    </div>
  );

  const avatarInitial = (user.displayName || user.username || '?')[0].toUpperCase();

  return (
    <div className="space-y-6">
      {/* Back Button */}
      <button
        onClick={() => navigate(-1)}
        className="flex items-center gap-2 text-sm text-gray-500 hover:text-gray-800 dark:hover:text-gray-200 transition-colors"
      >
        <ArrowLeftIcon className="w-4 h-4" />
        Back
      </button>

      {/* User Header Card */}
      <div className="bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-800 rounded-2xl p-6 shadow-sm">
        <div className="flex items-start gap-5 flex-wrap">
          {/* Avatar */}
          <div className="w-16 h-16 rounded-2xl bg-gradient-to-br from-cyan-500 to-blue-600 flex items-center justify-center text-white text-2xl font-bold shrink-0">
            {avatarInitial}
          </div>

          {/* Info */}
          <div className="flex-1 min-w-0">
            <Typography variant="h5" className="font-bold text-gray-900 dark:text-white leading-tight">
              {user.displayName || user.username}
            </Typography>
            <Typography variant="small" className="text-gray-500 dark:text-gray-400 text-sm mt-0.5">
              {user.email}
            </Typography>

            {/* Meta line */}
            <div className="flex items-center gap-1.5 mt-1 flex-wrap">
              {user.jobTitle && (
                <Typography variant="small" className="text-gray-600 dark:text-gray-300 text-xs">
                  {user.jobTitle}
                </Typography>
              )}
              {user.jobTitle && user.department && (
                <span className="text-gray-300 dark:text-gray-600">·</span>
              )}
              {user.department && (
                <Typography variant="small" className="text-gray-600 dark:text-gray-300 text-xs">
                  {user.department}
                </Typography>
              )}
              {(user.jobTitle || user.department) && user.companyName && (
                <span className="text-gray-300 dark:text-gray-600">·</span>
              )}
              {user.companyName && (
                <Typography variant="small" className="text-gray-500 dark:text-gray-400 text-xs font-medium">
                  {user.companyName}
                </Typography>
              )}
            </div>

            {/* Badges */}
            <div className="flex items-center gap-2 mt-3 flex-wrap">
              <StatusBadge status={user.status} />
              <MfaBadge enabled={user.mfaEnabled} />
              <AdLinkBadge linked={user.adLinked} />
            </div>
          </div>
        </div>
      </div>

      {/* Tab Navigation */}
      <div className="flex items-center gap-1 bg-gray-100 dark:bg-gray-800 rounded-xl p-1 w-fit">
        {TABS.map(({ key, label, icon: Icon }) => (
          <button
            key={key}
            onClick={() => setActiveTab(key)}
            className={`flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-medium transition-all duration-150 ${
              activeTab === key
                ? 'bg-white dark:bg-gray-900 text-gray-900 dark:text-white shadow-sm'
                : 'text-gray-500 dark:text-gray-400 hover:text-gray-700 dark:hover:text-gray-300'
            }`}
          >
            <Icon className="w-4 h-4" />
            {label}
          </button>
        ))}
      </div>

      {/* Tab Content */}
      <div className="bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-800 rounded-2xl p-6 shadow-sm min-h-[300px]">
        {activeTab === 'identity'  && <IdentityTab  user={user} />}
        {activeTab === 'assets'    && <AssetsTab    user={user} />}
        {activeTab === 'tickets'   && <TicketsTab   user={user} />}
        {activeTab === 'bitlocker' && <BitLockerTab user={user} />}
      </div>
    </div>
  );
}

export default UserDetail;
