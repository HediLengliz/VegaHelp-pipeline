import { useAuth } from "@/contexts/AuthContext";
import { useCompany } from "@/contexts/CompanyContext";
import { assetService } from "@/services/assetService";
import { bitlockerService } from "@/services/bitlockerService";
import { companyService } from "@/services/companyService";
import { useEffect, useState, useCallback } from "react";
import {
  Spinner,
  Typography,
  Button,
  Input,
  Chip,
  Tooltip,
  IconButton,
  Dialog,
  DialogHeader,
  DialogBody,
  DialogFooter,
} from "@material-tailwind/react";
import {
  ShieldCheckIcon,
  DocumentTextIcon,
  ComputerDesktopIcon,
  MagnifyingGlassIcon,
  ArrowPathIcon,
  CheckIcon,
  ClipboardIcon,
  EyeIcon,
  XMarkIcon,
  LockClosedIcon,
  KeyIcon,
  ChartPieIcon,
  ExclamationTriangleIcon,
  LockOpenIcon,
  ServerIcon,
  QuestionMarkCircleIcon,
  BuildingOfficeIcon,
} from "@heroicons/react/24/outline";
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
} from "recharts";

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
};

const CHART_COLORS = [
  COLORS.success,
  COLORS.danger,
  COLORS.warning,
  COLORS.info,
];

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

// Lightweight Card Component (no backdrop-blur)
function GlassCard({ children, className = "" }) {
  return (
    <div
      className={`relative overflow-hidden rounded-2xl
            border border-gray-200
            bg-white shadow-lg dark:border-gray-800
            dark:bg-gray-900 ${className}`}
    >
      {children}
    </div>
  );
}

// Custom Tooltip for charts
function CustomTooltip({ active, payload, label }) {
  if (active && payload && payload.length) {
    return (
      <div className="rounded-lg border border-gray-200 bg-white p-3 shadow-xl dark:border-gray-700 dark:bg-gray-800">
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

export function Bitlocker() {
  const { user } = useAuth();
  const { selectedCompany, clearCompany } = useCompany();
  const [sortBy, setSortBy] = useState("machine");
  const [userAssets, setUserAssets] = useState([]);
  const [allAssets, setAllAssets] = useState([]);
  const [companyUsers, setCompanyUsers] = useState([]);
  const [loadingCompanyUsers, setLoadingCompanyUsers] = useState(false);
  const [stats, setStats] = useState(null);
  const [blStats, setBlStats] = useState(null);
  const [loading, setLoading] = useState(true);
  const [enabling, setEnabling] = useState(null);
  const [disabling, setDisabling] = useState(null);
  const [checkingKey, setCheckingKey] = useState(null);
  const [searchTerm, setSearchTerm] = useState("");
  const [searchResult, setSearchResult] = useState(null);
  const [searchingStatus, setSearchingStatus] = useState(false);
  const [currentPage, setCurrentPage] = useState(1);
  const [rowsPerPage, setRowsPerPage] = useState(10);
  const [copied, setCopied] = useState(false);
  const [selectedDevice, setSelectedDevice] = useState(null);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  const fetchData = useCallback(async () => {
    try {
      const [statsData, blStatsData, allAssetsData] = await Promise.allSettled([
        assetService.getStats(),
        bitlockerService.getStats(),
        assetService.fetchAllAssets(500),
      ]);

      if (statsData.status === "fulfilled") setStats(statsData.value);
      if (blStatsData.status === "fulfilled") setBlStats(blStatsData.value);
      if (allAssetsData.status === "fulfilled")
        setAllAssets(
          Array.isArray(allAssetsData.value)
            ? allAssetsData.value
            : allAssetsData.value?.content || [],
        );

      if (user?.id) {
        try {
          const userAssetsData = await assetService.getAssetsByUser(user.id);
          setUserAssets(userAssetsData.content || []);
        } catch (userError) {
          if (userError.response?.status !== 403) {
            console.warn("Could not load user assets:", userError);
          }
          setUserAssets([]);
        }
      }
    } catch (error) {
      console.error("Failed to fetch bitlocker data:", error);
      toast.error("Failed to load dashboard data");
    } finally {
      setLoading(false);
    }
  }, [user?.id]);

  useEffect(() => {
    fetchData();
  }, [fetchData]);

  // Auto-refresh every 30 seconds
  useEffect(() => {
    const interval = setInterval(() => {
      fetchData();
    }, 30000);
    return () => clearInterval(interval);
  }, [fetchData]);

  // Fetch company users when selectedCompany changes
  useEffect(() => {
    if (!selectedCompany?.id) {
      setCompanyUsers([]);
      return;
    }
    setLoadingCompanyUsers(true);
    companyService
      .getCompanyUsers(selectedCompany.id)
      .then((res) => setCompanyUsers(res.data || []))
      .catch(() => setCompanyUsers([]))
      .finally(() => setLoadingCompanyUsers(false));
  }, [selectedCompany?.id]);

  const handleEnableBitLocker = async (asset) => {
    if (
      !confirm(
        `Enable BitLocker on ${asset.hostname}? This will encrypt drive C:.`,
      )
    )
      return;
    setEnabling(asset.id);
    const tid = toast.loading(`Enabling BitLocker on ${asset.hostname}...`);
    try {
      const result = await bitlockerService.enableBitLocker(asset.hostname);
      if (result.success) {
        toast.success(
          result.activityId
            ? `BitLocker enabled. Activity ID: ${result.activityId}`
            : "BitLocker enable command sent successfully",
          { id: tid },
        );
        setAllAssets((prev) =>
          prev.map((a) =>
            a.id === asset.id || a.hostname === asset.hostname
              ? { ...a, bitlockerStatus: "PROTECTED" }
              : a,
          ),
        );
      } else {
        toast.error(result.error || "Failed to enable BitLocker", { id: tid });
      }
    } catch (error) {
      toast.error(error.response?.data?.error || "Failed to enable BitLocker", {
        id: tid,
      });
    } finally {
      setEnabling(null);
    }
  };

  const handleDisableBitLocker = async (asset) => {
    if (
      !confirm(
        `Disable BitLocker on ${asset.hostname}? This will decrypt drive C:.`,
      )
    )
      return;
    setDisabling(asset.id);
    const tid = toast.loading(`Disabling BitLocker on ${asset.hostname}...`);
    try {
      const result = await bitlockerService.disableBitLocker(asset.hostname);
      if (result.success) {
        toast.success(
          result.activityId
            ? `BitLocker disabled. Activity ID: ${result.activityId}`
            : "BitLocker disable command sent successfully",
          { id: tid },
        );
        setAllAssets((prev) =>
          prev.map((a) =>
            a.id === asset.id || a.hostname === asset.hostname
              ? { ...a, bitlockerStatus: "UNPROTECTED" }
              : a,
          ),
        );
      } else {
        toast.error(result.error || "Failed to disable BitLocker", { id: tid });
      }
    } catch (error) {
      toast.error(
        error.response?.data?.error || "Failed to disable BitLocker",
        { id: tid },
      );
    } finally {
      setDisabling(null);
    }
  };

  const handleCheckKeyExists = async (asset) => {
    const hostname = asset.hostname || asset.computerName || asset.id;
    if (!hostname) return;
    setCheckingKey(asset.id || hostname);
    const tid = toast.loading(`Retrieving key for ${hostname}...`);
    try {
      // Use hostname-based retrieval — goes through full fallback chain (RMM → Script → MS Graph)
      const keyResult =
        await bitlockerService.getBitLockerKeyByHostname(hostname);
      if (keyResult && keyResult.recoveryKey && !keyResult.error) {
        toast.success(`Recovery key found for ${hostname}`, { id: tid });
        // Update search result to display the key
        setSearchResult({
          name: asset.assignedUserName || hostname,
          email: asset.assignedUserEmail || "N/A",
          machine: hostname,
          protectionStatus: asset.bitlockerStatus || "Protected",
          key: keyResult.recoveryKey,
          source: keyResult.source || "AD",
          encryptionMethod: null,
          encryptionPercentage: null,
          volumeStatus: null,
        });
      } else if (keyResult && keyResult.recoveryKeys?.length > 0) {
        const firstKey = keyResult.recoveryKeys[0].recoveryPassword;
        toast.success(`Recovery key found for ${hostname}`, { id: tid });
        setSearchResult({
          name: asset.assignedUserName || hostname,
          email: asset.assignedUserEmail || "N/A",
          machine: hostname,
          protectionStatus: asset.bitlockerStatus || "Protected",
          key: firstKey,
          source: keyResult.source || "AD",
          encryptionMethod: null,
          encryptionPercentage: null,
          volumeStatus: null,
        });
      } else {
        toast.error(`No recovery key found for ${hostname}`, { id: tid });
      }
    } catch (error) {
      toast.error(
        error.response?.data?.error || `Could not retrieve key for ${hostname}`,
        { id: tid },
      );
    } finally {
      setCheckingKey(null);
    }
  };

  const handleSearch = async (e, manualSearchTerm) => {
    if (e) e.preventDefault();
    const term = manualSearchTerm || searchTerm;
    if (!term?.trim()) return;

    setSearchingStatus(true);
    setSearchResult(null);

    // Fetch both live status and recovery key in parallel
    const toastId = toast.loading("Fetching machine status & recovery key...");
    try {
      const [statusResult, keyResult] = await Promise.allSettled([
        bitlockerService.getBitLockerStatus(term),
        bitlockerService.getBitLockerKeysFromAD(term),
      ]);

      const liveStatus =
        statusResult.status === "fulfilled" ? statusResult.value : null;
      const keyData = keyResult.status === "fulfilled" ? keyResult.value : null;

      // Extract key from response — handle both direct recoveryKey and recoveryKeys array
      const extractedKey =
        keyData?.recoveryKey ||
        keyData?.recoveryKeys?.[0]?.recoveryPassword ||
        null;
      const hasKey =
        keyData && extractedKey && keyData.source !== "NONE" && !keyData.error;
      const hasStatus = liveStatus && !liveStatus.error;

      if (!hasKey && !hasStatus) {
        // Try asset search as fallback
        const searchData = await assetService.searchAssets(term, 0, 1);
        if (searchData.content?.length > 0) {
          const asset = searchData.content[0];
          setSearchResult({
            name: asset.assignedUserName || "Unassigned",
            email: asset.assignedUserEmail || "N/A",
            machine: asset.hostname,
            protectionStatus: asset.bitlockerStatus || "Unknown",
            encryptionPercentage: null,
            key: keyData?.error || "No recovery key found",
            source: "Local Database",
          });
          toast.dismiss(toastId);
          toast.error("No live status or key found — showing local data");
        } else {
          toast.dismiss(toastId);
          toast.error("Machine not found");
        }
      } else {
        setSearchResult({
          name: liveStatus?.computerName || keyData?.assetTag || term,
          email: "N/A",
          machine: liveStatus?.computerName || keyData?.computerName || term,
          protectionStatus:
            liveStatus?.protectionStatus || (hasKey ? "Protected" : "Unknown"),
          encryptionPercentage: liveStatus?.encryptionPercentage ?? null,
          encryptionMethod: liveStatus?.encryptionMethod || null,
          volumeStatus: liveStatus?.volumeStatus || null,
          key: hasKey ? extractedKey : "No recovery key found",
          source: hasKey ? keyData.source : hasStatus ? "Live Status" : "N/A",
        });
        toast.dismiss(toastId);
        if (hasKey) {
          toast.success(
            `Data retrieved from ${keyData.source === "DATABASE" ? "database" : "Active Directory"}`,
          );
        } else {
          toast.success("Live status retrieved");
        }
      }
    } catch (error) {
      toast.dismiss(toastId);
      toast.error("Search failed");
    } finally {
      setSearchingStatus(false);
    }
  };

  const copyToClipboard = (text) => {
    navigator.clipboard.writeText(text);
    setCopied(true);
    toast.success("Copied to clipboard");
    setTimeout(() => setCopied(false), 2000);
  };

  const openDetails = (device) => {
    setSelectedDevice(device);
    setIsModalOpen(true);
  };

  const lookupAsset =
    searchResult?.machine &&
    allAssets.find((a) => a.hostname === searchResult.machine);

  const handleLookupEnable = async () => {
    if (!searchResult?.machine) return;
    const target = lookupAsset || {
      id: searchResult.machine,
      hostname: searchResult.machine,
    };
    await handleEnableBitLocker(target);
  };

  const handleLookupDisable = async () => {
    if (!searchResult?.machine) return;
    const target = lookupAsset || {
      id: searchResult.machine,
      hostname: searchResult.machine,
    };
    await handleDisableBitLocker(target);
  };

  const handleLookupCheckKey = async () => {
    if (!searchResult?.machine) return;

    const tid = toast.loading(`Retrieving key for ${searchResult.machine}...`);
    try {
      const keyResult = await bitlockerService.getBitLockerKeyByHostname(
        searchResult.machine,
      );
      const key =
        keyResult?.recoveryKey ||
        keyResult?.recoveryKeys?.[0]?.recoveryPassword ||
        null;

      if (key) {
        setSearchResult((prev) => ({
          ...prev,
          key,
          source: keyResult.source || prev?.source || "AD",
        }));
        toast.success(`Recovery key retrieved for ${searchResult.machine}`, {
          id: tid,
        });
      } else {
        setSearchResult((prev) => ({
          ...prev,
          key: keyResult?.error || "No recovery key found",
        }));
        toast.error(`No recovery key found for ${searchResult.machine}`, {
          id: tid,
        });
      }
    } catch (error) {
      toast.error(
        error.response?.data?.error ||
          `Could not retrieve key for ${searchResult.machine}`,
        { id: tid },
      );
    }
  };

  const handleLookupRefresh = async () => {
    if (!searchResult?.machine) return;
    await handleSearch(null, searchResult.machine);
  };

  // Calculate stats from real data
  const totalMachines = stats?.totalAssets || 0;
  const encryptedCount = stats?.assetsWithBitlocker || 0;
  const unencryptedCount = stats?.assetsWithoutBitlocker || 0;
  const encryptionRate =
    totalMachines > 0 ? Math.round((encryptedCount / totalMachines) * 100) : 0;
  const keysStored = blStats?.totalKeys || 0;
  const keysAccessed24h = blStats?.recentAccesses24h || 0;

  // Chart data
  const encryptionData = [
    { name: "Encrypted", value: encryptedCount, color: COLORS.success },
    { name: "Unencrypted", value: unencryptedCount, color: COLORS.danger },
    {
      name: "Unknown",
      value: Math.max(0, totalMachines - encryptedCount - unencryptedCount),
      color: COLORS.warning,
    },
  ].filter((item) => item.value > 0);

  const keyActivityData = [
    {
      name: "Today",
      retrieved: blStats?.keysRetrievedToday || 0,
      stored: keysAccessed24h,
    },
    {
      name: "This Week",
      retrieved: blStats?.keysRetrievedThisWeek || 0,
      stored: Math.floor(keysAccessed24h * 7),
    },
  ];

  // Build a set of usernames/emails for the selected company
  const companyUserIdentifiers =
    companyUsers.length > 0
      ? new Set(
          companyUsers.flatMap((u) =>
            [u.username, u.email].filter(Boolean).map((s) => s.toLowerCase()),
          ),
        )
      : null;

  const filteredAssets = [...allAssets]
    .filter((asset) => {
      if (!companyUserIdentifiers) return true;
      const assignedName = (asset.assignedUserName || "").toLowerCase();
      const assignedEmail = (asset.assignedUserEmail || "").toLowerCase();
      return (
        companyUserIdentifiers.has(assignedName) ||
        companyUserIdentifiers.has(assignedEmail)
      );
    })
    .sort((a, b) => {
      if (sortBy === "machine")
        return (a.hostname || "").localeCompare(b.hostname || "");
      if (sortBy === "name")
        return (a.assignedUserName || "").localeCompare(
          b.assignedUserName || "",
        );
      if (sortBy === "status")
        return (a.bitlockerStatus || "").localeCompare(b.bitlockerStatus || "");
      return 0;
    });

  const totalPages = Math.max(
    1,
    Math.ceil(filteredAssets.length / rowsPerPage),
  );
  const safeCurrentPage = Math.min(currentPage, totalPages);
  const startIndex = (safeCurrentPage - 1) * rowsPerPage;
  const endIndex = Math.min(startIndex + rowsPerPage, filteredAssets.length);
  const pagedAssets = filteredAssets.slice(startIndex, endIndex);

  useEffect(() => {
    if (currentPage > totalPages) {
      setCurrentPage(totalPages);
    }
  }, [currentPage, totalPages]);

  useEffect(() => {
    setCurrentPage(1);
  }, [sortBy, selectedCompany?.id, rowsPerPage]);

  // IT_SUPPORT must select a company before viewing BitLocker data
  if (user?.role === "IT_SUPPORT" && !selectedCompany) {
    return (
      <div className="flex min-h-[60vh] flex-col items-center justify-center gap-6 px-4 text-center">
        <div className="flex h-20 w-20 items-center justify-center rounded-full bg-cyan-50 dark:bg-cyan-900/20">
          <BuildingOfficeIcon className="h-10 w-10 text-cyan-500" />
        </div>
        <div>
          <Typography
            variant="h5"
            className="mb-2 font-bold text-gray-800 dark:text-white"
          >
            Select a Company First
          </Typography>
          <Typography
            variant="small"
            className="max-w-sm text-gray-500 dark:text-gray-400"
          >
            Use the company switcher in the navbar to select a client company.
            BitLocker data is scoped per company.
          </Typography>
        </div>
      </div>
    );
  }

  if (loading && !stats) {
    return (
      <div className="flex min-h-[60vh] items-center justify-center">
        <div className="flex flex-col items-center gap-4">
          <Spinner className="h-12 w-12" color="cyan" />
          <Typography
            variant="small"
            className="animate-pulse font-medium text-gray-500 dark:text-gray-400"
          >
            Loading BitLocker Dashboard...
          </Typography>
        </div>
      </div>
    );
  }

  return (
    <div className="flex min-h-screen flex-col gap-8 pb-8">
      {/* Company Filter Banner */}
      {selectedCompany && (
        <div className="flex items-center justify-between gap-3 rounded-xl border border-cyan-200 bg-cyan-50 px-4 py-3 dark:border-cyan-800 dark:bg-cyan-900/20">
          <div className="flex items-center gap-2 text-sm text-cyan-800 dark:text-cyan-300">
            <BuildingOfficeIcon className="h-4 w-4 shrink-0 text-cyan-600 dark:text-cyan-400" />
            <span className="font-semibold">{selectedCompany.displayName}</span>
            {selectedCompany.domain && (
              <span className="text-xs text-cyan-600 dark:text-cyan-400">
                ({selectedCompany.domain})
              </span>
            )}
            {loadingCompanyUsers ? (
              <Spinner className="h-3 w-3 text-cyan-500" />
            ) : (
              <span className="rounded-full bg-cyan-100 px-2 py-0.5 text-xs font-medium text-cyan-700 dark:bg-cyan-800/50 dark:text-cyan-300">
                {filteredAssets.length} device
                {filteredAssets.length !== 1 ? "s" : ""}
              </span>
            )}
          </div>
          <button
            onClick={clearCompany}
            className="rounded px-2 py-1 text-xs font-medium text-cyan-600 transition-colors hover:bg-red-50 hover:text-red-500 dark:text-cyan-400 dark:hover:bg-red-900/10"
          >
            Clear filter
          </button>
        </div>
      )}

      {/* Header Section */}
      <div
        className={`flex flex-col items-start justify-between gap-4 transition-all duration-500 sm:flex-row sm:items-center ${mounted ? "translate-y-0 opacity-100" : "translate-y-4 opacity-0"}`}
      >
        <div>
          <Typography
            variant="h4"
            className="font-bold text-gray-900 dark:text-white"
          >
            BitLocker Management
          </Typography>
          <Typography
            variant="small"
            className="mt-1 text-gray-500 dark:text-gray-400"
          >
            Monitor device encryption status and manage recovery keys
          </Typography>
        </div>
        <div className="flex gap-2">
          <Button
            variant="filled"
            size="sm"
            className="flex items-center gap-2 rounded-xl bg-[#1a6386] transition-all hover:bg-[#165370]"
            onClick={() => window.print()}
          >
            <DocumentTextIcon className="h-4 w-4" />
            Export Report
          </Button>
        </div>
      </div>

      {/* Statistics Cards Grid */}
      <div className="grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-4">
        {/* Encryption Rate */}
        <GlassCard
          className={`p-6 transition-all delay-100 duration-500 ${mounted ? "translate-y-0 opacity-100" : "translate-y-4 opacity-0"}`}
        >
          <div className="flex items-center justify-between">
            <div>
              <Typography
                variant="small"
                className="mb-2 text-xs font-bold uppercase tracking-wider text-gray-500 dark:text-gray-400"
              >
                Encryption Rate
              </Typography>
              <Typography
                variant="h3"
                className="font-bold text-gray-900 dark:text-white"
              >
                <AnimatedCounter value={encryptionRate} />%
              </Typography>
              <Typography
                variant="small"
                className="text-gray-500 dark:text-gray-500"
              >
                {encryptedCount} of {totalMachines} devices
              </Typography>
            </div>
            <div className="relative h-20 w-20">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={[
                      { value: encryptionRate, fill: COLORS.success },
                      {
                        value: 100 - encryptionRate,
                        fill: `${COLORS.success}20`,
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
                    <Cell fill={COLORS.success} />
                    <Cell fill={`${COLORS.success}20`} />
                  </Pie>
                </PieChart>
              </ResponsiveContainer>
              <div className="absolute inset-0 flex items-center justify-center">
                <ShieldCheckIcon
                  className="h-6 w-6"
                  style={{ color: COLORS.success }}
                />
              </div>
            </div>
          </div>
        </GlassCard>

        {/* Total Keys Stored */}
        <GlassCard
          className={`p-6 transition-all delay-200 duration-500 ${mounted ? "translate-y-0 opacity-100" : "translate-y-4 opacity-0"}`}
        >
          <div className="flex items-center justify-between">
            <div>
              <Typography
                variant="small"
                className="mb-2 text-xs font-bold uppercase tracking-wider text-gray-500 dark:text-gray-400"
              >
                Keys Stored
              </Typography>
              <Typography
                variant="h3"
                className="font-bold text-gray-900 dark:text-white"
              >
                <AnimatedCounter value={keysStored} />
              </Typography>
              <Typography
                variant="small"
                className="text-gray-500 dark:text-gray-500"
              >
                Recovery keys in database
              </Typography>
            </div>
            <div
              className="flex h-14 w-14 items-center justify-center rounded-xl"
              style={{ backgroundColor: `${COLORS.info}15` }}
            >
              <KeyIcon className="h-7 w-7" style={{ color: COLORS.info }} />
            </div>
          </div>
        </GlassCard>

        {/* Unencrypted Devices */}
        <GlassCard
          className={`p-6 transition-all delay-300 duration-500 ${mounted ? "translate-y-0 opacity-100" : "translate-y-4 opacity-0"}`}
        >
          <div className="flex items-center justify-between">
            <div>
              <Typography
                variant="small"
                className="mb-2 text-xs font-bold uppercase tracking-wider text-gray-500 dark:text-gray-400"
              >
                Unencrypted
              </Typography>
              <Typography
                variant="h3"
                className="font-bold text-gray-900 dark:text-white"
              >
                <AnimatedCounter value={unencryptedCount} />
              </Typography>
              <Typography
                variant="small"
                className="text-gray-500 dark:text-gray-500"
              >
                Devices need attention
              </Typography>
            </div>
            <div
              className="flex h-14 w-14 items-center justify-center rounded-xl"
              style={{ backgroundColor: `${COLORS.danger}15` }}
            >
              <ExclamationTriangleIcon
                className="h-7 w-7"
                style={{ color: COLORS.danger }}
              />
            </div>
          </div>
        </GlassCard>

        {/* Keys Accessed Today */}
        <GlassCard
          className={`delay-400 p-6 transition-all duration-500 ${mounted ? "translate-y-0 opacity-100" : "translate-y-4 opacity-0"}`}
        >
          <div className="flex items-center justify-between">
            <div>
              <Typography
                variant="small"
                className="mb-2 text-xs font-bold uppercase tracking-wider text-gray-500 dark:text-gray-400"
              >
                Activity (24h)
              </Typography>
              <Typography
                variant="h3"
                className="font-bold text-gray-900 dark:text-white"
              >
                <AnimatedCounter value={keysAccessed24h} />
              </Typography>
              <Typography
                variant="small"
                className="text-gray-500 dark:text-gray-500"
              >
                Key retrievals today
              </Typography>
            </div>
            <div
              className="flex h-14 w-14 items-center justify-center rounded-xl"
              style={{ backgroundColor: `${COLORS.warning}15` }}
            >
              <ChartPieIcon
                className="h-7 w-7"
                style={{ color: COLORS.warning }}
              />
            </div>
          </div>
        </GlassCard>
      </div>

      {/* Charts Section */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <GlassCard
          className={`p-6 transition-all delay-500 duration-500 ${mounted ? "translate-y-0 opacity-100" : "translate-y-4 opacity-0"}`}
        >
          <div className="mb-6 flex items-center gap-2">
            <div
              className="h-5 w-1 rounded-full"
              style={{ backgroundColor: COLORS.primary }}
            />
            <Typography
              variant="h6"
              className="font-bold text-gray-900 dark:text-white"
            >
              Encryption Status
            </Typography>
          </div>
          <div className="h-[250px]">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={encryptionData}
                  cx="50%"
                  cy="50%"
                  innerRadius={60}
                  outerRadius={90}
                  paddingAngle={3}
                  dataKey="value"
                >
                  {encryptionData.map((entry, index) => (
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

        <GlassCard
          className={`p-6 transition-all delay-500 duration-500 ${mounted ? "translate-y-0 opacity-100" : "translate-y-4 opacity-0"}`}
        >
          <div className="mb-6 flex items-center gap-2">
            <div
              className="h-5 w-1 rounded-full"
              style={{ backgroundColor: COLORS.info }}
            />
            <Typography
              variant="h6"
              className="font-bold text-gray-900 dark:text-white"
            >
              Key Activity
            </Typography>
          </div>
          <div className="h-[250px]">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={keyActivityData}>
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
                <Legend />
                <Bar
                  dataKey="retrieved"
                  name="Keys Retrieved"
                  fill={COLORS.info}
                  radius={[4, 4, 0, 0]}
                />
                <Bar
                  dataKey="stored"
                  name="Keys Stored"
                  fill={COLORS.success}
                  radius={[4, 4, 0, 0]}
                />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </GlassCard>
      </div>

      {/* Search & Recovery Section */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        {/* Key Recovery Tool */}
        <GlassCard
          className={`transition-all delay-500 duration-500 lg:col-span-1 ${mounted ? "translate-y-0 opacity-100" : "translate-y-4 opacity-0"}`}
        >
          <div className="border-b border-gray-200 bg-gradient-to-r from-cyan-50 to-white p-6 dark:border-gray-800 dark:from-cyan-900/20 dark:to-gray-900">
            <div className="flex items-center gap-3">
              <div
                className="rounded-lg p-2"
                style={{ backgroundColor: `${COLORS.primary}15` }}
              >
                <KeyIcon
                  className="h-6 w-6"
                  style={{ color: COLORS.primary }}
                />
              </div>
              <div>
                <Typography
                  variant="h6"
                  className="font-bold text-gray-900 dark:text-white"
                >
                  Machine Lookup
                </Typography>
                <Typography
                  variant="small"
                  className="text-gray-500 dark:text-gray-400"
                >
                  Get status, keys, and take immediate actions
                </Typography>
              </div>
            </div>
            <div className="mt-3 flex flex-wrap gap-2">
              <Chip
                size="sm"
                variant="ghost"
                value="Live status"
                color="blue"
              />
              <Chip
                size="sm"
                variant="ghost"
                value="Recovery key"
                color="green"
              />
              <Chip
                size="sm"
                variant="ghost"
                value="Quick actions"
                color="purple"
              />
            </div>
          </div>

          <div className="p-6">
            <form onSubmit={handleSearch} className="flex flex-col gap-4">
              <div className="flex gap-2">
                <Input
                  label="Computer name"
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  className="dark:text-white"
                  containerProps={{ className: "min-w-0 flex-1" }}
                />
                <Button
                  type="submit"
                  disabled={searchingStatus}
                  className="flex shrink-0 items-center gap-2 bg-[#1a6386] px-4 shadow-md transition-all hover:-translate-y-0.5 hover:bg-[#1a6386]/80 hover:shadow-lg"
                >
                  {searchingStatus ? (
                    <Spinner className="h-4 w-4" />
                  ) : (
                    <MagnifyingGlassIcon className="h-4 w-4" />
                  )}
                </Button>
              </div>

              <Typography
                variant="small"
                className="text-xs text-gray-500 dark:text-gray-400"
              >
                Tip: search by hostname and use quick actions right away.
              </Typography>

              {searchResult && (
                <div className="mt-1 rounded-xl border border-gray-200 bg-gray-50/50 p-4 transition-all duration-300 dark:border-gray-700 dark:bg-gray-800/50">
                  <div className="mb-4 flex items-start justify-between gap-2">
                    <div>
                      <Typography
                        variant="h6"
                        className="mb-0.5 dark:text-white"
                      >
                        {searchResult.machine}
                      </Typography>
                      <Typography variant="small" className="text-gray-500">
                        {searchResult.name}
                      </Typography>
                    </div>
                    <Chip
                      variant="ghost"
                      color={
                        searchResult.protectionStatus === "Protected" ||
                        searchResult.protectionStatus === "PROTECTED"
                          ? "green"
                          : "red"
                      }
                      value={
                        searchResult.protectionStatus === "Protected" ||
                        searchResult.protectionStatus === "PROTECTED"
                          ? "Encrypted"
                          : searchResult.protectionStatus || "Unknown"
                      }
                      size="sm"
                    />
                  </div>

                  <div className="mb-4 grid grid-cols-2 gap-2">
                    <Button
                      size="sm"
                      variant="outlined"
                      className="flex items-center justify-center gap-2"
                      onClick={handleLookupRefresh}
                    >
                      <ArrowPathIcon className="h-4 w-4" />
                      Refresh
                    </Button>
                    <Button
                      size="sm"
                      variant="outlined"
                      color="purple"
                      className="flex items-center justify-center gap-2"
                      onClick={handleLookupCheckKey}
                    >
                      <QuestionMarkCircleIcon className="h-4 w-4" />
                      Check Key
                    </Button>
                    <Button
                      size="sm"
                      color="green"
                      className="flex items-center justify-center gap-2"
                      onClick={handleLookupEnable}
                      disabled={
                        enabling === (lookupAsset?.id || searchResult.machine)
                      }
                    >
                      {enabling ===
                      (lookupAsset?.id || searchResult.machine) ? (
                        <Spinner className="h-4 w-4" />
                      ) : (
                        <LockClosedIcon className="h-4 w-4" />
                      )}
                      Enable
                    </Button>
                    <Button
                      size="sm"
                      color="red"
                      className="flex items-center justify-center gap-2"
                      onClick={handleLookupDisable}
                      disabled={
                        disabling === (lookupAsset?.id || searchResult.machine)
                      }
                    >
                      {disabling ===
                      (lookupAsset?.id || searchResult.machine) ? (
                        <Spinner className="h-4 w-4" />
                      ) : (
                        <LockOpenIcon className="h-4 w-4" />
                      )}
                      Disable
                    </Button>
                  </div>

                  <div className="mb-4 grid grid-cols-2 gap-3">
                    <div className="rounded-lg bg-white p-3 dark:bg-gray-700">
                      <Typography
                        variant="small"
                        className="text-[10px] font-bold uppercase text-gray-400"
                      >
                        Source
                      </Typography>
                      <Typography
                        variant="small"
                        className="font-semibold dark:text-white"
                      >
                        {searchResult.source || "N/A"}
                      </Typography>
                    </div>
                    {searchResult.encryptionMethod && (
                      <div className="rounded-lg bg-white p-3 dark:bg-gray-700">
                        <Typography
                          variant="small"
                          className="text-[10px] font-bold uppercase text-gray-400"
                        >
                          Encryption
                        </Typography>
                        <Typography
                          variant="small"
                          className="font-semibold dark:text-white"
                        >
                          {searchResult.encryptionMethod}
                        </Typography>
                      </div>
                    )}
                    {searchResult.encryptionPercentage !== null &&
                      searchResult.encryptionPercentage !== undefined && (
                        <div className="rounded-lg bg-white p-3 dark:bg-gray-700">
                          <Typography
                            variant="small"
                            className="text-[10px] font-bold uppercase text-gray-400"
                          >
                            Progress
                          </Typography>
                          <Typography
                            variant="small"
                            className="font-semibold dark:text-white"
                          >
                            {searchResult.encryptionPercentage}%
                          </Typography>
                        </div>
                      )}
                    {searchResult.volumeStatus && (
                      <div className="rounded-lg bg-white p-3 dark:bg-gray-700">
                        <Typography
                          variant="small"
                          className="text-[10px] font-bold uppercase text-gray-400"
                        >
                          Volume
                        </Typography>
                        <Typography
                          variant="small"
                          className="font-semibold dark:text-white"
                        >
                          {searchResult.volumeStatus}
                        </Typography>
                      </div>
                    )}
                  </div>

                  <div>
                    <Typography
                      variant="small"
                      className="mb-1 text-[10px] font-bold uppercase text-gray-400"
                    >
                      Recovery Key
                    </Typography>
                    <div className="flex items-center gap-2 rounded-lg border border-gray-200 bg-white p-3 dark:border-gray-600 dark:bg-gray-700">
                      <code className="font-mono flex-1 select-all break-all text-sm text-gray-800 dark:text-gray-200">
                        {searchResult.key}
                      </code>
                      {searchResult.key &&
                        !searchResult.key.includes("No recovery") && (
                          <Tooltip content={copied ? "Copied!" : "Copy"}>
                            <IconButton
                              variant="text"
                              size="sm"
                              onClick={() => copyToClipboard(searchResult.key)}
                            >
                              {copied ? (
                                <CheckIcon className="h-4 w-4 text-green-500" />
                              ) : (
                                <ClipboardIcon className="h-4 w-4" />
                              )}
                            </IconButton>
                          </Tooltip>
                        )}
                    </div>
                  </div>
                </div>
              )}
            </form>
          </div>
        </GlassCard>

        {/* Device List */}
        <GlassCard
          className={`transition-all delay-500 duration-500 lg:col-span-2 ${mounted ? "translate-y-0 opacity-100" : "translate-y-4 opacity-0"}`}
        >
          <div className="flex items-center justify-between border-b border-gray-200 p-6 dark:border-gray-800">
            <div className="flex items-center gap-3">
              <div
                className="rounded-lg p-2"
                style={{ backgroundColor: `${COLORS.primary}15` }}
              >
                <ServerIcon
                  className="h-6 w-6"
                  style={{ color: COLORS.primary }}
                />
              </div>
              <div>
                <Typography
                  variant="h6"
                  className="font-bold text-gray-900 dark:text-white"
                >
                  Device Status
                </Typography>
                <Typography
                  variant="small"
                  className="text-gray-500 dark:text-gray-400"
                >
                  {filteredAssets.length} device
                  {filteredAssets.length !== 1 ? "s" : ""}
                  {selectedCompany
                    ? ` — ${selectedCompany.displayName}`
                    : " tracked"}
                </Typography>
              </div>
            </div>
            <select
              className="rounded-lg border border-gray-200 bg-white p-2 text-xs font-bold outline-none transition-all focus:border-blue-500 dark:border-gray-700 dark:bg-gray-800 dark:text-white"
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value)}
            >
              <option value="machine">Sort by Machine</option>
              <option value="name">Sort by Name</option>
              <option value="status">Sort by Status</option>
            </select>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full min-w-[500px]">
              <thead>
                <tr className="bg-gray-50/50 dark:bg-gray-800/50">
                  {["Device", "User", "Status", "Actions"].map((el) => (
                    <th
                      key={el}
                      className="border-b border-gray-200 px-5 py-3 text-left dark:border-gray-800"
                    >
                      <Typography
                        variant="small"
                        className="text-[10px] font-bold uppercase text-gray-400 dark:text-gray-500"
                      >
                        {el}
                      </Typography>
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {pagedAssets.map((asset, key) => {
                  const className = `py-3 px-5 ${key === pagedAssets.length - 1 ? "" : "border-b border-gray-200 dark:border-gray-800"}`;
                  const isProtected = asset.bitlockerStatus === "PROTECTED";
                  return (
                    <tr
                      key={asset.id}
                      className="group transition-colors hover:bg-gray-50/50 dark:hover:bg-gray-800/20"
                    >
                      <td className={className}>
                        <div className="flex items-center gap-3">
                          <div className="rounded-lg bg-blue-50 p-2 dark:bg-blue-900/30">
                            <ComputerDesktopIcon className="h-5 w-5 text-blue-600 dark:text-blue-400" />
                          </div>
                          <div>
                            <Typography
                              variant="small"
                              className="font-bold dark:text-white"
                            >
                              {asset.hostname}
                            </Typography>
                            <Typography className="text-[10px] text-gray-400">
                              {asset.assetTag || "No tag"}
                            </Typography>
                          </div>
                        </div>
                      </td>
                      <td className={className}>
                        <Typography
                          variant="small"
                          className="font-medium dark:text-white"
                        >
                          {asset.assignedUserName || "Unassigned"}
                        </Typography>
                        <Typography className="text-[10px] text-gray-400">
                          {asset.assignedUserEmail || "N/A"}
                        </Typography>
                      </td>
                      <td className={className}>
                        <Chip
                          variant="ghost"
                          size="sm"
                          color={
                            isProtected
                              ? "green"
                              : asset.bitlockerStatus === "UNPROTECTED"
                                ? "red"
                                : "gray"
                          }
                          value={
                            isProtected
                              ? "Encrypted"
                              : asset.bitlockerStatus === "UNPROTECTED"
                                ? "Unencrypted"
                                : "Unknown"
                          }
                          className="w-fit font-medium capitalize"
                        />
                      </td>
                      <td className={className}>
                        <div className="flex items-center gap-1">
                          <Tooltip content="View Details">
                            <IconButton
                              variant="text"
                              size="sm"
                              className="dark:text-gray-400"
                              onClick={() => openDetails(asset)}
                            >
                              <EyeIcon className="h-4 w-4" />
                            </IconButton>
                          </Tooltip>
                          <Tooltip content="Retrieve Recovery Key from AD">
                            <IconButton
                              variant="text"
                              size="sm"
                              className="text-blue-500"
                              onClick={() => handleSearch(null, asset.hostname)}
                            >
                              <KeyIcon className="h-4 w-4" />
                            </IconButton>
                          </Tooltip>
                          <Tooltip content="Check if key exists">
                            <IconButton
                              variant="text"
                              size="sm"
                              className="text-purple-500"
                              disabled={checkingKey === asset.id}
                              onClick={() => handleCheckKeyExists(asset)}
                            >
                              {checkingKey === asset.id ? (
                                <Spinner className="h-4 w-4" />
                              ) : (
                                <QuestionMarkCircleIcon className="h-4 w-4" />
                              )}
                            </IconButton>
                          </Tooltip>
                          {isProtected ? (
                            <Tooltip content="Disable BitLocker">
                              <IconButton
                                variant="text"
                                size="sm"
                                className="text-red-500"
                                disabled={disabling === asset.id}
                                onClick={() => handleDisableBitLocker(asset)}
                              >
                                {disabling === asset.id ? (
                                  <Spinner className="h-4 w-4" />
                                ) : (
                                  <LockOpenIcon className="h-4 w-4" />
                                )}
                              </IconButton>
                            </Tooltip>
                          ) : (
                            <Tooltip content="Enable BitLocker">
                              <IconButton
                                variant="text"
                                size="sm"
                                className="text-green-500"
                                disabled={enabling === asset.id}
                                onClick={() => handleEnableBitLocker(asset)}
                              >
                                {enabling === asset.id ? (
                                  <Spinner className="h-4 w-4" />
                                ) : (
                                  <LockClosedIcon className="h-4 w-4" />
                                )}
                              </IconButton>
                            </Tooltip>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
          <div className="flex flex-col gap-3 border-t border-gray-200 px-5 py-4 text-sm dark:border-gray-800 sm:flex-row sm:items-center sm:justify-between">
            <div className="text-gray-500 dark:text-gray-400">
              {filteredAssets.length > 0
                ? `Showing ${startIndex + 1}-${endIndex} of ${filteredAssets.length}`
                : "No devices found"}
            </div>
            <div className="flex items-center gap-3">
              <label className="text-xs text-gray-500 dark:text-gray-400">
                Rows:
              </label>
              <select
                className="rounded border border-gray-200 bg-white px-2 py-1 text-xs dark:border-gray-700 dark:bg-gray-800 dark:text-white"
                value={rowsPerPage}
                onChange={(e) => setRowsPerPage(Number(e.target.value))}
              >
                <option value={10}>10</option>
                <option value={25}>25</option>
                <option value={50}>50</option>
              </select>
              <Button
                variant="text"
                size="sm"
                disabled={safeCurrentPage <= 1}
                onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
              >
                Prev
              </Button>
              <Typography
                variant="small"
                className="text-gray-600 dark:text-gray-300"
              >
                {safeCurrentPage} / {totalPages}
              </Typography>
              <Button
                variant="text"
                size="sm"
                disabled={safeCurrentPage >= totalPages}
                onClick={() =>
                  setCurrentPage((p) => Math.min(totalPages, p + 1))
                }
              >
                Next
              </Button>
            </div>
          </div>
        </GlassCard>
      </div>

      {/* Device Detail Modal */}
      <Dialog
        open={isModalOpen}
        handler={() => setIsModalOpen(false)}
        className="border dark:border-gray-800 dark:bg-gray-900"
      >
        <DialogHeader className="flex items-center justify-between dark:text-white">
          <Typography variant="h5">
            Device: {selectedDevice?.hostname}
          </Typography>
          <IconButton variant="text" onClick={() => setIsModalOpen(false)}>
            <XMarkIcon className="h-5 w-5 dark:text-white" />
          </IconButton>
        </DialogHeader>
        <DialogBody className="divide-y dark:divide-gray-800">
          <div className="grid grid-cols-2 gap-4 py-4">
            <div>
              <Typography
                variant="small"
                className="mb-1 font-bold uppercase text-gray-400"
              >
                Owner
              </Typography>
              <Typography className="font-medium dark:text-white">
                {selectedDevice?.assignedUserName || "Unassigned"}
              </Typography>
            </div>
            <div>
              <Typography
                variant="small"
                className="mb-1 font-bold uppercase text-gray-400"
              >
                Status
              </Typography>
              <Chip
                variant="ghost"
                color={
                  selectedDevice?.bitlockerStatus === "PROTECTED"
                    ? "green"
                    : "red"
                }
                value={
                  selectedDevice?.bitlockerStatus === "PROTECTED"
                    ? "Encrypted"
                    : "Unencrypted"
                }
                size="sm"
              />
            </div>
          </div>
        </DialogBody>
        <DialogFooter>
          <Button
            variant="text"
            onClick={() => setIsModalOpen(false)}
            className="mr-1"
          >
            Close
          </Button>
        </DialogFooter>
      </Dialog>
    </div>
  );
}

export default Bitlocker;
