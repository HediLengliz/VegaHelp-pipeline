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
    resetPassword,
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

  const [resetPasswordDialogOpen, setResetPasswordDialogOpen] = useState(false);
  const [userToResetPassword, setUserToResetPassword] = useState(null);
  const [requirePasswordChange, setRequirePasswordChange] = useState(true);
  const [resettingPassword, setResettingPassword] = useState(false);
  const [generatedPassword, setGeneratedPassword] = useState(null);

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

  useEffect(() => {
    setMounted(true);
  }, []);

  // Auto-refresh every 30 seconds
  useEffect(() => {
    const interval = setInterval(() => {
      refreshUsers();
    }, 30000);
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
    setUserToResetPassword(user);
    setRequirePasswordChange(true);
    setGeneratedPassword(null);
    setResetPasswordDialogOpen(true);
  }, []);

  const handleConfirmResetPassword = useCallback(async () => {
    if (!userToResetPassword) return;
    setResettingPassword(true);
    try {
      const result = await resetPassword(
        userToResetPassword.id,
        userToResetPassword.username || userToResetPassword.email || userToResetPassword.id,
        null,
        requirePasswordChange
      );
      if (result?.temporaryPassword) {
        setGeneratedPassword(result.temporaryPassword);
        addNotification({ type: 'user', title: 'Password Reset', message: `Password reset for "${userToResetPassword.username}". Temporary password generated.`, priority: 'normal' });
      } else {
        addNotification({ type: 'user', title: 'Password Reset', message: `Password reset for "${userToResetPassword.username}" completed.`, priority: 'normal' });
        setResetPasswordDialogOpen(false);
        setUserToResetPassword(null);
      }
    } catch (error) {
      console.error("Failed to reset password:", error);
      // Surface the backend error message to the user
      const errMsg = error?.response?.data?.message || error?.message || 'Password reset failed.';
      const isNotLinked = errMsg.toLowerCase().includes('no azure ad link') || errMsg.toLowerCase().includes('link ad account');
      toast.error(
        isNotLinked
          ? `${userToResetPassword.username} is not linked to Azure AD. Use "Link AD Account" from the Actions menu first.`
          : errMsg,
        { duration: 6000 }
      );
    } finally {
      setResettingPassword(false);
    }
  }, [userToResetPassword, requirePasswordChange, resetPassword, addNotification]);

  const handleClosePasswordDialog = useCallback(() => {
    setResetPasswordDialogOpen(false);
    setUserToResetPassword(null);
    setGeneratedPassword(null);
  }, []);

  const handleLinkAd = useCallback((user) => {
    setSelectedUserForAd(user);
    setLinkAdDialogOpen(true);
  }, []);

  const handleUnlinkAd = useCallback((user) => {
    setSelectedUserForAd(user);
    setUnlinkAdDialogOpen(true);
  }, []);

  const handleAdOperationSuccess = useCallback(() => {
    refreshUsers();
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

  // Filter to staff accounts (Admins & IT Support)
  const STAFF_ROLES = ['ADMIN', 'SUPERADMIN', 'IT_SUPPORT', 'ROLE_ADMIN', 'ROLE_SUPERADMIN', 'ROLE_IT_SUPPORT'];
  const staffUsers = users?.filter(u => {
    const role = (u.role || '').toUpperCase();
    return STAFF_ROLES.some(r => role.includes(r.replace('ROLE_', '')));
  }) || users || [];

  // Calculate statistics from staff user data
  const stats = {
    total: staffUsers?.length || 0,
    enabled: staffUsers?.filter(u => u.enabled !== false)?.length || 0,
    disabled: staffUsers?.filter(u => u.enabled === false)?.length || 0,
    emailVerified: staffUsers?.filter(u => u.emailVerified)?.length || 0,
    mfaEnabled: staffUsers?.filter(u => u.mfaEnabled)?.length || 0,
    recentUsers: staffUsers?.filter(u => {
      const created = u.createdTimestamp ? new Date(u.createdTimestamp) : null;
      const weekAgo = new Date();
      weekAgo.setDate(weekAgo.getDate() - 7);
      return created && created > weekAgo;
    })?.length || 0,
  };

  // Role distribution data
  const roleDistribution = staffUsers?.reduce((acc, user) => {
    const roles = user.role?.split(",") || ["USER"];
    roles.forEach(role => {
      const cleanRole = role.trim();
      acc[cleanRole] = (acc[cleanRole] || 0) + 1;
    });
    return acc;
  }, {});

  const roleData = Object.entries(roleDistribution || {})
    .map(([name, value]) => ({
      name: name.replace("ROLE_", ""),
      value,
      color: name.includes("ADMIN") ? COLORS.danger :
             name.includes("MANAGER") ? COLORS.warning :
             name.includes("TECH") ? COLORS.info : COLORS.success
    }))
    .sort((a, b) => b.value - a.value);

  // User status data for pie chart
  const statusData = [
    { name: "Active", value: stats.enabled, color: COLORS.success },
    { name: "Disabled", value: stats.disabled, color: COLORS.danger },
  ].filter(item => item.value > 0);

  // MFA status data
  const mfaData = [
    { name: "MFA Enabled", value: stats.mfaEnabled, color: COLORS.primary },
    { name: "MFA Disabled", value: stats.total - stats.mfaEnabled, color: COLORS.warning },
  ].filter(item => item.value > 0);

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
          subtitle={`${stats.recentUsers} new this week`}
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
          title="Email Verified"
          value={stats.emailVerified}
          icon={ShieldCheckIcon}
          color={COLORS.info}
          subtitle={`${Math.round((stats.emailVerified / Math.max(stats.total, 1)) * 100)}% verified`}
          delay={300}
        />
        <StatCard
          title="MFA Enabled"
          value={stats.mfaEnabled}
          icon={LockClosedIcon}
          color={COLORS.purple}
          subtitle={`${Math.round((stats.mfaEnabled / Math.max(stats.total, 1)) * 100)}% secured`}
          delay={400}
        />
      </div>

      {/* Charts Section */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* User Status Distribution */}
        <GlassCard className={`transition-all duration-500 ${mounted ? "opacity-100 translate-y-0" : "opacity-0 translate-y-4"}`}>
          <div className="p-6 border-b border-gray-200 dark:border-gray-800">
            <Typography variant="h6" className="font-bold text-gray-900 dark:text-white flex items-center gap-2">
              <div className="w-1 h-5 rounded-full" style={{ backgroundColor: COLORS.success }} />
              Account Status
            </Typography>
          </div>
          <div className="p-6">
            <ResponsiveContainer width="100%" height={200}>
              <PieChart>
                <Pie
                  data={statusData}
                  cx="50%"
                  cy="50%"
                  innerRadius={50}
                  outerRadius={80}
                  paddingAngle={4}
                  dataKey="value"
                >
                  {statusData.map((entry, index) => (
                    <Cell key={`cell-${index}`} fill={entry.color} strokeWidth={0} />
                  ))}
                </Pie>
                <RechartsTooltip content={<CustomTooltip />} />
                <Legend
                  verticalAlign="bottom"
                  height={36}
                  iconType="circle"
                  formatter={(value) => <span className="text-gray-600 dark:text-gray-400 text-xs">{value}</span>}
                />
              </PieChart>
            </ResponsiveContainer>
          </div>
        </GlassCard>

        {/* Role Distribution */}
        <GlassCard className={`transition-all duration-500 ${mounted ? "opacity-100 translate-y-0" : "opacity-0 translate-y-4"}`}>
          <div className="p-6 border-b border-gray-200 dark:border-gray-800">
            <Typography variant="h6" className="font-bold text-gray-900 dark:text-white flex items-center gap-2">
              <div className="w-1 h-5 rounded-full" style={{ backgroundColor: COLORS.warning }} />
              Role Distribution
            </Typography>
          </div>
          <div className="p-6">
            <ResponsiveContainer width="100%" height={200}>
              <BarChart data={roleData} layout="vertical">
                <CartesianGrid strokeDasharray="3 3" stroke="rgba(100, 116, 139, 0.15)" horizontal={false} />
                <XAxis type="number" hide />
                <YAxis
                  type="category"
                  dataKey="name"
                  stroke="#64748b"
                  fontSize={11}
                  tickLine={false}
                  axisLine={false}
                  width={60}
                />
                <RechartsTooltip content={<CustomTooltip />} />
                <Bar dataKey="value" radius={[0, 4, 4, 0]} barSize={20}>
                  {roleData.map((entry, index) => (
                    <Cell key={`cell-${index}`} fill={entry.color} />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        </GlassCard>

        {/* Security Overview */}
        <GlassCard className={`transition-all duration-500 ${mounted ? "opacity-100 translate-y-0" : "opacity-0 translate-y-4"}`}>
          <div className="p-6 border-b border-gray-200 dark:border-gray-800">
            <Typography variant="h6" className="font-bold text-gray-900 dark:text-white flex items-center gap-2">
              <div className="w-1 h-5 rounded-full" style={{ backgroundColor: COLORS.purple }} />
              Security Status
            </Typography>
          </div>
          <div className="p-6">
            <ResponsiveContainer width="100%" height={200}>
              <PieChart>
                <Pie
                  data={mfaData}
                  cx="50%"
                  cy="50%"
                  innerRadius={50}
                  outerRadius={80}
                  paddingAngle={4}
                  dataKey="value"
                >
                  {mfaData.map((entry, index) => (
                    <Cell key={`cell-${index}`} fill={entry.color} strokeWidth={0} />
                  ))}
                </Pie>
                <RechartsTooltip content={<CustomTooltip />} />
                <Legend
                  verticalAlign="bottom"
                  height={36}
                  iconType="circle"
                  formatter={(value) => <span className="text-gray-600 dark:text-gray-400 text-xs">{value}</span>}
                />
              </PieChart>
            </ResponsiveContainer>
          </div>
        </GlassCard>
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

      {/* Reset Password Dialog */}
      <Dialog
        open={resetPasswordDialogOpen}
        handler={() => !resettingPassword && handleClosePasswordDialog()}
        size="sm"
      >
        <DialogHeader className="flex items-center gap-3 text-purple-600">
          <KeyIcon className="w-6 h-6" />
          {generatedPassword ? "Password Generated" : "Reset Password"}
        </DialogHeader>
        <DialogBody>
          {generatedPassword ? (
            <div className="space-y-4">
              <Typography className="text-gray-600 dark:text-gray-300">
                Temporary password for <strong>{userToResetPassword?.username}</strong>:
              </Typography>
              <div className="bg-gray-100 dark:bg-gray-800 p-4 rounded-lg border border-gray-200 dark:border-gray-700">
                <code className="text-lg font-mono text-purple-600 dark:text-purple-400 break-all">
                  {generatedPassword}
                </code>
              </div>
              <Typography className="text-sm text-amber-600 dark:text-amber-400">
                Please copy this password now. It won't be shown again.
              </Typography>
            </div>
          ) : (
            <>
              <Typography className="text-gray-600 dark:text-gray-300 mb-4">
                Generate a temporary password for <strong>{userToResetPassword?.username}</strong>?
              </Typography>
              <div className="flex items-center gap-2">
                <Checkbox
                  checked={requirePasswordChange}
                  onChange={(e) => setRequirePasswordChange(e.target.checked)}
                />
                <Typography className="text-sm text-gray-600 dark:text-gray-400">
                  Require password change on next login
                </Typography>
              </div>
            </>
          )}
        </DialogBody>
        <DialogFooter className="flex gap-3">
          {generatedPassword ? (
            <Button
              color="purple"
              onClick={handleClosePasswordDialog}
              className="flex items-center gap-2"
            >
              <CheckCircleIcon className="w-4 h-4" />
              Done
            </Button>
          ) : (
            <>
              <Button
                variant="text"
                color="gray"
                onClick={handleClosePasswordDialog}
                disabled={resettingPassword}
              >
                Cancel
              </Button>
              <Button
                color="purple"
                onClick={handleConfirmResetPassword}
                loading={resettingPassword ? true : undefined}
                className="flex items-center gap-2"
              >
                <KeyIcon className="w-4 h-4" />
                Generate Password
              </Button>
            </>
          )}
        </DialogFooter>
      </Dialog>

      {/* Add Staff User Wizard (only for new users; edit still uses inline form) */}
      {!userToEdit && (
        <AddUserWizard
          open={userFormOpen}
          onClose={handleCloseUserForm}
          onSuccess={() => { refreshUsers(); handleCloseUserForm(); }}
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
    </div>
  );
}

export default Identity;
