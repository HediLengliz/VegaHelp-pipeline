import React, { useState, useEffect, useCallback, useMemo } from "react";
import { useNavigate } from "react-router-dom";
import { Typography, Button, Spinner } from "@material-tailwind/react";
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
} from "@heroicons/react/24/solid";
import { companyService } from "@/services/companyService";
import { identityService } from "@/services/identityService";
import { assetService } from "@/services/assetService";
import { useCompany } from "@/contexts/CompanyContext";
import { useAuth } from "@/contexts/AuthContext";
import { useNotifications } from "@/contexts/NotificationContext";
import { toast } from "react-hot-toast";

// ─── Azure AD password complexity helper ──────────────────────────────────────
function checkPasswordComplexity(password) {
  if (!password || password.length < 8) return false;
  const checks = [
    /[A-Z]/.test(password),
    /[a-z]/.test(password),
    /[0-9]/.test(password),
    /[^A-Za-z0-9]/.test(password),
  ];
  return checks.filter(Boolean).length >= 3;
}

function PasswordRequirements({ password }) {
  const reqs = [
    { label: "At least 8 characters", met: password.length >= 8 },
    { label: "Uppercase (A–Z)", met: /[A-Z]/.test(password) },
    { label: "Lowercase (a–z)", met: /[a-z]/.test(password) },
    { label: "Number (0–9)", met: /[0-9]/.test(password) },
    { label: "Special char (!@#$…)", met: /[^A-Za-z0-9]/.test(password) },
  ];
  const metCount = reqs.filter((r) => r.met).length;
  return (
    <div className="mt-2 rounded-lg border border-gray-200 bg-gray-50 p-2 dark:border-gray-700 dark:bg-gray-800">
      <p className="mb-1 text-[10px] font-semibold text-gray-500 dark:text-gray-400">
        Azure AD: 8+ chars + 3 of 4 rules ({metCount}/5)
      </p>
      <div className="grid grid-cols-2 gap-0.5">
        {reqs.map(({ label, met }) => (
          <div
            key={label}
            className={`flex items-center gap-1 text-[10px] ${met ? "text-green-600 dark:text-green-400" : "text-gray-400"}`}
          >
            <span>{met ? "✓" : "○"}</span>
            <span>{label}</span>
          </div>
        ))}
      </div>
    </div>
  );
}

// ─── Lightweight Modal (replaces Material Tailwind Dialog — zero Framer Motion) ─
function Modal({ open, onClose, size = "sm", children }) {
  if (!open) return null;
  const widths = { xs: "max-w-sm", sm: "max-w-md", md: "max-w-lg" };
  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4"
      style={{ background: "rgba(0,0,0,0.45)" }}
      onClick={onClose}
    >
      <div
        className={`w-full rounded-2xl bg-white shadow-2xl dark:bg-gray-900 ${widths[size]} flex max-h-[92vh] flex-col overflow-hidden`}
        onClick={(e) => e.stopPropagation()}
      >
        {children}
      </div>
    </div>
  );
}

// ─── Status Badge ─────────────────────────────────────────────────────────────
function StatusBadge({ status }) {
  const isActive = status === "ACTIVE";
  return (
    <span
      className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-xs font-medium ${
        isActive
          ? "bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-400"
          : "bg-gray-100 text-gray-600 dark:bg-gray-800 dark:text-gray-400"
      }`}
    >
      {isActive ? (
        <CheckCircleIcon className="h-3 w-3" />
      ) : (
        <XCircleIcon className="h-3 w-3" />
      )}
      {isActive ? "Active" : "Inactive"}
    </span>
  );
}

// ─── User Status Badge ────────────────────────────────────────────────────────
function UserStatusBadge({ status }) {
  const colors = {
    ACTIVE:
      "bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-400",
    LOCKED: "bg-red-100 text-red-700 dark:bg-red-900/30 dark:text-red-400",
    DISABLED: "bg-gray-100 text-gray-600 dark:bg-gray-800 dark:text-gray-400",
    PASSWORD_EXPIRED:
      "bg-yellow-100 text-yellow-700 dark:bg-yellow-900/30 dark:text-yellow-400",
  };
  return (
    <span
      className={`inline-flex items-center rounded-full px-2 py-0.5 text-xs font-medium ${colors[status] || colors.DISABLED}`}
    >
      {status === "LOCKED" && <LockClosedIcon className="mr-1 h-3 w-3" />}
      {status}
    </span>
  );
}

// ─── Link AD Group Dialog ─────────────────────────────────────────────────────
function LinkAdGroupDialog({ open, onClose, onLink, company }) {
  const [groupId, setGroupId] = useState("");
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (open) setGroupId("");
  }, [open]);
  if (!company) return null;

  const handleLink = async () => {
    if (!groupId.trim()) {
      toast.error("Enter an Azure AD Group Object ID");
      return;
    }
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
      <div className="flex shrink-0 items-center gap-2 border-b border-gray-100 px-6 pb-4 pt-5 dark:border-gray-800">
        <ShieldCheckIcon className="h-5 w-5 text-blue-500" />
        <span className="text-base font-bold text-gray-900 dark:text-white">
          Link Azure AD Group
        </span>
      </div>
      <div className="flex flex-col gap-4 overflow-y-auto px-6 py-4">
        <p className="text-sm text-gray-600 dark:text-gray-300">
          Link an existing Azure AD security group to{" "}
          <strong>{company.displayName}</strong>. All currently AD-linked users
          will be added as members automatically.
        </p>
        <div className="rounded-xl border border-blue-200 bg-blue-50 p-3 dark:border-blue-800 dark:bg-blue-900/10">
          <p className="text-xs text-blue-800 dark:text-blue-400">
            <strong>Where to find the Object ID:</strong> Azure Portal → Azure
            Active Directory → Groups → click the group → copy the{" "}
            <strong>Object ID</strong> field.
          </p>
        </div>
        <div>
          <label className="mb-1 block text-xs font-medium text-gray-700 dark:text-gray-300">
            Azure AD Group Object ID *
          </label>
          <input
            type="text"
            value={groupId}
            onChange={(e) => setGroupId(e.target.value)}
            placeholder="xxxxxxxx-xxxx-xxxx-xxxx-xxxxxxxxxxxx"
            className="font-mono w-full rounded-lg border border-gray-300 bg-white px-3 py-2 text-sm text-gray-900 focus:outline-none focus:ring-2 focus:ring-blue-500 dark:border-gray-600 dark:bg-gray-800 dark:text-white"
          />
        </div>
      </div>
      <div className="flex shrink-0 items-center justify-end gap-2 border-t border-gray-100 px-6 py-4 dark:border-gray-800">
        <button
          onClick={onClose}
          className="rounded-lg px-4 py-2 text-sm font-medium text-gray-600 transition-colors hover:bg-gray-100 dark:text-gray-400 dark:hover:bg-gray-800"
        >
          Cancel
        </button>
        <button
          onClick={handleLink}
          disabled={saving || !groupId.trim()}
          className="flex items-center gap-2 rounded-lg bg-blue-600 px-4 py-2 text-sm font-medium text-white transition-colors hover:bg-blue-700 disabled:opacity-60"
        >
          {saving && (
            <span className="h-3.5 w-3.5 animate-spin rounded-full border-2 border-white/30 border-t-white" />
          )}
          <ShieldCheckIcon className="h-3.5 w-3.5" />
          Link Group
        </button>
      </div>
    </Modal>
  );
}

// ─── Company Card ─────────────────────────────────────────────────────────────
function CompanyCard({
  company,
  onEdit,
  onDelete,
  onCreateAdGroup,
  onLinkAdGroup,
  onUnlinkAdGroup,
  adGroupLoading,
  userRole,
  assetCount,
}) {
  const navigate = useNavigate();
  const isAdmin = ["ADMIN", "SUPERADMIN"].includes(userRole);
  const isSuperAdmin = userRole === "SUPERADMIN";

  const initials = company.displayName
    .split(" ")
    .map((w) => w[0])
    .join("")
    .slice(0, 2)
    .toUpperCase();

  return (
    <div className="flex flex-col overflow-hidden rounded-2xl border border-gray-200 bg-white shadow-sm transition-shadow duration-200 hover:shadow-md dark:border-gray-800 dark:bg-gray-900">
      {/* Card Header — click to view company detail */}
      <div
        className="flex cursor-pointer items-start gap-4 p-5 transition-colors hover:bg-gray-50 dark:hover:bg-gray-800/40"
        onClick={() => navigate(`/dashboard/companies/${company.id}`)}
      >
        <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-cyan-500 to-blue-600 text-sm font-bold text-white">
          {initials}
        </div>
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-2">
            <Typography
              variant="h6"
              className="text-sm font-semibold leading-tight text-gray-900 dark:text-white"
            >
              {company.displayName}
            </Typography>
            <StatusBadge status={company.status} />
            {company.source === "SUPEROPS" && (
              <span className="inline-flex items-center gap-1 rounded-full border border-indigo-200 bg-indigo-100 px-2 py-0.5 text-[10px] font-semibold text-indigo-700 dark:border-indigo-800 dark:bg-indigo-900/30 dark:text-indigo-400">
                <LinkIcon className="h-2.5 w-2.5" />
                SuperOps
              </span>
            )}
          </div>
          {company.domain && (
            <Typography
              variant="small"
              className="mt-0.5 text-xs text-gray-500 dark:text-gray-400"
            >
              {company.domain}
            </Typography>
          )}
          {company.description && (
            <Typography
              variant="small"
              className="mt-1 line-clamp-2 text-xs text-gray-400 dark:text-gray-500"
            >
              {company.description}
            </Typography>
          )}
        </div>
      </div>

      {/* Stats */}
      <div className="flex flex-wrap items-center gap-3 px-5 pb-3">
        <div className="flex items-center gap-1.5">
          <UsersIcon className="h-4 w-4 text-gray-400" />
          <Typography
            variant="small"
            className="text-xs font-medium text-gray-600 dark:text-gray-300"
          >
            {company.userCount} {company.userCount === 1 ? "user" : "users"}
          </Typography>
        </div>
        {assetCount > 0 && (
          <div className="flex items-center gap-1.5">
            <ComputerDesktopIcon className="h-4 w-4 text-gray-400" />
            <Typography
              variant="small"
              className="text-xs font-medium text-gray-600 dark:text-gray-300"
            >
              {assetCount} {assetCount === 1 ? "device" : "devices"}
            </Typography>
          </div>
        )}
        {company.adGroupId ? (
          <div className="flex items-center gap-1.5">
            <span className="inline-flex items-center gap-1 rounded-full bg-blue-100 px-2 py-0.5 text-xs font-medium text-blue-700 dark:bg-blue-900/30 dark:text-blue-400">
              <ShieldCheckIcon className="h-3 w-3" />
              AD Group
            </span>
            {isAdmin && (
              <button
                onClick={() => onUnlinkAdGroup(company)}
                title="Remove AD group link (does not delete the group in Azure AD)"
                className="px-1 text-xs text-gray-400 transition-colors hover:text-red-500 dark:hover:text-red-400"
              >
                ✕
              </button>
            )}
          </div>
        ) : (
          <div className="flex flex-wrap items-center gap-1.5">
            <span className="inline-flex items-center gap-1 rounded-full bg-gray-100 px-2 py-0.5 text-xs font-medium text-gray-500 dark:bg-gray-800 dark:text-gray-400">
              No AD Group
            </span>
            {isAdmin && (
              <>
                <button
                  disabled={adGroupLoading}
                  onClick={() => onCreateAdGroup(company)}
                  title="Create a new Azure AD security group for this company"
                  className="inline-flex items-center gap-1 rounded-full border border-cyan-200 bg-cyan-50 px-2 py-0.5 text-xs font-medium text-cyan-700 transition-colors hover:bg-cyan-100 disabled:opacity-40 dark:border-cyan-800 dark:bg-cyan-900/20 dark:text-cyan-400"
                >
                  {adGroupLoading ? (
                    <span className="h-2.5 w-2.5 animate-spin rounded-full border border-cyan-500 border-t-transparent" />
                  ) : (
                    <PlusIcon className="h-2.5 w-2.5" />
                  )}
                  Create
                </button>
                <button
                  onClick={() => onLinkAdGroup(company)}
                  title="Link an existing Azure AD group"
                  className="inline-flex items-center gap-1 rounded-full border border-gray-200 bg-gray-50 px-2 py-0.5 text-xs font-medium text-gray-600 transition-colors hover:bg-gray-100 dark:border-gray-700 dark:bg-gray-800 dark:text-gray-400"
                >
                  Link
                </button>
              </>
            )}
          </div>
        )}
      </div>

      {/* Actions */}
      <div className="flex flex-wrap items-center gap-2 border-t border-gray-100 bg-gray-50 px-4 py-3 dark:border-gray-800 dark:bg-gray-800/30">
        <Button
          size="sm"
          variant="filled"
          className="flex items-center gap-1.5 rounded-lg bg-cyan-600 px-3 py-1.5 text-xs normal-case text-white shadow-sm hover:bg-cyan-700"
          onClick={() => navigate(`/dashboard/companies/${company.id}`)}
        >
          <EyeIcon className="h-3.5 w-3.5" />
          Details
        </Button>
        <Button
          size="sm"
          variant="outlined"
          className="flex items-center gap-1.5 rounded-lg border-cyan-300 px-3 py-1.5 text-xs normal-case text-cyan-700 hover:bg-cyan-50 dark:border-cyan-700 dark:text-cyan-400 dark:hover:bg-cyan-900/20"
          onClick={(e) => {
            e.stopPropagation();
            navigate(`/dashboard/companies/${company.id}?tab=users`);
          }}
        >
          <UsersIcon className="h-3.5 w-3.5" />
          Users
        </Button>
        {isAdmin && (
          <Button
            size="sm"
            variant="text"
            className="flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs normal-case text-gray-600 hover:bg-gray-100 dark:text-gray-400 dark:hover:bg-gray-800"
            onClick={(e) => {
              e.stopPropagation();
              onEdit(company);
            }}
          >
            <PencilIcon className="h-3.5 w-3.5" />
            Edit
          </Button>
        )}
        {isSuperAdmin && (
          <Button
            size="sm"
            variant="text"
            className="ml-auto flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs normal-case text-red-500 hover:bg-red-50 dark:hover:bg-red-900/10"
            onClick={(e) => {
              e.stopPropagation();
              onDelete(company);
            }}
          >
            <TrashIcon className="h-3.5 w-3.5" />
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
  const [editForm, setEditForm] = useState({
    displayName: "",
    department: "",
    jobTitle: "",
  });
  const [saving, setSaving] = useState(false);

  // Delete user state
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleting, setDeleting] = useState(false);

  // Link existing user state
  const [showLinkUser, setShowLinkUser] = useState(false);
  const [unassigned, setUnassigned] = useState([]);
  const [loadingUnassigned, setLoadingUnassigned] = useState(false);
  const [linkSearch, setLinkSearch] = useState("");
  const [linking, setLinking] = useState(null); // userId being linked

  // Unlink user state
  const [unlinkTarget, setUnlinkTarget] = useState(null);
  const [unlinking, setUnlinking] = useState(false);

  const loadUsers = useCallback(() => {
    let active = true;
    setLoading(true);
    companyService
      .getCompanyUsers(company.id)
      .then((res) => {
        if (!active) return;
        const data = res?.data;
        setUsers(Array.isArray(data) ? data : []);
      })
      .catch((err) => {
        if (!active) return;
        const msg =
          err?.response?.data?.message ||
          err?.message ||
          "Failed to load users";
        toast.error(`Failed to load company users: ${msg}`);
        setUsers([]);
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [company.id]);

  useEffect(() => {
    loadUsers();
  }, [loadUsers]);

  const handleOpenEdit = (user) => {
    setEditTarget(user);
    setEditForm({
      displayName: user.displayName || "",
      department: user.department || "",
      jobTitle: user.jobTitle || "",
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
      addNotification({
        type: "user",
        title: "User Updated",
        message: `${editTarget.displayName || editTarget.username} profile was updated.`,
        priority: "normal",
      });
      setEditTarget(null);
      loadUsers();
    } catch (err) {
      toast.error(
        err.response?.data?.message || err.message || "Failed to update user",
      );
    } finally {
      setSaving(false);
    }
  };

  const handleConfirmDelete = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      await identityService.deleteIdentityUser(deleteTarget.id);
      toast.success(
        `${deleteTarget.displayName || deleteTarget.username} deleted`,
      );
      addNotification({
        type: "warning",
        title: "User Deleted",
        message: `${deleteTarget.displayName || deleteTarget.username} was permanently deleted from ${company.displayName}.`,
        priority: "high",
      });
      setDeleteTarget(null);
      loadUsers();
    } catch (err) {
      toast.error(
        err.response?.data?.message || err.message || "Failed to delete user",
      );
    } finally {
      setDeleting(false);
    }
  };

  const openLinkUser = () => {
    setShowLinkUser(true);
    setLinkSearch("");
    setLoadingUnassigned(true);
    companyService
      .getUnassignedUsers()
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
      toast.error(
        err.response?.data?.message || err.message || "Failed to link user",
      );
    } finally {
      setLinking(null);
    }
  };

  const handleConfirmUnlink = async () => {
    if (!unlinkTarget) return;
    setUnlinking(true);
    try {
      await companyService.removeUser(company.id, unlinkTarget.id);
      toast.success(
        `${unlinkTarget.displayName || unlinkTarget.username} unlinked from ${company.displayName}`,
      );
      setUnlinkTarget(null);
      loadUsers();
    } catch (err) {
      toast.error(
        err.response?.data?.message || err.message || "Failed to unlink user",
      );
    } finally {
      setUnlinking(false);
    }
  };

  const filteredUnassigned = unassigned.filter((u) => {
    const q = linkSearch.toLowerCase();
    return (
      (u.displayName || "").toLowerCase().includes(q) ||
      (u.username || "").toLowerCase().includes(q) ||
      (u.email || "").toLowerCase().includes(q) ||
      (u.department || "").toLowerCase().includes(q)
    );
  });

  return (
    <div className="mt-6 overflow-hidden rounded-2xl border border-gray-200 bg-white shadow-sm dark:border-gray-800 dark:bg-gray-900">
      <div className="flex items-center justify-between border-b border-gray-100 px-6 py-4 dark:border-gray-800">
        <div>
          <Typography
            variant="h6"
            className="text-sm font-semibold text-gray-900 dark:text-white"
          >
            {company.displayName} — Staff
          </Typography>
          <Typography variant="small" className="text-xs text-gray-500">
            {users.length} {users.length === 1 ? "user" : "users"} ·{" "}
            {users.filter((u) => u.adLinked).length} linked to Azure AD
          </Typography>
        </div>
        <div className="flex items-center gap-2">
          <button
            onClick={openLinkUser}
            className="border-sky-300 dark:border-sky-700 text-sky-700 dark:text-sky-400 hover:bg-sky-50 dark:hover:bg-sky-900/20 flex items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-medium transition-colors"
          >
            <UserPlusIcon className="h-3.5 w-3.5" />
            Link User
          </button>
          <Button
            size="sm"
            variant="outlined"
            onClick={() => setShowProvision(true)}
            className="flex items-center gap-1.5 rounded-lg border-blue-300 px-3 py-1.5 text-xs normal-case text-blue-700 hover:bg-blue-50 dark:border-blue-700 dark:text-blue-400 dark:hover:bg-blue-900/20"
          >
            <CloudArrowUpIcon className="h-3.5 w-3.5" />
            Add to Azure AD
          </Button>
          <button
            onClick={onClose}
            className="rounded-lg p-1.5 transition-colors hover:bg-gray-100 dark:hover:bg-gray-800"
          >
            <ChevronUpIcon className="h-4 w-4 text-gray-500" />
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
      <Modal
        open={!!editTarget}
        onClose={() => !saving && setEditTarget(null)}
        size="sm"
      >
        <div className="flex shrink-0 items-center gap-2 border-b border-gray-100 px-6 pb-4 pt-5 dark:border-gray-800">
          <PencilIcon className="h-5 w-5 text-cyan-500" />
          <span className="text-base font-bold text-gray-900 dark:text-white">
            Edit User
          </span>
        </div>
        <div className="flex flex-col gap-4 overflow-y-auto px-6 py-4">
          <p className="text-sm text-gray-500 dark:text-gray-400">
            Editing{" "}
            <strong className="text-gray-800 dark:text-gray-200">
              {editTarget?.displayName || editTarget?.username}
            </strong>
          </p>
          <div>
            <label className="mb-1 block text-xs font-medium text-gray-700 dark:text-gray-300">
              Display Name
            </label>
            <input
              type="text"
              value={editForm.displayName}
              onChange={(e) =>
                setEditForm((f) => ({ ...f, displayName: e.target.value }))
              }
              placeholder="Full name"
              className="w-full rounded-lg border border-gray-300 bg-white px-3 py-2 text-sm text-gray-900 focus:outline-none focus:ring-2 focus:ring-cyan-500 dark:border-gray-600 dark:bg-gray-800 dark:text-white"
            />
          </div>
          <div>
            <label className="mb-1 block text-xs font-medium text-gray-700 dark:text-gray-300">
              Job Title
            </label>
            <input
              type="text"
              value={editForm.jobTitle}
              onChange={(e) =>
                setEditForm((f) => ({ ...f, jobTitle: e.target.value }))
              }
              placeholder="e.g. IT Specialist"
              className="w-full rounded-lg border border-gray-300 bg-white px-3 py-2 text-sm text-gray-900 focus:outline-none focus:ring-2 focus:ring-cyan-500 dark:border-gray-600 dark:bg-gray-800 dark:text-white"
            />
          </div>
          <div>
            <label className="mb-1 block text-xs font-medium text-gray-700 dark:text-gray-300">
              Department
            </label>
            <input
              type="text"
              value={editForm.department}
              onChange={(e) =>
                setEditForm((f) => ({ ...f, department: e.target.value }))
              }
              placeholder="e.g. Engineering"
              className="w-full rounded-lg border border-gray-300 bg-white px-3 py-2 text-sm text-gray-900 focus:outline-none focus:ring-2 focus:ring-cyan-500 dark:border-gray-600 dark:bg-gray-800 dark:text-white"
            />
          </div>
        </div>
        <div className="flex shrink-0 items-center justify-end gap-2 border-t border-gray-100 px-6 py-4 dark:border-gray-800">
          <button
            onClick={() => setEditTarget(null)}
            disabled={saving}
            className="rounded-lg px-4 py-2 text-sm font-medium text-gray-600 transition-colors hover:bg-gray-100 disabled:opacity-50 dark:text-gray-400 dark:hover:bg-gray-800"
          >
            Cancel
          </button>
          <button
            onClick={handleSaveEdit}
            disabled={saving}
            className="flex items-center gap-2 rounded-lg bg-cyan-600 px-4 py-2 text-sm font-medium text-white transition-colors hover:bg-cyan-700 disabled:opacity-60"
          >
            {saving && (
              <span className="h-3.5 w-3.5 animate-spin rounded-full border-2 border-white/30 border-t-white" />
            )}
            Save Changes
          </button>
        </div>
      </Modal>

      {/* Delete User Modal */}
      <Modal
        open={!!deleteTarget}
        onClose={() => !deleting && setDeleteTarget(null)}
        size="xs"
      >
        <div className="flex shrink-0 items-center gap-2 border-b border-gray-100 px-6 pb-4 pt-5 dark:border-gray-800">
          <TrashIcon className="h-5 w-5 text-red-500" />
          <span className="text-base font-bold text-gray-900 dark:text-white">
            Delete User
          </span>
        </div>
        <div className="px-6 py-4">
          <p className="text-sm text-gray-600 dark:text-gray-300">
            Are you sure you want to delete{" "}
            <strong>
              {deleteTarget?.displayName || deleteTarget?.username}
            </strong>
            ?
          </p>
          <div className="mt-3 rounded-xl border border-red-200 bg-red-50 p-3 dark:border-red-800 dark:bg-red-900/10">
            <p className="text-xs text-red-700 dark:text-red-400">
              This action cannot be undone. The user account will be permanently
              removed.
            </p>
          </div>
        </div>
        <div className="flex shrink-0 items-center justify-end gap-2 border-t border-gray-100 px-6 py-4 dark:border-gray-800">
          <button
            onClick={() => setDeleteTarget(null)}
            disabled={deleting}
            className="rounded-lg px-4 py-2 text-sm font-medium text-gray-600 transition-colors hover:bg-gray-100 disabled:opacity-50 dark:text-gray-400 dark:hover:bg-gray-800"
          >
            Cancel
          </button>
          <button
            onClick={handleConfirmDelete}
            disabled={deleting}
            className="flex items-center gap-2 rounded-lg bg-red-600 px-4 py-2 text-sm font-medium text-white transition-colors hover:bg-red-700 disabled:opacity-60"
          >
            {deleting && (
              <span className="h-3.5 w-3.5 animate-spin rounded-full border-2 border-white/30 border-t-white" />
            )}
            <TrashIcon className="h-3.5 w-3.5" />
            Delete
          </button>
        </div>
      </Modal>

      {/* Unlink User Confirm Modal */}
      <Modal
        open={!!unlinkTarget}
        onClose={() => !unlinking && setUnlinkTarget(null)}
        size="xs"
      >
        <div className="flex shrink-0 items-center gap-2 border-b border-gray-100 px-6 pb-4 pt-5 dark:border-gray-800">
          <LinkIcon className="h-5 w-5 text-orange-500" />
          <span className="text-base font-bold text-gray-900 dark:text-white">
            Unlink User
          </span>
        </div>
        <div className="px-6 py-4">
          <p className="text-sm text-gray-600 dark:text-gray-300">
            Remove{" "}
            <strong>
              {unlinkTarget?.displayName || unlinkTarget?.username}
            </strong>{" "}
            from <strong>{company.displayName}</strong>?
          </p>
          <div className="mt-3 rounded-xl border border-orange-200 bg-orange-50 p-3 dark:border-orange-800 dark:bg-orange-900/10">
            <p className="text-xs text-orange-700 dark:text-orange-400">
              The user account is not deleted — they will just no longer be
              associated with this company.
            </p>
          </div>
        </div>
        <div className="flex shrink-0 items-center justify-end gap-2 border-t border-gray-100 px-6 py-4 dark:border-gray-800">
          <button
            onClick={() => setUnlinkTarget(null)}
            disabled={unlinking}
            className="rounded-lg px-4 py-2 text-sm font-medium text-gray-600 transition-colors hover:bg-gray-100 disabled:opacity-50 dark:text-gray-400 dark:hover:bg-gray-800"
          >
            Cancel
          </button>
          <button
            onClick={handleConfirmUnlink}
            disabled={unlinking}
            className="flex items-center gap-2 rounded-lg bg-orange-600 px-4 py-2 text-sm font-medium text-white transition-colors hover:bg-orange-700 disabled:opacity-60"
          >
            {unlinking && (
              <span className="h-3.5 w-3.5 animate-spin rounded-full border-2 border-white/30 border-t-white" />
            )}
            Unlink
          </button>
        </div>
      </Modal>

      {/* Link Existing User Modal */}
      <Modal
        open={showLinkUser}
        onClose={() => setShowLinkUser(false)}
        size="md"
      >
        <div className="flex shrink-0 items-center gap-2 border-b border-gray-100 px-6 pb-4 pt-5 dark:border-gray-800">
          <UserPlusIcon className="text-sky-500 h-5 w-5" />
          <div>
            <span className="text-base font-bold text-gray-900 dark:text-white">
              Link Existing User
            </span>
            <p className="mt-0.5 text-xs text-gray-500 dark:text-gray-400">
              Assign a registered app user to{" "}
              <strong>{company.displayName}</strong>
            </p>
          </div>
        </div>

        <div className="shrink-0 px-6 pb-2 pt-4">
          <div className="relative">
            <MagnifyingGlassIcon className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-gray-400" />
            <input
              type="text"
              placeholder="Search by name, email, or department…"
              value={linkSearch}
              onChange={(e) => setLinkSearch(e.target.value)}
              className="focus:ring-sky-500 w-full rounded-xl border border-gray-200 bg-white py-2 pl-9 pr-4 text-sm text-gray-900 placeholder-gray-400 focus:outline-none focus:ring-2 dark:border-gray-700 dark:bg-gray-800 dark:text-gray-100 dark:placeholder-gray-500"
            />
          </div>
        </div>

        <div className="max-h-80 overflow-y-auto px-6 py-3">
          {loadingUnassigned ? (
            <div className="flex items-center justify-center gap-2 py-8">
              <Spinner className="h-5 w-5" color="blue" />
              <span className="text-sm text-gray-500">
                Loading unassigned users…
              </span>
            </div>
          ) : filteredUnassigned.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-8 text-center">
              <UsersIcon className="mb-2 h-8 w-8 text-gray-300 dark:text-gray-600" />
              <p className="text-sm text-gray-500 dark:text-gray-400">
                {unassigned.length === 0
                  ? "All registered users are already assigned to a company."
                  : "No users match your search."}
              </p>
            </div>
          ) : (
            <div className="flex flex-col gap-1">
              {filteredUnassigned.map((u) => (
                <div
                  key={u.id}
                  className="group flex items-center justify-between rounded-xl px-3 py-2.5 transition-colors hover:bg-gray-50 dark:hover:bg-gray-800/50"
                >
                  <div className="flex min-w-0 items-center gap-3">
                    <div className="from-sky-400 to-sky-600 flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-gradient-to-br text-xs font-bold text-white">
                      {(u.displayName || u.username || "?")[0].toUpperCase()}
                    </div>
                    <div className="min-w-0">
                      <p className="truncate text-sm font-medium text-gray-900 dark:text-gray-100">
                        {u.displayName || u.username}
                      </p>
                      <p className="truncate text-xs text-gray-500 dark:text-gray-400">
                        {u.email}
                      </p>
                      {u.department && (
                        <p className="text-[11px] text-gray-400 dark:text-gray-500">
                          {u.department}
                        </p>
                      )}
                    </div>
                  </div>
                  <button
                    onClick={() =>
                      handleLinkUser(u.id, u.displayName || u.username)
                    }
                    disabled={linking === u.id}
                    className="bg-sky-600 hover:bg-sky-700 ml-3 flex shrink-0 items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-medium text-white transition-colors disabled:opacity-60"
                  >
                    {linking === u.id ? (
                      <span className="h-3.5 w-3.5 animate-spin rounded-full border-2 border-white/30 border-t-white" />
                    ) : (
                      <LinkIcon className="h-3 w-3" />
                    )}
                    Link
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="flex shrink-0 justify-end border-t border-gray-100 px-6 py-4 dark:border-gray-800">
          <button
            onClick={() => setShowLinkUser(false)}
            className="rounded-lg px-4 py-2 text-sm font-medium text-gray-600 transition-colors hover:bg-gray-100 dark:text-gray-400 dark:hover:bg-gray-800"
          >
            Close
          </button>
        </div>
      </Modal>

      {loading ? (
        <div className="flex items-center justify-center gap-2 py-10">
          <Spinner className="h-5 w-5" color="cyan" />
          <Typography variant="small" className="text-gray-500">
            Loading users...
          </Typography>
        </div>
      ) : users.length === 0 ? (
        <div className="flex flex-col items-center justify-center px-4 py-12">
          <UsersIcon className="mb-3 h-10 w-10 text-gray-300 dark:text-gray-600" />
          <Typography
            variant="h6"
            className="text-sm text-gray-500 dark:text-gray-400"
          >
            No users registered
          </Typography>
          <Typography
            variant="small"
            className="mb-4 mt-1 text-center text-xs text-gray-400"
          >
            Provision users to Azure AD to get started with identity management.
          </Typography>
          <Button
            size="sm"
            onClick={() => setShowProvision(true)}
            className="flex items-center gap-1.5 rounded-lg bg-blue-600 px-4 py-2 text-xs normal-case text-white hover:bg-blue-700"
          >
            <CloudArrowUpIcon className="h-3.5 w-3.5" />
            Provision first user to Azure AD
          </Button>
        </div>
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="bg-gray-50 dark:bg-gray-800/50">
              <tr>
                {[
                  "User",
                  "Department",
                  "Job Title",
                  "Status",
                  "MFA",
                  "AD Link",
                  "Actions",
                ].map((h) => (
                  <th
                    key={h}
                    className="whitespace-nowrap px-4 py-3 text-xs font-semibold uppercase tracking-wider text-gray-500 dark:text-gray-400"
                  >
                    {h}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100 dark:divide-gray-800">
              {users.map((user) => (
                <tr
                  key={user.id}
                  className="transition-colors hover:bg-gray-50 dark:hover:bg-gray-800/30"
                >
                  <td className="px-4 py-3">
                    <div className="flex items-center gap-3">
                      <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-gray-400 to-gray-500 text-xs font-bold text-white">
                        {(user.displayName ||
                          user.username ||
                          "?")[0].toUpperCase()}
                      </div>
                      <div>
                        <Typography
                          variant="small"
                          className="text-xs font-semibold leading-tight text-gray-900 dark:text-white"
                        >
                          {user.displayName || user.username}
                        </Typography>
                        <Typography
                          variant="small"
                          className="text-[11px] text-gray-500 dark:text-gray-400"
                        >
                          {user.email}
                        </Typography>
                      </div>
                    </div>
                  </td>
                  <td className="px-4 py-3">
                    <Typography
                      variant="small"
                      className="text-xs text-gray-600 dark:text-gray-300"
                    >
                      {user.department || "—"}
                    </Typography>
                  </td>
                  <td className="px-4 py-3">
                    <Typography
                      variant="small"
                      className="text-xs text-gray-600 dark:text-gray-300"
                    >
                      {user.jobTitle || "—"}
                    </Typography>
                  </td>
                  <td className="px-4 py-3">
                    <UserStatusBadge status={user.status} />
                  </td>
                  <td className="px-4 py-3">
                    <span
                      className={`inline-flex items-center rounded-full px-2 py-0.5 text-xs font-medium ${
                        user.mfaEnabled
                          ? "bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-400"
                          : "bg-gray-100 text-gray-500 dark:bg-gray-800 dark:text-gray-400"
                      }`}
                    >
                      {user.mfaEnabled ? (
                        <>
                          <ShieldCheckIcon className="mr-1 h-3 w-3" />
                          On
                        </>
                      ) : (
                        "Off"
                      )}
                    </span>
                  </td>
                  <td className="px-4 py-3">
                    <span
                      className={`inline-flex items-center rounded-full px-2 py-0.5 text-xs font-medium ${
                        user.adLinked
                          ? "bg-blue-100 text-blue-700 dark:bg-blue-900/30 dark:text-blue-400"
                          : "bg-gray-100 text-gray-500 dark:bg-gray-800 dark:text-gray-400"
                      }`}
                    >
                      {user.adLinked ? "Linked" : "Not linked"}
                    </span>
                  </td>
                  <td className="px-4 py-3">
                    <div className="flex items-center gap-1">
                      <button
                        onClick={() => navigate(`/dashboard/user/${user.id}`)}
                        className="flex items-center gap-1 rounded-lg px-2.5 py-1.5 text-xs font-medium text-cyan-700 transition-colors hover:bg-cyan-50 dark:text-cyan-400 dark:hover:bg-cyan-900/20"
                        title="View profile"
                      >
                        <EyeIcon className="h-3.5 w-3.5" />
                        View
                      </button>
                      <button
                        onClick={() => handleOpenEdit(user)}
                        className="flex items-center gap-1 rounded-lg px-2.5 py-1.5 text-xs font-medium text-gray-600 transition-colors hover:bg-gray-100 dark:text-gray-400 dark:hover:bg-gray-800"
                        title="Edit user"
                      >
                        <PencilIcon className="h-3.5 w-3.5" />
                        Edit
                      </button>
                      {!user.adLinked && (
                        <button
                          onClick={() => setShowProvision(true)}
                          title="Provision this user to Azure AD"
                          className="flex items-center gap-1 rounded-lg px-2 py-1.5 text-xs font-medium text-blue-600 transition-colors hover:bg-blue-50 dark:text-blue-400 dark:hover:bg-blue-900/20"
                        >
                          <CloudArrowUpIcon className="h-3.5 w-3.5" />
                        </button>
                      )}
                      <button
                        onClick={() => setUnlinkTarget(user)}
                        className="flex items-center gap-1 rounded-lg px-2.5 py-1.5 text-xs font-medium text-orange-600 transition-colors hover:bg-orange-50 dark:text-orange-400 dark:hover:bg-orange-900/20"
                        title="Unlink user from this company"
                      >
                        <LinkIcon className="h-3.5 w-3.5" />
                        Unlink
                      </button>
                      <button
                        onClick={() => setDeleteTarget(user)}
                        className="flex items-center gap-1 rounded-lg px-2.5 py-1.5 text-xs font-medium text-red-600 transition-colors hover:bg-red-50 dark:text-red-400 dark:hover:bg-red-900/20"
                        title="Delete user permanently"
                      >
                        <TrashIcon className="h-3.5 w-3.5" />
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
  const isEdit = !!initial;
  const [step, setStep] = useState(1);
  const [form, setForm] = useState({
    name: "",
    displayName: "",
    domain: "",
    description: "",
    azureTenantId: "",
    azureClientId: "",
    azureClientSecret: "",
  });
  const [saving, setSaving] = useState(false);
  const [testing, setTesting] = useState(false);
  const [azureOk, setAzureOk] = useState(null); // null=untested, true/false
  const [fetchingUsers, setFetchingUsers] = useState(false);
  const [azureUsers, setAzureUsers] = useState([]);
  const [selectedUsers, setSelectedUsers] = useState(new Set());

  const totalSteps = isEdit ? 1 : 4;

  useEffect(() => {
    if (open) {
      setStep(1);
      setAzureOk(null);
      setAzureUsers([]);
      setSelectedUsers(new Set());
      if (initial) {
        setForm({
          name: initial.name || "",
          displayName: initial.displayName || "",
          domain: initial.domain || "",
          description: initial.description || "",
          azureTenantId: "",
          azureClientId: "",
          azureClientSecret: "",
        });
      } else {
        setForm({
          name: "",
          displayName: "",
          domain: "",
          description: "",
          azureTenantId: "",
          azureClientId: "",
          azureClientSecret: "",
        });
      }
    }
  }, [initial, open]);

  const handleChange = (field) => (e) =>
    setForm((f) => ({ ...f, [field]: e.target.value }));

  const handleTestConnection = async () => {
    if (
      !form.azureTenantId.trim() ||
      !form.azureClientId.trim() ||
      !form.azureClientSecret.trim()
    ) {
      toast.error("Fill in all three Azure AD fields to test");
      return;
    }
    setTesting(true);
    try {
      const res = await companyService.testAzureConnection(
        form.azureTenantId.trim(),
        form.azureClientId.trim(),
        form.azureClientSecret.trim(),
      );
      const ok = res.data?.success;
      setAzureOk(ok);
      toast[ok ? "success" : "error"](
        ok ? "Connection successful!" : "Connection failed — check credentials",
      );
    } catch {
      setAzureOk(false);
      toast.error("Connection test failed");
    } finally {
      setTesting(false);
    }
  };

  const handleFetchUsers = async (companyId) => {
    setFetchingUsers(true);
    try {
      const res = await companyService.fetchAzureUsers(companyId);
      const users = res.data || [];
      setAzureUsers(users);
      setSelectedUsers(new Set(users.map((u) => u.azureId)));
    } catch {
      toast.error("Failed to fetch users from Azure AD");
    } finally {
      setFetchingUsers(false);
    }
  };

  const toggleUser = (azureId) => {
    setSelectedUsers((prev) => {
      const next = new Set(prev);
      next.has(azureId) ? next.delete(azureId) : next.add(azureId);
      return next;
    });
  };

  const handleNext = async () => {
    if (step === 1) {
      if (!form.displayName.trim()) {
        toast.error("Display name is required");
        return;
      }
      if (!isEdit && !form.name.trim()) {
        toast.error("Company ID is required");
        return;
      }
      setStep(2);
    } else if (step === 2) {
      // Create company first, then fetch users in step 3
      setSaving(true);
      try {
        const created = await onSave(form);
        if (created && form.azureTenantId.trim()) {
          setStep(3);
          handleFetchUsers(created.id);
        } else {
          onClose(); // No Azure creds — skip to done
        }
      } catch {
        // error toasted in parent
      } finally {
        setSaving(false);
      }
    } else if (step === 3) {
      setStep(4);
    } else if (step === 4) {
      onClose();
    }
  };

  const handleBack = () => setStep((s) => Math.max(1, s - 1));

  const handleSaveEdit = async () => {
    if (!form.displayName.trim()) {
      toast.error("Display name is required");
      return;
    }
    setSaving(true);
    try {
      await onSave(form);
      onClose();
    } catch {
    } finally {
      setSaving(false);
    }
  };

  const inputCls =
    "w-full rounded-lg border border-gray-300 bg-white px-3 py-2 text-sm text-gray-900 focus:outline-none focus:ring-2 focus:ring-cyan-500 dark:border-gray-600 dark:bg-gray-800 dark:text-white";
  const labelCls =
    "mb-1 block text-xs font-medium text-gray-700 dark:text-gray-300";

  return (
    <Modal open={open} onClose={onClose} size={step === 3 ? "md" : "sm"}>
      {/* Header with step indicator */}
      <div className="flex shrink-0 items-center gap-2 border-b border-gray-100 px-6 pb-4 pt-5 dark:border-gray-800">
        <BuildingOfficeIcon className="h-5 w-5 text-cyan-500" />
        <span className="text-base font-bold text-gray-900 dark:text-white">
          {isEdit
            ? "Edit Company"
            : step === 1
              ? "Step 1: Company Info"
              : step === 2
                ? "Step 2: Azure AD Setup"
                : step === 3
                  ? "Step 3: Import Users"
                  : "Step 4: Review"}
        </span>
        {!isEdit && (
          <span className="ml-auto text-xs text-gray-400">
            {step}/{totalSteps}
          </span>
        )}
      </div>

      {/* Body */}
      <div className="flex flex-col gap-4 overflow-y-auto px-6 py-4">
        {/* ── Step 1: Company Info ── */}
        {step === 1 && (
          <>
            {!isEdit && (
              <div>
                <label className={labelCls}>Company ID (slug) *</label>
                <input
                  type="text"
                  value={form.name}
                  onChange={handleChange("name")}
                  placeholder="e.g. acme-corp"
                  className={inputCls}
                />
                <p className="mt-1 text-[11px] text-gray-400">
                  Lowercase, no spaces. Unique identifier.
                </p>
              </div>
            )}
            <div>
              <label className={labelCls}>Display Name *</label>
              <input
                type="text"
                value={form.displayName}
                onChange={handleChange("displayName")}
                placeholder="e.g. Acme Corporation"
                className={inputCls}
              />
            </div>
            <div>
              <label className={labelCls}>Domain</label>
              <input
                type="text"
                value={form.domain}
                onChange={handleChange("domain")}
                placeholder="e.g. acme.com"
                className={inputCls}
              />
            </div>
            <div>
              <label className={labelCls}>Description</label>
              <textarea
                value={form.description}
                onChange={handleChange("description")}
                placeholder="Brief description..."
                rows={2}
                className={inputCls + " resize-none"}
              />
            </div>
          </>
        )}

        {/* ── Step 2: Azure AD Credentials ── */}
        {step === 2 && (
          <>
            <div className="rounded-xl border border-blue-200 bg-blue-50 p-3 dark:border-blue-800 dark:bg-blue-900/10">
              <p className="text-xs text-blue-800 dark:text-blue-400">
                Enter the client's Azure AD app registration credentials to
                fetch their users. You can skip this step if the company doesn't
                have Azure AD.
              </p>
            </div>
            <div>
              <label className={labelCls}>Azure AD Tenant ID</label>
              <input
                type="text"
                value={form.azureTenantId}
                onChange={handleChange("azureTenantId")}
                placeholder="xxxxxxxx-xxxx-xxxx-xxxx-xxxxxxxxxxxx"
                className={inputCls + " font-mono"}
              />
            </div>
            <div>
              <label className={labelCls}>Azure AD Client ID</label>
              <input
                type="text"
                value={form.azureClientId}
                onChange={handleChange("azureClientId")}
                placeholder="xxxxxxxx-xxxx-xxxx-xxxx-xxxxxxxxxxxx"
                className={inputCls + " font-mono"}
              />
            </div>
            <div>
              <label className={labelCls}>Azure AD Client Secret</label>
              <input
                type="password"
                value={form.azureClientSecret}
                onChange={handleChange("azureClientSecret")}
                placeholder="Enter client secret..."
                className={inputCls + " font-mono"}
              />
            </div>
            <button
              onClick={handleTestConnection}
              disabled={testing}
              className="flex items-center justify-center gap-2 rounded-lg border border-cyan-300 bg-cyan-50 px-4 py-2 text-sm font-medium text-cyan-700 transition-colors hover:bg-cyan-100 disabled:opacity-60 dark:border-cyan-800 dark:bg-cyan-900/20 dark:text-cyan-400"
            >
              {testing ? (
                <span className="h-4 w-4 animate-spin rounded-full border-2 border-cyan-500/30 border-t-cyan-500" />
              ) : (
                <ShieldCheckIcon className="h-4 w-4" />
              )}
              Test Connection
            </button>
            {azureOk === true && (
              <div className="flex items-center gap-2 rounded-lg bg-green-50 p-2 text-xs text-green-700 dark:bg-green-900/20 dark:text-green-400">
                <CheckCircleIcon className="h-4 w-4" /> Connection successful
              </div>
            )}
            {azureOk === false && (
              <div className="flex items-center gap-2 rounded-lg bg-red-50 p-2 text-xs text-red-700 dark:bg-red-900/20 dark:text-red-400">
                <XCircleIcon className="h-4 w-4" /> Connection failed — verify
                credentials
              </div>
            )}
          </>
        )}

        {/* ── Step 3: Import Users ── */}
        {step === 3 && (
          <>
            {fetchingUsers ? (
              <div className="flex flex-col items-center gap-3 py-8">
                <Spinner className="h-8 w-8 text-cyan-500" />
                <p className="text-sm text-gray-500">
                  Fetching users from Azure AD...
                </p>
              </div>
            ) : azureUsers.length === 0 ? (
              <div className="py-8 text-center text-sm text-gray-500">
                No users found in the company's Azure AD tenant.
              </div>
            ) : (
              <>
                <div className="flex items-center justify-between">
                  <p className="text-xs text-gray-500">
                    {azureUsers.length} users found — {selectedUsers.size}{" "}
                    selected
                  </p>
                  <button
                    onClick={() =>
                      setSelectedUsers(
                        selectedUsers.size === azureUsers.length
                          ? new Set()
                          : new Set(azureUsers.map((u) => u.azureId)),
                      )
                    }
                    className="text-xs text-cyan-600 hover:underline"
                  >
                    {selectedUsers.size === azureUsers.length
                      ? "Deselect all"
                      : "Select all"}
                  </button>
                </div>
                <div className="max-h-64 overflow-y-auto rounded-lg border border-gray-200 dark:border-gray-700">
                  {azureUsers.map((u) => (
                    <label
                      key={u.azureId}
                      className="flex cursor-pointer items-center gap-3 border-b border-gray-100 px-3 py-2 transition-colors last:border-b-0 hover:bg-gray-50 dark:border-gray-800 dark:hover:bg-gray-800/50"
                    >
                      <input
                        type="checkbox"
                        checked={selectedUsers.has(u.azureId)}
                        onChange={() => toggleUser(u.azureId)}
                        className="h-4 w-4 rounded border-gray-300 text-cyan-600 focus:ring-cyan-500"
                      />
                      <div className="min-w-0 flex-1">
                        <p className="truncate text-sm font-medium text-gray-900 dark:text-white">
                          {u.displayName}
                        </p>
                        <p className="truncate text-xs text-gray-500">
                          {u.email || u.userPrincipalName}
                        </p>
                      </div>
                      <div className="flex flex-col items-end gap-0.5">
                        {u.department && (
                          <span className="text-[10px] text-gray-400">
                            {u.department}
                          </span>
                        )}
                        {u.onPremisesSyncEnabled && (
                          <span className="rounded-full bg-yellow-100 px-1.5 py-0.5 text-[9px] font-medium text-yellow-700 dark:bg-yellow-900/30 dark:text-yellow-400">
                            On-Prem Sync
                          </span>
                        )}
                      </div>
                    </label>
                  ))}
                </div>
              </>
            )}
          </>
        )}

        {/* ── Step 4: Review ── */}
        {step === 4 && (
          <>
            <div className="rounded-xl border border-gray-200 bg-gray-50 p-4 dark:border-gray-700 dark:bg-gray-800">
              <p className="mb-2 text-xs font-semibold text-gray-500">
                Company
              </p>
              <p className="text-sm font-medium text-gray-900 dark:text-white">
                {form.displayName}
              </p>
              {form.domain && (
                <p className="text-xs text-gray-500">{form.domain}</p>
              )}
            </div>
            <div className="rounded-xl border border-gray-200 bg-gray-50 p-4 dark:border-gray-700 dark:bg-gray-800">
              <p className="mb-2 text-xs font-semibold text-gray-500">
                Azure AD
              </p>
              {form.azureTenantId ? (
                <p className="text-sm text-green-600 dark:text-green-400">
                  Connected — Tenant: {form.azureTenantId.slice(0, 8)}...
                </p>
              ) : (
                <p className="text-sm text-gray-400">No Azure AD configured</p>
              )}
            </div>
            <div className="rounded-xl border border-gray-200 bg-gray-50 p-4 dark:border-gray-700 dark:bg-gray-800">
              <p className="mb-2 text-xs font-semibold text-gray-500">
                Users to import
              </p>
              <p className="text-sm font-medium text-gray-900 dark:text-white">
                {selectedUsers.size} users selected
              </p>
            </div>
          </>
        )}
      </div>

      {/* Footer */}
      <div className="flex shrink-0 items-center justify-between border-t border-gray-100 px-6 py-4 dark:border-gray-800">
        <div>
          {!isEdit && step > 1 && step < 4 && (
            <button
              onClick={handleBack}
              className="rounded-lg px-4 py-2 text-sm font-medium text-gray-600 transition-colors hover:bg-gray-100 dark:text-gray-400 dark:hover:bg-gray-800"
            >
              Back
            </button>
          )}
        </div>
        <div className="flex items-center gap-2">
          <button
            onClick={onClose}
            className="rounded-lg px-4 py-2 text-sm font-medium text-gray-600 transition-colors hover:bg-gray-100 dark:text-gray-400 dark:hover:bg-gray-800"
          >
            Cancel
          </button>
          {isEdit ? (
            <button
              onClick={handleSaveEdit}
              disabled={saving}
              className="flex items-center gap-2 rounded-lg bg-cyan-600 px-4 py-2 text-sm font-medium text-white transition-colors hover:bg-cyan-700 disabled:opacity-60"
            >
              {saving && (
                <span className="h-3.5 w-3.5 animate-spin rounded-full border-2 border-white/30 border-t-white" />
              )}
              Save Changes
            </button>
          ) : step === 2 && !form.azureTenantId.trim() ? (
            <button
              onClick={handleNext}
              disabled={saving}
              className="flex items-center gap-2 rounded-lg bg-cyan-600 px-4 py-2 text-sm font-medium text-white transition-colors hover:bg-cyan-700 disabled:opacity-60"
            >
              {saving && (
                <span className="h-3.5 w-3.5 animate-spin rounded-full border-2 border-white/30 border-t-white" />
              )}
              Skip & Create
            </button>
          ) : step === 4 ? (
            <button
              onClick={handleNext}
              className="flex items-center gap-2 rounded-lg bg-green-600 px-4 py-2 text-sm font-medium text-white transition-colors hover:bg-green-700"
            >
              <CheckCircleIcon className="h-4 w-4" /> Done
            </button>
          ) : (
            <button
              onClick={handleNext}
              disabled={saving}
              className="flex items-center gap-2 rounded-lg bg-cyan-600 px-4 py-2 text-sm font-medium text-white transition-colors hover:bg-cyan-700 disabled:opacity-60"
            >
              {saving && (
                <span className="h-3.5 w-3.5 animate-spin rounded-full border-2 border-white/30 border-t-white" />
              )}
              {step === 2 ? "Create & Fetch Users" : "Next"}
            </button>
          )}
        </div>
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
      <div className="flex shrink-0 items-center gap-2 border-b border-gray-100 px-6 pb-4 pt-5 dark:border-gray-800">
        <TrashIcon className="h-5 w-5 text-red-500" />
        <span className="text-base font-bold text-gray-900 dark:text-white">
          Delete Company
        </span>
      </div>

      {/* Body */}
      <div className="px-6 py-4">
        <p className="text-sm text-gray-600 dark:text-gray-300">
          Are you sure you want to delete <strong>{company.displayName}</strong>
          ?
        </p>
        <div className="mt-3 rounded-xl border border-yellow-200 bg-yellow-50 p-3 dark:border-yellow-800 dark:bg-yellow-900/10">
          <p className="text-xs text-yellow-800 dark:text-yellow-400">
            This removes the company record only. Users assigned to this company
            will have their company field cleared — they will not be deleted.
          </p>
        </div>
      </div>

      {/* Footer */}
      <div className="flex shrink-0 items-center justify-end gap-2 border-t border-gray-100 px-6 py-4 dark:border-gray-800">
        <button
          onClick={onClose}
          className="rounded-lg px-4 py-2 text-sm font-medium text-gray-600 transition-colors hover:bg-gray-100 dark:text-gray-400 dark:hover:bg-gray-800"
        >
          Cancel
        </button>
        <button
          onClick={handleConfirm}
          disabled={deleting}
          className="flex items-center gap-2 rounded-lg bg-red-600 px-4 py-2 text-sm font-medium text-white transition-colors hover:bg-red-700 disabled:opacity-60"
        >
          {deleting && (
            <span className="h-3.5 w-3.5 animate-spin rounded-full border-2 border-white/30 border-t-white" />
          )}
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
  const [tenantDomain, setTenantDomain] = useState("veganext.com");
  const [form, setForm] = useState({
    firstName: "",
    lastName: "",
    username: "",
    jobTitle: "",
    department: "",
    appRole: "IT_SUPPORT",
    password: "",
    forceChangePasswordNextSignIn: true,
  });
  const [saving, setSaving] = useState(false);

  const upnPreview = form.username.trim()
    ? `${form.username.trim().toLowerCase().replace(/\s+/g, ".")}@${tenantDomain}`
    : "";

  // Fetch the configured Azure AD tenant domain when dialog opens
  useEffect(() => {
    if (open) {
      setForm({
        firstName: "",
        lastName: "",
        username: "",
        jobTitle: "",
        department: "",
        appRole: "IT_SUPPORT",
        password: "",
        forceChangePasswordNextSignIn: true,
      });
      identityService
        .getTenantDomain()
        .then((d) => {
          if (d) setTenantDomain(d);
        })
        .catch(() => {}); // keep default 'veganext.com'
    }
  }, [open]);

  const field = (key) => (e) =>
    setForm((f) => ({
      ...f,
      [key]: e.target.type === "checkbox" ? e.target.checked : e.target.value,
    }));

  const handleSubmit = async () => {
    if (!form.firstName.trim() || !form.lastName.trim()) {
      toast.error("First and last name required");
      return;
    }
    if (!form.username.trim()) {
      toast.error("Username is required");
      return;
    }
    if (!form.password || !checkPasswordComplexity(form.password)) {
      toast.error(
        "Password must be 8+ chars with uppercase, lowercase, number, and special character (Azure AD requirement)",
      );
      return;
    }
    if (!company?.id) {
      toast.error("No company selected");
      return;
    }

    setSaving(true);
    try {
      const displayName = `${form.firstName.trim()} ${form.lastName.trim()}`;
      const mailNickname = form.username
        .trim()
        .toLowerCase()
        .replace(/\s+/g, ".");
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
        toast.error(result?.message || "Provisioning failed");
      }
    } catch (err) {
      toast.error(
        err.response?.data?.message ||
          err.message ||
          "Failed to provision user",
      );
    } finally {
      setSaving(false);
    }
  };

  if (!company) return null;

  return (
    <Modal open={open} onClose={onClose} size="md">
      {/* Header */}
      <div className="flex shrink-0 items-center gap-3 border-b border-gray-100 px-6 pb-4 pt-5 dark:border-gray-800">
        <div className="rounded-lg bg-blue-50 p-2 dark:bg-blue-900/20">
          <CloudArrowUpIcon className="h-5 w-5 text-blue-600 dark:text-blue-400" />
        </div>
        <div>
          <p className="text-base font-bold text-gray-900 dark:text-white">
            Provision User to Azure AD
          </p>
          <p className="text-xs text-gray-500 dark:text-gray-400">
            {company.displayName}
          </p>
        </div>
      </div>

      {/* Body */}
      <div className="flex flex-col gap-4 overflow-y-auto px-6 py-4">
        {/* Info banner — explains tenant domain vs company domain */}
        <div className="rounded-xl border border-blue-200 bg-blue-50 p-3 dark:border-blue-800 dark:bg-blue-900/10">
          <p className="text-xs text-blue-800 dark:text-blue-400">
            Creates the user in your Azure AD tenant (
            <strong>@{tenantDomain}</strong>) and registers them in VegaOps
            under <strong>{company.displayName}</strong>.
            {company.domain && company.domain !== tenantDomain && (
              <span className="mt-1 block text-blue-600 dark:text-blue-300">
                Note: the company domain (<em>{company.domain}</em>) is a
                VegaOps label only — Azure AD requires the verified tenant
                domain <em>@{tenantDomain}</em>.
              </span>
            )}
          </p>
        </div>

        <div className="grid grid-cols-2 gap-3">
          <div>
            <label className="mb-1 block text-xs font-medium text-gray-700 dark:text-gray-300">
              First Name *
            </label>
            <input
              type="text"
              value={form.firstName}
              onChange={field("firstName")}
              placeholder="Alice"
              className="w-full rounded-lg border border-gray-300 bg-white px-3 py-2 text-sm text-gray-900 focus:outline-none focus:ring-2 focus:ring-blue-500 dark:border-gray-600 dark:bg-gray-800 dark:text-white"
            />
          </div>
          <div>
            <label className="mb-1 block text-xs font-medium text-gray-700 dark:text-gray-300">
              Last Name *
            </label>
            <input
              type="text"
              value={form.lastName}
              onChange={field("lastName")}
              placeholder="Johnson"
              className="w-full rounded-lg border border-gray-300 bg-white px-3 py-2 text-sm text-gray-900 focus:outline-none focus:ring-2 focus:ring-blue-500 dark:border-gray-600 dark:bg-gray-800 dark:text-white"
            />
          </div>
        </div>

        <div>
          <label className="mb-1 block text-xs font-medium text-gray-700 dark:text-gray-300">
            Username *{" "}
            <span className="font-normal text-gray-400">
              (builds the Azure AD UPN)
            </span>
          </label>
          <input
            type="text"
            value={form.username}
            onChange={field("username")}
            placeholder="alice.johnson"
            className="w-full rounded-lg border border-gray-300 bg-white px-3 py-2 text-sm text-gray-900 focus:outline-none focus:ring-2 focus:ring-blue-500 dark:border-gray-600 dark:bg-gray-800 dark:text-white"
          />
          {upnPreview && (
            <p className="font-mono mt-1 text-xs text-blue-600 dark:text-blue-400">
              UPN: {upnPreview}
            </p>
          )}
        </div>

        <div className="grid grid-cols-2 gap-3">
          <div>
            <label className="mb-1 block text-xs font-medium text-gray-700 dark:text-gray-300">
              Job Title
            </label>
            <input
              type="text"
              value={form.jobTitle}
              onChange={field("jobTitle")}
              placeholder="e.g. IT Specialist"
              className="w-full rounded-lg border border-gray-300 bg-white px-3 py-2 text-sm text-gray-900 focus:outline-none focus:ring-2 focus:ring-blue-500 dark:border-gray-600 dark:bg-gray-800 dark:text-white"
            />
          </div>
          <div>
            <label className="mb-1 block text-xs font-medium text-gray-700 dark:text-gray-300">
              Department
            </label>
            <input
              type="text"
              value={form.department}
              onChange={field("department")}
              placeholder="e.g. Engineering"
              className="w-full rounded-lg border border-gray-300 bg-white px-3 py-2 text-sm text-gray-900 focus:outline-none focus:ring-2 focus:ring-blue-500 dark:border-gray-600 dark:bg-gray-800 dark:text-white"
            />
          </div>
        </div>

        <div className="grid grid-cols-2 gap-3">
          <div>
            <label className="mb-1 block text-xs font-medium text-gray-700 dark:text-gray-300">
              VegaOps Role
            </label>
            <select
              value={form.appRole}
              onChange={field("appRole")}
              className="w-full rounded-lg border border-gray-300 bg-white px-3 py-2 text-sm text-gray-900 focus:outline-none focus:ring-2 focus:ring-blue-500 dark:border-gray-600 dark:bg-gray-800 dark:text-white"
            >
              <option value="IT_SUPPORT">IT Support</option>
              <option value="ADMIN">Admin</option>
            </select>
          </div>
          <div>
            <label className="mb-1 block text-xs font-medium text-gray-700 dark:text-gray-300">
              Temp Password *
            </label>
            <input
              type="password"
              value={form.password}
              onChange={field("password")}
              placeholder="Must meet Azure AD complexity"
              className="w-full rounded-lg border border-gray-300 bg-white px-3 py-2 text-sm text-gray-900 focus:outline-none focus:ring-2 focus:ring-blue-500 dark:border-gray-600 dark:bg-gray-800 dark:text-white"
            />
          </div>
        </div>

        {form.password && <PasswordRequirements password={form.password} />}

        <label className="flex cursor-pointer select-none items-center gap-2">
          <input
            type="checkbox"
            checked={form.forceChangePasswordNextSignIn}
            onChange={field("forceChangePasswordNextSignIn")}
            className="h-4 w-4 rounded border-gray-300 accent-blue-600"
          />
          <span className="text-xs text-gray-700 dark:text-gray-300">
            Force password change on first sign-in
          </span>
        </label>
      </div>

      {/* Footer */}
      <div className="flex shrink-0 items-center justify-end gap-2 border-t border-gray-100 px-6 py-4 dark:border-gray-800">
        <button
          onClick={onClose}
          className="rounded-lg px-4 py-2 text-sm font-medium text-gray-600 transition-colors hover:bg-gray-100 dark:text-gray-400 dark:hover:bg-gray-800"
        >
          Cancel
        </button>
        <button
          onClick={handleSubmit}
          disabled={saving}
          className="flex items-center gap-2 rounded-lg bg-blue-600 px-4 py-2 text-sm font-medium text-white transition-colors hover:bg-blue-700 disabled:opacity-60"
        >
          {saving && (
            <span className="h-3.5 w-3.5 animate-spin rounded-full border-2 border-white/30 border-t-white" />
          )}
          <CloudArrowUpIcon className="h-3.5 w-3.5" />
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
  const userRole = user?.role || "IT_SUPPORT";

  const [companies, setCompanies] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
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
      toast.error("Failed to load companies");
      setCompanies([]);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchCompanies();
  }, [fetchCompanies]);

  // Load all assets once (Redis-cached) to compute per-company device counts
  useEffect(() => {
    assetService
      .fetchAllAssets()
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
  const activeCount = companies.filter((c) => c.status === "ACTIVE").length;
  const superOpsCount = companies.filter((c) => c.source === "SUPEROPS").length;

  const handleCreate = async (form) => {
    try {
      const res = await companyService.createCompany({
        name: form.name.toLowerCase().trim().replace(/\s+/g, "-"),
        displayName: form.displayName.trim(),
        domain: form.domain.trim() || null,
        description: form.description.trim() || null,
        azureTenantId: form.azureTenantId?.trim() || null,
        azureClientId: form.azureClientId?.trim() || null,
        azureClientSecret: form.azureClientSecret?.trim() || null,
      });
      toast.success(`Company "${form.displayName}" created`);
      addNotification({
        type: "system",
        title: "Company Created",
        message: `Company "${form.displayName}" was created successfully.`,
        priority: "normal",
      });
      await fetchCompanies();
      refreshCompanies();
      return res.data; // Return created company for wizard step 3
    } catch (err) {
      const msg =
        err.response?.data?.message ||
        err.message ||
        "Failed to create company";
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
      toast.success("Company updated");
      addNotification({
        type: "system",
        title: "Company Updated",
        message: `Company "${editTarget.displayName}" was updated.`,
        priority: "normal",
      });
      await fetchCompanies();
      refreshCompanies();
    } catch (err) {
      const msg =
        err.response?.data?.message ||
        err.message ||
        "Failed to update company";
      toast.error(msg);
      throw err;
    }
  };

  const handleDelete = async () => {
    try {
      await companyService.deleteCompany(deleteTarget.id);
      toast.success(`Company "${deleteTarget.displayName}" deleted`);
      addNotification({
        type: "warning",
        title: "Company Deleted",
        message: `Company "${deleteTarget.displayName}" was permanently deleted.`,
        priority: "high",
      });
      await fetchCompanies();
      refreshCompanies();
    } catch (err) {
      const msg =
        err.response?.data?.message ||
        err.message ||
        "Failed to delete company";
      toast.error(msg);
      throw err;
    }
  };

  const isAdmin = ["ADMIN", "SUPERADMIN"].includes(userRole);

  const handleCreateAdGroup = async (company) => {
    setAdGroupLoadingSet((prev) => new Set([...prev, company.id]));
    try {
      await companyService.createAdGroup(company.id);
      toast.success(`Azure AD group created for ${company.displayName}`);
      addNotification({
        type: "user",
        title: "AD Group Created",
        message: `Azure AD group created for ${company.displayName}.`,
        priority: "normal",
      });
      await fetchCompanies();
      refreshCompanies();
    } catch (err) {
      toast.error(
        err.response?.data?.message ||
          err.message ||
          "Failed to create Azure AD group. Check app permissions.",
      );
    } finally {
      setAdGroupLoadingSet((prev) => {
        const next = new Set(prev);
        next.delete(company.id);
        return next;
      });
    }
  };

  const handleLinkAdGroup = async (company, adGroupId) => {
    try {
      await companyService.linkAdGroup(company.id, adGroupId);
      toast.success(`Azure AD group linked to ${company.displayName}`);
      addNotification({
        type: "user",
        title: "AD Group Linked",
        message: `Azure AD group linked to ${company.displayName}.`,
        priority: "normal",
      });
      await fetchCompanies();
      refreshCompanies();
    } catch (err) {
      toast.error(
        err.response?.data?.message ||
          err.message ||
          "Failed to link Azure AD group",
      );
      throw err;
    }
  };

  const handleUnlinkAdGroup = async (company) => {
    try {
      await companyService.unlinkAdGroup(company.id);
      toast.success(`AD group unlinked from ${company.displayName}`);
      addNotification({
        type: "user",
        title: "AD Group Unlinked",
        message: `Azure AD group unlinked from ${company.displayName}.`,
        priority: "normal",
      });
      await fetchCompanies();
      refreshCompanies();
    } catch (err) {
      toast.error(err.response?.data?.message || "Failed to unlink AD group");
    }
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <Typography
            variant="h4"
            className="font-bold text-gray-900 dark:text-white"
          >
            Companies
          </Typography>
          <Typography
            variant="small"
            className="mt-0.5 text-gray-500 dark:text-gray-400"
          >
            Manage client organizations and their staff accounts
          </Typography>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          {isAdmin && (
            <Button
              size="sm"
              onClick={() => setShowAddDialog(true)}
              className="flex items-center gap-2 rounded-xl bg-cyan-600 px-4 py-2 normal-case text-white shadow-sm hover:bg-cyan-700"
            >
              <PlusIcon className="h-4 w-4" />
              Add Company
            </Button>
          )}
        </div>
      </div>

      {/* Stats Bar */}
      <div className="grid grid-cols-2 gap-4 md:grid-cols-4">
        {[
          {
            label: "Total Companies",
            value: companies.length,
            icon: BuildingOfficeIcon,
            color: "text-cyan-600",
          },
          {
            label: "Active",
            value: activeCount,
            icon: CheckCircleIcon,
            color: "text-green-600",
          },
          {
            label: "Total Staff Users",
            value: totalUsers,
            icon: UsersIcon,
            color: "text-blue-600",
          },
          {
            label: "From SuperOps",
            value: superOpsCount,
            icon: LinkIcon,
            color: "text-indigo-600",
          },
        ].map(({ label, value, icon: Icon, color }) => (
          <div
            key={label}
            className="flex items-center gap-3 rounded-2xl border border-gray-200 bg-white p-4 shadow-sm dark:border-gray-800 dark:bg-gray-900"
          >
            <div
              className={`rounded-xl bg-gray-50 p-2.5 dark:bg-gray-800 ${color}`}
            >
              <Icon className="h-5 w-5" />
            </div>
            <div>
              <Typography
                variant="h5"
                className="font-bold leading-tight text-gray-900 dark:text-white"
              >
                {loading ? "—" : value}
              </Typography>
              <Typography
                variant="small"
                className="text-xs text-gray-500 dark:text-gray-400"
              >
                {label}
              </Typography>
            </div>
          </div>
        ))}
      </div>

      {/* Search */}
      <div className="flex max-w-xs items-center gap-2">
        <div className="relative flex-1">
          <MagnifyingGlassIcon className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-gray-400" />
          <input
            type="text"
            placeholder="Search companies..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full rounded-xl border border-gray-300 bg-white py-2 pl-9 pr-4 text-sm text-gray-900 focus:outline-none focus:ring-2 focus:ring-cyan-500 dark:border-gray-700 dark:bg-gray-900 dark:text-white"
          />
        </div>
      </div>

      {/* Company Grid */}
      {loading ? (
        <div className="flex items-center justify-center gap-3 py-20">
          <Spinner className="h-7 w-7" color="cyan" />
          <Typography className="text-gray-500">
            Loading companies...
          </Typography>
        </div>
      ) : filtered.length === 0 ? (
        <div className="flex flex-col items-center justify-center py-20">
          <BuildingOfficeIcon className="mb-4 h-14 w-14 text-gray-300 dark:text-gray-600" />
          <Typography variant="h6" className="text-gray-500 dark:text-gray-400">
            {search ? "No companies match your search" : "No companies yet"}
          </Typography>
          {isAdmin && !search && (
            <Button
              size="sm"
              onClick={() => setShowAddDialog(true)}
              className="mt-4 rounded-xl bg-cyan-600 normal-case text-white"
            >
              Add your first company
            </Button>
          )}
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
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
              assetCount={
                company.superOpsClientId
                  ? assetCountByClientId.get(company.superOpsClientId) || 0
                  : 0
              }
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
