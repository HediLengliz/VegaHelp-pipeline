import React, { useState, useEffect, useCallback, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Typography,
  Button,
  Spinner,
} from '@material-tailwind/react';
import {
  BuildingOfficeIcon,
  BuildingOffice2Icon,
  PlusIcon,
  PencilIcon,
  TrashIcon,
  UsersIcon,
  MagnifyingGlassIcon,
  CheckCircleIcon,
  XCircleIcon,
  ChevronUpIcon,
  ChevronDownIcon,
  EyeIcon,
  LockClosedIcon,
  ShieldCheckIcon,
  CloudArrowUpIcon,
  UserPlusIcon,
  LinkIcon,
  UserIcon,
  EnvelopeIcon,
  ComputerDesktopIcon,
} from '@heroicons/react/24/solid';
import { companyService } from '@/services/companyService';
import { identityService } from '@/services/identityService';
import { assetService } from '@/services/assetService';
import { useCompany } from '@/contexts/CompanyContext';
import { useAuth } from '@/contexts/AuthContext';
import { useNotifications } from '@/contexts/NotificationContext';
import { toast } from 'react-hot-toast';

// ─── Azure AD password complexity helper ──────────────────────────────────────
function checkPasswordComplexity(password) {
  if (!password || password.length < 8) return false;
  const checks = [/[A-Z]/.test(password), /[a-z]/.test(password), /[0-9]/.test(password), /[^A-Za-z0-9]/.test(password)];
  return checks.filter(Boolean).length >= 3;
}

function PasswordRequirements({ password }) {
  const reqs = [
    { label: 'At least 8 characters', met: password.length >= 8 },
    { label: 'Uppercase (A–Z)', met: /[A-Z]/.test(password) },
    { label: 'Lowercase (a–z)', met: /[a-z]/.test(password) },
    { label: 'Number (0–9)', met: /[0-9]/.test(password) },
    { label: 'Special char (!@#$…)', met: /[^A-Za-z0-9]/.test(password) },
  ];
  const metCount = reqs.filter((r) => r.met).length;
  return (
    <div className="mt-2 p-2 rounded-lg bg-gray-50 dark:bg-gray-800 border border-gray-200 dark:border-gray-700">
      <p className="text-[10px] font-semibold text-gray-500 dark:text-gray-400 mb-1">
        Azure AD: 8+ chars + 3 of 4 rules ({metCount}/5)
      </p>
      <div className="grid grid-cols-2 gap-0.5">
        {reqs.map(({ label, met }) => (
          <div key={label} className={`flex items-center gap-1 text-[10px] ${met ? 'text-green-600 dark:text-green-400' : 'text-gray-400'}`}>
            <span>{met ? '✓' : '○'}</span><span>{label}</span>
          </div>
        ))}
      </div>
    </div>
  );
}

// ─── Lightweight Modal (replaces Material Tailwind Dialog — zero Framer Motion) ─
function Modal({ open, onClose, size = 'sm', children }) {
  if (!open) return null;
  const widths = { xs: 'max-w-sm', sm: 'max-w-md', md: 'max-w-lg' };
  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4"
      style={{ background: 'rgba(0,0,0,0.45)' }}
      onClick={onClose}
    >
      <div
        className={`bg-white dark:bg-gray-900 rounded-2xl shadow-2xl w-full ${widths[size]} max-h-[92vh] flex flex-col overflow-hidden`}
        onClick={(e) => e.stopPropagation()}
      >
        {children}
      </div>
    </div>
  );
}

// ─── Status Badge ─────────────────────────────────────────────────────────────
function StatusBadge({ status }) {
  const isActive = status === 'ACTIVE';
  return (
    <span
      className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs font-medium ${
        isActive
          ? 'bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-400'
          : 'bg-gray-100 text-gray-600 dark:bg-gray-800 dark:text-gray-400'
      }`}
    >
      {isActive ? (
        <CheckCircleIcon className="w-3 h-3" />
      ) : (
        <XCircleIcon className="w-3 h-3" />
      )}
      {isActive ? 'Active' : 'Inactive'}
    </span>
  );
}

// ─── User Status Badge ────────────────────────────────────────────────────────
function UserStatusBadge({ status }) {
  const colors = {
    ACTIVE: 'bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-400',
    LOCKED: 'bg-red-100 text-red-700 dark:bg-red-900/30 dark:text-red-400',
    DISABLED: 'bg-gray-100 text-gray-600 dark:bg-gray-800 dark:text-gray-400',
    PASSWORD_EXPIRED: 'bg-yellow-100 text-yellow-700 dark:bg-yellow-900/30 dark:text-yellow-400',
  };
  return (
    <span className={`inline-flex items-center px-2 py-0.5 rounded-full text-xs font-medium ${colors[status] || colors.DISABLED}`}>
      {status === 'LOCKED' && <LockClosedIcon className="w-3 h-3 mr-1" />}
      {status}
    </span>
  );
}

// ─── Link AD Group Dialog ─────────────────────────────────────────────────────
function LinkAdGroupDialog({ open, onClose, onLink, company }) {
  const [groupId, setGroupId] = useState('');
  const [saving, setSaving] = useState(false);

  useEffect(() => { if (open) setGroupId(''); }, [open]);
  if (!company) return null;

  const handleLink = async () => {
    if (!groupId.trim()) { toast.error('Enter an Azure AD Group Object ID'); return; }
    setSaving(true);
    try {
      await onLink(groupId.trim());
      onClose();
    } catch {
      // error toasted in parent handler
    } finally {
      setSaving(false);
    }
  };

  return (
    <Modal open={open} onClose={onClose} size="sm">
      <div className="flex items-center gap-2 px-6 pt-5 pb-4 border-b border-gray-100 dark:border-gray-800 shrink-0">
        <ShieldCheckIcon className="w-5 h-5 text-blue-500" />
        <span className="font-bold text-gray-900 dark:text-white text-base">Link Azure AD Group</span>
      </div>
      <div className="px-6 py-4 flex flex-col gap-4 overflow-y-auto">
        <p className="text-sm text-gray-600 dark:text-gray-300">
          Link an existing Azure AD security group to <strong>{company.displayName}</strong>.
          All currently AD-linked users will be added as members automatically.
        </p>
        <div className="p-3 rounded-xl bg-blue-50 dark:bg-blue-900/10 border border-blue-200 dark:border-blue-800">
          <p className="text-xs text-blue-800 dark:text-blue-400">
            <strong>Where to find the Object ID:</strong> Azure Portal → Azure Active Directory → Groups →
            click the group → copy the <strong>Object ID</strong> field.
          </p>
        </div>
        <div>
          <label className="block text-xs font-medium text-gray-700 dark:text-gray-300 mb-1">
            Azure AD Group Object ID *
          </label>
          <input
            type="text"
            value={groupId}
            onChange={(e) => setGroupId(e.target.value)}
            placeholder="xxxxxxxx-xxxx-xxxx-xxxx-xxxxxxxxxxxx"
            className="w-full px-3 py-2 text-sm font-mono border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-800 text-gray-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-blue-500"
          />
        </div>
      </div>
      <div className="flex items-center justify-end gap-2 px-6 py-4 border-t border-gray-100 dark:border-gray-800 shrink-0">
        <button onClick={onClose} className="px-4 py-2 text-sm font-medium text-gray-600 dark:text-gray-400 hover:bg-gray-100 dark:hover:bg-gray-800 rounded-lg transition-colors">
          Cancel
        </button>
        <button
          onClick={handleLink}
          disabled={saving || !groupId.trim()}
          className="flex items-center gap-2 px-4 py-2 text-sm font-medium bg-blue-600 hover:bg-blue-700 disabled:opacity-60 text-white rounded-lg transition-colors"
        >
          {saving && <span className="w-3.5 h-3.5 border-2 border-white/30 border-t-white rounded-full animate-spin" />}
          <ShieldCheckIcon className="w-3.5 h-3.5" />
          Link Group
        </button>
      </div>
    </Modal>
  );
}

// ─── Company Card ─────────────────────────────────────────────────────────────
function CompanyCard({ company, onEdit, onDelete, onCreateAdGroup, onLinkAdGroup, onUnlinkAdGroup, adGroupLoading, userRole, assetCount }) {
  const navigate = useNavigate();
  const isAdmin = ['ADMIN', 'SUPERADMIN'].includes(userRole);
  const isSuperAdmin = userRole === 'SUPERADMIN';

  const initials = company.displayName
    .split(' ')
    .map((w) => w[0])
    .join('')
    .slice(0, 2)
    .toUpperCase();

  return (
    <div className="flex flex-col bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-800 rounded-2xl shadow-sm hover:shadow-md transition-shadow duration-200 overflow-hidden">
      {/* Card Header — click to view company detail */}
      <div
        className="p-5 flex items-start gap-4 cursor-pointer hover:bg-gray-50 dark:hover:bg-gray-800/40 transition-colors"
        onClick={() => navigate(`/dashboard/companies/${company.id}`)}
      >
        <div className="w-12 h-12 rounded-xl bg-gradient-to-br from-cyan-500 to-blue-600 flex items-center justify-center text-white font-bold text-sm shrink-0">
          {initials}
        </div>
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-2 flex-wrap">
            <Typography variant="h6" className="text-gray-900 dark:text-white font-semibold text-sm leading-tight">
              {company.displayName}
            </Typography>
            <StatusBadge status={company.status} />
            {company.source === 'SUPEROPS' && (
              <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-semibold bg-indigo-100 text-indigo-700 dark:bg-indigo-900/30 dark:text-indigo-400 border border-indigo-200 dark:border-indigo-800">
                <LinkIcon className="w-2.5 h-2.5" />
                SuperOps
              </span>
            )}
          </div>
          {company.domain && (
            <Typography variant="small" className="text-gray-500 dark:text-gray-400 text-xs mt-0.5">
              {company.domain}
            </Typography>
          )}
          {company.description && (
            <Typography variant="small" className="text-gray-400 dark:text-gray-500 text-xs mt-1 line-clamp-2">
              {company.description}
            </Typography>
          )}
        </div>
      </div>

      {/* Stats */}
      <div className="px-5 pb-3 flex items-center gap-3 flex-wrap">
        <div className="flex items-center gap-1.5">
          <UsersIcon className="w-4 h-4 text-gray-400" />
          <Typography variant="small" className="text-gray-600 dark:text-gray-300 text-xs font-medium">
            {company.userCount} {company.userCount === 1 ? 'user' : 'users'}
          </Typography>
        </div>
        {assetCount > 0 && (
          <div className="flex items-center gap-1.5">
            <ComputerDesktopIcon className="w-4 h-4 text-gray-400" />
            <Typography variant="small" className="text-gray-600 dark:text-gray-300 text-xs font-medium">
              {assetCount} {assetCount === 1 ? 'device' : 'devices'}
            </Typography>
          </div>
        )}
        {company.adGroupId ? (
          <div className="flex items-center gap-1.5">
            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs font-medium bg-blue-100 text-blue-700 dark:bg-blue-900/30 dark:text-blue-400">
              <ShieldCheckIcon className="w-3 h-3" />
              AD Group
            </span>
            {isAdmin && (
              <button
                onClick={() => onUnlinkAdGroup(company)}
                title="Remove AD group link (does not delete the group in Azure AD)"
                className="text-xs text-gray-400 hover:text-red-500 dark:hover:text-red-400 transition-colors px-1"
              >
                ✕
              </button>
            )}
          </div>
        ) : (
          <div className="flex items-center gap-1.5 flex-wrap">
            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs font-medium bg-gray-100 text-gray-500 dark:bg-gray-800 dark:text-gray-400">
              No AD Group
            </span>
            {isAdmin && (
              <>
                <button
                  disabled={adGroupLoading}
                  onClick={() => onCreateAdGroup(company)}
                  title="Create a new Azure AD security group for this company"
                  className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs font-medium bg-cyan-50 text-cyan-700 hover:bg-cyan-100 dark:bg-cyan-900/20 dark:text-cyan-400 border border-cyan-200 dark:border-cyan-800 disabled:opacity-40 transition-colors"
                >
                  {adGroupLoading
                    ? <span className="w-2.5 h-2.5 border border-cyan-500 border-t-transparent rounded-full animate-spin" />
                    : <PlusIcon className="w-2.5 h-2.5" />}
                  Create
                </button>
                <button
                  onClick={() => onLinkAdGroup(company)}
                  title="Link an existing Azure AD group"
                  className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs font-medium bg-gray-50 text-gray-600 hover:bg-gray-100 dark:bg-gray-800 dark:text-gray-400 border border-gray-200 dark:border-gray-700 transition-colors"
                >
                  Link
                </button>
              </>
            )}
          </div>
        )}
      </div>

      {/* Actions */}
      <div className="px-4 py-3 border-t border-gray-100 dark:border-gray-800 bg-gray-50 dark:bg-gray-800/30 flex items-center gap-2 flex-wrap">
        <Button
          size="sm"
          variant="filled"
          className="flex items-center gap-1.5 text-xs py-1.5 px-3 bg-cyan-600 hover:bg-cyan-700 text-white rounded-lg normal-case shadow-sm"
          onClick={() => navigate(`/dashboard/companies/${company.id}`)}
        >
          <EyeIcon className="w-3.5 h-3.5" />
          Details
        </Button>
        <Button
          size="sm"
          variant="outlined"
          className="flex items-center gap-1.5 text-xs py-1.5 px-3 border-cyan-300 text-cyan-700 hover:bg-cyan-50 dark:border-cyan-700 dark:text-cyan-400 dark:hover:bg-cyan-900/20 rounded-lg normal-case"
          onClick={(e) => { e.stopPropagation(); navigate(`/dashboard/companies/${company.id}?tab=users`); }}
        >
          <UsersIcon className="w-3.5 h-3.5" />
          Users
        </Button>
        {isAdmin && (
          <Button
            size="sm"
            variant="text"
            className="flex items-center gap-1.5 text-xs py-1.5 px-3 text-gray-600 hover:bg-gray-100 dark:text-gray-400 dark:hover:bg-gray-800 rounded-lg normal-case"
            onClick={(e) => { e.stopPropagation(); onEdit(company); }}
          >
            <PencilIcon className="w-3.5 h-3.5" />
            Edit
          </Button>
        )}
        {isSuperAdmin && (
          <Button
            size="sm"
            variant="text"
            className="flex items-center gap-1.5 text-xs py-1.5 px-3 text-red-500 hover:bg-red-50 dark:hover:bg-red-900/10 rounded-lg normal-case ml-auto"
            onClick={(e) => { e.stopPropagation(); onDelete(company); }}
          >
            <TrashIcon className="w-3.5 h-3.5" />
            Delete
          </Button>
        )}
      </div>
    </div>
  );
}

// ─── Company Users Panel ──────────────────────────────────────────────────────
function CompanyUsersPanel({ company, onClose }) {
  const navigate = useNavigate();
  const { addNotification } = useNotifications();
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showProvision, setShowProvision] = useState(false);

  // Edit user state
  const [editTarget, setEditTarget] = useState(null);
  const [editForm, setEditForm] = useState({ displayName: '', department: '', jobTitle: '' });
  const [saving, setSaving] = useState(false);

  // Delete user state
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleting, setDeleting] = useState(false);

  // Link existing user state
  const [showLinkUser, setShowLinkUser] = useState(false);
  const [unassigned, setUnassigned] = useState([]);
  const [loadingUnassigned, setLoadingUnassigned] = useState(false);
  const [linkSearch, setLinkSearch] = useState('');
  const [linking, setLinking] = useState(null); // userId being linked

  // Unlink user state
  const [unlinkTarget, setUnlinkTarget] = useState(null);
  const [unlinking, setUnlinking] = useState(false);

  const loadUsers = useCallback(() => {
    let active = true;
    setLoading(true);
    companyService.getCompanyUsers(company.id)
      .then((res) => {
        if (!active) return;
        const data = res?.data;
        setUsers(Array.isArray(data) ? data : []);
      })
      .catch((err) => {
        if (!active) return;
        const msg = err?.response?.data?.message || err?.message || 'Failed to load users';
        toast.error(`Failed to load company users: ${msg}`);
        setUsers([]);
      })
      .finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, [company.id]);

  useEffect(() => { loadUsers(); }, [loadUsers]);

  const handleOpenEdit = (user) => {
    setEditTarget(user);
    setEditForm({
      displayName: user.displayName || '',
      department: user.department || '',
      jobTitle: user.jobTitle || '',
    });
  };

  const handleSaveEdit = async () => {
    if (!editTarget) return;
    setSaving(true);
    try {
      await identityService.updateIdentityUser(editTarget.id, {
        displayName: editForm.displayName.trim() || undefined,
        department: editForm.department.trim() || undefined,
        jobTitle: editForm.jobTitle.trim() || undefined,
      });
      toast.success(`${editTarget.displayName || editTarget.username} updated`);
      addNotification({ type: 'user', title: 'User Updated', message: `${editTarget.displayName || editTarget.username} profile was updated.`, priority: 'normal' });
      setEditTarget(null);
      loadUsers();
    } catch (err) {
      toast.error(err.response?.data?.message || err.message || 'Failed to update user');
    } finally {
      setSaving(false);
    }
  };

  const handleConfirmDelete = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      await identityService.deleteIdentityUser(deleteTarget.id);
      toast.success(`${deleteTarget.displayName || deleteTarget.username} deleted`);
      addNotification({ type: 'warning', title: 'User Deleted', message: `${deleteTarget.displayName || deleteTarget.username} was permanently deleted from ${company.displayName}.`, priority: 'high' });
      setDeleteTarget(null);
      loadUsers();
    } catch (err) {
      toast.error(err.response?.data?.message || err.message || 'Failed to delete user');
    } finally {
      setDeleting(false);
    }
  };

  const openLinkUser = () => {
    setShowLinkUser(true);
    setLinkSearch('');
    setLoadingUnassigned(true);
    companyService.getUnassignedUsers()
      .then((res) => setUnassigned(Array.isArray(res?.data) ? res.data : []))
      .catch(() => setUnassigned([]))
      .finally(() => setLoadingUnassigned(false));
  };

  const handleLinkUser = async (userId, displayName) => {
    setLinking(userId);
    try {
      await companyService.assignUser(company.id, userId);
      toast.success(`${displayName} linked to ${company.displayName}`);
      setUnassigned((prev) => prev.filter((u) => u.id !== userId));
      loadUsers();
    } catch (err) {
      toast.error(err.response?.data?.message || err.message || 'Failed to link user');
    } finally {
      setLinking(null);
    }
  };

  const handleConfirmUnlink = async () => {
    if (!unlinkTarget) return;
    setUnlinking(true);
    try {
      await companyService.removeUser(company.id, unlinkTarget.id);
      toast.success(`${unlinkTarget.displayName || unlinkTarget.username} unlinked from ${company.displayName}`);
      setUnlinkTarget(null);
      loadUsers();
    } catch (err) {
      toast.error(err.response?.data?.message || err.message || 'Failed to unlink user');
    } finally {
      setUnlinking(false);
    }
  };

  const filteredUnassigned = unassigned.filter((u) => {
    const q = linkSearch.toLowerCase();
    return (
      (u.displayName || '').toLowerCase().includes(q) ||
      (u.username || '').toLowerCase().includes(q) ||
      (u.email || '').toLowerCase().includes(q) ||
      (u.department || '').toLowerCase().includes(q)
    );
  });

  return (
    <div className="mt-6 bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-800 rounded-2xl shadow-sm overflow-hidden">
      <div className="flex items-center justify-between px-6 py-4 border-b border-gray-100 dark:border-gray-800">
        <div>
          <Typography variant="h6" className="text-gray-900 dark:text-white font-semibold text-sm">
            {company.displayName} — Staff
          </Typography>
          <Typography variant="small" className="text-gray-500 text-xs">
            {users.length} {users.length === 1 ? 'user' : 'users'} · {users.filter(u => u.adLinked).length} linked to Azure AD
          </Typography>
        </div>
        <div className="flex items-center gap-2">
          <button
            onClick={openLinkUser}
            className="flex items-center gap-1.5 text-xs py-1.5 px-3 border border-sky-300 dark:border-sky-700 text-sky-700 dark:text-sky-400 hover:bg-sky-50 dark:hover:bg-sky-900/20 rounded-lg transition-colors font-medium"
          >
            <UserPlusIcon className="w-3.5 h-3.5" />
            Link User
          </button>
          <Button
            size="sm"
            variant="outlined"
            onClick={() => setShowProvision(true)}
            className="flex items-center gap-1.5 text-xs py-1.5 px-3 border-blue-300 text-blue-700 hover:bg-blue-50 dark:border-blue-700 dark:text-blue-400 dark:hover:bg-blue-900/20 rounded-lg normal-case"
          >
            <CloudArrowUpIcon className="w-3.5 h-3.5" />
            Add to Azure AD
          </Button>
          <button
            onClick={onClose}
            className="p-1.5 rounded-lg hover:bg-gray-100 dark:hover:bg-gray-800 transition-colors"
          >
            <ChevronUpIcon className="w-4 h-4 text-gray-500" />
          </button>
        </div>
      </div>

      {/* Provision dialog */}
      <ProvisionUserDialog
        open={showProvision}
        onClose={() => setShowProvision(false)}
        company={company}
        onProvisioned={loadUsers}
      />

      {/* Edit User Modal */}
      <Modal open={!!editTarget} onClose={() => !saving && setEditTarget(null)} size="sm">
        <div className="flex items-center gap-2 px-6 pt-5 pb-4 border-b border-gray-100 dark:border-gray-800 shrink-0">
          <PencilIcon className="w-5 h-5 text-cyan-500" />
          <span className="font-bold text-gray-900 dark:text-white text-base">Edit User</span>
        </div>
        <div className="px-6 py-4 flex flex-col gap-4 overflow-y-auto">
          <p className="text-sm text-gray-500 dark:text-gray-400">
            Editing <strong className="text-gray-800 dark:text-gray-200">{editTarget?.displayName || editTarget?.username}</strong>
          </p>
          <div>
            <label className="block text-xs font-medium text-gray-700 dark:text-gray-300 mb-1">Display Name</label>
            <input
              type="text"
              value={editForm.displayName}
              onChange={(e) => setEditForm((f) => ({ ...f, displayName: e.target.value }))}
              placeholder="Full name"
              className="w-full px-3 py-2 text-sm border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-800 text-gray-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-cyan-500"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-gray-700 dark:text-gray-300 mb-1">Job Title</label>
            <input
              type="text"
              value={editForm.jobTitle}
              onChange={(e) => setEditForm((f) => ({ ...f, jobTitle: e.target.value }))}
              placeholder="e.g. IT Specialist"
              className="w-full px-3 py-2 text-sm border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-800 text-gray-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-cyan-500"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-gray-700 dark:text-gray-300 mb-1">Department</label>
            <input
              type="text"
              value={editForm.department}
              onChange={(e) => setEditForm((f) => ({ ...f, department: e.target.value }))}
              placeholder="e.g. Engineering"
              className="w-full px-3 py-2 text-sm border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-800 text-gray-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-cyan-500"
            />
          </div>
        </div>
        <div className="flex items-center justify-end gap-2 px-6 py-4 border-t border-gray-100 dark:border-gray-800 shrink-0">
          <button
            onClick={() => setEditTarget(null)}
            disabled={saving}
            className="px-4 py-2 text-sm font-medium text-gray-600 dark:text-gray-400 hover:bg-gray-100 dark:hover:bg-gray-800 rounded-lg transition-colors disabled:opacity-50"
          >
            Cancel
          </button>
          <button
            onClick={handleSaveEdit}
            disabled={saving}
            className="flex items-center gap-2 px-4 py-2 text-sm font-medium bg-cyan-600 hover:bg-cyan-700 disabled:opacity-60 text-white rounded-lg transition-colors"
          >
            {saving && <span className="w-3.5 h-3.5 border-2 border-white/30 border-t-white rounded-full animate-spin" />}
            Save Changes
          </button>
        </div>
      </Modal>

      {/* Delete User Modal */}
      <Modal open={!!deleteTarget} onClose={() => !deleting && setDeleteTarget(null)} size="xs">
        <div className="flex items-center gap-2 px-6 pt-5 pb-4 border-b border-gray-100 dark:border-gray-800 shrink-0">
          <TrashIcon className="w-5 h-5 text-red-500" />
          <span className="font-bold text-gray-900 dark:text-white text-base">Delete User</span>
        </div>
        <div className="px-6 py-4">
          <p className="text-sm text-gray-600 dark:text-gray-300">
            Are you sure you want to delete <strong>{deleteTarget?.displayName || deleteTarget?.username}</strong>?
          </p>
          <div className="mt-3 p-3 rounded-xl bg-red-50 dark:bg-red-900/10 border border-red-200 dark:border-red-800">
            <p className="text-xs text-red-700 dark:text-red-400">
              This action cannot be undone. The user account will be permanently removed.
            </p>
          </div>
        </div>
        <div className="flex items-center justify-end gap-2 px-6 py-4 border-t border-gray-100 dark:border-gray-800 shrink-0">
          <button onClick={() => setDeleteTarget(null)} disabled={deleting} className="px-4 py-2 text-sm font-medium text-gray-600 dark:text-gray-400 hover:bg-gray-100 dark:hover:bg-gray-800 rounded-lg transition-colors disabled:opacity-50">Cancel</button>
          <button onClick={handleConfirmDelete} disabled={deleting} className="flex items-center gap-2 px-4 py-2 text-sm font-medium bg-red-600 hover:bg-red-700 disabled:opacity-60 text-white rounded-lg transition-colors">
            {deleting && <span className="w-3.5 h-3.5 border-2 border-white/30 border-t-white rounded-full animate-spin" />}
            <TrashIcon className="w-3.5 h-3.5" />Delete
          </button>
        </div>
      </Modal>

      {/* Unlink User Confirm Modal */}
      <Modal open={!!unlinkTarget} onClose={() => !unlinking && setUnlinkTarget(null)} size="xs">
        <div className="flex items-center gap-2 px-6 pt-5 pb-4 border-b border-gray-100 dark:border-gray-800 shrink-0">
          <LinkIcon className="w-5 h-5 text-orange-500" />
          <span className="font-bold text-gray-900 dark:text-white text-base">Unlink User</span>
        </div>
        <div className="px-6 py-4">
          <p className="text-sm text-gray-600 dark:text-gray-300">
            Remove <strong>{unlinkTarget?.displayName || unlinkTarget?.username}</strong> from <strong>{company.displayName}</strong>?
          </p>
          <div className="mt-3 p-3 rounded-xl bg-orange-50 dark:bg-orange-900/10 border border-orange-200 dark:border-orange-800">
            <p className="text-xs text-orange-700 dark:text-orange-400">
              The user account is not deleted — they will just no longer be associated with this company.
            </p>
          </div>
        </div>
        <div className="flex items-center justify-end gap-2 px-6 py-4 border-t border-gray-100 dark:border-gray-800 shrink-0">
          <button onClick={() => setUnlinkTarget(null)} disabled={unlinking} className="px-4 py-2 text-sm font-medium text-gray-600 dark:text-gray-400 hover:bg-gray-100 dark:hover:bg-gray-800 rounded-lg transition-colors disabled:opacity-50">Cancel</button>
          <button onClick={handleConfirmUnlink} disabled={unlinking} className="flex items-center gap-2 px-4 py-2 text-sm font-medium bg-orange-600 hover:bg-orange-700 disabled:opacity-60 text-white rounded-lg transition-colors">
            {unlinking && <span className="w-3.5 h-3.5 border-2 border-white/30 border-t-white rounded-full animate-spin" />}
            Unlink
          </button>
        </div>
      </Modal>

      {/* Link Existing User Modal */}
      <Modal open={showLinkUser} onClose={() => setShowLinkUser(false)} size="md">
        <div className="flex items-center gap-2 px-6 pt-5 pb-4 border-b border-gray-100 dark:border-gray-800 shrink-0">
          <UserPlusIcon className="w-5 h-5 text-sky-500" />
          <div>
            <span className="font-bold text-gray-900 dark:text-white text-base">Link Existing User</span>
            <p className="text-xs text-gray-500 dark:text-gray-400 mt-0.5">
              Assign a registered app user to <strong>{company.displayName}</strong>
            </p>
          </div>
        </div>

        <div className="px-6 pt-4 pb-2 shrink-0">
          <div className="relative">
            <MagnifyingGlassIcon className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400 pointer-events-none" />
            <input
              type="text"
              placeholder="Search by name, email, or department…"
              value={linkSearch}
              onChange={(e) => setLinkSearch(e.target.value)}
              className="w-full pl-9 pr-4 py-2 text-sm rounded-xl border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800 text-gray-900 dark:text-gray-100 placeholder-gray-400 dark:placeholder-gray-500 focus:outline-none focus:ring-2 focus:ring-sky-500"
            />
          </div>
        </div>

        <div className="px-6 py-3 overflow-y-auto max-h-80">
          {loadingUnassigned ? (
            <div className="flex items-center justify-center py-8 gap-2">
              <Spinner className="h-5 w-5" color="blue" />
              <span className="text-sm text-gray-500">Loading unassigned users…</span>
            </div>
          ) : filteredUnassigned.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-8 text-center">
              <UsersIcon className="w-8 h-8 text-gray-300 dark:text-gray-600 mb-2" />
              <p className="text-sm text-gray-500 dark:text-gray-400">
                {unassigned.length === 0 ? 'All registered users are already assigned to a company.' : 'No users match your search.'}
              </p>
            </div>
          ) : (
            <div className="flex flex-col gap-1">
              {filteredUnassigned.map((u) => (
                <div
                  key={u.id}
                  className="flex items-center justify-between px-3 py-2.5 rounded-xl hover:bg-gray-50 dark:hover:bg-gray-800/50 transition-colors group"
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <div className="w-8 h-8 rounded-full bg-gradient-to-br from-sky-400 to-sky-600 flex items-center justify-center text-white text-xs font-bold shrink-0">
                      {(u.displayName || u.username || '?')[0].toUpperCase()}
                    </div>
                    <div className="min-w-0">
                      <p className="text-sm font-medium text-gray-900 dark:text-gray-100 truncate">
                        {u.displayName || u.username}
                      </p>
                      <p className="text-xs text-gray-500 dark:text-gray-400 truncate">{u.email}</p>
                      {u.department && (
                        <p className="text-[11px] text-gray-400 dark:text-gray-500">{u.department}</p>
                      )}
                    </div>
                  </div>
                  <button
                    onClick={() => handleLinkUser(u.id, u.displayName || u.username)}
                    disabled={linking === u.id}
                    className="flex items-center gap-1.5 ml-3 px-3 py-1.5 text-xs font-medium rounded-lg bg-sky-600 hover:bg-sky-700 text-white transition-colors disabled:opacity-60 shrink-0"
                  >
                    {linking === u.id
                      ? <span className="w-3.5 h-3.5 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                      : <LinkIcon className="w-3 h-3" />
                    }
                    Link
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="flex justify-end px-6 py-4 border-t border-gray-100 dark:border-gray-800 shrink-0">
          <button onClick={() => setShowLinkUser(false)} className="px-4 py-2 text-sm font-medium text-gray-600 dark:text-gray-400 hover:bg-gray-100 dark:hover:bg-gray-800 rounded-lg transition-colors">
            Close
          </button>
        </div>
      </Modal>

      {loading ? (
        <div className="flex items-center justify-center py-10 gap-2">
          <Spinner className="h-5 w-5" color="cyan" />
          <Typography variant="small" className="text-gray-500">Loading users...</Typography>
        </div>
      ) : users.length === 0 ? (
        <div className="flex flex-col items-center justify-center py-12 px-4">
          <UsersIcon className="w-10 h-10 text-gray-300 dark:text-gray-600 mb-3" />
          <Typography variant="h6" className="text-gray-500 dark:text-gray-400 text-sm">
            No users registered
          </Typography>
          <Typography variant="small" className="text-gray-400 text-xs text-center mt-1 mb-4">
            Provision users to Azure AD to get started with identity management.
          </Typography>
          <Button
            size="sm"
            onClick={() => setShowProvision(true)}
            className="flex items-center gap-1.5 bg-blue-600 hover:bg-blue-700 text-white normal-case rounded-lg text-xs px-4 py-2"
          >
            <CloudArrowUpIcon className="w-3.5 h-3.5" />
            Provision first user to Azure AD
          </Button>
        </div>
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="bg-gray-50 dark:bg-gray-800/50">
              <tr>
                {['User', 'Department', 'Job Title', 'Status', 'MFA', 'AD Link', 'Actions'].map((h) => (
                  <th key={h} className="px-4 py-3 text-xs font-semibold text-gray-500 dark:text-gray-400 uppercase tracking-wider whitespace-nowrap">
                    {h}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100 dark:divide-gray-800">
              {users.map((user) => (
                <tr key={user.id} className="hover:bg-gray-50 dark:hover:bg-gray-800/30 transition-colors">
                  <td className="px-4 py-3">
                    <div className="flex items-center gap-3">
                      <div className="w-8 h-8 rounded-full bg-gradient-to-br from-gray-400 to-gray-500 flex items-center justify-center text-white text-xs font-bold shrink-0">
                        {(user.displayName || user.username || '?')[0].toUpperCase()}
                      </div>
                      <div>
                        <Typography variant="small" className="font-semibold text-gray-900 dark:text-white text-xs leading-tight">
                          {user.displayName || user.username}
                        </Typography>
                        <Typography variant="small" className="text-gray-500 dark:text-gray-400 text-[11px]">
                          {user.email}
                        </Typography>
                      </div>
                    </div>
                  </td>
                  <td className="px-4 py-3">
                    <Typography variant="small" className="text-gray-600 dark:text-gray-300 text-xs">
                      {user.department || '—'}
                    </Typography>
                  </td>
                  <td className="px-4 py-3">
                    <Typography variant="small" className="text-gray-600 dark:text-gray-300 text-xs">
                      {user.jobTitle || '—'}
                    </Typography>
                  </td>
                  <td className="px-4 py-3">
                    <UserStatusBadge status={user.status} />
                  </td>
                  <td className="px-4 py-3">
                    <span className={`inline-flex items-center px-2 py-0.5 rounded-full text-xs font-medium ${
                      user.mfaEnabled
                        ? 'bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-400'
                        : 'bg-gray-100 text-gray-500 dark:bg-gray-800 dark:text-gray-400'
                    }`}>
                      {user.mfaEnabled ? (
                        <><ShieldCheckIcon className="w-3 h-3 mr-1" />On</>
                      ) : 'Off'}
                    </span>
                  </td>
                  <td className="px-4 py-3">
                    <span className={`inline-flex items-center px-2 py-0.5 rounded-full text-xs font-medium ${
                      user.adLinked
                        ? 'bg-blue-100 text-blue-700 dark:bg-blue-900/30 dark:text-blue-400'
                        : 'bg-gray-100 text-gray-500 dark:bg-gray-800 dark:text-gray-400'
                    }`}>
                      {user.adLinked ? 'Linked' : 'Not linked'}
                    </span>
                  </td>
                  <td className="px-4 py-3">
                    <div className="flex items-center gap-1">
                      <button
                        onClick={() => navigate(`/dashboard/user/${user.id}`)}
                        className="flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-medium text-cyan-700 dark:text-cyan-400 hover:bg-cyan-50 dark:hover:bg-cyan-900/20 transition-colors"
                        title="View profile"
                      >
                        <EyeIcon className="w-3.5 h-3.5" />
                        View
                      </button>
                      <button
                        onClick={() => handleOpenEdit(user)}
                        className="flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-medium text-gray-600 dark:text-gray-400 hover:bg-gray-100 dark:hover:bg-gray-800 transition-colors"
                        title="Edit user"
                      >
                        <PencilIcon className="w-3.5 h-3.5" />
                        Edit
                      </button>
                      {!user.adLinked && (
                        <button
                          onClick={() => setShowProvision(true)}
                          title="Provision this user to Azure AD"
                          className="flex items-center gap-1 px-2 py-1.5 rounded-lg text-xs font-medium text-blue-600 dark:text-blue-400 hover:bg-blue-50 dark:hover:bg-blue-900/20 transition-colors"
                        >
                          <CloudArrowUpIcon className="w-3.5 h-3.5" />
                        </button>
                      )}
                      <button
                        onClick={() => setUnlinkTarget(user)}
                        className="flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-medium text-orange-600 dark:text-orange-400 hover:bg-orange-50 dark:hover:bg-orange-900/20 transition-colors"
                        title="Unlink user from this company"
                      >
                        <LinkIcon className="w-3.5 h-3.5" />
                        Unlink
                      </button>
                      <button
                        onClick={() => setDeleteTarget(user)}
                        className="flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-medium text-red-600 dark:text-red-400 hover:bg-red-50 dark:hover:bg-red-900/20 transition-colors"
                        title="Delete user permanently"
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
      )}
    </div>
  );
}

// ─── Add/Edit Dialog ──────────────────────────────────────────────────────────
function CompanyFormDialog({ open, onClose, onSave, initial }) {
  const [form, setForm] = useState({ name: '', displayName: '', domain: '', description: '' });
  const [saving, setSaving] = useState(false);
  const isEdit = !!initial;

  useEffect(() => {
    if (initial) {
      setForm({
        name: initial.name || '',
        displayName: initial.displayName || '',
        domain: initial.domain || '',
        description: initial.description || '',
      });
    } else {
      setForm({ name: '', displayName: '', domain: '', description: '' });
    }
  }, [initial, open]);

  const handleChange = (field) => (e) => setForm((f) => ({ ...f, [field]: e.target.value }));

  const handleSave = async () => {
    if (!form.displayName.trim()) { toast.error('Display name is required'); return; }
    if (!isEdit && !form.name.trim()) { toast.error('Company ID/name is required'); return; }
    setSaving(true);
    try {
      await onSave(form);
      onClose();
    } catch {
      // error already toasted
    } finally {
      setSaving(false);
    }
  };

  return (
    <Modal open={open} onClose={onClose} size="sm">
      {/* Header */}
      <div className="flex items-center gap-2 px-6 pt-5 pb-4 border-b border-gray-100 dark:border-gray-800 shrink-0">
        <BuildingOfficeIcon className="w-5 h-5 text-cyan-500" />
        <span className="font-bold text-gray-900 dark:text-white text-base">
          {isEdit ? 'Edit Company' : 'Add Company'}
        </span>
      </div>

      {/* Body */}
      <div className="px-6 py-4 flex flex-col gap-4 overflow-y-auto">
        {!isEdit && (
          <div>
            <label className="block text-xs font-medium text-gray-700 dark:text-gray-300 mb-1">
              Company ID (slug) *
            </label>
            <input
              type="text"
              value={form.name}
              onChange={handleChange('name')}
              placeholder="e.g. acme-corp"
              className="w-full px-3 py-2 text-sm border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-800 text-gray-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-cyan-500"
            />
            <p className="text-gray-400 text-[11px] mt-1">Lowercase, no spaces. Used as the unique identifier.</p>
          </div>
        )}
        <div>
          <label className="block text-xs font-medium text-gray-700 dark:text-gray-300 mb-1">Display Name *</label>
          <input
            type="text"
            value={form.displayName}
            onChange={handleChange('displayName')}
            placeholder="e.g. Acme Corporation"
            className="w-full px-3 py-2 text-sm border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-800 text-gray-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-cyan-500"
          />
        </div>
        <div>
          <label className="block text-xs font-medium text-gray-700 dark:text-gray-300 mb-1">Domain</label>
          <input
            type="text"
            value={form.domain}
            onChange={handleChange('domain')}
            placeholder="e.g. acme.com"
            className="w-full px-3 py-2 text-sm border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-800 text-gray-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-cyan-500"
          />
        </div>
        <div>
          <label className="block text-xs font-medium text-gray-700 dark:text-gray-300 mb-1">Description</label>
          <textarea
            value={form.description}
            onChange={handleChange('description')}
            placeholder="Brief description of this company..."
            rows={3}
            className="w-full px-3 py-2 text-sm border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-800 text-gray-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-cyan-500 resize-none"
          />
        </div>
      </div>

      {/* Footer */}
      <div className="flex items-center justify-end gap-2 px-6 py-4 border-t border-gray-100 dark:border-gray-800 shrink-0">
        <button
          onClick={onClose}
          className="px-4 py-2 text-sm font-medium text-gray-600 dark:text-gray-400 hover:bg-gray-100 dark:hover:bg-gray-800 rounded-lg transition-colors"
        >
          Cancel
        </button>
        <button
          onClick={handleSave}
          disabled={saving}
          className="flex items-center gap-2 px-4 py-2 text-sm font-medium bg-cyan-600 hover:bg-cyan-700 disabled:opacity-60 text-white rounded-lg transition-colors"
        >
          {saving && <span className="w-3.5 h-3.5 border-2 border-white/30 border-t-white rounded-full animate-spin" />}
          {isEdit ? 'Save Changes' : 'Create Company'}
        </button>
      </div>
    </Modal>
  );
}

// ─── Delete Confirm Dialog ────────────────────────────────────────────────────
function DeleteConfirmDialog({ open, onClose, onConfirm, company }) {
  const [deleting, setDeleting] = useState(false);

  const handleConfirm = async () => {
    setDeleting(true);
    try {
      await onConfirm();
      onClose();
    } catch {
      // error already toasted
    } finally {
      setDeleting(false);
    }
  };

  if (!company) return null;

  return (
    <Modal open={open} onClose={onClose} size="xs">
      {/* Header */}
      <div className="flex items-center gap-2 px-6 pt-5 pb-4 border-b border-gray-100 dark:border-gray-800 shrink-0">
        <TrashIcon className="w-5 h-5 text-red-500" />
        <span className="font-bold text-gray-900 dark:text-white text-base">Delete Company</span>
      </div>

      {/* Body */}
      <div className="px-6 py-4">
        <p className="text-sm text-gray-600 dark:text-gray-300">
          Are you sure you want to delete <strong>{company.displayName}</strong>?
        </p>
        <div className="mt-3 p-3 rounded-xl bg-yellow-50 dark:bg-yellow-900/10 border border-yellow-200 dark:border-yellow-800">
          <p className="text-xs text-yellow-800 dark:text-yellow-400">
            This removes the company record only. Users assigned to this company will have their company field cleared — they will not be deleted.
          </p>
        </div>
      </div>

      {/* Footer */}
      <div className="flex items-center justify-end gap-2 px-6 py-4 border-t border-gray-100 dark:border-gray-800 shrink-0">
        <button
          onClick={onClose}
          className="px-4 py-2 text-sm font-medium text-gray-600 dark:text-gray-400 hover:bg-gray-100 dark:hover:bg-gray-800 rounded-lg transition-colors"
        >
          Cancel
        </button>
        <button
          onClick={handleConfirm}
          disabled={deleting}
          className="flex items-center gap-2 px-4 py-2 text-sm font-medium bg-red-600 hover:bg-red-700 disabled:opacity-60 text-white rounded-lg transition-colors"
        >
          {deleting && <span className="w-3.5 h-3.5 border-2 border-white/30 border-t-white rounded-full animate-spin" />}
          Delete
        </button>
      </div>
    </Modal>
  );
}

// ─── Provision User to Azure AD Dialog ───────────────────────────────────────
function ProvisionUserDialog({ open, onClose, company, onProvisioned }) {
  // Tenant domain is fetched from backend — this is the Azure AD verified domain
  // (e.g. veganext.com) NOT the company's own domain label (e.g. techcorp.io)
  const [tenantDomain, setTenantDomain] = useState('veganext.com');
  const [form, setForm] = useState({
    firstName: '', lastName: '', username: '',
    jobTitle: '', department: '', appRole: 'IT_SUPPORT',
    password: '', forceChangePasswordNextSignIn: true,
  });
  const [saving, setSaving] = useState(false);

  const upnPreview = form.username.trim()
    ? `${form.username.trim().toLowerCase().replace(/\s+/g, '.')}@${tenantDomain}`
    : '';

  // Fetch the configured Azure AD tenant domain when dialog opens
  useEffect(() => {
    if (open) {
      setForm({ firstName: '', lastName: '', username: '', jobTitle: '', department: '', appRole: 'IT_SUPPORT', password: '', forceChangePasswordNextSignIn: true });
      identityService.getTenantDomain()
        .then((d) => { if (d) setTenantDomain(d); })
        .catch(() => {}); // keep default 'veganext.com'
    }
  }, [open]);

  const field = (key) => (e) =>
    setForm((f) => ({ ...f, [key]: e.target.type === 'checkbox' ? e.target.checked : e.target.value }));

  const handleSubmit = async () => {
    if (!form.firstName.trim() || !form.lastName.trim()) { toast.error('First and last name required'); return; }
    if (!form.username.trim()) { toast.error('Username is required'); return; }
    if (!form.password || !checkPasswordComplexity(form.password)) { toast.error('Password must be 8+ chars with uppercase, lowercase, number, and special character (Azure AD requirement)'); return; }
    if (!company?.id) { toast.error('No company selected'); return; }

    setSaving(true);
    try {
      const displayName = `${form.firstName.trim()} ${form.lastName.trim()}`;
      const mailNickname = form.username.trim().toLowerCase().replace(/\s+/g, '.');
      const upn = `${mailNickname}@${tenantDomain}`;

      const result = await identityService.provisionCompanyUser(company.id, {
        displayName,
        userPrincipalName: upn,
        mailNickname,
        firstName: form.firstName.trim(),
        lastName: form.lastName.trim(),
        password: form.password,
        forceChangePasswordNextSignIn: form.forceChangePasswordNextSignIn,
        department: form.department.trim() || undefined,
        jobTitle: form.jobTitle.trim() || undefined,
        appRole: form.appRole,
      });

      if (result?.success !== false) {
        toast.success(`${displayName} provisioned in Azure AD (${upn})`);
        onClose();
        onProvisioned?.();
      } else {
        toast.error(result?.message || 'Provisioning failed');
      }
    } catch (err) {
      toast.error(err.response?.data?.message || err.message || 'Failed to provision user');
    } finally {
      setSaving(false);
    }
  };

  if (!company) return null;

  return (
    <Modal open={open} onClose={onClose} size="md">
      {/* Header */}
      <div className="flex items-center gap-3 px-6 pt-5 pb-4 border-b border-gray-100 dark:border-gray-800 shrink-0">
        <div className="p-2 rounded-lg bg-blue-50 dark:bg-blue-900/20">
          <CloudArrowUpIcon className="w-5 h-5 text-blue-600 dark:text-blue-400" />
        </div>
        <div>
          <p className="font-bold text-gray-900 dark:text-white text-base">Provision User to Azure AD</p>
          <p className="text-gray-500 dark:text-gray-400 text-xs">{company.displayName}</p>
        </div>
      </div>

      {/* Body */}
      <div className="px-6 py-4 flex flex-col gap-4 overflow-y-auto">
        {/* Info banner — explains tenant domain vs company domain */}
        <div className="p-3 rounded-xl bg-blue-50 dark:bg-blue-900/10 border border-blue-200 dark:border-blue-800">
          <p className="text-xs text-blue-800 dark:text-blue-400">
            Creates the user in your Azure AD tenant (<strong>@{tenantDomain}</strong>) and registers
            them in VegaOps under <strong>{company.displayName}</strong>.
            {company.domain && company.domain !== tenantDomain && (
              <span className="block mt-1 text-blue-600 dark:text-blue-300">
                Note: the company domain (<em>{company.domain}</em>) is a VegaOps label only —
                Azure AD requires the verified tenant domain <em>@{tenantDomain}</em>.
              </span>
            )}
          </p>
        </div>

        <div className="grid grid-cols-2 gap-3">
          <div>
            <label className="block text-xs font-medium text-gray-700 dark:text-gray-300 mb-1">First Name *</label>
            <input type="text" value={form.firstName} onChange={field('firstName')} placeholder="Alice"
              className="w-full px-3 py-2 text-sm border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-800 text-gray-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-blue-500" />
          </div>
          <div>
            <label className="block text-xs font-medium text-gray-700 dark:text-gray-300 mb-1">Last Name *</label>
            <input type="text" value={form.lastName} onChange={field('lastName')} placeholder="Johnson"
              className="w-full px-3 py-2 text-sm border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-800 text-gray-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-blue-500" />
          </div>
        </div>

        <div>
          <label className="block text-xs font-medium text-gray-700 dark:text-gray-300 mb-1">
            Username * <span className="text-gray-400 font-normal">(builds the Azure AD UPN)</span>
          </label>
          <input type="text" value={form.username} onChange={field('username')} placeholder="alice.johnson"
            className="w-full px-3 py-2 text-sm border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-800 text-gray-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-blue-500" />
          {upnPreview && (
            <p className="text-blue-600 dark:text-blue-400 text-xs mt-1 font-mono">
              UPN: {upnPreview}
            </p>
          )}
        </div>

        <div className="grid grid-cols-2 gap-3">
          <div>
            <label className="block text-xs font-medium text-gray-700 dark:text-gray-300 mb-1">Job Title</label>
            <input type="text" value={form.jobTitle} onChange={field('jobTitle')} placeholder="e.g. IT Specialist"
              className="w-full px-3 py-2 text-sm border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-800 text-gray-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-blue-500" />
          </div>
          <div>
            <label className="block text-xs font-medium text-gray-700 dark:text-gray-300 mb-1">Department</label>
            <input type="text" value={form.department} onChange={field('department')} placeholder="e.g. Engineering"
              className="w-full px-3 py-2 text-sm border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-800 text-gray-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-blue-500" />
          </div>
        </div>

        <div className="grid grid-cols-2 gap-3">
          <div>
            <label className="block text-xs font-medium text-gray-700 dark:text-gray-300 mb-1">VegaOps Role</label>
            <select value={form.appRole} onChange={field('appRole')}
              className="w-full px-3 py-2 text-sm border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-800 text-gray-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-blue-500">
              <option value="IT_SUPPORT">IT Support</option>
              <option value="ADMIN">Admin</option>
              <option value="USER">User</option>
            </select>
          </div>
          <div>
            <label className="block text-xs font-medium text-gray-700 dark:text-gray-300 mb-1">Temp Password *</label>
            <input type="password" value={form.password} onChange={field('password')} placeholder="Must meet Azure AD complexity"
              className="w-full px-3 py-2 text-sm border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-800 text-gray-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-blue-500" />
          </div>
        </div>

        {form.password && <PasswordRequirements password={form.password} />}

        <label className="flex items-center gap-2 cursor-pointer select-none">
          <input type="checkbox" checked={form.forceChangePasswordNextSignIn} onChange={field('forceChangePasswordNextSignIn')}
            className="w-4 h-4 rounded border-gray-300 accent-blue-600" />
          <span className="text-xs text-gray-700 dark:text-gray-300">Force password change on first sign-in</span>
        </label>
      </div>

      {/* Footer */}
      <div className="flex items-center justify-end gap-2 px-6 py-4 border-t border-gray-100 dark:border-gray-800 shrink-0">
        <button
          onClick={onClose}
          className="px-4 py-2 text-sm font-medium text-gray-600 dark:text-gray-400 hover:bg-gray-100 dark:hover:bg-gray-800 rounded-lg transition-colors"
        >
          Cancel
        </button>
        <button
          onClick={handleSubmit}
          disabled={saving}
          className="flex items-center gap-2 px-4 py-2 text-sm font-medium bg-blue-600 hover:bg-blue-700 disabled:opacity-60 text-white rounded-lg transition-colors"
        >
          {saving && <span className="w-3.5 h-3.5 border-2 border-white/30 border-t-white rounded-full animate-spin" />}
          <CloudArrowUpIcon className="w-3.5 h-3.5" />
          Provision to Azure AD
        </button>
      </div>
    </Modal>
  );
}

// ─── Main Page ────────────────────────────────────────────────────────────────
export function Companies() {
  const { user } = useAuth();
  const { refreshCompanies } = useCompany();
  const { addNotification } = useNotifications();
  const userRole = user?.role || 'USER';

  const [companies, setCompanies] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [allAssets, setAllAssets] = useState([]);

  const [showAddDialog, setShowAddDialog] = useState(false);
  const [editTarget, setEditTarget] = useState(null);
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [adGroupLoadingSet, setAdGroupLoadingSet] = useState(new Set());
  const [linkAdGroupTarget, setLinkAdGroupTarget] = useState(null);

  const fetchCompanies = useCallback(async () => {
    setLoading(true);
    try {
      const res = await companyService.listCompanies();
      const data = res?.data;
      setCompanies(Array.isArray(data) ? data : []);
    } catch (err) {
      toast.error('Failed to load companies');
      setCompanies([]);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { fetchCompanies(); }, [fetchCompanies]);

  // Load all assets once (Redis-cached) to compute per-company device counts
  useEffect(() => {
    assetService.fetchAllAssets()
      .then((data) => setAllAssets(Array.isArray(data) ? data : []))
      .catch(() => {});
  }, []);

  // Map superOpsClientId → asset count
  const assetCountByClientId = useMemo(() => {
    const map = new Map();
    allAssets.forEach((a) => {
      if (a.superOpsClientId) {
        map.set(a.superOpsClientId, (map.get(a.superOpsClientId) || 0) + 1);
      }
    });
    return map;
  }, [allAssets]);

  const filtered = companies.filter((c) => {
    if (!search) return true;
    const q = search.toLowerCase();
    return (
      c.displayName?.toLowerCase().includes(q) ||
      c.name?.toLowerCase().includes(q) ||
      c.domain?.toLowerCase().includes(q) ||
      c.description?.toLowerCase().includes(q)
    );
  });

  const totalUsers = companies.reduce((sum, c) => sum + (c.userCount || 0), 0);
  const activeCount = companies.filter((c) => c.status === 'ACTIVE').length;
  const superOpsCount = companies.filter((c) => c.source === 'SUPEROPS').length;

  const handleCreate = async (form) => {
    try {
      await companyService.createCompany({
        name: form.name.toLowerCase().trim().replace(/\s+/g, '-'),
        displayName: form.displayName.trim(),
        domain: form.domain.trim() || null,
        description: form.description.trim() || null,
      });
      toast.success(`Company "${form.displayName}" created`);
      addNotification({ type: 'system', title: 'Company Created', message: `Company "${form.displayName}" was created successfully.`, priority: 'normal' });
      await fetchCompanies();
      refreshCompanies();
    } catch (err) {
      const msg = err.response?.data?.message || err.message || 'Failed to create company';
      toast.error(msg);
      throw err;
    }
  };

  const handleUpdate = async (form) => {
    try {
      await companyService.updateCompany(editTarget.id, {
        displayName: form.displayName.trim() || undefined,
        domain: form.domain.trim() || null,
        description: form.description.trim() || null,
      });
      toast.success('Company updated');
      addNotification({ type: 'system', title: 'Company Updated', message: `Company "${editTarget.displayName}" was updated.`, priority: 'normal' });
      await fetchCompanies();
      refreshCompanies();
    } catch (err) {
      const msg = err.response?.data?.message || err.message || 'Failed to update company';
      toast.error(msg);
      throw err;
    }
  };

  const handleDelete = async () => {
    try {
      await companyService.deleteCompany(deleteTarget.id);
      toast.success(`Company "${deleteTarget.displayName}" deleted`);
      addNotification({ type: 'warning', title: 'Company Deleted', message: `Company "${deleteTarget.displayName}" was permanently deleted.`, priority: 'high' });
      await fetchCompanies();
      refreshCompanies();
    } catch (err) {
      const msg = err.response?.data?.message || err.message || 'Failed to delete company';
      toast.error(msg);
      throw err;
    }
  };

  const isAdmin = ['ADMIN', 'SUPERADMIN'].includes(userRole);

  const handleCreateAdGroup = async (company) => {
    setAdGroupLoadingSet((prev) => new Set([...prev, company.id]));
    try {
      await companyService.createAdGroup(company.id);
      toast.success(`Azure AD group created for ${company.displayName}`);
      addNotification({ type: 'user', title: 'AD Group Created', message: `Azure AD group created for ${company.displayName}.`, priority: 'normal' });
      await fetchCompanies();
      refreshCompanies();
    } catch (err) {
      toast.error(err.response?.data?.message || err.message || 'Failed to create Azure AD group. Check app permissions.');
    } finally {
      setAdGroupLoadingSet((prev) => { const next = new Set(prev); next.delete(company.id); return next; });
    }
  };

  const handleLinkAdGroup = async (company, adGroupId) => {
    try {
      await companyService.linkAdGroup(company.id, adGroupId);
      toast.success(`Azure AD group linked to ${company.displayName}`);
      addNotification({ type: 'user', title: 'AD Group Linked', message: `Azure AD group linked to ${company.displayName}.`, priority: 'normal' });
      await fetchCompanies();
      refreshCompanies();
    } catch (err) {
      toast.error(err.response?.data?.message || err.message || 'Failed to link Azure AD group');
      throw err;
    }
  };

  const handleUnlinkAdGroup = async (company) => {
    try {
      await companyService.unlinkAdGroup(company.id);
      toast.success(`AD group unlinked from ${company.displayName}`);
      addNotification({ type: 'user', title: 'AD Group Unlinked', message: `Azure AD group unlinked from ${company.displayName}.`, priority: 'normal' });
      await fetchCompanies();
      refreshCompanies();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to unlink AD group');
    }
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between flex-wrap gap-4">
        <div>
          <Typography variant="h4" className="font-bold text-gray-900 dark:text-white">
            Companies
          </Typography>
          <Typography variant="small" className="text-gray-500 dark:text-gray-400 mt-0.5">
            Manage client organizations and their staff accounts
          </Typography>
        </div>
        <div className="flex items-center gap-2 flex-wrap">
          {isAdmin && (
            <Button
              size="sm"
              onClick={() => setShowAddDialog(true)}
              className="flex items-center gap-2 bg-cyan-600 hover:bg-cyan-700 text-white normal-case rounded-xl px-4 py-2 shadow-sm"
            >
              <PlusIcon className="w-4 h-4" />
              Add Company
            </Button>
          )}
        </div>
      </div>

      {/* Stats Bar */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        {[
          { label: 'Total Companies', value: companies.length, icon: BuildingOfficeIcon, color: 'text-cyan-600' },
          { label: 'Active', value: activeCount, icon: CheckCircleIcon, color: 'text-green-600' },
          { label: 'Total Staff Users', value: totalUsers, icon: UsersIcon, color: 'text-blue-600' },
          { label: 'From SuperOps', value: superOpsCount, icon: LinkIcon, color: 'text-indigo-600' },
        ].map(({ label, value, icon: Icon, color }) => (
          <div
            key={label}
            className="bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-800 rounded-2xl p-4 flex items-center gap-3 shadow-sm"
          >
            <div className={`p-2.5 rounded-xl bg-gray-50 dark:bg-gray-800 ${color}`}>
              <Icon className="w-5 h-5" />
            </div>
            <div>
              <Typography variant="h5" className="font-bold text-gray-900 dark:text-white leading-tight">
                {loading ? '—' : value}
              </Typography>
              <Typography variant="small" className="text-gray-500 dark:text-gray-400 text-xs">
                {label}
              </Typography>
            </div>
          </div>
        ))}
      </div>

      {/* Search */}
      <div className="flex items-center gap-2 max-w-xs">
        <div className="relative flex-1">
          <MagnifyingGlassIcon className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
          <input
            type="text"
            placeholder="Search companies..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full pl-9 pr-4 py-2 text-sm border border-gray-300 dark:border-gray-700 rounded-xl bg-white dark:bg-gray-900 text-gray-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-cyan-500"
          />
        </div>
      </div>

      {/* Company Grid */}
      {loading ? (
        <div className="flex items-center justify-center py-20 gap-3">
          <Spinner className="h-7 w-7" color="cyan" />
          <Typography className="text-gray-500">Loading companies...</Typography>
        </div>
      ) : filtered.length === 0 ? (
        <div className="flex flex-col items-center justify-center py-20">
          <BuildingOfficeIcon className="w-14 h-14 text-gray-300 dark:text-gray-600 mb-4" />
          <Typography variant="h6" className="text-gray-500 dark:text-gray-400">
            {search ? 'No companies match your search' : 'No companies yet'}
          </Typography>
          {isAdmin && !search && (
            <Button
              size="sm"
              onClick={() => setShowAddDialog(true)}
              className="mt-4 bg-cyan-600 text-white normal-case rounded-xl"
            >
              Add your first company
            </Button>
          )}
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
          {filtered.map((company) => (
            <CompanyCard
              key={company.id}
              company={company}
              onEdit={(c) => setEditTarget(c)}
              onDelete={(c) => setDeleteTarget(c)}
              onCreateAdGroup={handleCreateAdGroup}
              onLinkAdGroup={(c) => setLinkAdGroupTarget(c)}
              onUnlinkAdGroup={handleUnlinkAdGroup}
              adGroupLoading={adGroupLoadingSet.has(company.id)}
              userRole={userRole}
              assetCount={company.superOpsClientId ? (assetCountByClientId.get(company.superOpsClientId) || 0) : 0}
            />
          ))}
        </div>
      )}

      {/* Add Dialog */}
      <CompanyFormDialog
        open={showAddDialog}
        onClose={() => setShowAddDialog(false)}
        onSave={handleCreate}
        initial={null}
      />

      {/* Edit Dialog */}
      <CompanyFormDialog
        open={!!editTarget}
        onClose={() => setEditTarget(null)}
        onSave={handleUpdate}
        initial={editTarget}
      />

      {/* Delete Dialog */}
      <DeleteConfirmDialog
        open={!!deleteTarget}
        onClose={() => setDeleteTarget(null)}
        onConfirm={handleDelete}
        company={deleteTarget}
      />

      {/* Link AD Group Dialog */}
      <LinkAdGroupDialog
        open={!!linkAdGroupTarget}
        onClose={() => setLinkAdGroupTarget(null)}
        onLink={(groupId) => handleLinkAdGroup(linkAdGroupTarget, groupId)}
        company={linkAdGroupTarget}
      />
    </div>
  );
}

export default Companies;
