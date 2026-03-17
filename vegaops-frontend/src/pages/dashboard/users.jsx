import React, { useState, useEffect, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import { userService } from '@/services/authService';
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
} from '@material-tailwind/react';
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
} from '@heroicons/react/24/outline';
import { motion } from "framer-motion";
import { toast } from "react-hot-toast";
import {
    PieChart, Pie, Cell, ResponsiveContainer, BarChart, Bar, XAxis, YAxis,
    CartesianGrid, Tooltip as RechartsTooltip, Legend, AreaChart, Area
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
        <div className={`relative overflow-hidden rounded-2xl backdrop-blur-xl 
            bg-white dark:bg-gray-900/60 
            border border-gray-200 dark:border-white/10 
            shadow-lg dark:shadow-2xl ${className}`}
            style={{ boxShadow: `0 0 40px -10px ${glowColor}15, 0 4px 6px -1px rgba(0, 0, 0, 0.1)` }}>
            <div className="absolute inset-0 opacity-10 dark:opacity-30 pointer-events-none"
                style={{ background: `linear-gradient(135deg, ${glowColor}08 0%, transparent 50%, ${glowColor}04 100%)` }} />
            {children}
        </div>
    );
}

// Custom Tooltip for charts
function CustomTooltip({ active, payload, label }) {
    if (active && payload && payload.length) {
        return (
            <div className="backdrop-blur-xl bg-white dark:bg-gray-900/90 border border-gray-200 dark:border-white/10 rounded-lg p-3 shadow-xl">
                {label && <Typography variant="small" className="text-gray-500 dark:text-gray-400 mb-1">{label}</Typography>}
                {payload.map((entry, index) => (
                    <div key={index} className="flex items-center gap-2">
                        <div className="w-2 h-2 rounded-full" style={{ backgroundColor: entry.color }} />
                        <Typography variant="small" className="text-gray-800 dark:text-white font-medium">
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
    const [searchQuery, setSearchQuery] = useState('');
    const [selectedRole, setSelectedRole] = useState('all');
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
            const data = response.data?.content || response.content || response.data || [];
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
            toast.success('User approved');
            setPendingUsers(prev => prev.filter(u => u.id !== userId));
            fetchUsers();
        } catch {
            toast.error('Failed to approve user');
        } finally {
            setApprovingId(null);
        }
    };

    const handleReject = async (userId) => {
        setApprovingId(userId);
        try {
            await userService.rejectUser(userId);
            toast.success('User rejected');
            setPendingUsers(prev => prev.filter(u => u.id !== userId));
        } catch {
            toast.error('Failed to reject user');
        } finally {
            setApprovingId(null);
        }
    };

    const fetchUsers = useCallback(async (showRefreshing = false) => {
        if (showRefreshing) setRefreshing(true);
        setLoading(true);
        try {
            let response;
            if (selectedRole === 'all') {
                response = await userService.getAllUsers(currentPage, 10);
            } else {
                response = await userService.getUsersByRole(selectedRole, currentPage, 10);
            }
            const userData = response.data?.content || response.content || response.data || [];
            setUsers(userData);
            setTotalPages(response.data?.totalPages || response.totalPages || 1);
            setTotalElements(response.data?.totalElements || response.totalElements || userData.length);
        } catch (error) {
            console.error('Failed to fetch users:', error);
            toast.error('Failed to load users');
        } finally {
            setLoading(false);
            if (showRefreshing) setRefreshing(false);
        }
    }, [currentPage, selectedRole]);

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
            const response = await userService.searchUsers(searchQuery, currentPage, 10);
            const userData = response.data || response;
            setUsers(userData.content || userData || []);
            setTotalPages(userData.totalPages || 1);
        } catch (error) {
            console.error('Search failed:', error);
            toast.error('Search failed');
        } finally {
            setLoading(false);
        }
    };

    const handleToggleStatus = async (userId, currentStatus) => {
        try {
            await userService.updateUserStatus(userId, !currentStatus);
            toast.success(`User ${currentStatus ? 'disabled' : 'enabled'} successfully`);
            fetchUsers();
        } catch (error) {
            console.error('Failed to update user status:', error);
            toast.error('Failed to update user status');
        }
    };

    const handleDeleteUser = async (userId) => {
        if (!confirm('Are you sure you want to delete this user?')) return;
        try {
            await userService.deleteUser(userId);
            toast.success('User deleted successfully');
            fetchUsers();
        } catch (error) {
            console.error('Failed to delete user:', error);
            toast.error('Failed to delete user');
        }
    };

    const getRoleBadgeColor = (role) => {
        const colors = { ADMIN: 'red', MANAGER: 'blue', USER: 'green', GUEST: 'gray' };
        return colors[role] || 'gray';
    };

    // Calculate real stats
    const totalUsers = totalElements || users.length;
    const activeUsers = Array.isArray(users) ? users.filter(u => u.enabled).length : 0;
    const inactiveUsers = totalUsers - activeUsers;
    const adminUsers = Array.isArray(users) ? users.filter(u => u.role === 'ADMIN').length : 0;

    // Chart data
    const statusData = [
        { name: "Active", value: activeUsers, color: COLORS.success },
        { name: "Inactive", value: inactiveUsers, color: COLORS.danger },
    ].filter(item => item.value > 0);

    const roleData = [
        { name: "Admin", value: adminUsers, color: COLORS.danger },
        { name: "Manager", value: Array.isArray(users) ? users.filter(u => u.role === 'MANAGER').length : 0, color: COLORS.info },
        { name: "User", value: Array.isArray(users) ? users.filter(u => u.role === 'USER').length : 0, color: COLORS.success },
        { name: "Guest", value: Array.isArray(users) ? users.filter(u => u.role === 'GUEST').length : 0, color: COLORS.warning },
    ].filter(item => item.value > 0);

    const sortedUsers = [...(Array.isArray(users) ? users : [])].sort((a, b) => {
        if (sortBy === "name") return `${a.firstName} ${a.lastName}`.localeCompare(`${b.firstName} ${b.lastName}`);
        if (sortBy === "email") return (a.email || "").localeCompare(b.email || "");
        if (sortBy === "created") return new Date(b.createdAt) - new Date(a.createdAt);
        return 0;
    });

    const formatDate = (dateString) => {
        if (!dateString) return 'N/A';
        return new Date(dateString).toLocaleDateString('en-US', { year: 'numeric', month: 'short', day: 'numeric' });
    };

    return (
        <div className="flex flex-col gap-8 pb-8 min-h-screen">
            {/* Header Section */}
            <div className={`flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 transition-all duration-700 ${mounted ? "opacity-100 translate-y-0" : "opacity-0 translate-y-4"}`}>
                <div>
                    <Typography variant="h4" className="font-bold text-gray-900 dark:text-white">
                        User Management
                    </Typography>
                    <Typography variant="small" className="text-gray-500 dark:text-gray-400 mt-1">
                        Manage user accounts and permissions
                    </Typography>
                </div>
                <div className="flex gap-2">
                    <Button
                        variant="outlined"
                        size="sm"
                        className="flex items-center gap-2 border-gray-300 dark:border-white/20 text-gray-600 dark:text-gray-300 hover:bg-gray-50 dark:hover:bg-white/5 transition-all rounded-xl"
                        onClick={() => fetchUsers(true)}
                    >
                        <ArrowPathIcon className={`h-4 w-4 ${refreshing ? 'animate-spin' : ''}`} />
                        Refresh
                    </Button>
                    <Button
                        variant="filled"
                        size="sm"
                        className="flex items-center gap-2 bg-[#1a6386] hover:bg-[#165370] transition-all rounded-xl"
                        onClick={() => navigate('/dashboard/users/create')}
                    >
                        <UserPlusIcon className="h-4 w-4" />
                        Add User
                    </Button>
                </div>
            </div>

            {/* Statistics Cards Grid */}
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
                {/* Total Users */}
                <GlassCard glowColor={COLORS.primary} className={`p-6 transition-all duration-700 delay-100 ${mounted ? "opacity-100 translate-y-0" : "opacity-0 translate-y-4"}`}>
                    <div className="flex items-center justify-between">
                        <div>
                            <Typography variant="small" className="font-bold text-gray-500 dark:text-gray-400 uppercase tracking-wider text-xs mb-2">
                                Total Users
                            </Typography>
                            <Typography variant="h3" className="font-bold text-gray-900 dark:text-white">
                                <AnimatedCounter value={totalUsers} />
                            </Typography>
                            <Typography variant="small" className="text-gray-500 dark:text-gray-500">
                                Registered accounts
                            </Typography>
                        </div>
                        <div className="relative w-20 h-20">
                            <ResponsiveContainer width="100%" height="100%">
                                <PieChart>
                                    <Pie data={[{ value: 70, fill: COLORS.primary }, { value: 30, fill: `${COLORS.primary}20` }]}
                                        cx="50%" cy="50%" innerRadius={28} outerRadius={36} startAngle={90} endAngle={-270} dataKey="value" stroke="none">
                                        <Cell fill={COLORS.primary} />
                                        <Cell fill={`${COLORS.primary}20`} />
                                    </Pie>
                                </PieChart>
                            </ResponsiveContainer>
                            <div className="absolute inset-0 flex items-center justify-center">
                                <UserGroupIcon className="w-6 h-6" style={{ color: COLORS.primary }} />
                            </div>
                        </div>
                    </div>
                </GlassCard>

                {/* Active Users */}
                <GlassCard glowColor={COLORS.success} className={`p-6 transition-all duration-700 delay-200 ${mounted ? "opacity-100 translate-y-0" : "opacity-0 translate-y-4"}`}>
                    <div className="flex items-center justify-between">
                        <div>
                            <Typography variant="small" className="font-bold text-gray-500 dark:text-gray-400 uppercase tracking-wider text-xs mb-2">
                                Active Users
                            </Typography>
                            <Typography variant="h3" className="font-bold text-gray-900 dark:text-white">
                                <AnimatedCounter value={activeUsers} />
                            </Typography>
                            <Typography variant="small" className="text-gray-500 dark:text-gray-500">
                                Currently enabled
                            </Typography>
                        </div>
                        <div className="h-14 w-14 rounded-xl flex items-center justify-center" style={{ backgroundColor: `${COLORS.success}15` }}>
                            <CheckCircleIcon className="h-7 w-7" style={{ color: COLORS.success }} />
                        </div>
                    </div>
                </GlassCard>

                {/* Admin Users */}
                <GlassCard glowColor={COLORS.danger} className={`p-6 transition-all duration-700 delay-300 ${mounted ? "opacity-100 translate-y-0" : "opacity-0 translate-y-4"}`}>
                    <div className="flex items-center justify-between">
                        <div>
                            <Typography variant="small" className="font-bold text-gray-500 dark:text-gray-400 uppercase tracking-wider text-xs mb-2">
                                Admins
                            </Typography>
                            <Typography variant="h3" className="font-bold text-gray-900 dark:text-white">
                                <AnimatedCounter value={adminUsers} />
                            </Typography>
                            <Typography variant="small" className="text-gray-500 dark:text-gray-500">
                                With full access
                            </Typography>
                        </div>
                        <div className="h-14 w-14 rounded-xl flex items-center justify-center" style={{ backgroundColor: `${COLORS.danger}15` }}>
                            <ShieldCheckIcon className="h-7 w-7" style={{ color: COLORS.danger }} />
                        </div>
                    </div>
                </GlassCard>

                {/* Activity Rate */}
                <GlassCard glowColor={COLORS.info} className={`p-6 transition-all duration-700 delay-400 ${mounted ? "opacity-100 translate-y-0" : "opacity-0 translate-y-4"}`}>
                    <div className="flex items-center justify-between">
                        <div>
                            <Typography variant="small" className="font-bold text-gray-500 dark:text-gray-400 uppercase tracking-wider text-xs mb-2">
                                Activity Rate
                            </Typography>
                            <Typography variant="h3" className="font-bold text-gray-900 dark:text-white">
                                {totalUsers > 0 ? Math.round((activeUsers / totalUsers) * 100) : 0}%
                            </Typography>
                            <Typography variant="small" className="text-gray-500 dark:text-gray-500">
                                Users are active
                            </Typography>
                        </div>
                        <div className="relative w-20 h-20">
                            <ResponsiveContainer width="100%" height="100%">
                                <PieChart>
                                    <Pie data={[{ value: totalUsers > 0 ? (activeUsers / totalUsers) * 100 : 0, fill: COLORS.info }, { value: totalUsers > 0 ? (inactiveUsers / totalUsers) * 100 : 100, fill: `${COLORS.info}20` }]}
                                        cx="50%" cy="50%" innerRadius={28} outerRadius={36} startAngle={90} endAngle={-270} dataKey="value" stroke="none">
                                        <Cell fill={COLORS.info} />
                                        <Cell fill={`${COLORS.info}20`} />
                                    </Pie>
                                </PieChart>
                            </ResponsiveContainer>
                            <div className="absolute inset-0 flex items-center justify-center">
                                <ChartPieIcon className="w-6 h-6" style={{ color: COLORS.info }} />
                            </div>
                        </div>
                    </div>
                </GlassCard>
            </div>

            {/* Charts Section */}
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                {/* User Status Distribution */}
                <GlassCard glowColor={COLORS.success} className={`p-6 transition-all duration-700 delay-500 ${mounted ? "opacity-100 translate-y-0" : "opacity-0 translate-y-4"}`}>
                    <div className="flex items-center gap-2 mb-6">
                        <div className="w-1 h-5 rounded-full" style={{ backgroundColor: COLORS.success }} />
                        <Typography variant="h6" className="font-bold text-gray-900 dark:text-white">
                            User Status
                        </Typography>
                    </div>
                    <div className="h-[250px]">
                        <ResponsiveContainer width="100%" height="100%">
                            <PieChart>
                                <Pie data={statusData} cx="50%" cy="50%" innerRadius={60} outerRadius={90} paddingAngle={3} dataKey="value">
                                    {statusData.map((entry, index) => (
                                        <Cell key={`cell-${index}`} fill={entry.color} stroke="rgba(255,255,255,0.1)" strokeWidth={2} />
                                    ))}
                                </Pie>
                                <RechartsTooltip content={<CustomTooltip />} />
                                <Legend verticalAlign="bottom" height={36} iconType="circle"
                                    formatter={(value) => <span className="text-gray-600 dark:text-gray-400 text-xs">{value}</span>} />
                            </PieChart>
                        </ResponsiveContainer>
                    </div>
                </GlassCard>

                {/* Users by Role */}
                <GlassCard glowColor={COLORS.purple} className={`p-6 transition-all duration-700 delay-600 ${mounted ? "opacity-100 translate-y-0" : "opacity-0 translate-y-4"}`}>
                    <div className="flex items-center gap-2 mb-6">
                        <div className="w-1 h-5 rounded-full" style={{ backgroundColor: COLORS.purple }} />
                        <Typography variant="h6" className="font-bold text-gray-900 dark:text-white">
                            Users by Role
                        </Typography>
                    </div>
                    <div className="h-[250px]">
                        <ResponsiveContainer width="100%" height="100%">
                            <BarChart data={roleData}>
                                <CartesianGrid strokeDasharray="3 3" stroke="rgba(148, 163, 184, 0.2)" />
                                <XAxis dataKey="name" stroke="rgba(100, 116, 139, 0.6)" fontSize={12} tickLine={false} />
                                <YAxis stroke="rgba(100, 116, 139, 0.6)" fontSize={12} tickLine={false} axisLine={false} />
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
                <GlassCard glowColor={COLORS.warning} className={`transition-all duration-700 delay-650 ${mounted ? "opacity-100 translate-y-0" : "opacity-0 translate-y-4"}`}>
                    <div className="p-6 border-b border-gray-200 dark:border-white/10 flex items-center justify-between">
                        <div className="flex items-center gap-3">
                            <div className="p-2 rounded-lg" style={{ backgroundColor: `${COLORS.warning}18` }}>
                                <BellAlertIcon className="h-6 w-6" style={{ color: COLORS.warning }} />
                            </div>
                            <div>
                                <Typography variant="h6" className="font-bold text-gray-900 dark:text-white flex items-center gap-2">
                                    Pending Approvals
                                    {pendingUsers.length > 0 && (
                                        <span className="inline-flex items-center justify-center h-5 min-w-5 px-1.5 rounded-full text-xs font-bold text-white" style={{ backgroundColor: COLORS.warning }}>
                                            {pendingUsers.length}
                                        </span>
                                    )}
                                </Typography>
                                <Typography variant="small" className="text-gray-500 dark:text-gray-400">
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
                                <div key={u.id} className="flex items-center justify-between px-6 py-4 hover:bg-amber-50/30 dark:hover:bg-amber-900/10 transition-colors">
                                    <div className="flex items-center gap-3">
                                        <Avatar
                                            src={`https://ui-avatars.com/api/?name=${u.firstName || u.username}+${u.lastName || ''}&background=f59e0b&color=fff`}
                                            alt={u.username}
                                            size="sm"
                                        />
                                        <div>
                                            <Typography variant="small" className="font-semibold text-gray-900 dark:text-white">
                                                {u.firstName} {u.lastName}
                                                {!u.firstName && u.username}
                                            </Typography>
                                            <Typography variant="small" className="text-xs text-gray-500 dark:text-gray-400">
                                                {u.email} &bull; registered {u.createdAt ? new Date(u.createdAt).toLocaleDateString() : ''}
                                            </Typography>
                                        </div>
                                    </div>
                                    <div className="flex items-center gap-2">
                                        <Chip size="sm" value="Pending" className="text-[10px] py-0.5 px-2 bg-amber-100 text-amber-700 border-0" />
                                        <Button
                                            size="sm"
                                            className="flex items-center gap-1.5 bg-green-500 hover:bg-green-600 text-white rounded-lg px-3 py-1.5 text-xs font-medium"
                                            disabled={approvingId === u.id}
                                            onClick={() => handleApprove(u.id)}
                                        >
                                            {approvingId === u.id ? <Spinner className="h-3 w-3" /> : <CheckCircleIcon className="h-4 w-4" />}
                                            Approve
                                        </Button>
                                        <Button
                                            size="sm"
                                            variant="outlined"
                                            className="flex items-center gap-1.5 border-red-300 text-red-500 hover:bg-red-50 dark:hover:bg-red-900/20 rounded-lg px-3 py-1.5 text-xs font-medium"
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
            <GlassCard glowColor={COLORS.primary} className={`transition-all duration-700 delay-700 ${mounted ? "opacity-100 translate-y-0" : "opacity-0 translate-y-4"}`}>
                <div className="p-6 border-b border-gray-200 dark:border-white/10 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
                    <div className="flex items-center gap-3">
                        <div className="p-2 rounded-lg" style={{ backgroundColor: `${COLORS.primary}15` }}>
                            <UserGroupIcon className="h-6 w-6" style={{ color: COLORS.primary }} />
                        </div>
                        <div>
                            <Typography variant="h6" className="font-bold text-gray-900 dark:text-white">
                                User Directory
                            </Typography>
                            <Typography variant="small" className="text-gray-500 dark:text-gray-400">
                                {totalElements} total users
                            </Typography>
                        </div>
                    </div>
                    <div className="flex items-center gap-3 w-full sm:w-auto">
                        <div className="relative flex w-full sm:w-72">
                            <Input
                                type="text"
                                label="Search users..."
                                value={searchQuery}
                                onChange={(e) => setSearchQuery(e.target.value)}
                                onKeyPress={(e) => e.key === 'Enter' && handleSearch()}
                                className="pr-20 dark:text-white"
                            />
                            <Button size="sm" color="blue" onClick={handleSearch} className="!absolute right-1 top-1 rounded">
                                <MagnifyingGlassIcon className="h-4 w-4" />
                            </Button>
                        </div>
                        <select
                            className="text-sm font-medium border border-gray-200 dark:border-gray-700 rounded-lg p-2.5 bg-white dark:bg-gray-800 dark:text-white outline-none focus:border-blue-500 transition-all min-w-[140px]"
                            value={sortBy}
                            onChange={(e) => setSortBy(e.target.value)}
                        >
                            <option value="name">Sort by Name</option>
                            <option value="email">Sort by Email</option>
                            <option value="created">Sort by Date</option>
                        </select>
                        <Menu>
                            <MenuHandler>
                                <Button variant="outlined" className="flex items-center gap-2 dark:text-white dark:border-white/10 h-[42px] px-4">
                                    <FunnelIcon className="h-4 w-4" />
                                    {selectedRole === 'all' ? 'All Roles' : selectedRole}
                                </Button>
                            </MenuHandler>
                            <MenuList className="dark:bg-gray-900 dark:border-white/10 dark:text-white">
                                <MenuItem onClick={() => setSelectedRole('all')} className="dark:hover:bg-gray-800">All Roles</MenuItem>
                                <MenuItem onClick={() => setSelectedRole('ADMIN')} className="dark:hover:bg-gray-800">Admin</MenuItem>
                                <MenuItem onClick={() => setSelectedRole('MANAGER')} className="dark:hover:bg-gray-800">Manager</MenuItem>
                                <MenuItem onClick={() => setSelectedRole('USER')} className="dark:hover:bg-gray-800">User</MenuItem>
                                <MenuItem onClick={() => setSelectedRole('GUEST')} className="dark:hover:bg-gray-800">Guest</MenuItem>
                            </MenuList>
                        </Menu>
                    </div>
                </div>

                <div className="overflow-x-auto">
                    <table className="w-full min-w-max text-left">
                        <thead>
                            <tr className="bg-gray-50/50 dark:bg-gray-800/50">
                                {['User', 'Email', 'Role', 'Status', 'Created', 'Actions'].map((head) => (
                                    <th key={head} className="border-b border-gray-200 dark:border-white/10 py-3 px-6">
                                        <Typography variant="small" className="text-[10px] font-bold uppercase text-gray-400 dark:text-gray-500">
                                            {head}
                                        </Typography>
                                    </th>
                                ))}
                            </tr>
                        </thead>
                        <tbody>
                            {loading ? (
                                <tr>
                                    <td colSpan="6" className="py-8 text-center">
                                        <div className="flex justify-center">
                                            <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-500"></div>
                                        </div>
                                    </td>
                                </tr>
                            ) : sortedUsers.length === 0 ? (
                                <tr>
                                    <td colSpan="6" className="py-8 text-center text-gray-500 dark:text-gray-400">
                                        No users found
                                    </td>
                                </tr>
                            ) : (
                                sortedUsers.map((user, index) => {
                                    const isLast = index === sortedUsers.length - 1;
                                    const classes = isLast ? 'py-3 px-6' : 'py-3 px-6 border-b border-gray-200 dark:border-white/10';
                                    return (
                                        <tr key={user.id} className="hover:bg-gray-50/50 dark:hover:bg-gray-800/20 transition-colors group">
                                            <td className={classes}>
                                                <div className="flex items-center gap-3">
                                                    <Avatar
                                                        src={user.profilePictureUrl || `https://ui-avatars.com/api/?name=${user.firstName}+${user.lastName}&background=667eea&color=fff`}
                                                        alt={`${user.firstName} ${user.lastName}`}
                                                        size="sm"
                                                        className="border border-gray-200 dark:border-white/10"
                                                    />
                                                    <div>
                                                        <Typography variant="small" className="font-bold dark:text-white">
                                                            {user.firstName} {user.lastName}
                                                        </Typography>
                                                        <Typography variant="small" className="text-[10px] text-gray-400 dark:text-gray-500">
                                                            ID: {user.id}
                                                        </Typography>
                                                    </div>
                                                </div>
                                            </td>
                                            <td className={classes}>
                                                <Typography variant="small" className="text-xs text-gray-600 dark:text-gray-300">
                                                    {user.email}
                                                </Typography>
                                            </td>
                                            <td className={classes}>
                                                <Chip size="sm" variant="gradient" color={getRoleBadgeColor(user.role)} value={user.role || 'USER'} className="py-0.5 px-2 text-[11px]" />
                                            </td>
                                            <td className={classes}>
                                                <div className="flex items-center gap-2">
                                                    {user.enabled ? (
                                                        <CheckCircleIcon className="h-5 w-5 text-green-500" />
                                                    ) : (
                                                        <XCircleIcon className="h-5 w-5 text-red-500" />
                                                    )}
                                                    <Typography variant="small" className={`text-xs font-medium ${user.enabled ? 'text-green-500' : 'text-red-500'}`}>
                                                        {user.enabled ? 'Active' : 'Inactive'}
                                                    </Typography>
                                                </div>
                                            </td>
                                            <td className={classes}>
                                                <Typography variant="small" className="text-xs text-gray-500 dark:text-gray-400">
                                                    {formatDate(user.createdAt)}
                                                </Typography>
                                            </td>
                                            <td className={classes}>
                                                <div className="flex items-center gap-2">
                                                    <Tooltip content="Edit User">
                                                        <IconButton variant="text" size="sm" onClick={() => navigate(`/dashboard/users/${user.id}/edit`)} className="dark:text-gray-400">
                                                            <PencilIcon className="h-4 w-4" />
                                                        </IconButton>
                                                    </Tooltip>
                                                    <Menu>
                                                        <MenuHandler>
                                                            <IconButton variant="text" size="sm" className="dark:text-gray-400">
                                                                <EllipsisVerticalIcon className="h-4 w-4" />
                                                            </IconButton>
                                                        </MenuHandler>
                                                        <MenuList className="dark:bg-gray-800 dark:border-gray-700 dark:text-white">
                                                            <MenuItem onClick={() => handleToggleStatus(user.id, user.enabled)} className="dark:hover:bg-gray-700">
                                                                {user.enabled ? 'Disable User' : 'Enable User'}
                                                            </MenuItem>
                                                            <MenuItem className="text-red-500 dark:hover:bg-gray-700" onClick={() => handleDeleteUser(user.id)}>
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
                    <div className="flex items-center justify-between px-6 py-4 border-t border-gray-200 dark:border-white/10">
                        <Typography variant="small" className="text-gray-600 dark:text-gray-400">
                            Page {currentPage + 1} of {totalPages}
                        </Typography>
                        <div className="flex gap-2">
                            <Button variant="outlined" size="sm" disabled={currentPage === 0} onClick={() => setCurrentPage(currentPage - 1)} className="dark:text-white dark:border-white/10">
                                Previous
                            </Button>
                            <Button variant="outlined" size="sm" disabled={currentPage >= totalPages - 1} onClick={() => setCurrentPage(currentPage + 1)} className="dark:text-white dark:border-white/10">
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
