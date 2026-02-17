import React, { useState, useEffect } from "react";
import {
  AreaChart,
  Area,
  BarChart,
  Bar,
  PieChart,
  Pie,
  Cell,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  Legend,
} from "recharts";
import {
  Typography,
  Chip,
  Button,
  Spinner,
} from "@material-tailwind/react";
import {
  TicketIcon,
  CommandLineIcon,
  ShieldCheckIcon,
  ArrowPathIcon,
  ServerIcon,
  LockClosedIcon,
  ChartBarIcon,
  BoltIcon,
} from "@heroicons/react/24/outline";
import { CheckCircleIcon } from "@heroicons/react/24/solid";
import { useDashboardData } from "@/hooks/useDashboardData";
import { useAuth } from "@/contexts/AuthContext";
import { ticketService } from "@/services/ticketService";

// Brand Colors
const COLORS = {
  primary: "#207ba7",
  primaryDark: "#1a6386",
  primaryLight: "#38a4d8",
  success: "#22c55e",
  warning: "#f59e0b",
  danger: "#ef4444",
  info: "#3b82f6",
  purple: "#8b5cf6",
  dark: {
    bg: "#0f172a",
    card: "#1e293b",
    border: "#334155",
  },
  light: {
    bg: "#f8fafc",
    card: "#ffffff",
    border: "#e2e8f0",
  },
};

// Chart color palette
const CHART_COLORS = [COLORS.primary, COLORS.success, COLORS.warning, COLORS.purple, COLORS.danger];

// Animated Counter Component
function AnimatedCounter({ value, duration = 1500, suffix = "" }) {
  const [count, setCount] = useState(0);
  
  useEffect(() => {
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
  
  return <span>{count}{suffix}</span>;
}

// Glass Card Component with glow effect - supports both light and dark modes
function GlassCard({ children, className = "", glowColor = COLORS.primary }) {
  return (
    <div 
      className={`relative overflow-hidden rounded-2xl backdrop-blur-xl 
        bg-white dark:bg-gray-900/60 
        border border-gray-200 dark:border-white/10 
        shadow-lg dark:shadow-2xl ${className}`}
      style={{
        boxShadow: `0 0 40px -10px ${glowColor}15, 0 4px 6px -1px rgba(0, 0, 0, 0.1)`,
      }}
    >
      {/* Gradient overlay - subtle in light mode, more visible in dark */}
      <div 
        className="absolute inset-0 opacity-10 dark:opacity-30 pointer-events-none"
        style={{
          background: `linear-gradient(135deg, ${glowColor}08 0%, transparent 50%, ${glowColor}04 100%)`,
        }}
      />
      {children}
    </div>
  );
}

// Radial Progress Stat Card
function RadialStatCard({ 
  title, 
  value, 
  maxValue, 
  icon: Icon, 
  color = COLORS.primary, 
  subtitle,
  onClick,
  delay = 0 
}) {
  const [isVisible, setIsVisible] = useState(false);
  const percentage = Math.min(100, Math.max(0, (value / maxValue) * 100));
  
  useEffect(() => {
    const timer = setTimeout(() => setIsVisible(true), delay);
    return () => clearTimeout(timer);
  }, [delay]);
  
  const data = [
    { name: "Progress", value: percentage, fill: color },
    { name: "Remaining", value: 100 - percentage, fill: `${color}20` },
  ];
  
  return (
    <GlassCard 
      glowColor={color}
      className={`p-6 cursor-pointer transition-all duration-500 hover:scale-[1.02] hover:border-white/20 ${
        isVisible ? "opacity-100 translate-y-0" : "opacity-0 translate-y-4"
      }`}
      onClick={onClick}
    >
      <div className="flex items-center justify-between">
        <div className="flex-1">
          <Typography variant="small" className="font-bold text-gray-500 dark:text-gray-400 uppercase tracking-widest text-xs mb-2">
            {title}
          </Typography>
          <div className="flex items-baseline gap-1">
            <Typography variant="h3" className="font-bold text-gray-900 dark:text-white">
              <AnimatedCounter value={value} />
            </Typography>
            {subtitle && (
              <Typography variant="small" className="text-gray-500 dark:text-gray-500">
                {subtitle}
              </Typography>
            )}
          </div>
        </div>
        
        <div className="relative w-20 h-20">
          <ResponsiveContainer width="100%" height="100%">
            <PieChart>
              <Pie
                data={data}
                cx="50%"
                cy="50%"
                innerRadius={28}
                outerRadius={36}
                startAngle={90}
                endAngle={-270}
                dataKey="value"
                stroke="none"
              >
                {data.map((entry, index) => (
                  <Cell key={`cell-${index}`} fill={entry.fill} />
                ))}
              </Pie>
            </PieChart>
          </ResponsiveContainer>
          <div className="absolute inset-0 flex items-center justify-center">
            <Icon className="w-6 h-6" style={{ color }} />
          </div>
          {/* Glow effect */}
          <div 
            className="absolute inset-0 rounded-full blur-xl opacity-40"
            style={{ backgroundColor: color }}
          />
        </div>
      </div>
    </GlassCard>
  );
}

// Custom Tooltip for charts
function CustomTooltip({ active, payload, label }) {
  if (active && payload && payload.length) {
    return (
      <div className="backdrop-blur-xl bg-white dark:bg-gray-900/90 border border-gray-200 dark:border-white/10 rounded-lg p-3 shadow-xl dark:shadow-2xl">
        {label && (
          <Typography variant="small" className="text-gray-500 dark:text-gray-400 mb-1">
            {label}
          </Typography>
        )}
        {payload.map((entry, index) => (
          <div key={index} className="flex items-center gap-2">
            <div 
              className="w-2 h-2 rounded-full" 
              style={{ backgroundColor: entry.color }}
            />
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

// Main Dashboard Component
export function Home() {
  const { user } = useAuth();
  const { stats, timeline, charts, loading, error, refresh } = useDashboardData(30000);

  const [recentTickets, setRecentTickets] = useState([]);
  const [loadingTickets, setLoadingTickets] = useState(true);
  const [statusFilter, setStatusFilter] = useState("ALL");
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  // Fetch recent tickets
  useEffect(() => {
    const fetchRecentTickets = async () => {
      try {
        const response = await ticketService.getMySubmittedTickets(0, 10);
        setRecentTickets(response.content || []);
        setLoadingTickets(false);
      } catch (error) {
        console.error("Failed to fetch recent tickets:", error);
        setLoadingTickets(false);
      }
    };

    fetchRecentTickets();
  }, []);

  const getStatusColor = (status) => {
    switch (status) {
      case "NEW": return "blue";
      case "OPEN": return "green";
      case "IN_PROGRESS": return "amber";
      case "RESOLVED": return "teal";
      case "CLOSED": return "gray";
      default: return "blue-gray";
    }
  };

  const getStatusGlowColor = (status) => {
    switch (status) {
      case "NEW": return COLORS.info;
      case "OPEN": return COLORS.success;
      case "IN_PROGRESS": return COLORS.warning;
      case "RESOLVED": return COLORS.primary;
      case "CLOSED": return "#64748b";
      default: return COLORS.primary;
    }
  };

  const handleStatusFilter = (status) => {
    setStatusFilter(status === statusFilter ? "ALL" : status);
  };

  const filteredTickets = statusFilter === "ALL"
    ? recentTickets
    : recentTickets.filter(t => t.status === statusFilter);

  // Calculate metrics from backend response
  const totalTickets = stats?.ticketStats?.totalTickets || 0;
  const openTickets = stats?.ticketStats?.openTickets || 0;
  const inProgressTickets = stats?.ticketStats?.inProgressTickets || 0;
  const resolvedTickets = stats?.ticketStats?.resolvedTickets || 0;
  const closedTickets = stats?.ticketStats?.closedTickets || 0;
  // New tickets today from backend (use ticketsCreatedToday if available)
  const newTickets = stats?.ticketStats?.ticketsCreatedToday || 0;
  
  const resolutionRate = totalTickets
    ? Math.round(((resolvedTickets + closedTickets) / totalTickets) * 100)
    : 0;

  const totalAssets = stats?.assetStats?.totalAssets || 0;
  const bitLockerEnabled = stats?.bitLockerStats?.bitLockerEnabled || 0;
  const bitLockerTotal = stats?.bitLockerStats?.totalMachinesWithBitLocker || 1;
  const securityScore = Math.round((bitLockerEnabled / bitLockerTotal) * 100);

  // Chart data preparation
  const ticketStatusData = [
    { name: "New", value: newTickets, color: COLORS.info },
    { name: "Open", value: openTickets, color: COLORS.success },
    { name: "In Progress", value: inProgressTickets, color: COLORS.warning },
    { name: "Resolved", value: resolvedTickets, color: COLORS.primary },
    { name: "Closed", value: closedTickets, color: "#64748b" },
  ].filter(item => item.value > 0);

  const bitLockerData = [
    { name: "Enabled", value: bitLockerEnabled, color: COLORS.success },
    { name: "Disabled", value: stats?.bitLockerStats?.bitLockerDisabled || 0, color: COLORS.danger },
    // Unknown calculated if needed (total - enabled - disabled)
    { name: "Unknown", value: Math.max(0, bitLockerTotal - bitLockerEnabled - (stats?.bitLockerStats?.bitLockerDisabled || 0)), color: "#94a3b8" },
  ].filter(item => item.value > 0);

  const priorityData = [
    { name: "Critical", value: stats?.ticketStats?.criticalTickets || 0, color: COLORS.danger },
    { name: "High", value: stats?.ticketStats?.highPriorityTickets || 0, color: COLORS.warning },
    { name: "Medium", value: stats?.ticketStats?.ticketsByPriority?.MEDIUM || 0, color: COLORS.primary },
    { name: "Low", value: stats?.ticketStats?.ticketsByPriority?.LOW || 0, color: COLORS.success },
  ].filter(item => item.value > 0);

  // Timeline data - ensure timeline is always an array
  const timelineArray = Array.isArray(timeline) ? timeline : 
                        timeline?.data && Array.isArray(timeline.data) ? timeline.data : 
                        [];
  const timelineData = timelineArray.map(day => ({
    date: day?.date ? new Date(day.date).toLocaleDateString("en-US", { weekday: "short" }) : '',
    tickets: day?.count || 0,
    created: day?.created || 0,
    resolved: day?.resolved || 0,
  }));

  if (loading && !stats) {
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
            Initializing Dashboard...
          </Typography>
        </div>
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-8 pb-8 min-h-screen">
      {/* Animated Background */}
      <div className="fixed inset-0 pointer-events-none overflow-hidden">
        <div 
          className="absolute -top-1/2 -right-1/2 w-full h-full opacity-20"
          style={{
            background: `radial-gradient(circle, ${COLORS.primary}30 0%, transparent 70%)`,
          }}
        />
        <div 
          className="absolute -bottom-1/2 -left-1/2 w-full h-full opacity-10"
          style={{
            background: `radial-gradient(circle, ${COLORS.success}30 0%, transparent 70%)`,
          }}
        />
      </div>

      {/* Header Section */}
      <div className={`relative flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 transition-all duration-700 ${mounted ? "opacity-100 translate-y-0" : "opacity-0 translate-y-4"}`}>
        <div>
          <Typography variant="h4" className="font-bold text-gray-900 dark:text-white">
            Welcome back{user?.firstName ? `, ${user.firstName}` : ""}
          </Typography>
          <Typography variant="small" className="text-gray-500 dark:text-gray-400 mt-1">
            Real-time overview of your IT operations and security metrics
          </Typography>
        </div>
        <Button
          variant="outlined"
          size="sm"
          className="flex items-center gap-2 border-gray-300 dark:border-white/20 text-gray-600 dark:text-gray-300 hover:bg-gray-50 dark:hover:bg-white/5 hover:border-cyan-500/50 transition-all duration-300 rounded-xl backdrop-blur-sm"
          onClick={refresh}
        >
          <ArrowPathIcon className="h-4 w-4" />
          Refresh
        </Button>
      </div>

      {/* Statistics Cards Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        <RadialStatCard
          title="Total Tickets"
          value={totalTickets}
          maxValue={Math.max(totalTickets, 100)}
          icon={TicketIcon}
          color={COLORS.primary}
          delay={100}
        />
        <RadialStatCard
          title="Active Issues"
          value={openTickets + inProgressTickets}
          maxValue={Math.max(totalTickets, 50)}
          icon={BoltIcon}
          color={COLORS.warning}
          delay={200}
        />
        <RadialStatCard
          title="Resolution Rate"
          value={resolutionRate}
          maxValue={100}
          icon={ChartBarIcon}
          color={COLORS.success}
          subtitle="%"
          delay={300}
        />
        <RadialStatCard
          title="Security Score"
          value={securityScore}
          maxValue={100}
          icon={ShieldCheckIcon}
          color={COLORS.primaryLight}
          subtitle="%"
          delay={400}
        />
      </div>

      {/* Main Charts Section */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Ticket Status Distribution - Donut Chart with Glow */}
        <GlassCard 
          glowColor={COLORS.primary}
          className={`transition-all duration-700 delay-500 ${mounted ? "opacity-100 translate-y-0" : "opacity-0 translate-y-4"}`}
        >
          <div className="p-6 border-b border-gray-200 dark:border-white/5">
            <Typography variant="h6" className="font-bold text-gray-900 dark:text-white flex items-center gap-2">
              <div className="w-1 h-5 rounded-full" style={{ backgroundColor: COLORS.primary }} />
              Ticket Status
            </Typography>
            <Typography variant="small" className="text-gray-500 dark:text-gray-400 mt-1">
              Distribution by current status
            </Typography>
          </div>
          <div className="p-6">
            <ResponsiveContainer width="100%" height={250}>
              <PieChart>
                <Pie
                  data={ticketStatusData}
                  cx="50%"
                  cy="50%"
                  innerRadius={60}
                  outerRadius={90}
                  paddingAngle={3}
                  dataKey="value"
                  onClick={(data) => handleStatusFilter(data.name.toUpperCase().replace(" ", "_"))}
                  className="cursor-pointer"
                >
                  {ticketStatusData.map((entry, index) => (
                    <Cell 
                      key={`cell-${index}`} 
                      fill={entry.color}
                      stroke="rgba(255,255,255,0.1)"
                      strokeWidth={2}
                    />
                  ))}
                </Pie>
                <Tooltip content={<CustomTooltip />} />
                <Legend 
                  verticalAlign="bottom" 
                  height={36}
                  iconType="circle"
                  formatter={(value) => <span className="text-gray-600 dark:text-gray-400 text-xs">{value}</span>}
                />
              </PieChart>
            </ResponsiveContainer>
            {/* Center glow */}
            <div 
              className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-32 h-32 rounded-full blur-3xl opacity-20 pointer-events-none"
              style={{ backgroundColor: COLORS.primary }}
            />
          </div>
        </GlassCard>

        {/* Ticket Trend - Area Chart with Gradient */}
        <GlassCard 
          glowColor={COLORS.success}
          className={`transition-all duration-700 delay-600 ${mounted ? "opacity-100 translate-y-0" : "opacity-0 translate-y-4"}`}
        >
          <div className="p-6 border-b border-gray-200 dark:border-white/5">
            <Typography variant="h6" className="font-bold text-gray-900 dark:text-white flex items-center gap-2">
              <div className="w-1 h-5 rounded-full" style={{ backgroundColor: COLORS.success }} />
              Ticket Trend
            </Typography>
            <Typography variant="small" className="text-gray-500 dark:text-gray-400 mt-1">
              Daily activity over the last 7 days
            </Typography>
          </div>
          <div className="p-6">
            <ResponsiveContainer width="100%" height={250}>
              <AreaChart data={timelineData}>
                <defs>
                  <linearGradient id="colorTickets" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor={COLORS.primary} stopOpacity={0.3}/>
                    <stop offset="95%" stopColor={COLORS.primary} stopOpacity={0}/>
                  </linearGradient>
                  <linearGradient id="colorResolved" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor={COLORS.success} stopOpacity={0.3}/>
                    <stop offset="95%" stopColor={COLORS.success} stopOpacity={0}/>
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="rgba(100, 116, 139, 0.15)" />
                <XAxis 
                  dataKey="date" 
                  stroke="#64748b"
                  fontSize={11}
                  tickLine={false}
                />
                <YAxis 
                  stroke="#64748b"
                  fontSize={11}
                  tickLine={false}
                  axisLine={false}
                />
                <Tooltip content={<CustomTooltip />} />
                <Area
                  type="monotone"
                  dataKey="tickets"
                  name="Total Tickets"
                  stroke={COLORS.primary}
                  strokeWidth={2}
                  fillOpacity={1}
                  fill="url(#colorTickets)"
                />
                <Area
                  type="monotone"
                  dataKey="resolved"
                  name="Resolved"
                  stroke={COLORS.success}
                  strokeWidth={2}
                  fillOpacity={1}
                  fill="url(#colorResolved)"
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </GlassCard>

        {/* Priority Distribution - Bar Chart */}
        <GlassCard 
          glowColor={COLORS.warning}
          className={`transition-all duration-700 delay-700 ${mounted ? "opacity-100 translate-y-0" : "opacity-0 translate-y-4"}`}
        >
          <div className="p-6 border-b border-gray-200 dark:border-white/5">
            <Typography variant="h6" className="font-bold text-gray-900 dark:text-white flex items-center gap-2">
              <div className="w-1 h-5 rounded-full" style={{ backgroundColor: COLORS.warning }} />
              Priority Distribution
            </Typography>
            <Typography variant="small" className="text-gray-500 dark:text-gray-400 mt-1">
              Tickets by priority level
            </Typography>
          </div>
          <div className="p-6">
            <ResponsiveContainer width="100%" height={250}>
              <BarChart data={priorityData} layout="vertical">
                <CartesianGrid strokeDasharray="3 3" stroke="rgba(100, 116, 139, 0.15)" horizontal={false} />
                <XAxis 
                  type="number" 
                  stroke="#64748b"
                  fontSize={11}
                  tickLine={false}
                  axisLine={false}
                />
                <YAxis 
                  type="category" 
                  dataKey="name"
                  stroke="#64748b"
                  fontSize={11}
                  tickLine={false}
                  axisLine={false}
                  width={60}
                />
                <Tooltip content={<CustomTooltip />} />
                <Bar 
                  dataKey="value" 
                  name="Tickets"
                  radius={[0, 6, 6, 0]}
                  barSize={24}
                >
                  {priorityData.map((entry, index) => (
                    <Cell key={`cell-${index}`} fill={entry.color} />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        </GlassCard>
      </div>

      {/* Secondary Stats & Recent Tickets */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Recent Tickets Table */}
        <GlassCard 
          glowColor={COLORS.primary}
          className={`lg:col-span-2 transition-all duration-700 delay-800 ${mounted ? "opacity-100 translate-y-0" : "opacity-0 translate-y-4"}`}
        >
          <div className="p-6 border-b border-gray-200 dark:border-white/5 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
            <div>
              <Typography variant="h6" className="font-bold text-gray-900 dark:text-white flex items-center gap-2">
                <div className="w-1 h-5 rounded-full" style={{ backgroundColor: COLORS.primary }} />
                Recent Tickets
              </Typography>
              <Typography variant="small" className="text-gray-500 dark:text-gray-400 mt-1">
                Latest support requests {statusFilter !== "ALL" && `- Filtered by ${statusFilter}`}
              </Typography>
            </div>
            <div className="flex items-center gap-2">
              {statusFilter !== "ALL" && (
                <Button
                  size="sm"
                  variant="text"
                  className="text-gray-500 dark:text-gray-400 hover:text-gray-800 dark:hover:text-white text-xs normal-case"
                  onClick={() => setStatusFilter("ALL")}
                >
                  Clear Filter
                </Button>
              )}
              <select
                className="text-xs font-medium border-gray-300 dark:border-white/10 rounded-lg p-2 bg-white dark:bg-white/5 text-gray-700 dark:text-white outline-none focus:border-cyan-500/50 transition-all backdrop-blur-sm"
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value)}
              >
                <option value="ALL" className="bg-white dark:bg-gray-800">All Status</option>
                <option value="NEW" className="bg-white dark:bg-gray-800">New</option>
                <option value="OPEN" className="bg-white dark:bg-gray-800">Open</option>
                <option value="IN_PROGRESS" className="bg-white dark:bg-gray-800">In Progress</option>
                <option value="RESOLVED" className="bg-white dark:bg-gray-800">Resolved</option>
                <option value="CLOSED" className="bg-white dark:bg-gray-800">Closed</option>
              </select>
            </div>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left">
              <thead>
                <tr className="border-b border-gray-200 dark:border-white/5">
                  {["ID", "Subject", "Status", "Priority"].map((head) => (
                    <th key={head} className="p-4">
                      <Typography variant="small" className="text-[10px] font-bold uppercase text-gray-400 dark:text-gray-500 tracking-wider">
                        {head}
                      </Typography>
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {loadingTickets ? (
                  <tr>
                    <td colSpan="4" className="p-8 text-center">
                      <div className="flex justify-center">
                        <Spinner className="h-8 w-8" color="cyan" />
                      </div>
                    </td>
                  </tr>
                ) : filteredTickets.length > 0 ? (
                  filteredTickets.map((ticket, index) => (
                    <tr 
                      key={ticket.id} 
                      className="border-b border-gray-200 dark:border-white/5 hover:bg-gray-50 dark:hover:bg-white/5 transition-colors cursor-pointer group"
                      style={{
                        animationDelay: `${index * 50}ms`,
                      }}
                    >
                      <td className="p-4">
                        <Typography variant="small" className="font-bold text-cyan-600 dark:text-cyan-400 group-hover:text-cyan-500 dark:group-hover:text-cyan-300 transition-colors">
                          {ticket.ticketNumber}
                        </Typography>
                      </td>
                      <td className="p-4">
                        <Typography variant="small" className="font-medium text-gray-700 dark:text-gray-200 line-clamp-1">
                          {ticket.subject}
                        </Typography>
                      </td>
                      <td className="p-4">
                        <div className="flex items-center gap-2">
                          <div 
                            className="w-2 h-2 rounded-full animate-pulse"
                            style={{ backgroundColor: getStatusGlowColor(ticket.status) }}
                          />
                          <Chip 
                            value={ticket.status.replace("_", " ")} 
                            size="sm" 
                            color={getStatusColor(ticket.status)}
                            className="rounded-md text-[10px] font-medium backdrop-blur-sm"
                            style={{
                              backgroundColor: `${getStatusGlowColor(ticket.status)}20`,
                              borderColor: `${getStatusGlowColor(ticket.status)}40`,
                            }}
                          />
                        </div>
                      </td>
                      <td className="p-4">
                        <Typography variant="small" className="text-gray-500 dark:text-gray-400">
                          {ticket.priority || "Normal"}
                        </Typography>
                      </td>
                    </tr>
                  ))
                ) : (
                  <tr>
                    <td colSpan="4" className="p-8 text-center">
                      <Typography variant="paragraph" className="text-gray-400 dark:text-gray-500 font-medium">
                        No tickets found {statusFilter !== "ALL" ? `with status "${statusFilter}"` : "in the system"}.
                      </Typography>
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </GlassCard>

        {/* Side Panel - Security & System Status */}
        <div className="space-y-6">
          {/* Asset Security */}
          <GlassCard 
            glowColor={COLORS.success}
            className={`transition-all duration-700 delay-900 ${mounted ? "opacity-100 translate-y-0" : "opacity-0 translate-y-4"}`}
          >
            <div className="p-6 border-b border-white/5">
              <Typography variant="h6" className="font-bold text-white flex items-center gap-2">
                <LockClosedIcon className="w-4 h-4 text-green-400" />
                Asset Security
              </Typography>
            </div>
            <div className="p-6">
              <ResponsiveContainer width="100%" height={180}>
                <PieChart>
                  <Pie
                    data={bitLockerData}
                    cx="50%"
                    cy="50%"
                    innerRadius={45}
                    outerRadius={70}
                    paddingAngle={4}
                    dataKey="value"
                  >
                    {bitLockerData.map((entry, index) => (
                      <Cell key={`cell-${index}`} fill={entry.color} stroke="none" />
                    ))}
                  </Pie>
                  <Tooltip content={<CustomTooltip />} />
                </PieChart>
              </ResponsiveContainer>
              <div className="flex justify-center gap-4 mt-2">
                {bitLockerData.map((item) => (
                  <div key={item.name} className="flex items-center gap-1">
                    <div className="w-2 h-2 rounded-full" style={{ backgroundColor: item.color }} />
                    <Typography variant="small" className="text-gray-500 dark:text-gray-400 text-xs">
                      {item.name}: {item.value}
                    </Typography>
                  </div>
                ))}
              </div>
            </div>
          </GlassCard>

          {/* System Status */}
          <GlassCard 
            glowColor={COLORS.primary}
            className={`transition-all duration-700 delay-1000 ${mounted ? "opacity-100 translate-y-0" : "opacity-0 translate-y-4"}`}
          >
            <div className="p-6 border-b border-white/5">
              <Typography variant="h6" className="font-bold text-white">
                System Status
              </Typography>
            </div>
            <div className="p-6 space-y-4">
              {[
                { icon: CheckCircleIcon, label: "All Services", status: "Operational", color: COLORS.success },
                { icon: ShieldCheckIcon, label: "Security", status: "Active", color: COLORS.primary },
                { icon: ServerIcon, label: "API Gateway", status: "v2.0 Running", color: COLORS.info },
                { icon: CommandLineIcon, label: "Database", status: "Connected", color: COLORS.purple },
              ].map((service, index) => (
                <div key={index} className="flex items-center gap-4 group">
                  <div 
                    className="h-10 w-10 rounded-xl flex items-center justify-center transition-all duration-300 group-hover:scale-110"
                    style={{ 
                      backgroundColor: `${service.color}15`,
                      boxShadow: `0 0 20px -5px ${service.color}30`,
                    }}
                  >
                    <service.icon className="h-5 w-5" style={{ color: service.color }} />
                  </div>
                  <div className="flex-1">
                    <Typography variant="small" className="font-bold text-gray-200">
                      {service.label}
                    </Typography>
                    <Typography variant="small" className="text-xs font-medium" style={{ color: service.color }}>
                      {service.status}
                    </Typography>
                  </div>
                  <div 
                    className="w-2 h-2 rounded-full animate-pulse"
                    style={{ backgroundColor: service.color, boxShadow: `0 0 8px ${service.color}` }}
                  />
                </div>
              ))}
            </div>
          </GlassCard>

          {/* Quick Stats */}
          <GlassCard 
            glowColor={COLORS.warning}
            className={`transition-all duration-700 delay-1100 ${mounted ? "opacity-100 translate-y-0" : "opacity-0 translate-y-4"}`}
          >
            <div className="p-6 border-b border-white/5">
              <Typography variant="h6" className="font-bold text-white">
                Quick Stats
              </Typography>
            </div>
            <div className="p-6 space-y-4">
              {[
                { label: "Total Audits", value: stats?.auditStats?.totalAuditLogs || 0 },
                { label: "Machines Tracked", value: stats?.bitLockerStats?.totalMachinesWithBitLocker || 0 },
                { label: "Keys Retrieved Today", value: stats?.bitLockerStats?.bitLockerKeysRetrievedToday || 0 },
                { label: "Active Users", value: stats?.userStats?.activeUsers || 0 },
              ].map((stat, index) => (
                <div key={index} className="flex justify-between items-center">
                  <Typography variant="small" className="text-gray-400">
                    {stat.label}
                  </Typography>
                  <Typography variant="small" className="font-bold text-white">
                    <AnimatedCounter value={stat.value} duration={1000 + index * 200} />
                  </Typography>
                </div>
              ))}
            </div>
          </GlassCard>
        </div>
      </div>
    </div>
  );
}

export default Home;
