import React, { useState, useEffect } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { Typography, Button, Chip, Spinner } from "@material-tailwind/react";
import {
  ComputerDesktopIcon,
  ArrowLeftIcon,
  PencilSquareIcon,
  CpuChipIcon,
  ServerIcon,
  GlobeAltIcon,
  UserIcon,
  ShoppingCartIcon,
  DocumentTextIcon,
  LockClosedIcon,
  CalendarDaysIcon,
  LinkIcon,
  WifiIcon,
} from "@heroicons/react/24/outline";
import { assetService } from "@/services/assetService";
import { toast } from "react-hot-toast";

// ─── Constants ────────────────────────────────────────────────────────────────
const PRIMARY_COLOR = "#207ba7";

// ─── Helpers ──────────────────────────────────────────────────────────────────

function SectionCard({
  icon: Icon,
  title,
  color = PRIMARY_COLOR,
  children,
  action,
}) {
  return (
    <div className="overflow-hidden rounded-2xl border border-gray-200 bg-white shadow-sm dark:border-white/10 dark:bg-gray-900">
      <div
        className="flex items-center gap-3 border-b border-gray-100 px-6 py-4 dark:border-white/10"
        style={{
          background: `linear-gradient(to right, ${color}08, transparent)`,
        }}
      >
        <div
          className="rounded-lg p-1.5"
          style={{ backgroundColor: `${color}15` }}
        >
          <Icon className="h-4 w-4" style={{ color }} />
        </div>
        <Typography
          variant="small"
          className="flex-1 text-xs font-bold uppercase tracking-wider text-gray-800 dark:text-white"
        >
          {title}
        </Typography>
        {action}
      </div>
      <div className="p-6">{children}</div>
    </div>
  );
}

function InfoField({ label, value, mono = false }) {
  if (value == null || value === "" || String(value) === "null") return null;
  return (
    <div className="flex flex-col gap-0.5">
      <span className="text-[10px] font-bold uppercase tracking-wider text-gray-400 dark:text-gray-500">
        {label}
      </span>
      <span
        className={`text-sm font-medium text-gray-800 dark:text-gray-200 ${mono ? "font-mono text-xs" : ""}`}
      >
        {String(value)}
      </span>
    </div>
  );
}

const STATUS_COLOR = {
  ACTIVE: "green",
  DEPLOYED: "blue",
  IN_STOCK: "gray",
  MAINTENANCE: "orange",
  RETIRED: "red",
  INACTIVE: "red",
  REPAIR: "purple",
};

const DATE_FORMAT_OPTIONS = { year: "numeric", month: "short", day: "numeric" };
const formatDate = (d) =>
  d ? new Date(d).toLocaleDateString("en-US", DATE_FORMAT_OPTIONS) : null;

// ─── Main Component ───────────────────────────────────────────────────────────

export function AssetDetail() {
  const { id } = useParams();
  const navigate = useNavigate();
  const [asset, setAsset] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    assetService
      .getAssetById(id)
      .then((data) => setAsset(data))
      .catch(() => {
        toast.error("Asset not found");
        navigate("/dashboard/assets");
      })
      .finally(() => setLoading(false));
  }, [id, navigate]);

  if (loading) {
    return (
      <div className="flex h-64 items-center justify-center">
        <Spinner className="h-12 w-12" />
      </div>
    );
  }
  if (!asset) return null;

  return (
    <div className="mx-auto flex max-w-4xl flex-col gap-6 pb-12">
      {/* Header */}
      <div className="flex items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <button
            onClick={() => navigate("/dashboard/assets")}
            className="rounded-xl border border-gray-200 p-2 transition-colors hover:bg-gray-100 dark:border-white/10 dark:hover:bg-white/5"
          >
            <ArrowLeftIcon className="h-4 w-4 text-gray-500 dark:text-gray-400" />
          </button>
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#207ba7]/10">
              <ComputerDesktopIcon className="h-5 w-5 text-[#207ba7]" />
            </div>
            <div>
              <Typography
                variant="h4"
                className="font-bold text-gray-900 dark:text-white"
              >
                {asset.hostname || asset.assetTag}
              </Typography>
              <div className="mt-0.5 flex items-center gap-2">
                <span className="font-mono text-xs text-gray-500 dark:text-gray-400">
                  {asset.assetTag}
                </span>
                <Chip
                  value={asset.statusDisplayName || asset.status}
                  size="sm"
                  color={STATUS_COLOR[asset.status] || "gray"}
                  variant="ghost"
                  className="px-2 py-0.5 text-[10px]"
                />
              </div>
            </div>
          </div>
        </div>
        <Button
          size="sm"
          className="flex items-center gap-2 rounded-xl bg-[#1a6386] hover:bg-[#165370]"
          onClick={() => navigate(`/dashboard/assets/${id}/edit`)}
        >
          <PencilSquareIcon className="h-4 w-4" />
          Edit Asset
        </Button>
      </div>

      {/* Identity */}
      <SectionCard
        icon={ComputerDesktopIcon}
        title="Asset Identity"
        color="#207ba7"
      >
        <div className="grid grid-cols-2 gap-5 sm:grid-cols-4">
          <InfoField label="Asset Tag" value={asset.assetTag} mono />
          <InfoField label="Hostname" value={asset.hostname} mono />
          <InfoField label="Serial Number" value={asset.serialNumber} mono />
          <InfoField
            label="Intune Device ID"
            value={asset.intuneDeviceId}
            mono
          />
        </div>
      </SectionCard>

      {/* Classification */}
      <SectionCard icon={ServerIcon} title="Classification" color="#8b5cf6">
        <div className="grid grid-cols-2 gap-5 sm:grid-cols-3">
          {[
            { label: "Asset Type", value: asset.assetTypeDisplayName },
            { label: "Status", value: asset.statusDisplayName },
            { label: "Form Factor", value: asset.formFactorDisplayName },
            { label: "Manufacturer", value: asset.manufacturer },
            { label: "Model", value: asset.model },
            { label: "Model Version", value: asset.modelVersion },
          ]
            .filter((f) => f.value)
            .map((f) => (
              <InfoField key={f.label} label={f.label} value={f.value} />
            ))}
        </div>
      </SectionCard>

      {/* Hardware */}
      <SectionCard
        icon={CpuChipIcon}
        title="Hardware Specs"
        color="#22c55e"
        action={
          <button
            onClick={() => navigate(`/dashboard/assets/${id}/hardware`)}
            className="flex items-center gap-1.5 rounded-lg bg-green-50 px-3 py-1.5 text-xs font-semibold text-green-700 transition-colors hover:bg-green-100 dark:bg-green-900/20 dark:text-green-400 dark:hover:bg-green-900/30"
          >
            <CpuChipIcon className="h-3.5 w-3.5" />
            Full Dashboard →
          </button>
        }
      >
        <div className="grid grid-cols-2 gap-5 sm:grid-cols-3">
          <div className="sm:col-span-2">
            <InfoField label="CPU" value={asset.cpuSummary || asset.cpuName} />
          </div>
          <InfoField
            label="CPU Speed"
            value={asset.cpuSpeedGHz ? `${asset.cpuSpeedGHz} GHz` : null}
          />
          <InfoField
            label="RAM"
            value={
              asset.memorySummary ||
              (asset.totalMemoryGB
                ? `${asset.totalMemoryGB} GB ${asset.memoryType || ""}`.trim()
                : null)
            }
          />
          <InfoField
            label="Storage"
            value={
              asset.storageSummary ||
              (asset.totalStorageGB
                ? `${asset.totalStorageGB} GB ${asset.primaryStorageType || ""}`.trim()
                : null)
            }
          />
          <InfoField
            label="GPU"
            value={
              asset.gpuSummary ||
              (asset.gpuName
                ? [
                    asset.gpuName,
                    asset.gpuMemoryGB ? `${asset.gpuMemoryGB} GB` : null,
                  ]
                    .filter(Boolean)
                    .join(" · ")
                : null)
            }
          />
          {asset.storageDevices?.length > 0 && (
            <div className="sm:col-span-3">
              <span className="mb-2 block text-[10px] font-bold uppercase tracking-wider text-gray-400 dark:text-gray-500">
                Storage Devices
              </span>
              <div className="flex flex-wrap gap-2">
                {asset.storageDevices.map((sd, i) => (
                  <span
                    key={i}
                    className="rounded-full bg-gray-100 px-3 py-1.5 text-xs text-gray-700 dark:bg-gray-800 dark:text-gray-300"
                  >
                    {[
                      sd.deviceName,
                      sd.deviceType,
                      sd.capacityGB ? `${sd.capacityGB} GB` : null,
                      sd.healthPercentage
                        ? `${sd.healthPercentage}% health`
                        : null,
                    ]
                      .filter(Boolean)
                      .join(" · ")}
                  </span>
                ))}
              </div>
            </div>
          )}
          {asset.battery && (
            <div className="flex items-center gap-4 rounded-xl bg-gray-50 px-4 py-3 dark:bg-gray-800/50 sm:col-span-3">
              <span className="text-xs font-bold uppercase tracking-wider text-gray-400">
                Battery
              </span>
              <span
                className={`text-sm font-bold ${asset.battery.healthPercentage >= 80 ? "text-green-600" : "text-orange-500"}`}
              >
                {asset.battery.healthPercentage}% health
              </span>
              {asset.battery.healthStatus && (
                <span className="text-xs text-gray-500">
                  {asset.battery.healthStatus}
                </span>
              )}
              {asset.battery.cycleCount > 0 && (
                <span className="text-xs text-gray-400">
                  {asset.battery.cycleCount} cycles
                </span>
              )}
            </div>
          )}
        </div>
      </SectionCard>

      {/* OS & Network */}
      <SectionCard icon={GlobeAltIcon} title="OS & Network" color="#3b82f6">
        <div className="grid grid-cols-2 gap-5 sm:grid-cols-3">
          {[
            { label: "OS", value: asset.osName || null, span: "sm:col-span-2" },
            {
              label: "OS Version",
              value: asset.osVersion || asset.platformVersion || null,
              mono: true,
            },
            { label: "Architecture", value: asset.osArchitecture },
            { label: "Build Number", value: asset.osBuildNumber, mono: true },
            {
              label: "IP Address",
              value: asset.ipAddress || asset.publicIp,
              mono: true,
            },
            { label: "Public IP", value: asset.publicIp, mono: true },
            { label: "MAC Address", value: asset.macAddress, mono: true },
            { label: "Gateway", value: asset.gateway, mono: true },
            { label: "Domain", value: asset.domainName, mono: true },
            {
              label: "Domain Joined",
              value: asset.isDomainJoined ? "Yes" : null,
            },
            { label: "Last Boot", value: formatDate(asset.lastBootTime) },
            { label: "Last Seen", value: formatDate(asset.lastSeenDate) },
          ]
            .filter((f) => f.value)
            .map((f) => (
              <div key={f.label} className={f.span || ""}>
                <InfoField label={f.label} value={f.value} mono={f.mono} />
              </div>
            ))}
        </div>
      </SectionCard>

      {/* SuperOps RMM — Hardware & Misc */}
      {asset.superOpsId && (
        <SectionCard
          icon={WifiIcon}
          title="Hardware & Misc (SuperOps RMM)"
          color="#06b6d4"
        >
          {/* Header badge */}
          <div className="-mt-2 mb-5 flex flex-wrap items-center gap-2">
            <span className="inline-flex items-center gap-1.5 rounded-full border border-cyan-200 bg-cyan-50 px-2.5 py-1 text-[10px] font-bold text-cyan-700 dark:border-cyan-700 dark:bg-cyan-900/30 dark:text-cyan-300">
              <LinkIcon className="h-3 w-3" /> SuperOps ID: {asset.superOpsId}
            </span>
            {asset.superOpsPatchStatus && (
              <span
                className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-1 text-[10px] font-bold ${
                  asset.superOpsPatchStatus === "Fully Patched"
                    ? "border-green-200 bg-green-50 text-green-700 dark:border-green-700 dark:bg-green-900/30 dark:text-green-300"
                    : "border-orange-200 bg-orange-50 text-orange-700 dark:border-orange-700 dark:bg-orange-900/30 dark:text-orange-300"
                }`}
              >
                {asset.superOpsPatchStatus === "Fully Patched" ? "✓" : "⚠"}{" "}
                {asset.superOpsPatchStatus}
              </span>
            )}
          </div>

          <div className="grid grid-cols-2 gap-5 sm:grid-cols-3">
            {/* SuperOps-specific device info */}
            <InfoField label="Asset Class" value={asset.superOpsAssetClass} />
            <InfoField label="Platform Family" value={asset.platformFamily} />
            <InfoField
              label="Platform Category"
              value={asset.platformCategory}
            />
            <InfoField
              label="Device Category"
              value={asset.superOpsDeviceCategory}
            />

            {/* Agent */}
            <InfoField
              label="Agent Version"
              value={asset.superOpsAgentVersion}
              mono
            />
            <InfoField label="Uptime" value={asset.superOpsUptime} />
            <InfoField
              label="Last Logged In By"
              value={asset.superOpsLoggedInUser}
            />

            {/* SuperOps Relations */}
            <InfoField label="Client" value={asset.superOpsClientName} />
            <InfoField label="Site" value={asset.superOpsSiteName} />
            <InfoField label="Requester" value={asset.superOpsRequesterName} />
            {asset.superOpsRequesterEmail && (
              <InfoField
                label="Requester Email"
                value={asset.superOpsRequesterEmail}
                mono
              />
            )}

            {/* Timestamps */}
            <InfoField
              label="Last Reported"
              value={formatDate(asset.lastSeenDate)}
            />
            <InfoField
              label="Last Communicated"
              value={
                asset.superOpsLastCommunicatedTime
                  ? new Date(
                      asset.superOpsLastCommunicatedTime,
                    ).toLocaleString()
                  : null
              }
            />
          </div>
        </SectionCard>
      )}

      {/* Security */}
      <SectionCard icon={LockClosedIcon} title="Security" color="#ef4444">
        <div className="grid grid-cols-2 gap-5 sm:grid-cols-3">
          <InfoField label="BitLocker Status" value={asset.bitlockerStatus} />
          <InfoField
            label="BitLocker Key Stored"
            value={asset.hasBitlockerKey ? "Yes" : "No"}
          />
        </div>
      </SectionCard>

      {/* Assignment */}
      <SectionCard icon={UserIcon} title="Assignment" color="#f59e0b">
        <div className="grid grid-cols-2 gap-5 sm:grid-cols-3">
          {[
            { label: "Assigned To", value: asset.assignedUserName },
            { label: "Email", value: asset.assignedUserEmail },
            { label: "Department", value: asset.department },
            { label: "Location", value: asset.location },
            { label: "Building", value: asset.building },
            {
              label: "Floor / Room",
              value:
                [asset.floor, asset.room].filter(Boolean).join(" / ") || null,
            },
          ]
            .filter((f) => f.value)
            .map((f) => (
              <InfoField key={f.label} label={f.label} value={f.value} />
            ))}
        </div>
      </SectionCard>

      {/* Purchase */}
      <SectionCard
        icon={ShoppingCartIcon}
        title="Purchase Info"
        color="#ec4899"
      >
        <div className="grid grid-cols-2 gap-5 sm:grid-cols-3">
          {[
            { label: "Vendor", value: asset.purchaseVendor },
            {
              label: "Price",
              value: asset.purchasePrice
                ? `${asset.purchaseCurrency || ""} ${asset.purchasePrice}`.trim()
                : null,
            },
            { label: "Purchase Date", value: formatDate(asset.purchaseDate) },
            { label: "Warranty End", value: formatDate(asset.warrantyEndDate) },
            {
              label: "Warranty",
              value: asset.isUnderWarranty
                ? `Active (${asset.warrantyDaysRemaining} days left)`
                : asset.warrantyEndDate
                  ? "Expired"
                  : null,
            },
          ]
            .filter((f) => f.value)
            .map((f) => (
              <InfoField key={f.label} label={f.label} value={f.value} />
            ))}
        </div>
      </SectionCard>

      {/* Notes */}
      {asset.notes && (
        <SectionCard icon={DocumentTextIcon} title="Notes" color="#6b7280">
          <p className="whitespace-pre-wrap text-sm text-gray-700 dark:text-gray-300">
            {asset.notes}
          </p>
        </SectionCard>
      )}

      {/* Audit Trail */}
      <SectionCard icon={CalendarDaysIcon} title="Audit" color="#6b7280">
        <div className="grid grid-cols-2 gap-5 sm:grid-cols-3">
          <InfoField
            label="Created At"
            value={
              asset.createdAt
                ? new Date(asset.createdAt).toLocaleString()
                : null
            }
          />
          <InfoField
            label="Updated At"
            value={
              asset.updatedAt
                ? new Date(asset.updatedAt).toLocaleString()
                : null
            }
          />
          <InfoField label="Created By" value={asset.createdBy} />
        </div>
      </SectionCard>
    </div>
  );
}

export default AssetDetail;
