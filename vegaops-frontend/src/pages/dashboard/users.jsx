import React, { useState, useEffect, useCallback } from "react";
import { useNavigate } from "react-router-dom";
import { userService } from "@/services/authService";
import {
  Card,
  CardHeader,
  CardBody,
  Typography,
  Chip,
  Avatar,
  IconButton,
  Tooltip,
  Input,
  Button,
  Menu,
  MenuHandler,
  MenuList,
  MenuItem,
  Spinner,
} from "@material-tailwind/react";
import {
  MagnifyingGlassIcon,
  PencilIcon,
  TrashIcon,
  EllipsisVerticalIcon,
  UserPlusIcon,
  FunnelIcon,
  CheckCircleIcon,
  XCircleIcon,
  UserGroupIcon,
  ArrowPathIcon,
  ChartPieIcon,
  ShieldCheckIcon,
  ClockIcon,
  BellAlertIcon,
} from "@heroicons/react/24/outline";
import { motion } from "framer-motion";
import { toast } from "react-hot-toast";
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
  AreaChart,
  Area,
} from "recharts";

// Brand Colors
const COLORS = {
  primary: "#207ba7",
  primaryDark: "#1a6386",
  success: "#22c55e",
  warning: "#f59e0b",
  danger: "#ef4444",
  info: "#3b82f6",
  purple: "#8b5cf6",
};

// Animated Counter Component
function AnimatedCounter({ value, duration = 1500 }) {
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
      if (progress < 1) animationFrame = requestAnimationFrame(animate);
    };
    animationFrame = requestAnimationFrame(animate);
    return () => cancelAnimationFrame(animationFrame);
  }, [value, duration]);
  return <span>{count}</span>;
}

// Glass Card Component
function GlassCard({ children, className = "", glowColor = COLORS.primary }) {
  return (
    <div
      className={`relative overflow-hidden rounded-2xl border 
            border-gray-200 bg-white 
            shadow-lg backdrop-blur-xl dark:border-white/10 
            dark:bg-gray-900/60 dark:shadow-2xl ${className}`}
      style={{
        boxShadow: `0 0 40px -10px ${glowColor}15, 0 4px 6px -1px rgba(0, 0, 0, 0.1)`,
      }}
    >
      <div
        className="pointer-events-none absolute inset-0 opacity-10 dark:opacity-30"
        style={{
          background: `linear-gradient(135deg, ${glowColor}08 0%, transparent 50%, ${glowColor}04 100%)`,
        }}
      />
      {children}
    </div>
  );
}

// Custom Tooltip for charts
function CustomTooltip({ active, payload, label }) {
  if (active && payload && payload.length) {
    return (
      <div className="rounded-lg border border-gray-200 bg-white p-3 shadow-xl backdrop-blur-xl dark:border-white/10 dark:bg-gray-900/90">
        {label && (
          <Typography
            variant="small"
            className="mb-1 text-gray-500 dark:text-gray-400"
          >
            {label}
          </Typography>
        )}
        {payload.map((entry, index) => (
          <div key={index} className="flex items-center gap-2">
            <div
              className="h-2 w-2 rounded-full"
              style={{ backgroundColor: entry.color }}
            />
            <Typography
              variant="small"
              className="font-medium text-gray-800 dark:text-white"
            >
              {entry.name}: {entry.value}
            </Typography>
          </div>
        ))}
      </div>
    );
  }
  return null;
}

export function Users() {
  const navigate = useNavigate();
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedRole, setSelectedRole] = useState("all");
  const [sortBy, setSortBy] = useState("name");
  const [currentPage, setCurrentPage] = useState(0);
  const [totalPages, setTotalPages] = useState(0);
  const [totalElements, setTotalElements] = useState(0);
  const [mounted, setMounted] = useState(false);
  const [pendingUsers, setPendingUsers] = useState([]);
  const [pendingLoading, setPendingLoading] = useState(true);
  const [approvingId, setApprovingId] = useState(null);

  useEffect(() => {
    setMounted(true);
  }, []);

  const fetchPendingUsers = useCallback(async () => {
    setPendingLoading(true);
    try {
      const response = await userService.getPendingUsers(0, 50);
      const data =
        response.data?.content || response.content || response.data || [];
      setPendingUsers(Array.isArray(data) ? data : []);
    } catch {
      // Silently fail — non-critical
    } finally {
      setPendingLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchPendingUsers();
  }, [fetchPendingUsers]);

  const handleApprove = async (userId) => {
    setApprovingId(userId);
    try {
      await userService.approveUser(userId);
      toast.success("User approved");
      setPendingUsers((prev) => prev.filter((u) => u.id !== userId));
      fetchUsers();
    } catch {
      toast.error("Failed to approve user");
    } finally {
      setApprovingId(null);
    }
  };

  const handleReject = async (userId) => {
    setApprovingId(userId);
    try {
      await userService.rejectUser(userId);
      toast.success("User rejected");
      setPendingUsers((prev) => prev.filter((u) => u.id !== userId));
    } catch {
      toast.error("Failed to reject user");
    } finally {
      setApprovingId(null);
    }
  };

  const fetchUsers = useCallback(
    async (showRefreshing = false) => {
      if (showRefreshing) setRefreshing(true);
      setLoading(true);
      try {
        let response;
        if (selectedRole === "all") {
          response = await userService.getAllUsers(currentPage, 10);
        } else {
          response = await userService.getUsersByRole(
            selectedRole,
            currentPage,
            10,
          );
        }
        const userData =
          response.data?.content || response.content || response.data || [];
        setUsers(userData);
        setTotalPages(response.data?.totalPages || response.totalPages || 1);
        setTotalElements(
          response.data?.totalElements ||
            response.totalElements ||
            userData.length,
        );
      } catch (error) {
        console.error("Failed to fetch users:", error);
        toast.error("Failed to load users");
      } finally {
        setLoading(false);
        if (showRefreshing) setRefreshing(false);
      }
    },
    [currentPage, selectedRole],
  );

  useEffect(() => {
    fetchUsers();
  }, [fetchUsers]);

  const handleSearch = async () => {
    if (!searchQuery.trim()) {
      fetchUsers();
      return;
    }
    setLoading(true);
    try {
      const response = await userService.searchUsers(
        searchQuery,
        currentPage,
        10,
      );
      const userData = response.data || response;
      setUsers(userData.content || userData || []);
      setTotalPages(userData.totalPages || 1);
    } catch (error) {
      console.error("Search failed:", error);
      toast.error("Search failed");
    } finally {
      setLoading(false);
    }
  };

  const handleToggleStatus = async (userId, currentStatus) => {
    try {
      await userService.updateUserStatus(userId, !currentStatus);
      toast.success(
        `User ${currentStatus ? "disabled" : "enabled"} successfully`,
      );
      fetchUsers();
    } catch (error) {
      console.error("Failed to update user status:", error);
      toast.error("Failed to update user status");
    }
  };

  const handleDeleteUser = async (userId) => {
    if (!confirm("Are you sure you want to delete this user?")) return;
    try {
      await userService.deleteUser(userId);
      toast.success("User deleted successfully");
      fetchUsers();
    } catch (error) {
      console.error("Failed to delete user:", error);
      toast.error("Failed to delete user");
    }
  };

  const getRoleBadgeColor = (role) => {
    const colors = {
      ADMIN: "red",
      MANAGER: "blue",
      USER: "green",
      GUEST: "gray",
    };
    return colors[role] || "gray";
  };

  // Calculate real stats
  const totalUsers = totalElements || users.length;
  const activeUsers = Array.isArray(users)
    ? users.filter((u) => u.enabled).length
    : 0;
  const inactiveUsers = totalUsers - activeUsers;
  const adminUsers = Array.isArray(users)
    ? users.filter((u) => u.role === "ADMIN").length
    : 0;

  // Chart data
  const statusData = [
    { name: "Active", value: activeUsers, color: COLORS.success },
    { name: "Inactive", value: inactiveUsers, color: COLORS.danger },
  ].filter((item) => item.value > 0);

  const roleData = [
    {
      name: "Super Admin",
      value: Array.isArray(users)
        ? users.filter((u) => u.role === "SUPER_ADMIN").length
        : 0,
      color: COLORS.warning,
    },
    { name: "Admin", value: adminUsers, color: COLORS.danger },
    {
      name: "IT Support",
      value: Array.isArray(users)
        ? users.filter((u) => u.role === "IT_SUPPORT").length
        : 0,
      color: COLORS.info,
    },
  ].filter((item) => item.value > 0);

  const sortedUsers = [...(Array.isArray(users) ? users : [])].sort((a, b) => {
    if (sortBy === "name")
      return `${a.firstName} ${a.lastName}`.localeCompare(
        `${b.firstName} ${b.lastName}`,
      );
    if (sortBy === "email") return (a.email || "").localeCompare(b.email || "");
    if (sortBy === "created")
      return new Date(b.createdAt) - new Date(a.createdAt);
    return 0;
  });

  const formatDate = (dateString) => {
    if (!dateString) return "N/A";
    return new Date(dateString).toLocaleDateString("en-US", {
      year: "numeric",
      month: "short",
      day: "numeric",
    });
  };

  return (
    <div className="flex min-h-screen flex-col gap-8 pb-8">
      {/* Header Section */}
      <div
        className={`flex flex-col items-start justify-between gap-4 transition-all duration-700 sm:flex-row sm:items-center ${mounted ? "translate-y-0 opacity-100" : "translate-y-4 opacity-0"}`}
      >
        <div>
          <Typography
            variant="h4"
            className="font-bold text-gray-900 dark:text-white"
          >
            User Management
          </Typography>
          <Typography
            variant="small"
            className="mt-1 text-gray-500 dark:text-gray-400"
          >
            Manage user accounts and permissions
          </Typography>
        </div>
        <div className="flex gap-2">
          <Button
            variant="outlined"
            size="sm"
            className="flex items-center gap-2 rounded-xl border-gray-300 text-gray-600 transition-all hover:bg-gray-50 dark:border-white/20 dark:text-gray-300 dark:hover:bg-white/5"
            onClick={() => fetchUsers(true)}
          >
            <ArrowPathIcon
              className={`h-4 w-4 ${refreshing ? "animate-spin" : ""}`}
            />
            Refresh
          </Button>
          <Button
            variant="filled"
            size="sm"
            className="flex items-center gap-2 rounded-xl bg-[#1a6386] transition-all hover:bg-[#165370]"
            onClick={() => navigate("/dashboard/users/create")}
          >
            <UserPlusIcon className="h-4 w-4" />
            Add User
          </Button>
        </div>
      </div>

      {/* Statistics Cards Grid */}
      <div className="grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-4">
        {/* Total Users */}
        <GlassCard
          glowColor={COLORS.primary}
          className={`p-6 transition-all delay-100 duration-700 ${mounted ? "translate-y-0 opacity-100" : "translate-y-4 opacity-0"}`}
        >
          <div className="flex items-center justify-between">
            <div>
              <Typography
                variant="small"
                className="mb-2 text-xs font-bold uppercase tracking-wider text-gray-500 dark:text-gray-400"
              >
                Total Users
              </Typography>
              <Typography
                variant="h3"
                className="font-bold text-gray-900 dark:text-white"
              >
                <AnimatedCounter value={totalUsers} />
              </Typography>
              <Typography
                variant="small"
                className="text-gray-500 dark:text-gray-500"
              >
                Registered accounts
              </Typography>
            </div>
            <div className="relative h-20 w-20">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={[
                      { value: 70, fill: COLORS.primary },
                      { value: 30, fill: `${COLORS.primary}20` },
                    ]}
                    cx="50%"
                    cy="50%"
                    innerRadius={28}
                    outerRadius={36}
                    startAngle={90}
                    endAngle={-270}
                    dataKey="value"
                    stroke="none"
                  >
                    <Cell fill={COLORS.primary} />
                    <Cell fill={`${COLORS.primary}20`} />
                  </Pie>
                </PieChart>
              </ResponsiveContainer>
              <div className="absolute inset-0 flex items-center justify-center">
                <UserGroupIcon
                  className="h-6 w-6"
                  style={{ color: COLORS.primary }}
                />
              </div>
            </div>
          </div>
        </GlassCard>

        {/* Active Users */}
        <GlassCard
          glowColor={COLORS.success}
          className={`p-6 transition-all delay-200 duration-700 ${mounted ? "translate-y-0 opacity-100" : "translate-y-4 opacity-0"}`}
        >
          <div className="flex items-center justify-between">
            <div>
              <Typography
                variant="small"
                className="mb-2 text-xs font-bold uppercase tracking-wider text-gray-500 dark:text-gray-400"
              >
                Active Users
              </Typography>
              <Typography
                variant="h3"
                className="font-bold text-gray-900 dark:text-white"
              >
                <AnimatedCounter value={activeUsers} />
              </Typography>
              <Typography
                variant="small"
                className="text-gray-500 dark:text-gray-500"
              >
                Currently enabled
              </Typography>
            </div>
            <div
              className="flex h-14 w-14 items-center justify-center rounded-xl"
              style={{ backgroundColor: `${COLORS.success}15` }}
            >
              <CheckCircleIcon
                className="h-7 w-7"
                style={{ color: COLORS.success }}
              />
            </div>
          </div>
        </GlassCard>

        {/* Admin Users */}
        <GlassCard
          glowColor={COLORS.danger}
          className={`p-6 transition-all delay-300 duration-700 ${mounted ? "translate-y-0 opacity-100" : "translate-y-4 opacity-0"}`}
        >
          <div className="flex items-center justify-between">
            <div>
              <Typography
                variant="small"
                className="mb-2 text-xs font-bold uppercase tracking-wider text-gray-500 dark:text-gray-400"
              >
                Admins
              </Typography>
              <Typography
                variant="h3"
                className="font-bold text-gray-900 dark:text-white"
              >
                <AnimatedCounter value={adminUsers} />
              </Typography>
              <Typography
                variant="small"
                className="text-gray-500 dark:text-gray-500"
              >
                With full access
              </Typography>
            </div>
            <div
              className="flex h-14 w-14 items-center justify-center rounded-xl"
              style={{ backgroundColor: `${COLORS.danger}15` }}
            >
              <ShieldCheckIcon
                className="h-7 w-7"
                style={{ color: COLORS.danger }}
              />
            </div>
          </div>
        </GlassCard>

        {/* Activity Rate */}
        <GlassCard
          glowColor={COLORS.info}
          className={`delay-400 p-6 transition-all duration-700 ${mounted ? "translate-y-0 opacity-100" : "translate-y-4 opacity-0"}`}
        >
          <div className="flex items-center justify-between">
            <div>
              <Typography
                variant="small"
                className="mb-2 text-xs font-bold uppercase tracking-wider text-gray-500 dark:text-gray-400"
              >
                Activity Rate
              </Typography>
              <Typography
                variant="h3"
                className="font-bold text-gray-900 dark:text-white"
              >
                {totalUsers > 0
                  ? Math.round((activeUsers / totalUsers) * 100)
                  : 0}
                %
              </Typography>
              <Typography
                variant="small"
                className="text-gray-500 dark:text-gray-500"
              >
                Users are active
              </Typography>
            </div>
            <div className="relative h-20 w-20">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={[
                      {
                        value:
                          totalUsers > 0 ? (activeUsers / totalUsers) * 100 : 0,
                        fill: COLORS.info,
                      },
                      {
                        value:
                          totalUsers > 0
                            ? (inactiveUsers / totalUsers) * 100
                            : 100,
                        fill: `${COLORS.info}20`,
                      },
                    ]}
                    cx="50%"
                    cy="50%"
                    innerRadius={28}
                    outerRadius={36}
                    startAngle={90}
                    endAngle={-270}
                    dataKey="value"
                    stroke="none"
                  >
                    <Cell fill={COLORS.info} />
                    <Cell fill={`${COLORS.info}20`} />
                  </Pie>
                </PieChart>
              </ResponsiveContainer>
              <div className="absolute inset-0 flex items-center justify-center">
                <ChartPieIcon
                  className="h-6 w-6"
                  style={{ color: COLORS.info }}
                />
              </div>
            </div>
          </div>
        </GlassCard>
      </div>

      {/* Charts Section */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        {/* User Status Distribution */}
        <GlassCard
          glowColor={COLORS.success}
          className={`p-6 transition-all delay-500 duration-700 ${mounted ? "translate-y-0 opacity-100" : "translate-y-4 opacity-0"}`}
        >
          <div className="mb-6 flex items-center gap-2">
            <div
              className="h-5 w-1 rounded-full"
              style={{ backgroundColor: COLORS.success }}
            />
            <Typography
              variant="h6"
              className="font-bold text-gray-900 dark:text-white"
            >
              User Status
            </Typography>
          </div>
          <div className="h-[250px]">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={statusData}
                  cx="50%"
                  cy="50%"
                  innerRadius={60}
                  outerRadius={90}
                  paddingAngle={3}
                  dataKey="value"
                >
                  {statusData.map((entry, index) => (
                    <Cell
                      key={`cell-${index}`}
                      fill={entry.color}
                      stroke="rgba(255,255,255,0.1)"
                      strokeWidth={2}
                    />
                  ))}
                </Pie>
                <RechartsTooltip content={<CustomTooltip />} />
                <Legend
                  verticalAlign="bottom"
                  height={36}
                  iconType="circle"
                  formatter={(value) => (
                    <span className="text-xs text-gray-600 dark:text-gray-400">
                      {value}
                    </span>
                  )}
                />
              </PieChart>
            </ResponsiveContainer>
          </div>
        </GlassCard>

        {/* Users by Role */}
        <GlassCard
          glowColor={COLORS.purple}
          className={`delay-600 p-6 transition-all duration-700 ${mounted ? "translate-y-0 opacity-100" : "translate-y-4 opacity-0"}`}
        >
          <div className="mb-6 flex items-center gap-2">
            <div
              className="h-5 w-1 rounded-full"
              style={{ backgroundColor: COLORS.purple }}
            />
            <Typography
              variant="h6"
              className="font-bold text-gray-900 dark:text-white"
            >
              Users by Role
            </Typography>
          </div>
          <div className="h-[250px]">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={roleData}>
                <CartesianGrid
                  strokeDasharray="3 3"
                  stroke="rgba(148, 163, 184, 0.2)"
                />
                <XAxis
                  dataKey="name"
                  stroke="rgba(100, 116, 139, 0.6)"
                  fontSize={12}
                  tickLine={false}
                />
                <YAxis
                  stroke="rgba(100, 116, 139, 0.6)"
                  fontSize={12}
                  tickLine={false}
                  axisLine={false}
                />
                <RechartsTooltip content={<CustomTooltip />} />
                <Bar dataKey="value" name="Count" radius={[4, 4, 0, 0]}>
                  {roleData.map((entry, index) => (
                    <Cell key={`cell-${index}`} fill={entry.color} />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        </GlassCard>
      </div>

      {/* Pending Approvals */}
      {(pendingLoading || pendingUsers.length > 0) && (
        <GlassCard
          glowColor={COLORS.warning}
          className={`delay-650 transition-all duration-700 ${mounted ? "translate-y-0 opacity-100" : "translate-y-4 opacity-0"}`}
        >
          <div className="flex items-center justify-between border-b border-gray-200 p-6 dark:border-white/10">
            <div className="flex items-center gap-3">
              <div
                className="rounded-lg p-2"
                style={{ backgroundColor: `${COLORS.warning}18` }}
              >
                <BellAlertIcon
                  className="h-6 w-6"
                  style={{ color: COLORS.warning }}
                />
              </div>
              <div>
                <Typography
                  variant="h6"
                  className="flex items-center gap-2 font-bold text-gray-900 dark:text-white"
                >
                  Pending Approvals
                  {pendingUsers.length > 0 && (
                    <span
                      className="inline-flex h-5 min-w-5 items-center justify-center rounded-full px-1.5 text-xs font-bold text-white"
                      style={{ backgroundColor: COLORS.warning }}
                    >
                      {pendingUsers.length}
                    </span>
                  )}
                </Typography>
                <Typography
                  variant="small"
                  className="text-gray-500 dark:text-gray-400"
                >
                  New registrations awaiting your approval
                </Typography>
              </div>
            </div>
          </div>

          {pendingLoading ? (
            <div className="flex justify-center py-8">
              <Spinner className="h-6 w-6" style={{ color: COLORS.warning }} />
            </div>
          ) : (
            <div className="divide-y divide-gray-100 dark:divide-white/5">
              {pendingUsers.map((u) => (
                <div
                  key={u.id}
                  className="flex items-center justify-between px-6 py-4 transition-colors hover:bg-amber-50/30 dark:hover:bg-amber-900/10"
                >
                  <div className="flex items-center gap-3">
                    <Avatar
                      src={`https://ui-avatars.com/api/?name=${u.firstName || u.username}+${u.lastName || ""}&background=f59e0b&color=fff`}
                      alt={u.username}
                      size="sm"
                    />
                    <div>
                      <Typography
                        variant="small"
                        className="font-semibold text-gray-900 dark:text-white"
                      >
                        {u.firstName} {u.lastName}
                        {!u.firstName && u.username}
                      </Typography>
                      <Typography
                        variant="small"
                        className="text-xs text-gray-500 dark:text-gray-400"
                      >
                        {u.email} &bull; registered{" "}
                        {u.createdAt
                          ? new Date(u.createdAt).toLocaleDateString()
                          : ""}
                      </Typography>
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    <Chip
                      size="sm"
                      value="Pending"
                      className="border-0 bg-amber-100 px-2 py-0.5 text-[10px] text-amber-700"
                    />
                    <Button
                      size="sm"
                      className="flex items-center gap-1.5 rounded-lg bg-green-500 px-3 py-1.5 text-xs font-medium text-white hover:bg-green-600"
                      disabled={approvingId === u.id}
                      onClick={() => handleApprove(u.id)}
                    >
                      {approvingId === u.id ? (
                        <Spinner className="h-3 w-3" />
                      ) : (
                        <CheckCircleIcon className="h-4 w-4" />
                      )}
                      Approve
                    </Button>
                    <Button
                      size="sm"
                      variant="outlined"
                      className="flex items-center gap-1.5 rounded-lg border-red-300 px-3 py-1.5 text-xs font-medium text-red-500 hover:bg-red-50 dark:hover:bg-red-900/20"
                      disabled={approvingId === u.id}
                      onClick={() => handleReject(u.id)}
                    >
                      <XCircleIcon className="h-4 w-4" />
                      Reject
                    </Button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </GlassCard>
      )}

      {/* Users Table */}
      <GlassCard
        glowColor={COLORS.primary}
        className={`transition-all delay-700 duration-700 ${mounted ? "translate-y-0 opacity-100" : "translate-y-4 opacity-0"}`}
      >
        <div className="flex flex-col items-start justify-between gap-4 border-b border-gray-200 p-6 dark:border-white/10 sm:flex-row sm:items-center">
          <div className="flex items-center gap-3">
            <div
              className="rounded-lg p-2"
              style={{ backgroundColor: `${COLORS.primary}15` }}
            >
              <UserGroupIcon
                className="h-6 w-6"
                style={{ color: COLORS.primary }}
              />
            </div>
            <div>
              <Typography
                variant="h6"
                className="font-bold text-gray-900 dark:text-white"
              >
                User Directory
              </Typography>
              <Typography
                variant="small"
                className="text-gray-500 dark:text-gray-400"
              >
                {totalElements} total users
              </Typography>
            </div>
          </div>
          <div className="flex w-full items-center gap-3 sm:w-auto">
            <div className="relative flex w-full sm:w-72">
              <Input
                type="text"
                label="Search users..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                onKeyPress={(e) => e.key === "Enter" && handleSearch()}
                className="pr-20 dark:text-white"
              />
              <Button
                size="sm"
                color="blue"
                onClick={handleSearch}
                className="!absolute right-1 top-1 rounded"
              >
                <MagnifyingGlassIcon className="h-4 w-4" />
              </Button>
            </div>
            <select
              className="min-w-[140px] rounded-lg border border-gray-200 bg-white p-2.5 text-sm font-medium outline-none transition-all focus:border-blue-500 dark:border-gray-700 dark:bg-gray-800 dark:text-white"
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value)}
            >
              <option value="name">Sort by Name</option>
              <option value="email">Sort by Email</option>
              <option value="created">Sort by Date</option>
            </select>
            <Menu>
              <MenuHandler>
                <Button
                  variant="outlined"
                  className="flex h-[42px] items-center gap-2 px-4 dark:border-white/10 dark:text-white"
                >
                  <FunnelIcon className="h-4 w-4" />
                  {selectedRole === "all" ? "All Roles" : selectedRole}
                </Button>
              </MenuHandler>
              <MenuList className="dark:border-white/10 dark:bg-gray-900 dark:text-white">
                <MenuItem
                  onClick={() => setSelectedRole("all")}
                  className="dark:hover:bg-gray-800"
                >
                  All Roles
                </MenuItem>
                <MenuItem
                  onClick={() => setSelectedRole("ADMIN")}
                  className="dark:hover:bg-gray-800"
                >
                  Admin
                </MenuItem>
                <MenuItem
                  onClick={() => setSelectedRole("MANAGER")}
                  className="dark:hover:bg-gray-800"
                >
                  Manager
                </MenuItem>
                <MenuItem
                  onClick={() => setSelectedRole("USER")}
                  className="dark:hover:bg-gray-800"
                >
                  User
                </MenuItem>
                <MenuItem
                  onClick={() => setSelectedRole("GUEST")}
                  className="dark:hover:bg-gray-800"
                >
                  Guest
                </MenuItem>
              </MenuList>
            </Menu>
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full min-w-max text-left">
            <thead>
              <tr className="bg-gray-50/50 dark:bg-gray-800/50">
                {["User", "Email", "Role", "Status", "Created", "Actions"].map(
                  (head) => (
                    <th
                      key={head}
                      className="border-b border-gray-200 px-6 py-3 dark:border-white/10"
                    >
                      <Typography
                        variant="small"
                        className="text-[10px] font-bold uppercase text-gray-400 dark:text-gray-500"
                      >
                        {head}
                      </Typography>
                    </th>
                  ),
                )}
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <tr>
                  <td colSpan="6" className="py-8 text-center">
                    <div className="flex justify-center">
                      <div className="h-8 w-8 animate-spin rounded-full border-b-2 border-blue-500"></div>
                    </div>
                  </td>
                </tr>
              ) : sortedUsers.length === 0 ? (
                <tr>
                  <td
                    colSpan="6"
                    className="py-8 text-center text-gray-500 dark:text-gray-400"
                  >
                    No users found
                  </td>
                </tr>
              ) : (
                sortedUsers.map((user, index) => {
                  const isLast = index === sortedUsers.length - 1;
                  const classes = isLast
                    ? "py-3 px-6"
                    : "py-3 px-6 border-b border-gray-200 dark:border-white/10";
                  return (
                    <tr
                      key={user.id}
                      className="group transition-colors hover:bg-gray-50/50 dark:hover:bg-gray-800/20"
                    >
                      <td className={classes}>
                        <div className="flex items-center gap-3">
                          <Avatar
                            src={
                              user.profilePictureUrl ||
                              `https://ui-avatars.com/api/?name=${user.firstName}+${user.lastName}&background=667eea&color=fff`
                            }
                            alt={`${user.firstName} ${user.lastName}`}
                            size="sm"
                            className="border border-gray-200 dark:border-white/10"
                          />
                          <div>
                            <Typography
                              variant="small"
                              className="font-bold dark:text-white"
                            >
                              {user.firstName} {user.lastName}
                            </Typography>
                            <Typography
                              variant="small"
                              className="text-[10px] text-gray-400 dark:text-gray-500"
                            >
                              ID: {user.id}
                            </Typography>
                          </div>
                        </div>
                      </td>
                      <td className={classes}>
                        <Typography
                          variant="small"
                          className="text-xs text-gray-600 dark:text-gray-300"
                        >
                          {user.email}
                        </Typography>
                      </td>
                      <td className={classes}>
                        <Chip
                          size="sm"
                          variant="gradient"
                          color={getRoleBadgeColor(user.role)}
                          value={user.role || "USER"}
                          className="px-2 py-0.5 text-[11px]"
                        />
                      </td>
                      <td className={classes}>
                        <div className="flex items-center gap-2">
                          {user.enabled ? (
                            <CheckCircleIcon className="h-5 w-5 text-green-500" />
                          ) : (
                            <XCircleIcon className="h-5 w-5 text-red-500" />
                          )}
                          <Typography
                            variant="small"
                            className={`text-xs font-medium ${user.enabled ? "text-green-500" : "text-red-500"}`}
                          >
                            {user.enabled ? "Active" : "Inactive"}
                          </Typography>
                        </div>
                      </td>
                      <td className={classes}>
                        <Typography
                          variant="small"
                          className="text-xs text-gray-500 dark:text-gray-400"
                        >
                          {formatDate(user.createdAt)}
                        </Typography>
                      </td>
                      <td className={classes}>
                        <div className="flex items-center gap-2">
                          <Tooltip content="Edit User">
                            <IconButton
                              variant="text"
                              size="sm"
                              onClick={() =>
                                navigate(`/dashboard/users/${user.id}/edit`)
                              }
                              className="dark:text-gray-400"
                            >
                              <PencilIcon className="h-4 w-4" />
                            </IconButton>
                          </Tooltip>
                          <Menu>
                            <MenuHandler>
                              <IconButton
                                variant="text"
                                size="sm"
                                className="dark:text-gray-400"
                              >
                                <EllipsisVerticalIcon className="h-4 w-4" />
                              </IconButton>
                            </MenuHandler>
                            <MenuList className="dark:border-gray-700 dark:bg-gray-800 dark:text-white">
                              <MenuItem
                                onClick={() =>
                                  handleToggleStatus(user.id, user.enabled)
                                }
                                className="dark:hover:bg-gray-700"
                              >
                                {user.enabled ? "Disable User" : "Enable User"}
                              </MenuItem>
                              <MenuItem
                                className="text-red-500 dark:hover:bg-gray-700"
                                onClick={() => handleDeleteUser(user.id)}
                              >
                                Delete User
                              </MenuItem>
                            </MenuList>
                          </Menu>
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>

        {/* Pagination */}
        {totalPages > 1 && (
          <div className="flex items-center justify-between border-t border-gray-200 px-6 py-4 dark:border-white/10">
            <Typography
              variant="small"
              className="text-gray-600 dark:text-gray-400"
            >
              Page {currentPage + 1} of {totalPages}
            </Typography>
            <div className="flex gap-2">
              <Button
                variant="outlined"
                size="sm"
                disabled={currentPage === 0}
                onClick={() => setCurrentPage(currentPage - 1)}
                className="dark:border-white/10 dark:text-white"
              >
                Previous
              </Button>
              <Button
                variant="outlined"
                size="sm"
                disabled={currentPage >= totalPages - 1}
                onClick={() => setCurrentPage(currentPage + 1)}
                className="dark:border-white/10 dark:text-white"
              >
                Next
              </Button>
            </div>
          </div>
        )}
      </GlassCard>
    </div>
  );
}

export default Users;
