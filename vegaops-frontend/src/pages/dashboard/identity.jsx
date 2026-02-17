import React, { useState, useEffect, useCallback } from "react";
import { useNavigate } from "react-router-dom";
import {
  Typography,
  Avatar,
  Button,
  Chip,
  Spinner,
  Tooltip as MTTooltip,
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
  PlusIcon,
  PencilIcon,
  TrashIcon,
  ShieldCheckIcon,
  ExclamationTriangleIcon,
  UserGroupIcon,
  CheckCircleIcon,
  XCircleIcon,
  ClockIcon,
  LockClosedIcon,
  ArrowPathIcon,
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
import { formatDistanceToNow } from "@/utils/dateUtils";
import { toast } from "react-hot-toast";
import {
  LinkAdDialog,
  UnlinkAdDialog,
  AssignAssetDialog,
  UserAdStatusCard,
} from "@/components/admin/IdentityDialogs";

// Color constants for consistent theming
const COLORS = {
  primary: "#06b6d4",     // Cyan
  secondary: "#3b82f6",   // Blue
  success: "#10b981",     // Emerald
  warning: "#f59e0b",     // Amber
  danger: "#ef4444",      // Red
  info: "#0ea5e9",        // Sky
  purple: "#8b5cf6",      // Violet
  pink: "#ec4899",        // Pink
};

// Animated Counter Component
function AnimatedCounter({ value, duration = 1000, prefix = "", suffix = "" }) {
  const [displayValue, setDisplayValue] = useState(0);
  
  useEffect(() => {
    let startTime;
    let animationFrame;
    
    const animate = (timestamp) => {
      if (!startTime) startTime = timestamp;
      const progress = Math.min((timestamp - startTime) / duration, 1);
      const easeOutQuart = 1 - Math.pow(1 - progress, 4);
      setDisplayValue(Math.floor(easeOutQuart * value));
      
      if (progress < 1) {
        animationFrame = requestAnimationFrame(animate);
      }
    };
    
    animationFrame = requestAnimationFrame(animate);
    return () => cancelAnimationFrame(animationFrame);
  }, [value, duration]);
  
  return (
    <span className="tabular-nums">
      {prefix}{displayValue.toLocaleString()}{suffix}
    </span>
  );
}

// Glass Card Component
function GlassCard({ children, className = "", glowColor = COLORS.primary }) {
  return (
    <div 
      className={`relative overflow-hidden rounded-2xl backdrop-blur-xl 
        bg-white dark:bg-gray-900/60 
        border border-gray-200 dark:border-white/10 
        shadow-lg dark:shadow-2xl ${className}`}
      style={{ 
        boxShadow: `0 0 40px -10px ${glowColor}20, 0 4px 6px -1px rgba(0, 0, 0, 0.1)` 
      }}
    >
      {/* Animated gradient background */}
      <div 
        className="absolute inset-0 opacity-30 dark:opacity-20"
        style={{
          background: `linear-gradient(135deg, ${glowColor}08 0%, transparent 50%, ${glowColor}05 100%)`,
        }}
      />
      <div className="relative z-10">{children}</div>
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
    <GlassCard glowColor={color}>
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
        {/* Progress bar */}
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

// User Actions Menu Component
function UserActionsMenu({ 
  user, 
  onEdit, 
  onDelete, 
  onToggleStatus,
  onGetStatus,
  onResetPassword,
  onSyncAD,
  onLinkAD,
  onUnlinkAD,
  onAssignAsset,
  loading 
}) {
  const isEnabled = user.enabled !== false;
  
  return (
    <Menu placement="left-start">
      <MenuHandler>
        <IconButton
          variant="text"
          size="sm"
          className="text-gray-500 hover:text-cyan-600 dark:text-gray-400 dark:hover:text-cyan-400"
        >
          <EllipsisHorizontalIcon className="w-5 h-5" />
        </IconButton>
      </MenuHandler>
      <MenuList className="bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 shadow-xl min-w-[200px]">
        {/* Edit */}
        <MenuItem 
          className="flex items-center gap-2 text-gray-700 dark:text-gray-200 hover:bg-gray-100 dark:hover:bg-gray-700"
          onClick={onEdit}
        >
          <PencilIcon className="w-4 h-4 text-cyan-500" />
          Edit User
        </MenuItem>
        
        {/* Toggle Lock/Unlock */}
        <MenuItem 
          className={`flex items-center gap-2 ${isEnabled ? 'text-amber-600' : 'text-green-600'} hover:bg-gray-100 dark:hover:bg-gray-700`}
          onClick={onToggleStatus}
          disabled={loading}
        >
          {isEnabled ? (
            <>
              <NoSymbolIcon className="w-4 h-4" />
              Lock Account
            </>
          ) : (
            <>
              <LockOpenIcon className="w-4 h-4" />
              Unlock Account
            </>
          )}
        </MenuItem>
        
        {/* Get AD Status */}
        <MenuItem 
          className="flex items-center gap-2 text-gray-700 dark:text-gray-200 hover:bg-gray-100 dark:hover:bg-gray-700"
          onClick={onGetStatus}
          disabled={loading}
        >
          <MagnifyingGlassIcon className="w-4 h-4 text-blue-500" />
          Get AD Status
        </MenuItem>
        
        {/* Reset Password */}
        <MenuItem 
          className="flex items-center gap-2 text-gray-700 dark:text-gray-200 hover:bg-gray-100 dark:hover:bg-gray-700"
          onClick={onResetPassword}
          disabled={loading}
        >
          <KeyIcon className="w-4 h-4 text-purple-500" />
          Reset Password
        </MenuItem>
        
        {/* Sync AD */}
        <MenuItem 
          className="flex items-center gap-2 text-gray-700 dark:text-gray-200 hover:bg-gray-100 dark:hover:bg-gray-700"
          onClick={onSyncAD}
          disabled={loading}
        >
          <CloudArrowDownIcon className="w-4 h-4 text-green-500" />
          Sync AD Info
        </MenuItem>
        
        <hr className="my-1 border-gray-200 dark:border-gray-700" />
        
        {/* Link AD Account */}
        <MenuItem 
          className="flex items-center gap-2 text-blue-600 hover:bg-blue-50 dark:hover:bg-blue-900/20"
          onClick={onLinkAD}
          disabled={loading}
        >
          <UserPlusIcon className="w-4 h-4" />
          Link AD Account
        </MenuItem>
        
        {/* Unlink AD Account */}
        <MenuItem 
          className="flex items-center gap-2 text-orange-600 hover:bg-orange-50 dark:hover:bg-orange-900/20"
          onClick={onUnlinkAD}
          disabled={loading}
        >
          <UserCircleIcon className="w-4 h-4" />
          Unlink AD Account
        </MenuItem>
        
        {/* Assign Asset/Device */}
        <MenuItem 
          className="flex items-center gap-2 text-indigo-600 hover:bg-indigo-50 dark:hover:bg-indigo-900/20"
          onClick={onAssignAsset}
          disabled={loading}
        >
          <ShieldCheckIcon className="w-4 h-4" />
          Assign Device
        </MenuItem>
        
        <hr className="my-1 border-gray-200 dark:border-gray-700" />
        
        {/* Delete */}
        <MenuItem 
          className="flex items-center gap-2 text-red-600 hover:bg-red-50 dark:hover:bg-red-900/20"
          onClick={onDelete}
        >
          <TrashIcon className="w-4 h-4" />
          Delete User
        </MenuItem>
      </MenuList>
    </Menu>
  );
}

export function Identity() {
  const navigate = useNavigate();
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
    toggleUserStatus,
    createUser,
    updateUser,
  } = useUsers();
  
  const [mounted, setMounted] = useState(false);
  const [actionLoading, setActionLoading] = useState({});
  
  // Dialog states
  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false);
  const [userToDelete, setUserToDelete] = useState(null);
  const [deleting, setDeleting] = useState(false);
  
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
  const [assignAssetDialogOpen, setAssignAssetDialogOpen] = useState(false);
  const [selectedUserForAd, setSelectedUserForAd] = useState(null);
  const [userDevices, setUserDevices] = useState({});

  useEffect(() => {
    setMounted(true);
  }, []);

  // Fetch user assets when login happens
  useEffect(() => {
    if (users && users.length > 0) {
      users.forEach(user => {
        if (!userDevices[user.id]) {
          // Fetch assets for this user
          fetchUserAsset(user.id, user.username);
        }
      });
    }
  }, [users, userDevices]);

  const fetchUserAsset = async (userId, username) => {
    try {
      const response = await fetch(`/assets/user/${userId}?page=0&size=1`, {
        method: 'GET',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${localStorage.getItem('token')}`
        }
      });
      if (response.ok) {
        const data = await response.json();
        // Extract first asset from paginated response
        const asset = data.content && data.content.length > 0 ? data.content[0] : null;
        if (asset) {
          setUserDevices(prev => ({
            ...prev,
            [userId]: asset
          }));
        }
      }
    } catch (error) {
      console.debug(`Asset fetch for user ${username}:`, error.message);
    }
  };

  // Memoize all callback handlers to maintain hook order
  const handleDeleteClick = useCallback((user) => {
    setUserToDelete(user);
    setDeleteDialogOpen(true);
  }, []);

  const handleConfirmDelete = useCallback(async () => {
    if (!userToDelete) return;
    setDeleting(true);
    try {
      await deleteUser(userToDelete.id);
      setDeleteDialogOpen(false);
      setUserToDelete(null);
    } catch (error) {
      console.error("Failed to delete user:", error);
    } finally {
      setDeleting(false);
    }
  }, [userToDelete, deleteUser]);

  const handleToggleStatus = useCallback(async (user) => {
    setActionLoading(prev => ({ ...prev, [user.id]: true }));
    try {
      await toggleUserStatus(user);
    } finally {
      setActionLoading(prev => ({ ...prev, [user.id]: false }));
    }
  }, [toggleUserStatus]);

  const handleGetStatus = useCallback(async (user) => {
    setActionLoading(prev => ({ ...prev, [user.id]: true }));
    try {
      await getUserStatus(user.id);
    } finally {
      setActionLoading(prev => ({ ...prev, [user.id]: false }));
    }
  }, [getUserStatus]);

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
      } else {
        setResetPasswordDialogOpen(false);
        setUserToResetPassword(null);
      }
    } catch (error) {
      console.error("Failed to reset password:", error);
    } finally {
      setResettingPassword(false);
    }
  }, [userToResetPassword, requirePasswordChange, resetPassword]);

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

  const handleAssignAsset = useCallback((user) => {
    setSelectedUserForAd(user);
    setAssignAssetDialogOpen(true);
  }, []);

  const handleAdOperationSuccess = useCallback(() => {
    refreshUsers();
    // Reset user devices to refetch
    setUserDevices({});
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
      } else {
        await createUser(formData);
      }
      handleCloseUserForm();
    } catch (error) {
      console.error('Failed to save user:', error);
    } finally {
      setSavingUser(false);
    }
  }, [userToEdit, formData, createUser, updateUser, handleCloseUserForm]);

  const handleSyncAD = useCallback(async (user) => {
    setActionLoading(prev => ({ ...prev, [user.id]: true }));
    try {
      await syncAdInfo(user.id);
    } finally {
      setActionLoading(prev => ({ ...prev, [user.id]: false }));
    }
  }, [syncAdInfo]);

  // Calculate statistics from real user data
  const stats = {
    total: users?.length || 0,
    enabled: users?.filter(u => u.enabled !== false)?.length || 0,
    disabled: users?.filter(u => u.enabled === false)?.length || 0,
    emailVerified: users?.filter(u => u.emailVerified)?.length || 0,
    mfaEnabled: users?.filter(u => u.mfaEnabled)?.length || 0,
    recentUsers: users?.filter(u => {
      const created = u.createdTimestamp ? new Date(u.createdTimestamp) : null;
      const weekAgo = new Date();
      weekAgo.setDate(weekAgo.getDate() - 7);
      return created && created > weekAgo;
    })?.length || 0,
  };

  // Role distribution data
  const roleDistribution = users?.reduce((acc, user) => {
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

  const getStatusColor = (enabled) => enabled !== false ? "green" : "red";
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
          <div className="relative">
            <Spinner className="h-12 w-12" color="cyan" />
            <div 
              className="absolute inset-0 blur-xl opacity-50"
              style={{ backgroundColor: COLORS.primary }}
            />
          </div>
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
            Manage user accounts, roles, and permissions
          </Typography>
        </div>
        <div className="flex items-center gap-3">
          <Button
            variant="text"
            className="flex items-center gap-2 text-gray-600 dark:text-gray-400 hover:text-gray-900 dark:hover:text-white normal-case"
            onClick={refreshUsers}
          >
            <ArrowPathIcon className="w-4 h-4" />
            Refresh
          </Button>
          <Button
            className="flex items-center gap-2 normal-case"
            style={{ backgroundColor: COLORS.primary }}
            onClick={() => handleOpenUserForm()}
          >
            <UserPlusIcon className="w-4 h-4" />
            Add User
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
        <GlassCard 
          glowColor={COLORS.success}
          className={`transition-all duration-500 ${mounted ? "opacity-100 translate-y-0" : "opacity-0 translate-y-4"}`}
          style={{ transitionDelay: "200ms" }}
        >
          <div className="p-6 border-b border-gray-200 dark:border-white/5">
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
        <GlassCard 
          glowColor={COLORS.warning}
          className={`transition-all duration-500 ${mounted ? "opacity-100 translate-y-0" : "opacity-0 translate-y-4"}`}
          style={{ transitionDelay: "300ms" }}
        >
          <div className="p-6 border-b border-gray-200 dark:border-white/5">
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
        <GlassCard 
          glowColor={COLORS.purple}
          className={`transition-all duration-500 ${mounted ? "opacity-100 translate-y-0" : "opacity-0 translate-y-4"}`}
          style={{ transitionDelay: "400ms" }}
        >
          <div className="p-6 border-b border-gray-200 dark:border-white/5">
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

      {/* Users Table */}
      <GlassCard 
        glowColor={COLORS.primary}
        className={`transition-all duration-500 ${mounted ? "opacity-100 translate-y-0" : "opacity-0 translate-y-4"}`}
        style={{ transitionDelay: "500ms" }}
      >
        <div className="p-6 border-b border-gray-200 dark:border-white/5">
          <Typography variant="h6" className="font-bold text-gray-900 dark:text-white flex items-center gap-2">
            <div className="w-1 h-5 rounded-full" style={{ backgroundColor: COLORS.primary }} />
            All Users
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
              {users?.length > 0 ? (
                users.map((user, index) => (
                  <tr 
                    key={user.id} 
                    className="hover:bg-gray-50/50 dark:hover:bg-gray-800/30 transition-colors"
                    style={{ animationDelay: `${index * 50}ms` }}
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
                          loading={actionLoading[user.id] || false}
                          onEdit={() => handleOpenUserForm(user)}
                          onDelete={() => handleDeleteClick(user)}
                          onToggleStatus={() => handleToggleStatus(user)}
                          onGetStatus={() => handleGetStatus(user)}
                          onResetPassword={() => handleResetPasswordClick(user)}
                          onSyncAD={() => handleSyncAD(user)}
                          onLinkAD={() => handleLinkAd(user)}
                          onUnlinkAD={() => handleUnlinkAd(user)}
                          onAssignAsset={() => handleAssignAsset(user)}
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

      {/* User Form Dialog */}
      <Dialog
        open={userFormOpen}
        handler={handleCloseUserForm}
        size="md"
      >
        <DialogHeader className="flex items-center gap-3 text-cyan-600">
          <UserCircleIcon className="w-6 h-6" />
          {userToEdit ? "Edit User" : "Add New User"}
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
                <option value="USER">User</option>
                <option value="TECH">Technician</option>
                <option value="MANAGER">Manager</option>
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
            {userToEdit ? "Update User" : "Create User"}
          </Button>
        </DialogFooter>
      </Dialog>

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

          <AssignAssetDialog
            open={assignAssetDialogOpen}
            onClose={() => setAssignAssetDialogOpen(false)}
            userId={selectedUserForAd.id}
            username={selectedUserForAd.username}
            onSuccess={handleAdOperationSuccess}
          />
        </>
      )}
    </div>
  );
}

export default Identity;
