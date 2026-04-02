import React, {
  useState,
  useEffect,
  useCallback,
  useMemo,
  useDeferredValue,
} from "react";
import { useNavigate, useSearchParams, useLocation } from "react-router-dom";
import {
  Typography,
  Chip,
  Input,
  Button,
  Spinner,
} from "@material-tailwind/react";
import {
  ComputerDesktopIcon,
  PlusIcon,
  ClockIcon,
  MagnifyingGlassIcon,
  EyeIcon,
  ArchiveBoxIcon,
  LockClosedIcon,
  CheckIcon,
  BuildingOfficeIcon,
  PencilSquareIcon,
  TrashIcon,
  XMarkIcon,
  UserIcon,
  CalendarDaysIcon,
  ExclamationTriangleIcon,
  CpuChipIcon,
} from "@heroicons/react/24/outline";

import { assetService } from "@/services/assetService";
import { companyService } from "@/services/companyService";
import { toast } from "react-hot-toast";
import { useCompany } from "@/contexts/CompanyContext";
import { useAuth } from "@/contexts/AuthContext";
import {
  Cell,
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip as RechartsTooltip,
} from "recharts";
import { StatusBadge } from "@/components/shared/StatusBadge";
import { GlassCard } from "@/components/shared/GlassCard";
import { AnimatedCounter } from "@/components/shared/AnimatedCounter";
import { ChartTip } from "@/components/shared/ChartTip";

const HW_ORANGE = "#f97316";
const POLLING_INTERVAL_MS = 120_000;
const MAX_ASSET_FETCH_LIMIT = 500;

const COLORS = {
  primary: "#207ba7",
  success: "#22c55e",
  warning: "#f59e0b",
  danger: "#ef4444",
  info: "#3b82f6",
  purple: "#8b5cf6",
};

// Shared components imported from @/components/shared

// ── Asset Health Card — mirrors SecurityScoreCard design ──────────────────────
function AssetHealthCard({
  stats,
  statusData,
  mounted,
  onStatusClick,
  activeFilter,
}) {
  const [hovered, setHovered] = useState(null);
  const total = Math.max(stats.total, 1);
  const healthPct = Math.round((stats.active / total) * 100);

  const healthColor =
    healthPct >= 85
      ? "#22c55e"
      : healthPct >= 65
        ? "#f59e0b"
        : healthPct >= 40
          ? "#f97316"
          : "#ef4444";
  const healthLabel =
    healthPct >= 85
      ? "Healthy"
      : healthPct >= 65
        ? "Good"
        : healthPct >= 40
          ? "Fair"
          : "Critical";

  return (
    <GlassCard glowColor={healthColor} className="overflow-visible">
      <div
        className="absolute left-0 right-0 top-0 h-1 rounded-t-2xl"
        style={{
          background: `linear-gradient(90deg, ${healthColor}cc, ${healthColor}44)`,
        }}
      />

      <div className="flex items-center justify-between px-6 pb-3 pt-5">
        <div>
          <div className="flex items-center gap-2">
            <ComputerDesktopIcon
              className="h-4 w-4"
              style={{ color: healthColor }}
            />
            <Typography
              variant="h6"
              className="font-bold text-gray-900 dark:text-white"
            >
              Asset Health
            </Typography>
          </div>
          <Typography
            variant="small"
            className="ml-6 mt-0.5 text-xs text-gray-400"
          >
            {stats.total} total devices
          </Typography>
        </div>
        <span
          className="rounded-full px-2.5 py-1 text-xs font-bold"
          style={{
            backgroundColor: `${healthColor}18`,
            color: healthColor,
            border: `1px solid ${healthColor}40`,
          }}
        >
          {healthLabel}
        </span>
      </div>

      <div className="px-5 pb-5">
        {/* Big score + bar */}
        <div className="mb-4 flex items-center gap-4">
          <div
            className="flex h-16 w-16 shrink-0 flex-col items-center justify-center rounded-2xl"
            style={{
              backgroundColor: `${healthColor}15`,
              border: `2px solid ${healthColor}30`,
            }}
          >
            <span
              className="text-2xl font-black tabular-nums leading-none"
              style={{ color: healthColor }}
            >
              <AnimatedCounter value={mounted ? healthPct : 0} />
            </span>
            <span className="mt-0.5 text-[9px] font-bold uppercase tracking-wider text-gray-400">
              % active
            </span>
          </div>
          <div className="min-w-0 flex-1">
            <div className="mb-1 flex justify-between px-0.5 text-[9px] font-semibold">
              <span style={{ color: "#ef4444" }}>Critical</span>
              <span style={{ color: "#f97316" }}>Fair</span>
              <span style={{ color: "#f59e0b" }}>Good</span>
              <span style={{ color: "#22c55e" }}>Healthy</span>
            </div>
            <div className="relative h-3 overflow-hidden rounded-full bg-gray-100 dark:bg-gray-800">
              <div className="absolute inset-0 flex">
                <div
                  className="h-full"
                  style={{ width: "40%", background: "#ef444418" }}
                />
                <div
                  className="h-full"
                  style={{ width: "25%", background: "#f9731618" }}
                />
                <div
                  className="h-full"
                  style={{ width: "20%", background: "#f59e0b18" }}
                />
                <div
                  className="h-full"
                  style={{ width: "15%", background: "#22c55e18" }}
                />
              </div>
              <div
                className="absolute left-0 top-0 h-full rounded-full transition-all duration-1000 ease-out"
                style={{
                  width: mounted ? `${healthPct}%` : "0%",
                  background: `linear-gradient(90deg, #ef4444, ${healthColor})`,
                  boxShadow: `0 0 8px ${healthColor}60`,
                  transitionDelay: "200ms",
                }}
              />
              {[40, 65, 85].map((t) => (
                <div
                  key={t}
                  className="absolute bottom-0 top-0 w-px"
                  style={{
                    left: `${t}%`,
                    backgroundColor: "rgba(255,255,255,0.4)",
                  }}
                />
              ))}
            </div>
            <div className="relative mt-0.5 h-3 px-0.5">
              {[0, 40, 65, 85, 100].map((t) => (
                <span
                  key={t}
                  className="absolute text-[9px] text-gray-400 dark:text-gray-600"
                  style={{ left: `${t}%`, transform: "translateX(-50%)" }}
                >
                  {t}
                </span>
              ))}
            </div>
          </div>
        </div>

        {/* Summary hint */}
        <div
          className="mb-3 flex items-center justify-between rounded-xl px-3 py-2 text-xs"
          style={{
            backgroundColor: `${healthColor}0d`,
            border: `1px solid ${healthColor}25`,
          }}
        >
          <span className="text-gray-500 dark:text-gray-400">
            {stats.active} active · {stats.inactive} inactive
          </span>
          <span className="font-bold" style={{ color: healthColor }}>
            {healthPct >= 85
              ? "Fleet healthy ✓"
              : `${stats.inactive} device${stats.inactive !== 1 ? "s" : ""} need attention`}
          </span>
        </div>

        {/* Per-status interactive rows */}
        <div className="space-y-1.5">
          {statusData.map((item, i) => {
            const pct = Math.round((item.value / total) * 100);
            const isHov = hovered === i;
            const sk = item.statusKey || "";
            const isFiltered =
              (activeFilter === "active" &&
                (sk === "ACTIVE" || sk === "DEPLOYED")) ||
              (activeFilter === "inactive" &&
                sk !== "ACTIVE" &&
                sk !== "DEPLOYED");
            return (
              <div
                key={i}
                className="cursor-pointer select-none rounded-xl px-3 py-2.5 transition-all duration-200"
                style={{
                  backgroundColor:
                    isHov || isFiltered ? `${item.color}12` : "transparent",
                  border: `1px solid ${isHov || isFiltered ? item.color + "40" : "transparent"}`,
                  transform: isHov ? "translateX(2px)" : "none",
                }}
                onMouseEnter={() => setHovered(i)}
                onMouseLeave={() => setHovered(null)}
                onClick={() => onStatusClick?.(item)}
              >
                <div className="mb-1.5 flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <div
                      className="h-2 w-2 shrink-0 rounded-full"
                      style={{ backgroundColor: item.color }}
                    />
                    <span className="text-xs font-bold text-gray-800 dark:text-gray-200">
                      {item.name}
                    </span>
                  </div>
                  <div className="flex shrink-0 items-center gap-2">
                    <span className="text-[10px] text-gray-400">
                      {item.value}
                    </span>
                    <span
                      className="min-w-[32px] text-right text-xs font-extrabold tabular-nums"
                      style={{ color: item.color }}
                    >
                      {pct}%
                    </span>
                  </div>
                </div>
                <div
                  className="h-1.5 overflow-hidden rounded-full"
                  style={{ backgroundColor: `${item.color}18` }}
                >
                  <div
                    className="h-full rounded-full transition-all duration-700 ease-out"
                    style={{
                      width: mounted ? `${pct}%` : "0%",
                      background: `linear-gradient(90deg, ${item.color}80, ${item.color})`,
                      transitionDelay: `${i * 80 + 300}ms`,
                      boxShadow: isHov ? `0 0 8px ${item.color}50` : "none",
                    }}
                  />
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </GlassCard>
  );
}

export function Assets() {
  const navigate = useNavigate();
  const location = useLocation();
  const { user } = useAuth();
  const { selectedCompany, clearCompany } = useCompany();

  // ── Data state ────────────────────────────────────────────────────────────
  const [assets, setAssets] = useState([]);
  const [superOpsAssets, setSuperOpsAssets] = useState([]);
  const [globalStats, setGlobalStats] = useState(null);
  const [companyUsers, setCompanyUsers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [loadingSuperOps, setLoadingSuperOps] = useState(false);
  const [loadingUsers, setLoadingUsers] = useState(false);
  const [mounted, setMounted] = useState(false);
  const [confirmDeleteId, setConfirmDeleteId] = useState(null);
  const [deletingId, setDeletingId] = useState(null);

  // ── SuperOps company mapping state ────────────────────────────────────────
  const [companyMapping, setCompanyMapping] = useState(null); // null=loading, false=not linked
  const [superOpsClients, setSuperOpsClients] = useState([]);
  const [showLinkPanel, setShowLinkPanel] = useState(false);
  const [selectedSoClient, setSelectedSoClient] = useState("");
  const [savingLink, setSavingLink] = useState(false);

  // ── Filter state ──────────────────────────────────────────────────────────
  const [searchParams, setSearchParams] = useSearchParams();
  const filterTab = searchParams.get("filter") || "all";
  const setFilterTab = useCallback(
    (val) => {
      setSearchParams(val === "all" ? {} : { filter: val }, { replace: true });
      document
        .getElementById("asset-table-section")
        ?.scrollIntoView({ behavior: "smooth" });
    },
    [setSearchParams],
  );

  const [searchTerm, setSearchTerm] = useState("");
  const [sortBy, setSortBy] = useState("id");
  const [dateFrom, setDateFrom] = useState("");
  const [dateTo, setDateTo] = useState("");
  const [userFilter, setUserFilter] = useState("");
  const [typeFilter, setTypeFilter] = useState("");

  const deferredSearch = useDeferredValue(searchTerm);

  useEffect(() => {
    setMounted(true);
  }, []);

  // ── Fetch ─────────────────────────────────────────────────────────────────
  const fetchAssets = useCallback(async () => {
    try {
      setLoading(true);
      const [list, statsData] = await Promise.all([
        assetService.fetchAllAssets(),
        assetService.getStats(),
      ]);
      setAssets(list);
      setGlobalStats(statsData || {});
    } catch {
      toast.error("Failed to load assets");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchAssets();
  }, [fetchAssets]);
  useEffect(() => {
    const t = setInterval(fetchAssets, POLLING_INTERVAL_MS);
    return () => clearInterval(t);
  }, [fetchAssets]);

  // ── Company users — reset filters + re-fetch on company switch ───────────
  const prevCompanyRef = React.useRef(null);
  useEffect(() => {
    if (!selectedCompany?.id) {
      setCompanyUsers([]);
      return;
    }
    // Company switched — reset all filters and refresh asset data
    if (prevCompanyRef.current !== selectedCompany.id) {
      prevCompanyRef.current = selectedCompany.id;
      setSearchParams({}, { replace: true });
      setSearchTerm("");
      setDateFrom("");
      setDateTo("");
      setUserFilter("");
      setTypeFilter("");
      fetchAssets();
    }
    setLoadingUsers(true);
    companyService
      .getCompanyUsers(selectedCompany.id)
      .then((res) => setCompanyUsers(res.data || []))
      .catch(() => setCompanyUsers([]))
      .finally(() => setLoadingUsers(false));
  }, [selectedCompany?.id, fetchAssets, setSearchParams]);

  // ── SuperOps company mapping + asset pull ────────────────────────────────
  useEffect(() => {
    if (!selectedCompany?.id) {
      setCompanyMapping(null);
      setSuperOpsAssets([]);
      setShowLinkPanel(false);
      return;
    }

    // 1. Look up the SuperOps clientId for this company
    setCompanyMapping(null); // loading
    assetService
      .getCompanyMapping(selectedCompany.id)
      .then((mapping) => {
        setCompanyMapping(mapping);
        if (mapping?.mapped && mapping.superOpsClientId) {
          // 2. Fetch SuperOps assets for this client
          setLoadingSuperOps(true);
          return assetService
            .getSuperOpsAssetsByClient(mapping.superOpsClientId)
            .then((res) => setSuperOpsAssets(res?.assets || []))
            .catch(() => setSuperOpsAssets([]))
            .finally(() => setLoadingSuperOps(false));
        } else {
          setSuperOpsAssets([]);
          // Pre-load SuperOps client list so the link picker is instant
          assetService
            .getSuperOpsClients()
            .then((res) => setSuperOpsClients(res || []))
            .catch(() => {});
        }
      })
      .catch(() => {
        setCompanyMapping(false);
        setSuperOpsAssets([]);
      });
  }, [selectedCompany?.id]);

  const handleSaveLink = async () => {
    if (!selectedSoClient || !selectedCompany) return;
    setSavingLink(true);
    try {
      const client = superOpsClients.find(
        (c) =>
          c.clientId === selectedSoClient || c.accountId === selectedSoClient,
      );
      await assetService.saveCompanyMapping({
        vegaOpsCompanyId: selectedCompany.id,
        vegaOpsCompanyName: selectedCompany.displayName,
        superOpsClientId: selectedSoClient,
        superOpsClientName:
          client?.clientName || client?.name || selectedSoClient,
      });
      toast.success(`Linked ${selectedCompany.displayName} → SuperOps`);
      setShowLinkPanel(false);
      // Reload
      setLoadingSuperOps(true);
      const res =
        await assetService.getSuperOpsAssetsByClient(selectedSoClient);
      setSuperOpsAssets(res?.assets || []);
      setCompanyMapping({ mapped: true, superOpsClientId: selectedSoClient });
    } catch {
      toast.error("Failed to save SuperOps link");
    } finally {
      setSavingLink(false);
      setLoadingSuperOps(false);
    }
  };

  // ── Scroll to table when landing with a filter from external navigation ───
  useEffect(() => {
    if (filterTab !== "all") {
      setTimeout(() => {
        document
          .getElementById("asset-table-section")
          ?.scrollIntoView({ behavior: "smooth" });
      }, 400);
    }
  }, []); // only on mount

  const companyUserIds = useMemo(() => {
    if (!companyUsers.length) return null;
    const set = new Set();
    companyUsers.forEach((u) => {
      if (u.id) set.add(String(u.id).toLowerCase());
      if (u.username) set.add(u.username.toLowerCase());
      if (u.email) set.add(u.email.toLowerCase());
      if (u.userPrincipalName) set.add(u.userPrincipalName.toLowerCase());
    });
    return set;
  }, [companyUsers]);

  // ── Company-scoped assets (for stats + dropdowns) ─────────────────────────
  const companyAssets = useMemo(() => {
    if (!companyUserIds) return assets;
    return assets.filter((a) => {
      const uid = (a.assignedUserId || "").toLowerCase();
      const name = (a.assignedUserName || "").toLowerCase();
      const email = (a.assignedUserEmail || "").toLowerCase();
      return (
        companyUserIds.has(uid) ||
        companyUserIds.has(name) ||
        companyUserIds.has(email)
      );
    });
  }, [assets, companyUserIds]);

  // ── Stats (always company-scoped when company selected) ───────────────────
  const stats = useMemo(() => {
    const noHw = (a) =>
      a.superOpsId && !a.cpuName && !a.totalMemoryGB && !a.totalStorageGB;
    const hasHw = (a) => !!(a.cpuName || a.totalMemoryGB || a.totalStorageGB);
    if (companyUserIds) {
      const active = companyAssets.filter((a) => {
        const s = (a.status || "").toUpperCase();
        return s === "ACTIVE" || s === "DEPLOYED";
      }).length;
      const inactive = companyAssets.filter((a) => {
        const s = (a.status || "").toUpperCase();
        return s !== "ACTIVE" && s !== "DEPLOYED";
      }).length;
      const bitlocker = companyAssets.filter(
        (a) => a.bitlockerStatus === "ENABLED",
      ).length;
      const noHardware = companyAssets.filter(noHw).length;
      const hasHardware = companyAssets.filter(hasHw).length;
      return {
        total: companyAssets.length,
        active,
        inactive,
        bitlocker,
        noHardware,
        hasHardware,
      };
    }
    const total = globalStats?.totalAssets || 0;
    const active =
      (globalStats?.activeAssets || 0) + (globalStats?.deployedAssets || 0);
    const noHardware = assets.filter(noHw).length;
    const hasHardware = assets.filter(hasHw).length;
    return {
      total,
      active,
      inactive: total - active,
      bitlocker: globalStats?.bitlockerEnabledAssets || 0,
      noHardware,
      hasHardware,
    };
  }, [companyAssets, companyUserIds, globalStats, assets]);

  // ── Unique users for dropdown ─────────────────────────────────────────────
  const uniqueUsers = useMemo(() => {
    const s = new Set();
    companyAssets.forEach((a) => {
      if (a.assignedUserName?.trim()) s.add(a.assignedUserName.trim());
    });
    return [...s].sort();
  }, [companyAssets]);

  // ── Unique asset types for dropdown ──────────────────────────────────────
  const uniqueTypes = useMemo(() => {
    const s = new Set();
    companyAssets.forEach((a) => {
      if (a.assetTypeDisplayName?.trim()) s.add(a.assetTypeDisplayName.trim());
    });
    return [...s].sort();
  }, [companyAssets]);

  // ── Table filtered assets ─────────────────────────────────────────────────
  const tableAssets = useMemo(() => {
    return companyAssets
      .filter((asset) => {
        const s = (asset.status || "").toUpperCase();
        const isActive = s === "ACTIVE" || s === "DEPLOYED";
        if (filterTab === "active" && !isActive) return false;
        if (filterTab === "inactive" && isActive) return false;
        if (filterTab === "bitlocker" && asset.bitlockerStatus !== "ENABLED")
          return false;
        if (
          filterTab === "no-hardware" &&
          !(
            asset.superOpsId &&
            !asset.cpuName &&
            !asset.totalMemoryGB &&
            !asset.totalStorageGB
          )
        )
          return false;
        if (
          filterTab === "has-hardware" &&
          !(asset.cpuName || asset.totalMemoryGB || asset.totalStorageGB)
        )
          return false;
        if (dateFrom) {
          const d = asset.lastSyncDate ? new Date(asset.lastSyncDate) : null;
          if (!d || d < new Date(dateFrom)) return false;
        }
        if (dateTo) {
          const d = asset.lastSyncDate ? new Date(asset.lastSyncDate) : null;
          if (!d || d > new Date(dateTo + "T23:59:59")) return false;
        }
        if (userFilter && (asset.assignedUserName || "") !== userFilter)
          return false;
        if (typeFilter && (asset.assetTypeDisplayName || "") !== typeFilter)
          return false;
        const q = deferredSearch.toLowerCase();
        return (
          (asset.hostname || "").toLowerCase().includes(q) ||
          (asset.assetTag || "").toLowerCase().includes(q) ||
          (asset.assignedUserName || "").toLowerCase().includes(q) ||
          (asset.manufacturer || "").toLowerCase().includes(q)
        );
      })
      .sort((a, b) => {
        if (sortBy === "id")
          return (a.assetTag || "").localeCompare(b.assetTag || "");
        if (sortBy === "name")
          return (a.hostname || "").localeCompare(b.hostname || "");
        if (sortBy === "status")
          return (a.statusDisplayName || "").localeCompare(
            b.statusDisplayName || "",
          );
        if (sortBy === "user")
          return (a.assignedUserName || "").localeCompare(
            b.assignedUserName || "",
          );
        if (sortBy === "type")
          return (a.assetTypeDisplayName || "").localeCompare(
            b.assetTypeDisplayName || "",
          );
        if (sortBy === "date")
          return new Date(b.lastSyncDate || 0) - new Date(a.lastSyncDate || 0);
        return 0;
      });
  }, [
    companyAssets,
    filterTab,
    dateFrom,
    dateTo,
    userFilter,
    typeFilter,
    deferredSearch,
    sortBy,
  ]);

  // ── Pagination ────────────────────────────────────────────────────────────
  const PAGE_SIZE = 50;
  const [currentPage, setCurrentPage] = useState(0);
  const totalPages = Math.ceil(tableAssets.length / PAGE_SIZE);
  const pagedAssets = useMemo(
    () =>
      tableAssets.slice(currentPage * PAGE_SIZE, (currentPage + 1) * PAGE_SIZE),
    [tableAssets, currentPage],
  );

  // Reset page when filters change
  useEffect(() => {
    setCurrentPage(0);
  }, [filterTab, deferredSearch, dateFrom, dateTo, userFilter, typeFilter]);

  const hasFilters =
    filterTab !== "all" ||
    searchTerm ||
    dateFrom ||
    dateTo ||
    userFilter ||
    typeFilter;
  const clearFilters = () => {
    setSearchParams({}, { replace: true });
    setSearchTerm("");
    setDateFrom("");
    setDateTo("");
    setUserFilter("");
    setTypeFilter("");
  };

  const handleDelete = async (id) => {
    setDeletingId(id);
    try {
      await assetService.deleteAsset(id);
      toast.success("Asset deleted");
      setAssets((prev) => prev.filter((a) => a.id !== id));
    } catch {
      toast.error("Failed to delete asset");
    } finally {
      setDeletingId(null);
      setConfirmDeleteId(null);
    }
  };

  // ── Charts ────────────────────────────────────────────────────────────────
  const STATUS_META = {
    ACTIVE: { label: "Active", color: "#22c55e" },
    DEPLOYED: { label: "Deployed", color: "#16a34a" },
    IN_STOCK: { label: "In Stock", color: "#3b82f6" },
    MAINTENANCE: { label: "Maintenance", color: "#f59e0b" },
    INACTIVE: { label: "Inactive", color: "#ef4444" },
    RETIRED: { label: "Retired", color: "#6b7280" },
    REPAIR: { label: "Repair", color: "#8b5cf6" },
  };

  // Per-status counts built from actual asset list (accurate, company-scoped)
  const statusData = useMemo(() => {
    if (companyAssets.length === 0) {
      // Fallback to globalStats buckets while assets are loading
      return [
        {
          name: "Active",
          value: globalStats?.activeAssets || 0,
          color: "#22c55e",
        },
        {
          name: "Deployed",
          value: globalStats?.deployedAssets || 0,
          color: "#16a34a",
        },
        {
          name: "In Stock",
          value: globalStats?.inStockAssets || 0,
          color: "#3b82f6",
        },
        {
          name: "Maintenance",
          value: globalStats?.maintenanceAssets || 0,
          color: "#f59e0b",
        },
      ].filter((i) => i.value > 0);
    }
    const counts = {};
    companyAssets.forEach((a) => {
      const key = (a.status || "UNKNOWN").toUpperCase();
      counts[key] = (counts[key] || 0) + 1;
    });
    return Object.entries(counts)
      .map(([key, value]) => {
        const meta = STATUS_META[key] || { label: key, color: COLORS.primary };
        return { name: meta.label, value, color: meta.color, statusKey: key };
      })
      .sort((a, b) => b.value - a.value)
      .filter((i) => i.value > 0);
  }, [companyAssets, globalStats]);

  const typeData = useMemo(() => {
    const counts = {};
    companyAssets.forEach((a) => {
      const t = a.assetTypeDisplayName?.trim();
      if (t) counts[t] = (counts[t] || 0) + 1;
    });
    const palette = [
      COLORS.primary,
      COLORS.purple,
      COLORS.danger,
      COLORS.warning,
      COLORS.info,
      COLORS.success,
    ];
    return Object.entries(counts)
      .sort((a, b) => b[1] - a[1])
      .map(([name, value], i) => ({
        name,
        value,
        color: palette[i % palette.length],
      }));
  }, [companyAssets]);

  // ── Guard ─────────────────────────────────────────────────────────────────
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
          </Typography>
        </div>
      </div>
    );
  }

  // ── Render ────────────────────────────────────────────────────────────────
  return (
    <div className="flex flex-col gap-6 pb-8">
      {/* Company banner */}
      {selectedCompany && (
        <div className="flex items-center justify-between gap-3 rounded-xl border border-cyan-200 bg-cyan-50 px-4 py-3 dark:border-cyan-800 dark:bg-cyan-900/20">
          <div className="flex items-center gap-2 text-sm text-cyan-800 dark:text-cyan-300">
            <ComputerDesktopIcon className="h-4 w-4 shrink-0" />
            <span className="font-semibold">{selectedCompany.displayName}</span>
            {selectedCompany.domain && (
              <span className="text-xs opacity-70">
                ({selectedCompany.domain})
              </span>
            )}
            {loadingUsers ? (
              <Spinner className="h-3 w-3" />
            ) : (
              <span className="rounded-full bg-cyan-100 px-2 py-0.5 text-xs font-medium dark:bg-cyan-800/50">
                {stats.total} asset{stats.total !== 1 ? "s" : ""}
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

      {/* SuperOps Panel — shown only when a company is selected */}
      {selectedCompany && (
        <div
          className={`rounded-2xl border transition-all duration-300 ${
            companyMapping?.mapped
              ? "from-violet-50 dark:from-violet-900/10 border-violet-200 dark:border-violet-800 bg-gradient-to-r to-indigo-50 dark:to-indigo-900/10"
              : "border-amber-200 bg-amber-50 dark:border-amber-800 dark:bg-amber-900/10"
          } p-4`}
        >
          {/* Mapped: SuperOps live data header */}
          {companyMapping?.mapped ? (
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-3">
                <div className="bg-violet-100 dark:bg-violet-900/30 rounded-xl p-2">
                  <ComputerDesktopIcon className="text-violet-600 dark:text-violet-400 h-4 w-4" />
                </div>
                <div>
                  <div className="flex items-center gap-2">
                    <Typography className="text-violet-800 dark:text-violet-300 text-sm font-bold">
                      SuperOps RMM —{" "}
                      {companyMapping.superOpsClientName ||
                        selectedCompany.displayName}
                    </Typography>
                    {loadingSuperOps && (
                      <div className="border-violet-400 h-3 w-3 animate-spin rounded-full border-2 border-t-transparent" />
                    )}
                  </div>
                  <Typography className="text-violet-600 dark:text-violet-400 text-xs">
                    {loadingSuperOps
                      ? "Fetching live assets…"
                      : `${superOpsAssets.length} device${superOpsAssets.length !== 1 ? "s" : ""} in RMM`}
                  </Typography>
                </div>
              </div>
              <div className="flex items-center gap-2">
                <button
                  onClick={() => {
                    setLoadingSuperOps(true);
                    assetService
                      .getSuperOpsAssetsByClient(
                        companyMapping.superOpsClientId,
                      )
                      .then((res) => setSuperOpsAssets(res?.assets || []))
                      .catch(() => {})
                      .finally(() => setLoadingSuperOps(false));
                  }}
                  className="text-violet-600 dark:text-violet-400 hover:bg-violet-100 dark:hover:bg-violet-900/20 rounded-lg px-2 py-1 text-xs font-semibold transition-colors hover:underline"
                >
                  Refresh
                </button>
                <button
                  onClick={() => setShowLinkPanel((p) => !p)}
                  className="text-violet-400 hover:text-violet-600 hover:bg-violet-100 dark:hover:bg-violet-900/20 rounded-lg px-2 py-1 text-xs transition-colors"
                >
                  Change link
                </button>
              </div>
            </div>
          ) : companyMapping === null ? (
            /* Loading state */
            <div className="flex items-center gap-3">
              <div className="h-4 w-4 animate-spin rounded-full border-2 border-amber-400 border-t-transparent" />
              <Typography className="text-sm text-amber-700 dark:text-amber-400">
                Checking SuperOps link…
              </Typography>
            </div>
          ) : (
            /* Not linked */
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-3">
                <div className="rounded-xl bg-amber-100 p-2 dark:bg-amber-900/30">
                  <ComputerDesktopIcon className="h-4 w-4 text-amber-600 dark:text-amber-400" />
                </div>
                <div>
                  <Typography className="text-sm font-bold text-amber-800 dark:text-amber-300">
                    Not linked to SuperOps RMM
                  </Typography>
                  <Typography className="text-xs text-amber-600 dark:text-amber-400">
                    Link this company to a SuperOps client to pull live device
                    inventory
                  </Typography>
                </div>
              </div>
              <button
                onClick={() => setShowLinkPanel((p) => !p)}
                className="flex items-center gap-2 rounded-xl bg-amber-500 px-4 py-2 text-xs font-bold text-white shadow-sm transition-colors hover:bg-amber-600"
              >
                <PlusIcon className="h-3.5 w-3.5" />
                Link to SuperOps
              </button>
            </div>
          )}

          {/* Link Picker */}
          {showLinkPanel && (
            <div className="mt-4 border-t border-amber-200 pt-4 dark:border-amber-800/50">
              <Typography className="mb-3 text-xs font-bold uppercase tracking-wider text-gray-600 dark:text-gray-400">
                Select SuperOps Client
              </Typography>
              {superOpsClients.length === 0 ? (
                <Typography className="text-sm text-gray-500">
                  Loading SuperOps clients…
                </Typography>
              ) : (
                <div className="flex flex-wrap items-center gap-3">
                  <select
                    value={selectedSoClient}
                    onChange={(e) => setSelectedSoClient(e.target.value)}
                    className="focus:border-violet-400 min-w-[200px] flex-1 rounded-xl border border-gray-200 bg-white px-3 py-2 text-sm text-gray-900 outline-none dark:border-gray-700 dark:bg-gray-800 dark:text-white"
                  >
                    <option value="">— Pick a SuperOps client —</option>
                    {superOpsClients.map((c) => (
                      <option
                        key={c.clientId || c.accountId}
                        value={c.clientId || c.accountId}
                      >
                        {c.clientName || c.name} ({c.clientId || c.accountId})
                      </option>
                    ))}
                  </select>
                  <button
                    onClick={handleSaveLink}
                    disabled={!selectedSoClient || savingLink}
                    className="bg-violet-600 hover:bg-violet-700 flex items-center gap-2 rounded-xl px-4 py-2 text-sm font-bold text-white transition-colors disabled:opacity-50"
                  >
                    {savingLink && (
                      <div className="h-3 w-3 animate-spin rounded-full border-2 border-white border-t-transparent" />
                    )}
                    {savingLink ? "Saving…" : "Save Link"}
                  </button>
                  <button
                    onClick={() => setShowLinkPanel(false)}
                    className="text-sm text-gray-400 hover:text-gray-600"
                  >
                    Cancel
                  </button>
                </div>
              )}
            </div>
          )}
        </div>
      )}

      {/* SuperOps Live Devices Table — shown when mapped and has data */}
      {selectedCompany &&
        companyMapping?.mapped &&
        superOpsAssets.length > 0 && (
          <GlassCard
            glowColor="#8b5cf6"
            className={`transition-all duration-500 ${mounted ? "translate-y-0 opacity-100" : "translate-y-4 opacity-0"}`}
          >
            <div className="border-b border-gray-100 px-6 pb-4 pt-5 dark:border-gray-800">
              <div className="flex items-center gap-3">
                <div className="bg-violet-50 dark:bg-violet-900/20 rounded-lg p-2">
                  <ComputerDesktopIcon className="text-violet-600 dark:text-violet-400 h-5 w-5" />
                </div>
                <div>
                  <Typography
                    variant="h6"
                    className="font-bold text-gray-900 dark:text-white"
                  >
                    SuperOps Live Inventory
                  </Typography>
                  <Typography variant="small" className="text-gray-400">
                    {superOpsAssets.length} device
                    {superOpsAssets.length !== 1 ? "s" : ""} · real-time from
                    RMM
                  </Typography>
                </div>
              </div>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full min-w-[700px]">
                <thead>
                  <tr className="bg-violet-50/60 dark:bg-violet-900/10">
                    {[
                      "Device Name",
                      "Type",
                      "OS",
                      "IP Address",
                      "Assigned To",
                      "Status",
                      "Last Seen",
                    ].map((h) => (
                      <th
                        key={h}
                        className="border-b border-gray-200 px-5 py-3 text-left dark:border-gray-800"
                      >
                        <span className="text-[10px] font-bold uppercase tracking-wider text-gray-400">
                          {h}
                        </span>
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {superOpsAssets.map((asset, idx) => {
                    const isLast = idx === superOpsAssets.length - 1;
                    const td = `py-3.5 px-5 ${isLast ? "" : "border-b border-gray-100 dark:border-gray-800/60"}`;
                    const initials = (asset.assignedUser || "?")
                      .split(" ")
                      .map((w) => w[0])
                      .join("")
                      .slice(0, 2)
                      .toUpperCase();
                    return (
                      <tr
                        key={asset.superOpsId || idx}
                        className="hover:bg-violet-50/30 dark:hover:bg-violet-900/10 transition-colors"
                      >
                        <td className={td}>
                          <div>
                            <p className="text-sm font-semibold text-gray-900 dark:text-white">
                              {asset.name || "—"}
                            </p>
                            <p className="text-[11px] text-gray-400">
                              {[asset.manufacturer, asset.model]
                                .filter(Boolean)
                                .join(" ") || "—"}
                            </p>
                          </div>
                        </td>
                        <td className={td}>
                          <span className="bg-violet-100 dark:bg-violet-900/30 text-violet-700 dark:text-violet-400 rounded-full px-2 py-0.5 text-xs font-semibold">
                            {asset.assetTypeDisplayName ||
                              asset.assetType ||
                              "—"}
                          </span>
                        </td>
                        <td className={td}>
                          <span className="text-sm text-gray-600 dark:text-gray-400">
                            {asset.os || "—"}
                          </span>
                        </td>
                        <td className={td}>
                          <span className="font-mono text-sm text-gray-500">
                            {asset.ipAddress || "—"}
                          </span>
                        </td>
                        <td className={td}>
                          <div className="flex items-center gap-2">
                            <div className="bg-violet-100 dark:bg-violet-800/50 text-violet-600 dark:text-violet-300 flex h-7 w-7 items-center justify-center rounded-full text-[10px] font-bold">
                              {initials}
                            </div>
                            <span className="text-sm text-gray-700 dark:text-gray-300">
                              {asset.assignedUser || "Unassigned"}
                            </span>
                          </div>
                        </td>
                        <td className={td}>
                          <StatusBadge
                            status={asset.statusDisplayName || asset.status}
                          />
                        </td>
                        <td className={td}>
                          <span className="text-xs text-gray-500">
                            {asset.lastSeen
                              ? new Date(asset.lastSeen).toLocaleDateString()
                              : "Unknown"}
                          </span>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </GlassCard>
        )}

      {/* Header */}
      <div
        className={`flex flex-col items-start justify-between gap-4 transition-all duration-500 sm:flex-row sm:items-center ${mounted ? "translate-y-0 opacity-100" : "translate-y-4 opacity-0"}`}
      >
        <div>
          <Typography
            variant="h4"
            className="font-bold text-gray-900 dark:text-white"
          >
            {selectedCompany
              ? `${selectedCompany.displayName} — Assets`
              : "IT Assets"}
          </Typography>
          <Typography
            variant="small"
            className="mt-0.5 text-gray-500 dark:text-gray-400"
          >
            {loading
              ? "Loading…"
              : `${stats.total} total · ${stats.active} active · ${stats.inactive} inactive`}
          </Typography>
        </div>
        <Button
          size="sm"
          className="flex items-center gap-2 rounded-xl bg-[#1a6386] hover:bg-[#165370]"
          onClick={() => navigate("/dashboard/assets/create")}
        >
          <PlusIcon className="h-4 w-4" /> Add Asset
        </Button>
      </div>

      {/* Stat cards */}
      <div
        className={`grid grid-cols-2 gap-4 transition-all delay-100 duration-500 lg:grid-cols-4 ${mounted ? "translate-y-0 opacity-100" : "translate-y-4 opacity-0"}`}
      >
        {/* Total */}
        <GlassCard glowColor={COLORS.primary} className="p-5">
          <div
            className="absolute left-0 right-0 top-0 h-0.5 rounded-t-2xl"
            style={{
              background: `linear-gradient(90deg, ${COLORS.primary}cc, transparent)`,
            }}
          />
          <div className="mb-3 flex items-start justify-between">
            <div>
              <p className="mb-1 text-[10px] font-bold uppercase tracking-wider text-gray-400 dark:text-gray-500">
                {selectedCompany ? "Company Assets" : "Total Assets"}
              </p>
              <p className="text-3xl font-extrabold text-gray-900 dark:text-white">
                {loading ? "—" : <AnimatedCounter value={stats.total} />}
              </p>
            </div>
            <div
              className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl"
              style={{ background: `${COLORS.primary}15` }}
            >
              <ArchiveBoxIcon
                className="h-5 w-5"
                style={{ color: COLORS.primary }}
              />
            </div>
          </div>
          {/* Active/inactive stacked bar */}
          {!loading && stats.total > 0 && (
            <div className="flex h-1.5 overflow-hidden rounded-full bg-gray-100 dark:bg-gray-800">
              <div
                className="h-full transition-all duration-700"
                title={`Active: ${stats.active}`}
                style={{
                  width: `${Math.round((stats.active / stats.total) * 100)}%`,
                  background: COLORS.success,
                }}
              />
              <div
                className="h-full transition-all duration-700"
                title={`Inactive: ${stats.inactive}`}
                style={{
                  width: `${Math.round((stats.inactive / stats.total) * 100)}%`,
                  background: COLORS.danger,
                }}
              />
            </div>
          )}
          <p className="mt-1.5 text-[10px] text-gray-400">
            {!loading && stats.total > 0
              ? `${Math.round((stats.active / stats.total) * 100)}% active`
              : "All hardware items"}
          </p>
        </GlassCard>

        {/* Active */}
        <GlassCard
          glowColor={COLORS.success}
          className="group cursor-pointer p-5 transition-all hover:shadow-md"
          onClick={() => navigate("/dashboard/assets/active")}
        >
          <div
            className="absolute left-0 right-0 top-0 h-0.5 rounded-t-2xl"
            style={{
              background: `linear-gradient(90deg, ${COLORS.success}cc, transparent)`,
            }}
          />
          <div className="mb-3 flex items-start justify-between">
            <div>
              <p className="mb-1 text-[10px] font-bold uppercase tracking-wider text-gray-400 dark:text-gray-500">
                Active Assets
              </p>
              <p className="text-3xl font-extrabold text-gray-900 dark:text-white">
                {loading ? "—" : <AnimatedCounter value={stats.active} />}
              </p>
            </div>
            <div
              className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl transition-transform group-hover:scale-105"
              style={{ background: `${COLORS.success}15` }}
            >
              <CheckIcon
                className="h-5 w-5"
                style={{ color: COLORS.success }}
              />
            </div>
          </div>
          {!loading && stats.total > 0 && (
            <div className="h-1.5 overflow-hidden rounded-full bg-gray-100 dark:bg-gray-800">
              <div
                className="h-full rounded-full transition-all duration-700 ease-out"
                style={{
                  width: mounted
                    ? `${Math.round((stats.active / stats.total) * 100)}%`
                    : "0%",
                  background: `linear-gradient(90deg, ${COLORS.success}80, ${COLORS.success})`,
                  boxShadow: `0 0 6px ${COLORS.success}50`,
                }}
              />
            </div>
          )}
          <p
            className="mt-1.5 text-[10px] font-semibold group-hover:underline"
            style={{ color: COLORS.success }}
          >
            View active →
          </p>
        </GlassCard>

        {/* Inactive */}
        <GlassCard
          glowColor={COLORS.danger}
          className="group cursor-pointer p-5 transition-all hover:shadow-md"
          onClick={() => navigate("/dashboard/assets/inactive")}
        >
          <div
            className="absolute left-0 right-0 top-0 h-0.5 rounded-t-2xl"
            style={{
              background: `linear-gradient(90deg, ${COLORS.danger}cc, transparent)`,
            }}
          />
          <div className="mb-3 flex items-start justify-between">
            <div>
              <p className="mb-1 text-[10px] font-bold uppercase tracking-wider text-gray-400 dark:text-gray-500">
                Inactive / Offline
              </p>
              <p className="text-3xl font-extrabold text-gray-900 dark:text-white">
                {loading ? "—" : <AnimatedCounter value={stats.inactive} />}
              </p>
            </div>
            <div
              className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl transition-transform group-hover:scale-105"
              style={{ background: `${COLORS.danger}15` }}
            >
              <ArchiveBoxIcon
                className="h-5 w-5"
                style={{ color: COLORS.danger }}
              />
            </div>
          </div>
          {!loading && stats.total > 0 && (
            <div className="h-1.5 overflow-hidden rounded-full bg-gray-100 dark:bg-gray-800">
              <div
                className="h-full rounded-full transition-all duration-700 ease-out"
                style={{
                  width: mounted
                    ? `${Math.round((stats.inactive / stats.total) * 100)}%`
                    : "0%",
                  background: `linear-gradient(90deg, ${COLORS.danger}80, ${COLORS.danger})`,
                  boxShadow: `0 0 6px ${COLORS.danger}50`,
                }}
              />
            </div>
          )}
          <p
            className="mt-1.5 text-[10px] font-semibold group-hover:underline"
            style={{ color: COLORS.danger }}
          >
            View inactive →
          </p>
        </GlassCard>

        {/* BitLocker */}
        <GlassCard
          glowColor={COLORS.warning}
          className="group cursor-pointer p-5 transition-all hover:shadow-md"
          onClick={() => setFilterTab("bitlocker")}
        >
          <div
            className="absolute left-0 right-0 top-0 h-0.5 rounded-t-2xl"
            style={{
              background: `linear-gradient(90deg, ${COLORS.warning}cc, transparent)`,
            }}
          />
          <div className="mb-3 flex items-start justify-between">
            <div>
              <p className="mb-1 text-[10px] font-bold uppercase tracking-wider text-gray-400 dark:text-gray-500">
                BitLocker
              </p>
              <p className="text-3xl font-extrabold text-gray-900 dark:text-white">
                {loading ? "—" : <AnimatedCounter value={stats.bitlocker} />}
              </p>
            </div>
            <div
              className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl transition-transform group-hover:scale-105"
              style={{ background: `${COLORS.warning}15` }}
            >
              <LockClosedIcon
                className="h-5 w-5"
                style={{ color: COLORS.warning }}
              />
            </div>
          </div>
          {!loading && stats.total > 0 && (
            <div className="h-1.5 overflow-hidden rounded-full bg-gray-100 dark:bg-gray-800">
              <div
                className="h-full rounded-full transition-all duration-700 ease-out"
                style={{
                  width: mounted
                    ? `${Math.round((stats.bitlocker / stats.total) * 100)}%`
                    : "0%",
                  background: `linear-gradient(90deg, ${COLORS.warning}80, ${COLORS.warning})`,
                  boxShadow: `0 0 6px ${COLORS.warning}50`,
                }}
              />
            </div>
          )}
          <p
            className="mt-1.5 text-[10px] font-semibold group-hover:underline"
            style={{ color: COLORS.warning }}
          >
            View encrypted →
          </p>
        </GlassCard>

        {/* No Hardware Data */}
        {stats.noHardware > 0 && (
          <GlassCard
            glowColor={HW_ORANGE}
            className={`group cursor-pointer p-5 transition-all hover:shadow-md ${filterTab === "no-hardware" ? "ring-2 ring-orange-400/50" : ""}`}
            onClick={() =>
              setFilterTab(filterTab === "no-hardware" ? "all" : "no-hardware")
            }
          >
            <div
              className="absolute left-0 right-0 top-0 h-0.5 rounded-t-2xl"
              style={{
                background: `linear-gradient(90deg, ${HW_ORANGE}cc, transparent)`,
              }}
            />
            <div className="mb-3 flex items-start justify-between">
              <div>
                <p className="mb-1 text-[10px] font-bold uppercase tracking-wider text-gray-400 dark:text-gray-500">
                  No Hardware Data
                </p>
                <p className="text-3xl font-extrabold text-gray-900 dark:text-white">
                  {loading ? "—" : <AnimatedCounter value={stats.noHardware} />}
                </p>
              </div>
              <div
                className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl transition-transform group-hover:scale-105"
                style={{ background: `${HW_ORANGE}15` }}
              >
                <ExclamationTriangleIcon
                  className="h-5 w-5"
                  style={{ color: HW_ORANGE }}
                />
              </div>
            </div>
            {!loading && stats.total > 0 && (
              <div className="h-1.5 overflow-hidden rounded-full bg-gray-100 dark:bg-gray-800">
                <div
                  className="h-full rounded-full transition-all duration-700 ease-out"
                  style={{
                    width: mounted
                      ? `${Math.round((stats.noHardware / stats.total) * 100)}%`
                      : "0%",
                    background: `linear-gradient(90deg, ${HW_ORANGE}80, ${HW_ORANGE})`,
                    boxShadow: `0 0 6px ${HW_ORANGE}50`,
                  }}
                />
              </div>
            )}
            <p
              className="mt-1.5 text-[10px] font-semibold group-hover:underline"
              style={{ color: HW_ORANGE }}
            >
              {filterTab === "no-hardware"
                ? "Clear filter ×"
                : "View missing →"}
            </p>
          </GlassCard>
        )}

        {/* With Hardware Data */}
        {stats.hasHardware > 0 && (
          <GlassCard
            glowColor={COLORS.success}
            className={`group cursor-pointer p-5 transition-all hover:shadow-md ${filterTab === "has-hardware" ? "ring-2 ring-green-400/50" : ""}`}
            onClick={() =>
              setFilterTab(
                filterTab === "has-hardware" ? "all" : "has-hardware",
              )
            }
          >
            <div
              className="absolute left-0 right-0 top-0 h-0.5 rounded-t-2xl"
              style={{
                background: `linear-gradient(90deg, ${COLORS.success}cc, transparent)`,
              }}
            />
            <div className="mb-3 flex items-start justify-between">
              <div>
                <p className="mb-1 text-[10px] font-bold uppercase tracking-wider text-gray-400 dark:text-gray-500">
                  With Hardware
                </p>
                <p className="text-3xl font-extrabold text-gray-900 dark:text-white">
                  {loading ? (
                    "—"
                  ) : (
                    <AnimatedCounter value={stats.hasHardware} />
                  )}
                </p>
              </div>
              <div
                className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl transition-transform group-hover:scale-105"
                style={{ background: `${COLORS.success}15` }}
              >
                <CpuChipIcon
                  className="h-5 w-5"
                  style={{ color: COLORS.success }}
                />
              </div>
            </div>
            {!loading && stats.total > 0 && (
              <div className="h-1.5 overflow-hidden rounded-full bg-gray-100 dark:bg-gray-800">
                <div
                  className="h-full rounded-full transition-all duration-700 ease-out"
                  style={{
                    width: mounted
                      ? `${Math.round((stats.hasHardware / stats.total) * 100)}%`
                      : "0%",
                    background: `linear-gradient(90deg, ${COLORS.success}80, ${COLORS.success})`,
                    boxShadow: `0 0 6px ${COLORS.success}50`,
                  }}
                />
              </div>
            )}
            <p
              className="mt-1.5 text-[10px] font-semibold group-hover:underline"
              style={{ color: COLORS.success }}
            >
              {filterTab === "has-hardware"
                ? "Clear filter ×"
                : "View with hardware →"}
            </p>
          </GlassCard>
        )}
      </div>

      {/* Status breakdown strip */}
      {!loading && statusData.length > 1 && (
        <div
          className={`transition-all delay-150 duration-500 ${mounted ? "translate-y-0 opacity-100" : "translate-y-4 opacity-0"}`}
        >
          <GlassCard glowColor={COLORS.primary} className="px-5 py-4">
            <div className="mb-3 flex items-center justify-between">
              <p className="text-[10px] font-bold uppercase tracking-wider text-gray-400 dark:text-gray-500">
                Status Breakdown
              </p>
              <p className="text-[10px] text-gray-400">
                {stats.total} total devices
              </p>
            </div>
            {/* Stacked bar */}
            <div className="mb-3 flex h-3 gap-px overflow-hidden rounded-full">
              {statusData.map((item, i) => {
                const pct = Math.round(
                  (item.value / Math.max(stats.total, 1)) * 100,
                );
                return pct > 0 ? (
                  <div
                    key={i}
                    className="h-full transition-all duration-700 first:rounded-l-full last:rounded-r-full"
                    title={`${item.name}: ${item.value} (${pct}%)`}
                    style={{
                      width: `${pct}%`,
                      background: item.color,
                      transitionDelay: `${i * 60}ms`,
                    }}
                  />
                ) : null;
              })}
            </div>
            {/* Legend */}
            <div className="flex flex-wrap gap-x-4 gap-y-1.5">
              {statusData.map((item, i) => {
                const pct = Math.round(
                  (item.value / Math.max(stats.total, 1)) * 100,
                );
                return (
                  <button
                    key={i}
                    className="flex items-center gap-1.5 transition-opacity"
                    style={{
                      opacity:
                        filterTab !== "all" &&
                        filterTab !== item.statusKey?.toLowerCase()
                          ? 0.4
                          : 1,
                    }}
                    onClick={() => {
                      const key = item.statusKey?.toLowerCase();
                      if (key === "active" || key === "deployed")
                        setFilterTab("active");
                      else setFilterTab("inactive");
                      document
                        .getElementById("asset-table-section")
                        ?.scrollIntoView({ behavior: "smooth" });
                    }}
                  >
                    <div
                      className="h-2 w-2 shrink-0 rounded-full"
                      style={{ backgroundColor: item.color }}
                    />
                    <span className="text-[11px] font-semibold text-gray-600 dark:text-gray-400">
                      {item.name}
                    </span>
                    <span className="text-[11px] text-gray-400">
                      {item.value}
                    </span>
                    <span
                      className="text-[10px] font-bold"
                      style={{ color: item.color }}
                    >
                      {pct}%
                    </span>
                  </button>
                );
              })}
            </div>
          </GlassCard>
        </div>
      )}

      {/* Charts */}
      <div
        className={`grid grid-cols-1 gap-6 transition-all delay-200 duration-500 lg:grid-cols-2 ${mounted ? "translate-y-0 opacity-100" : "translate-y-4 opacity-0"}`}
      >
        {/* Asset Health Card — mirrors SecurityScore design */}
        <AssetHealthCard
          stats={stats}
          statusData={statusData}
          mounted={mounted}
          activeFilter={filterTab}
          onStatusClick={(item) => {
            const key = (item.statusKey || "").toLowerCase();
            if (key === "active" || key === "deployed") setFilterTab("active");
            else setFilterTab("inactive");
            document
              .getElementById("asset-table-section")
              ?.scrollIntoView({ behavior: "smooth" });
          }}
        />

        <GlassCard glowColor={COLORS.purple} className="p-6">
          <div
            className="absolute left-0 right-0 top-0 h-1 rounded-t-2xl"
            style={{
              background: `linear-gradient(90deg, ${COLORS.purple}cc, ${COLORS.purple}44)`,
            }}
          />
          <div className="mb-5 flex items-center gap-2 pt-1">
            <span
              className="inline-block h-5 w-1 rounded-full"
              style={{ background: COLORS.purple }}
            />
            <Typography
              variant="h6"
              className="font-bold text-gray-900 dark:text-white"
            >
              Assets by Type
            </Typography>
            {selectedCompany && (
              <span className="ml-1 text-xs text-gray-400">
                — {selectedCompany.displayName}
              </span>
            )}
            {typeFilter ? (
              <button
                onClick={() => setTypeFilter("")}
                className="ml-auto flex items-center gap-1 rounded-full bg-purple-50 px-2 py-0.5 text-xs font-semibold text-purple-600 transition-colors hover:bg-purple-100 dark:bg-purple-900/20"
              >
                {typeFilter} <XMarkIcon className="h-3 w-3" />
              </button>
            ) : (
              <span className="ml-auto text-[10px] text-gray-400">
                Click bar to filter
              </span>
            )}
          </div>
          <div className="h-[220px]">
            {typeData.length > 0 ? (
              <ResponsiveContainer width="100%" height="100%">
                <BarChart
                  data={typeData}
                  barSize={32}
                  onClick={(data) => {
                    if (data?.activePayload?.[0]) {
                      const t = data.activePayload[0].payload.name;
                      setTypeFilter((prev) => (prev === t ? "" : t));
                      document
                        .getElementById("asset-table-section")
                        ?.scrollIntoView({ behavior: "smooth" });
                    }
                  }}
                  style={{ cursor: "pointer" }}
                >
                  <CartesianGrid
                    strokeDasharray="3 3"
                    stroke="rgba(148,163,184,0.12)"
                    vertical={false}
                  />
                  <XAxis
                    dataKey="name"
                    stroke="#94a3b8"
                    fontSize={11}
                    tickLine={false}
                    axisLine={false}
                  />
                  <YAxis
                    stroke="#94a3b8"
                    fontSize={11}
                    tickLine={false}
                    axisLine={false}
                    allowDecimals={false}
                  />
                  <RechartsTooltip content={<ChartTip />} />
                  <Bar dataKey="value" name="Count" radius={[6, 6, 0, 0]}>
                    {typeData.map((e, i) => (
                      <Cell
                        key={i}
                        fill={e.color}
                        opacity={typeFilter && typeFilter !== e.name ? 0.25 : 1}
                      />
                    ))}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            ) : (
              <div className="flex h-full items-center justify-center text-sm text-gray-400">
                No data
              </div>
            )}
          </div>
          {/* Type legend with counts */}
          {typeData.length > 0 && (
            <div className="mt-3 flex flex-wrap gap-x-3 gap-y-1 border-t border-gray-100 pt-3 dark:border-gray-800">
              {typeData.map((item, i) => (
                <button
                  key={i}
                  onClick={() => {
                    setTypeFilter((prev) =>
                      prev === item.name ? "" : item.name,
                    );
                    document
                      .getElementById("asset-table-section")
                      ?.scrollIntoView({ behavior: "smooth" });
                  }}
                  className="flex items-center gap-1.5 transition-opacity"
                  style={{
                    opacity: typeFilter && typeFilter !== item.name ? 0.35 : 1,
                  }}
                >
                  <div
                    className="h-2 w-2 shrink-0 rounded-full"
                    style={{ backgroundColor: item.color }}
                  />
                  <span className="text-[11px] font-semibold text-gray-600 dark:text-gray-400">
                    {item.name}
                  </span>
                  <span
                    className="text-[11px] font-bold"
                    style={{ color: item.color }}
                  >
                    {item.value}
                  </span>
                </button>
              ))}
            </div>
          )}
        </GlassCard>
      </div>

      {/* Inventory Table */}
      <GlassCard
        id="asset-table-section"
        glowColor={COLORS.primary}
        className={`transition-all delay-300 duration-500 ${mounted ? "translate-y-0 opacity-100" : "translate-y-4 opacity-0"}`}
      >
        {/* Table header */}
        <div className="border-b border-gray-100 px-6 pb-4 pt-5 dark:border-gray-800">
          <div className="mb-4 flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div
                className="rounded-lg p-2"
                style={{ background: `${COLORS.primary}15` }}
              >
                <ComputerDesktopIcon
                  className="h-5 w-5"
                  style={{ color: COLORS.primary }}
                />
              </div>
              <div>
                <Typography
                  variant="h6"
                  className="font-bold text-gray-900 dark:text-white"
                >
                  Hardware Inventory
                </Typography>
                <Typography
                  variant="small"
                  className="text-gray-400 dark:text-gray-500"
                >
                  {loading
                    ? "Loading…"
                    : `${tableAssets.length} of ${stats.total} asset${stats.total !== 1 ? "s" : ""}${selectedCompany ? ` — ${selectedCompany.displayName}` : ""}`}
                </Typography>
              </div>
            </div>
            {hasFilters && (
              <button
                onClick={clearFilters}
                className="flex items-center gap-1 rounded-xl bg-red-50 px-3 py-1.5 text-xs font-semibold text-red-500 transition-colors hover:bg-red-100 hover:text-red-700 dark:bg-red-900/20 dark:hover:bg-red-900/40"
              >
                <XMarkIcon className="h-3.5 w-3.5" /> Clear filters
              </button>
            )}
          </div>
          {filterTab === "no-hardware" && (
            <div
              className="mb-1 flex items-center gap-2 rounded-xl px-3 py-2"
              style={{
                background: `${HW_ORANGE}12`,
                border: `1px solid ${HW_ORANGE}30`,
              }}
            >
              <ExclamationTriangleIcon
                className="h-4 w-4 shrink-0"
                style={{ color: HW_ORANGE }}
              />
              <span className="text-xs text-orange-700 dark:text-orange-300">
                Showing SuperOps-monitored assets with no CPU, RAM or storage
                data in the portal
              </span>
            </div>
          )}
          {filterTab === "has-hardware" && (
            <div
              className="mb-1 flex items-center gap-2 rounded-xl px-3 py-2"
              style={{
                background: `${COLORS.success}12`,
                border: `1px solid ${COLORS.success}30`,
              }}
            >
              <CpuChipIcon
                className="h-4 w-4 shrink-0"
                style={{ color: COLORS.success }}
              />
              <span className="text-xs text-green-700 dark:text-green-300">
                Showing assets with CPU, RAM or storage hardware data synced
                from SuperOps RMM
              </span>
            </div>
          )}

          {/* Activity tabs */}
          <div className="mb-4 flex flex-wrap gap-2">
            {[
              { value: "all", label: `All (${stats.total})` },
              { value: "active", label: `Active (${stats.active})` },
              { value: "inactive", label: `Inactive (${stats.inactive})` },
              { value: "bitlocker", label: `BitLocker (${stats.bitlocker})` },
              ...(stats.hasHardware > 0
                ? [
                    {
                      value: "has-hardware",
                      label: `With Hardware (${stats.hasHardware})`,
                      color: COLORS.success,
                    },
                  ]
                : []),
            ].map((tab) => (
              <button
                key={tab.value}
                onClick={() => {
                  setSearchParams(
                    tab.value === "all" ? {} : { filter: tab.value },
                    { replace: true },
                  );
                }}
                className={`rounded-xl px-3 py-1.5 text-xs font-semibold transition-all ${
                  filterTab === tab.value
                    ? "text-white shadow-sm"
                    : "bg-gray-100 text-gray-500 hover:bg-gray-200 dark:bg-gray-800 dark:text-gray-400 dark:hover:bg-gray-700"
                }`}
                style={
                  filterTab === tab.value
                    ? { backgroundColor: tab.color || "#207ba7" }
                    : {}
                }
              >
                {tab.label}
              </button>
            ))}
          </div>

          {/* Advanced filter row */}
          <div className="flex flex-wrap items-end gap-3">
            {/* Search */}
            <div className="min-w-[180px] max-w-xs flex-1">
              <div className="relative">
                <MagnifyingGlassIcon className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-gray-400" />
                <input
                  type="text"
                  placeholder="Search hostname, tag, user…"
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  className="w-full rounded-xl border border-gray-200 bg-white py-2 pl-9 pr-3 text-sm text-gray-900 placeholder-gray-400 outline-none transition-colors focus:border-[#207ba7] dark:border-gray-700 dark:bg-gray-800 dark:text-white"
                />
              </div>
            </div>

            {/* Type filter */}
            <div className="relative min-w-[160px]">
              <ComputerDesktopIcon className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-gray-400" />
              <select
                value={typeFilter}
                onChange={(e) => setTypeFilter(e.target.value)}
                className={`w-full appearance-none rounded-xl border bg-white py-2 pl-9 pr-8 text-sm text-gray-900 outline-none transition-colors focus:border-[#207ba7] dark:bg-gray-800 dark:text-white ${
                  typeFilter
                    ? "border-purple-400 ring-1 ring-purple-300 dark:border-purple-500"
                    : "border-gray-200 dark:border-gray-700"
                }`}
              >
                <option value="">All types</option>
                {uniqueTypes.map((t) => (
                  <option key={t} value={t}>
                    {t}
                  </option>
                ))}
              </select>
            </div>

            {/* User filter */}
            <div className="relative min-w-[160px]">
              <UserIcon className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-gray-400" />
              <select
                value={userFilter}
                onChange={(e) => setUserFilter(e.target.value)}
                className="w-full appearance-none rounded-xl border border-gray-200 bg-white py-2 pl-9 pr-8 text-sm text-gray-900 outline-none transition-colors focus:border-[#207ba7] dark:border-gray-700 dark:bg-gray-800 dark:text-white"
              >
                <option value="">All users</option>
                {uniqueUsers.map((u) => (
                  <option key={u} value={u}>
                    {u}
                  </option>
                ))}
              </select>
            </div>

            {/* Date from */}
            <div className="relative min-w-[140px]">
              <CalendarDaysIcon className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-gray-400" />
              <input
                type="date"
                value={dateFrom}
                onChange={(e) => setDateFrom(e.target.value)}
                title="Last sync — from"
                className="w-full rounded-xl border border-gray-200 bg-white py-2 pl-9 pr-2 text-sm text-gray-900 outline-none transition-colors focus:border-[#207ba7] dark:border-gray-700 dark:bg-gray-800 dark:text-white"
              />
            </div>

            {/* Date to */}
            <div className="relative min-w-[140px]">
              <CalendarDaysIcon className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-gray-400" />
              <input
                type="date"
                value={dateTo}
                onChange={(e) => setDateTo(e.target.value)}
                title="Last sync — to"
                className="w-full rounded-xl border border-gray-200 bg-white py-2 pl-9 pr-2 text-sm text-gray-900 outline-none transition-colors focus:border-[#207ba7] dark:border-gray-700 dark:bg-gray-800 dark:text-white"
              />
            </div>

            {/* Sort */}
            <select
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value)}
              className="rounded-xl border border-gray-200 bg-white px-3 py-2 text-sm text-gray-900 outline-none transition-colors focus:border-[#207ba7] dark:border-gray-700 dark:bg-gray-800 dark:text-white"
            >
              <option value="id">Sort: ID</option>
              <option value="name">Sort: Name</option>
              <option value="type">Sort: Type</option>
              <option value="status">Sort: Status</option>
              <option value="user">Sort: User</option>
              <option value="date">Sort: Last Sync</option>
            </select>
          </div>
        </div>

        {/* Table */}
        <div className="overflow-x-auto">
          <table className="w-full min-w-[820px]">
            <thead>
              <tr className="bg-gray-50/60 dark:bg-gray-800/50">
                {[
                  "Asset ID",
                  "Model / Name",
                  "Assigned To",
                  "Status",
                  "Type",
                  "Last Sync",
                  "Actions",
                ].map((h) => (
                  <th
                    key={h}
                    className="border-b border-gray-200 px-5 py-3 text-left dark:border-gray-800"
                  >
                    <span className="text-[10px] font-bold uppercase tracking-wider text-gray-400 dark:text-gray-500">
                      {h}
                    </span>
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <tr>
                  <td colSpan="7" className="py-14 text-center">
                    <div className="flex flex-col items-center gap-2">
                      <div className="h-8 w-8 animate-spin rounded-full border-4 border-blue-300 border-t-blue-600" />
                      <span className="text-sm text-gray-400">
                        Loading assets…
                      </span>
                    </div>
                  </td>
                </tr>
              ) : pagedAssets.length === 0 ? (
                <tr>
                  <td colSpan="7" className="py-14 text-center">
                    <div className="flex flex-col items-center gap-3">
                      <ComputerDesktopIcon className="h-10 w-10 text-gray-200 dark:text-gray-700" />
                      <p className="text-sm text-gray-400">
                        No assets match the current filters
                      </p>
                      {hasFilters && (
                        <button
                          onClick={clearFilters}
                          className="text-xs font-semibold text-blue-500 hover:underline"
                        >
                          Clear filters
                        </button>
                      )}
                    </div>
                  </td>
                </tr>
              ) : (
                pagedAssets.map((asset, idx) => {
                  const {
                    id,
                    assetTag,
                    hostname,
                    manufacturer,
                    model,
                    assetTypeDisplayName,
                    assignedUserName,
                    statusDisplayName,
                    lastSyncDate,
                  } = asset;
                  const isLast = idx === pagedAssets.length - 1;
                  const td = `py-3.5 px-5 ${isLast ? "" : "border-b border-gray-100 dark:border-gray-800/60"}`;
                  const isConfirming = confirmDeleteId === id;
                  const initials = (assignedUserName || "U")
                    .split(" ")
                    .map((w) => w[0])
                    .join("")
                    .slice(0, 2)
                    .toUpperCase();
                  return (
                    <tr
                      key={id}
                      className="group transition-colors hover:bg-gray-50/50 dark:hover:bg-gray-800/30"
                    >
                      <td className={td}>
                        <span className="text-sm font-bold text-blue-600 dark:text-blue-400">
                          {assetTag || "—"}
                        </span>
                      </td>
                      <td className={td}>
                        <p className="text-sm font-semibold text-gray-900 dark:text-white">
                          {hostname || "N/A"}
                        </p>
                        <p className="text-[11px] text-gray-400">
                          {[manufacturer, model].filter(Boolean).join(" ") ||
                            "—"}
                        </p>
                      </td>
                      <td className={td}>
                        <div className="flex items-center gap-2">
                          <div className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-gray-100 text-[10px] font-bold text-gray-500 dark:bg-gray-700 dark:text-gray-300">
                            {initials}
                          </div>
                          <span className="text-sm text-gray-700 dark:text-gray-300">
                            {assignedUserName || "Unassigned"}
                          </span>
                        </div>
                      </td>
                      <td className={td}>
                        <StatusBadge status={statusDisplayName} />
                      </td>
                      <td className={td}>
                        <span className="text-sm text-gray-500 dark:text-gray-400">
                          {assetTypeDisplayName || "—"}
                        </span>
                      </td>
                      <td className={td}>
                        <div className="flex items-center gap-1.5">
                          <ClockIcon className="h-3.5 w-3.5 shrink-0 text-gray-300" />
                          <span className="text-xs text-gray-500">
                            {lastSyncDate
                              ? new Date(lastSyncDate).toLocaleDateString()
                              : "Never"}
                          </span>
                        </div>
                      </td>
                      <td className={td}>
                        {isConfirming ? (
                          <div className="flex items-center gap-1.5">
                            <span className="text-xs font-medium text-red-500">
                              Delete?
                            </span>
                            <button
                              disabled={deletingId === id}
                              onClick={() => handleDelete(id)}
                              className="rounded-lg bg-red-500 px-2 py-1 text-xs font-bold text-white hover:bg-red-600 disabled:opacity-50"
                            >
                              {deletingId === id ? "…" : "Yes"}
                            </button>
                            <button
                              onClick={() => setConfirmDeleteId(null)}
                              className="rounded-lg px-2 py-1 text-xs text-gray-500 hover:bg-gray-100 dark:hover:bg-gray-800"
                            >
                              No
                            </button>
                          </div>
                        ) : (
                          <div className="flex items-center gap-0.5 opacity-0 transition-opacity group-hover:opacity-100">
                            <button
                              title="View"
                              className="rounded-lg p-1.5 text-gray-400 transition-colors hover:bg-blue-50 hover:text-blue-600 dark:hover:bg-blue-900/20"
                              onClick={() =>
                                navigate(`/dashboard/assets/${id}`)
                              }
                            >
                              <EyeIcon className="h-4 w-4" />
                            </button>
                            <button
                              title="Edit"
                              className="rounded-lg p-1.5 text-gray-400 transition-colors hover:bg-amber-50 hover:text-amber-500 dark:hover:bg-amber-900/20"
                              onClick={() =>
                                navigate(`/dashboard/assets/${id}/edit`)
                              }
                            >
                              <PencilSquareIcon className="h-4 w-4" />
                            </button>
                            <button
                              title="Delete"
                              className="rounded-lg p-1.5 text-gray-400 transition-colors hover:bg-red-50 hover:text-red-500 dark:hover:bg-red-900/20"
                              onClick={() => setConfirmDeleteId(id)}
                            >
                              <TrashIcon className="h-4 w-4" />
                            </button>
                          </div>
                        )}
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>

        {/* Footer with pagination */}
        {!loading && tableAssets.length > 0 && (
          <div className="flex items-center justify-between border-t border-gray-100 px-5 py-3 dark:border-gray-800">
            <span className="text-xs text-gray-400">
              Showing{" "}
              <span className="font-semibold text-gray-600 dark:text-gray-300">
                {currentPage * PAGE_SIZE + 1}–
                {Math.min((currentPage + 1) * PAGE_SIZE, tableAssets.length)}
              </span>{" "}
              of {tableAssets.length} asset{tableAssets.length !== 1 ? "s" : ""}
            </span>
            <div className="flex items-center gap-2">
              {hasFilters && (
                <button
                  onClick={clearFilters}
                  className="mr-3 text-xs font-semibold text-blue-500 hover:underline"
                >
                  Clear all filters
                </button>
              )}
              {totalPages > 1 && (
                <>
                  <button
                    onClick={() => {
                      setCurrentPage((p) => Math.max(0, p - 1));
                      document
                        .getElementById("asset-table-section")
                        ?.scrollIntoView({ behavior: "smooth" });
                    }}
                    disabled={currentPage === 0}
                    className="rounded-lg border border-gray-200 px-2.5 py-1 text-xs font-semibold transition-colors hover:bg-gray-50 disabled:opacity-30 dark:border-gray-700 dark:hover:bg-gray-800"
                  >
                    ← Prev
                  </button>
                  <span className="text-xs tabular-nums text-gray-500">
                    {currentPage + 1} / {totalPages}
                  </span>
                  <button
                    onClick={() => {
                      setCurrentPage((p) => Math.min(totalPages - 1, p + 1));
                      document
                        .getElementById("asset-table-section")
                        ?.scrollIntoView({ behavior: "smooth" });
                    }}
                    disabled={currentPage >= totalPages - 1}
                    className="rounded-lg border border-gray-200 px-2.5 py-1 text-xs font-semibold transition-colors hover:bg-gray-50 disabled:opacity-30 dark:border-gray-700 dark:hover:bg-gray-800"
                  >
                    Next →
                  </button>
                </>
              )}
            </div>
          </div>
        )}
      </GlassCard>
    </div>
  );
}

export default Assets;
