import React, { useState, useEffect } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { Typography, Button, Chip, Spinner } from "@material-tailwind/react";
import {
    ComputerDesktopIcon, ArrowLeftIcon, PencilSquareIcon,
    CpuChipIcon, ServerIcon, GlobeAltIcon, UserIcon,
    ShoppingCartIcon, DocumentTextIcon, LockClosedIcon,
    CalendarDaysIcon,
} from "@heroicons/react/24/outline";
import { assetService } from "@/services/assetService";
import { toast } from "react-hot-toast";

// ─── Helpers ──────────────────────────────────────────────────────────────────

function SectionCard({ icon: Icon, title, color = "#207ba7", children }) {
    return (
        <div className="bg-white dark:bg-gray-900 rounded-2xl border border-gray-200 dark:border-white/10 shadow-sm overflow-hidden">
            <div className="flex items-center gap-3 px-6 py-4 border-b border-gray-100 dark:border-white/10"
                style={{ background: `linear-gradient(to right, ${color}08, transparent)` }}>
                <div className="p-1.5 rounded-lg" style={{ backgroundColor: `${color}15` }}>
                    <Icon className="h-4 w-4" style={{ color }} />
                </div>
                <Typography variant="small" className="font-bold text-gray-800 dark:text-white uppercase tracking-wider text-xs">
                    {title}
                </Typography>
            </div>
            <div className="p-6">{children}</div>
        </div>
    );
}

function InfoField({ label, value, mono = false }) {
    const empty = value === null || value === undefined || value === '';
    return (
        <div className="flex flex-col gap-0.5">
            <span className="text-[10px] font-bold text-gray-400 dark:text-gray-500 uppercase tracking-wider">{label}</span>
            {empty
                ? <span className="text-sm text-gray-300 dark:text-gray-600 italic">—</span>
                : <span className={`text-sm font-medium text-gray-800 dark:text-gray-200 ${mono ? 'font-mono' : ''}`}>{String(value)}</span>
            }
        </div>
    );
}

const STATUS_COLOR = {
    ACTIVE: "green", DEPLOYED: "blue", IN_STOCK: "gray",
    MAINTENANCE: "orange", RETIRED: "red", INACTIVE: "gray", REPAIR: "purple",
};

const fmt = (d) => d ? new Date(d).toLocaleDateString() : null;

// ─── Main Component ───────────────────────────────────────────────────────────

export function AssetDetail() {
    const { id } = useParams();
    const navigate = useNavigate();
    const [asset, setAsset] = useState(null);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        assetService.getAssetById(id)
            .then(data => setAsset(data))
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
        <div className="flex flex-col gap-6 pb-12 max-w-4xl mx-auto">

            {/* Header */}
            <div className="flex items-center justify-between gap-4">
                <div className="flex items-center gap-3">
                    <button onClick={() => navigate("/dashboard/assets")}
                        className="p-2 rounded-xl border border-gray-200 dark:border-white/10 hover:bg-gray-100 dark:hover:bg-white/5 transition-colors">
                        <ArrowLeftIcon className="h-4 w-4 text-gray-500 dark:text-gray-400" />
                    </button>
                    <div className="flex items-center gap-3">
                        <div className="h-10 w-10 rounded-xl flex items-center justify-center bg-[#207ba7]/10">
                            <ComputerDesktopIcon className="h-5 w-5 text-[#207ba7]" />
                        </div>
                        <div>
                            <Typography variant="h4" className="font-bold text-gray-900 dark:text-white">
                                {asset.hostname || asset.assetTag}
                            </Typography>
                            <div className="flex items-center gap-2 mt-0.5">
                                <span className="text-xs text-gray-500 dark:text-gray-400 font-mono">{asset.assetTag}</span>
                                <Chip
                                    value={asset.statusDisplayName || asset.status}
                                    size="sm"
                                    color={STATUS_COLOR[asset.status] || "gray"}
                                    variant="ghost"
                                    className="text-[10px] py-0.5 px-2"
                                />
                            </div>
                        </div>
                    </div>
                </div>
                <Button
                    size="sm"
                    className="flex items-center gap-2 bg-[#1a6386] hover:bg-[#165370] rounded-xl"
                    onClick={() => navigate(`/dashboard/assets/${id}/edit`)}
                >
                    <PencilSquareIcon className="h-4 w-4" />
                    Edit Asset
                </Button>
            </div>

            {/* Identity */}
            <SectionCard icon={ComputerDesktopIcon} title="Asset Identity" color="#207ba7">
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-5">
                    <InfoField label="Asset Tag" value={asset.assetTag} mono />
                    <InfoField label="Hostname" value={asset.hostname} mono />
                    <InfoField label="Serial Number" value={asset.serialNumber} mono />
                    <InfoField label="Intune Device ID" value={asset.intuneDeviceId} mono />
                </div>
            </SectionCard>

            {/* Classification */}
            <SectionCard icon={ServerIcon} title="Classification" color="#8b5cf6">
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-5">
                    <InfoField label="Asset Type" value={asset.assetTypeDisplayName} />
                    <InfoField label="Status" value={asset.statusDisplayName} />
                    <InfoField label="Form Factor" value={asset.formFactorDisplayName} />
                    <InfoField label="Manufacturer" value={asset.manufacturer} />
                    <InfoField label="Model" value={asset.model} />
                    <InfoField label="Model Version" value={asset.modelVersion} />
                </div>
            </SectionCard>

            {/* Hardware */}
            <SectionCard icon={CpuChipIcon} title="Hardware Specs" color="#22c55e">
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-5">
                    <div className="sm:col-span-2">
                        <InfoField label="CPU" value={asset.cpuSummary || asset.cpuName} />
                    </div>
                    <InfoField label="CPU Speed" value={asset.cpuSpeedGHz ? `${asset.cpuSpeedGHz} GHz` : null} />
                    <InfoField label="RAM" value={asset.memorySummary || (asset.totalMemoryGB ? `${asset.totalMemoryGB} GB ${asset.memoryType || ''}`.trim() : null)} />
                    <InfoField label="Storage" value={asset.storageSummary || (asset.totalStorageGB ? `${asset.totalStorageGB} GB ${asset.primaryStorageType || ''}`.trim() : null)} />
                    <InfoField label="GPU" value={asset.gpuName} />
                    {asset.storageDevices?.length > 0 && (
                        <div className="sm:col-span-3">
                            <span className="text-[10px] font-bold text-gray-400 dark:text-gray-500 uppercase tracking-wider block mb-2">Storage Devices</span>
                            <div className="flex flex-wrap gap-2">
                                {asset.storageDevices.map((sd, i) => (
                                    <span key={i} className="text-xs bg-gray-100 dark:bg-gray-800 text-gray-700 dark:text-gray-300 px-3 py-1.5 rounded-full">
                                        {[sd.deviceName, sd.deviceType, sd.capacityGB ? `${sd.capacityGB} GB` : null, sd.healthPercentage ? `${sd.healthPercentage}% health` : null].filter(Boolean).join(' · ')}
                                    </span>
                                ))}
                            </div>
                        </div>
                    )}
                    {asset.battery && (
                        <div className="sm:col-span-3 flex items-center gap-4 bg-gray-50 dark:bg-gray-800/50 rounded-xl px-4 py-3">
                            <span className="text-xs font-bold text-gray-400 uppercase tracking-wider">Battery</span>
                            <span className={`text-sm font-bold ${asset.battery.healthPercentage >= 80 ? 'text-green-600' : 'text-orange-500'}`}>
                                {asset.battery.healthPercentage}% health
                            </span>
                            {asset.battery.healthStatus && (
                                <span className="text-xs text-gray-500">{asset.battery.healthStatus}</span>
                            )}
                            {asset.battery.cycleCount > 0 && (
                                <span className="text-xs text-gray-400">{asset.battery.cycleCount} cycles</span>
                            )}
                        </div>
                    )}
                </div>
            </SectionCard>

            {/* OS & Network */}
            <SectionCard icon={GlobeAltIcon} title="OS & Network" color="#3b82f6">
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-5">
                    <div className="sm:col-span-2">
                        <InfoField label="OS" value={[asset.osName, asset.osVersion].filter(Boolean).join(' ') || null} />
                    </div>
                    <InfoField label="Architecture" value={asset.osArchitecture} />
                    <InfoField label="Build Number" value={asset.osBuildNumber} mono />
                    <InfoField label="IP Address" value={asset.ipAddress} mono />
                    <InfoField label="MAC Address" value={asset.macAddress} mono />
                    <InfoField label="Domain" value={asset.domainName} mono />
                    <InfoField label="Domain Joined" value={asset.isDomainJoined ? "Yes" : "No"} />
                    <InfoField label="Last Boot" value={fmt(asset.lastBootTime)} />
                    <InfoField label="Last Seen" value={fmt(asset.lastSeenDate)} />
                </div>
            </SectionCard>

            {/* Security */}
            <SectionCard icon={LockClosedIcon} title="Security" color="#ef4444">
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-5">
                    <InfoField label="BitLocker Status" value={asset.bitlockerStatus} />
                    <InfoField label="BitLocker Key Stored" value={asset.hasBitlockerKey ? "Yes" : "No"} />
                </div>
            </SectionCard>

            {/* Assignment */}
            <SectionCard icon={UserIcon} title="Assignment" color="#f59e0b">
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-5">
                    <InfoField label="Assigned To" value={asset.assignedUserName} />
                    <InfoField label="Email" value={asset.assignedUserEmail} />
                    <InfoField label="Department" value={asset.department} />
                    <InfoField label="Location" value={asset.location} />
                    <InfoField label="Building" value={asset.building} />
                    <InfoField label="Floor / Room" value={[asset.floor, asset.room].filter(Boolean).join(' / ') || null} />
                </div>
            </SectionCard>

            {/* Purchase */}
            <SectionCard icon={ShoppingCartIcon} title="Purchase Info" color="#ec4899">
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-5">
                    <InfoField label="Vendor" value={asset.purchaseVendor} />
                    <InfoField label="Price" value={asset.purchasePrice ? `${asset.purchaseCurrency || ''} ${asset.purchasePrice}`.trim() : null} />
                    <InfoField label="Purchase Date" value={fmt(asset.purchaseDate)} />
                    <InfoField label="Warranty End" value={fmt(asset.warrantyEndDate)} />
                    <InfoField
                        label="Warranty"
                        value={asset.isUnderWarranty
                            ? `Active (${asset.warrantyDaysRemaining} days left)`
                            : asset.warrantyEndDate ? "Expired" : null}
                    />
                </div>
            </SectionCard>

            {/* Notes */}
            {asset.notes && (
                <SectionCard icon={DocumentTextIcon} title="Notes" color="#6b7280">
                    <p className="text-sm text-gray-700 dark:text-gray-300 whitespace-pre-wrap">{asset.notes}</p>
                </SectionCard>
            )}

            {/* Audit Trail */}
            <SectionCard icon={CalendarDaysIcon} title="Audit" color="#6b7280">
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-5">
                    <InfoField label="Created At" value={asset.createdAt ? new Date(asset.createdAt).toLocaleString() : null} />
                    <InfoField label="Updated At" value={asset.updatedAt ? new Date(asset.updatedAt).toLocaleString() : null} />
                    <InfoField label="Created By" value={asset.createdBy} />
                </div>
            </SectionCard>
        </div>
    );
}

export default AssetDetail;