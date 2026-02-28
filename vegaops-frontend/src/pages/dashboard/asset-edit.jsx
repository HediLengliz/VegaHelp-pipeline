import React, { useState, useEffect, useCallback } from "react";
import { useNavigate, useParams } from "react-router-dom";
import {
    Typography, Button, Spinner,
} from "@material-tailwind/react";
import {
    ComputerDesktopIcon, ArrowLeftIcon, CheckIcon,
    UserIcon, BuildingOfficeIcon, CpuChipIcon,
    ServerIcon, GlobeAltIcon, ShoppingCartIcon,
    DocumentTextIcon, MagnifyingGlassIcon, XMarkIcon,
    ExclamationCircleIcon,
} from "@heroicons/react/24/outline";
import { assetService } from "@/services/assetService";
import { companyService } from "@/services/companyService";
import { toast } from "react-hot-toast";
import { useCompany } from "@/contexts/CompanyContext";

// ─── Constants (shared with asset-create) ────────────────────────────────────

const ASSET_TYPES = [
    { value: "LAPTOP", label: "Laptop" },
    { value: "DESKTOP", label: "Desktop" },
    { value: "SERVER", label: "Server" },
    { value: "VIRTUAL_MACHINE", label: "Virtual Machine" },
    { value: "WORKSTATION", label: "Workstation" },
    { value: "TABLET", label: "Tablet" },
    { value: "MOBILE", label: "Mobile" },
    { value: "PRINTER", label: "Printer" },
    { value: "NETWORK_DEVICE", label: "Network Device" },
    { value: "MONITOR", label: "Monitor" },
    { value: "PERIPHERAL", label: "Peripheral" },
    { value: "OTHER", label: "Other" },
];

const ASSET_STATUSES = [
    { value: "IN_STOCK", label: "In Stock" },
    { value: "DEPLOYED", label: "Deployed" },
    { value: "ACTIVE", label: "Active" },
    { value: "INACTIVE", label: "Inactive" },
    { value: "MAINTENANCE", label: "Maintenance" },
    { value: "REPAIR", label: "Repair" },
    { value: "RETIRED", label: "Retired" },
];

const FORM_FACTORS = [
    { value: "", label: "— Select —" },
    { value: "TOWER", label: "Tower" },
    { value: "SMALL_FORM_FACTOR", label: "Small Form Factor" },
    { value: "MINI_PC", label: "Mini PC" },
    { value: "ALL_IN_ONE", label: "All-in-One" },
    { value: "LAPTOP_STANDARD", label: "Standard Laptop" },
    { value: "LAPTOP_ULTRABOOK", label: "Ultrabook" },
    { value: "LAPTOP_2_IN_1", label: "2-in-1" },
    { value: "LAPTOP_GAMING", label: "Gaming Laptop" },
    { value: "LAPTOP_WORKSTATION", label: "Mobile Workstation" },
    { value: "RACK_MOUNT", label: "Rack Mount" },
    { value: "BLADE", label: "Blade" },
    { value: "UNKNOWN", label: "Unknown" },
];

const STORAGE_TYPES = ["SSD", "HDD", "NVMe", "eMMC", "Hybrid"];
const MEMORY_TYPES = ["DDR4", "DDR5", "DDR3", "LPDDR4", "LPDDR5"];
const OS_ARCHS = ["x64", "x86", "ARM64"];
const CURRENCIES = ["USD", "EUR", "GBP", "CAD", "AUD", "MAD"];

// ─── Sub-components ───────────────────────────────────────────────────────────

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

function Field({ label, required, error, children }) {
    return (
        <div className="flex flex-col gap-1">
            <label className="text-xs font-semibold text-gray-500 dark:text-gray-400 uppercase tracking-wider">
                {label}{required && <span className="text-red-500 ml-0.5">*</span>}
            </label>
            {children}
            {error && (
                <span className="text-xs text-red-500 flex items-center gap-1 mt-0.5">
                    <ExclamationCircleIcon className="h-3 w-3" />{error}
                </span>
            )}
        </div>
    );
}

function StyledSelect({ value, onChange, children, error }) {
    return (
        <select value={value} onChange={onChange}
            className={`w-full rounded-lg border px-3 py-2.5 text-sm bg-white dark:bg-gray-800 dark:text-white outline-none transition-all
                ${error ? "border-red-400 focus:border-red-500" : "border-gray-300 dark:border-gray-700 focus:border-blue-500 dark:focus:border-blue-400"}`}>
            {children}
        </select>
    );
}

function StyledInput({ value, onChange, placeholder, error, type = "text", readOnly = false }) {
    return (
        <input type={type} value={value ?? ''} onChange={onChange} placeholder={placeholder} readOnly={readOnly}
            className={`w-full rounded-lg border px-3 py-2.5 text-sm bg-white dark:bg-gray-800 dark:text-white placeholder-gray-400 outline-none transition-all
                ${readOnly ? "bg-gray-50 dark:bg-gray-800/50 text-gray-500 cursor-not-allowed" : ""}
                ${error ? "border-red-400 focus:border-red-500" : "border-gray-300 dark:border-gray-700 focus:border-blue-500 dark:focus:border-blue-400"}`}
        />
    );
}

function UserPicker({ users, loading, selected, onSelect, onClear }) {
    const [query, setQuery] = useState("");
    const [open, setOpen] = useState(false);

    const filtered = users.filter(u => {
        const q = query.toLowerCase();
        return (
            (u.displayName || u.username || "").toLowerCase().includes(q) ||
            (u.email || "").toLowerCase().includes(q) ||
            (u.username || "").toLowerCase().includes(q)
        );
    });

    if (selected) {
        return (
            <div className="flex items-center justify-between gap-3 px-3 py-2.5 rounded-lg border border-green-400 dark:border-green-600 bg-green-50 dark:bg-green-900/20">
                <div className="flex items-center gap-2">
                    <img src={`https://ui-avatars.com/api/?name=${encodeURIComponent(selected.displayName || selected.username || "U")}&background=random`} alt="" className="h-7 w-7 rounded-full" />
                    <div>
                        <p className="text-sm font-semibold text-gray-900 dark:text-white">{selected.displayName || selected.username}</p>
                        <p className="text-xs text-gray-500">{selected.email}</p>
                    </div>
                </div>
                <button onClick={onClear} className="p-1 rounded-full hover:bg-red-100 dark:hover:bg-red-900/30 transition-colors">
                    <XMarkIcon className="h-4 w-4 text-red-500" />
                </button>
            </div>
        );
    }

    return (
        <div className="relative">
            <div className="relative">
                <MagnifyingGlassIcon className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-gray-400" />
                <input type="text" value={query} onChange={e => { setQuery(e.target.value); setOpen(true); }} onFocus={() => setOpen(true)}
                    placeholder="Search user by name or email..."
                    className="w-full rounded-lg border border-gray-300 dark:border-gray-700 pl-9 pr-3 py-2.5 text-sm bg-white dark:bg-gray-800 dark:text-white placeholder-gray-400 outline-none focus:border-blue-500" />
                {loading && <div className="absolute right-3 top-1/2 -translate-y-1/2"><Spinner className="h-4 w-4" /></div>}
            </div>
            {open && !loading && filtered.length > 0 && (
                <div className="absolute z-50 top-full mt-1 w-full bg-white dark:bg-gray-900 border border-gray-200 dark:border-white/10 rounded-xl shadow-xl max-h-52 overflow-y-auto">
                    {filtered.slice(0, 20).map((u, i) => (
                        <button key={u.id || i} type="button"
                            onClick={() => { onSelect(u); setOpen(false); setQuery(""); }}
                            className="w-full flex items-center gap-3 px-4 py-3 hover:bg-gray-50 dark:hover:bg-gray-800 transition-colors text-left border-b border-gray-100 dark:border-white/5 last:border-0">
                            <img src={`https://ui-avatars.com/api/?name=${encodeURIComponent(u.displayName || u.username || "U")}&background=random`} alt="" className="h-8 w-8 rounded-full shrink-0" />
                            <div className="min-w-0">
                                <p className="text-sm font-semibold text-gray-900 dark:text-white truncate">{u.displayName || u.username}</p>
                                <p className="text-xs text-gray-400 truncate">{u.email}</p>
                            </div>
                        </button>
                    ))}
                </div>
            )}
        </div>
    );
}

// ─── Date utils ───────────────────────────────────────────────────────────────

const toDateInput = (iso) => (iso ? iso.substring(0, 10) : "");

// ─── Main Component ───────────────────────────────────────────────────────────

export function AssetEdit() {
    const { id } = useParams();
    const navigate = useNavigate();
    const { selectedCompany } = useCompany();

    const [loadingAsset, setLoadingAsset] = useState(true);
    const [assetTag, setAssetTag] = useState("");
    const [companyUsers, setCompanyUsers] = useState([]);
    const [loadingUsers, setLoadingUsers] = useState(false);
    const [saving, setSaving] = useState(false);
    const [errors, setErrors] = useState({});
    const [mounted, setMounted] = useState(false);

    const [form, setForm] = useState({
        hostname: "", serialNumber: "", assetType: "LAPTOP", status: "IN_STOCK",
        formFactor: "", manufacturer: "", model: "", modelVersion: "",
        cpuName: "", cpuCores: "", cpuSpeedGHz: "",
        totalMemoryGB: "", memoryType: "DDR4", totalStorageGB: "", primaryStorageType: "SSD",
        osName: "", osVersion: "", osArchitecture: "x64",
        ipAddress: "", macAddress: "", domainName: "", isDomainJoined: false,
        purchaseDate: "", purchasePrice: "", purchaseCurrency: "USD",
        purchaseVendor: "", warrantyEndDate: "", notes: "",
    });

    const [assignedUser, setAssignedUser] = useState(null);
    const [department, setDepartment] = useState("");
    const [location, setLocation] = useState("");

    useEffect(() => { setMounted(true); }, []);

    // Load existing asset
    useEffect(() => {
        assetService.getAssetById(id)
            .then(a => {
                setAssetTag(a.assetTag || "");
                setForm({
                    hostname: a.hostname || "",
                    serialNumber: a.serialNumber || "",
                    assetType: a.assetType || "LAPTOP",
                    status: a.status || "IN_STOCK",
                    formFactor: a.formFactor || "",
                    manufacturer: a.manufacturer || "",
                    model: a.model || "",
                    modelVersion: a.modelVersion || "",
                    cpuName: a.cpuName || "",
                    cpuCores: a.cpuCores != null ? String(a.cpuCores) : "",
                    cpuSpeedGHz: a.cpuSpeedGHz != null ? String(a.cpuSpeedGHz) : "",
                    totalMemoryGB: a.totalMemoryGB != null ? String(a.totalMemoryGB) : "",
                    memoryType: a.memoryType || "DDR4",
                    totalStorageGB: a.totalStorageGB != null ? String(a.totalStorageGB) : "",
                    primaryStorageType: a.primaryStorageType || "SSD",
                    osName: a.osName || "",
                    osVersion: a.osVersion || "",
                    osArchitecture: a.osArchitecture || "x64",
                    ipAddress: a.ipAddress || "",
                    macAddress: a.macAddress || "",
                    domainName: a.domainName || "",
                    isDomainJoined: a.isDomainJoined || false,
                    purchaseDate: toDateInput(a.purchaseDate),
                    purchasePrice: a.purchasePrice != null ? String(a.purchasePrice) : "",
                    purchaseCurrency: a.purchaseCurrency || "USD",
                    purchaseVendor: a.purchaseVendor || "",
                    warrantyEndDate: toDateInput(a.warrantyEndDate),
                    notes: a.notes || "",
                });
                if (a.assignedUserId) {
                    setAssignedUser({
                        id: a.assignedUserId,
                        displayName: a.assignedUserName,
                        username: a.assignedUserName,
                        email: a.assignedUserEmail,
                    });
                }
                setDepartment(a.department || "");
                setLocation(a.location || "");
            })
            .catch(() => {
                toast.error("Failed to load asset");
                navigate("/dashboard/assets");
            })
            .finally(() => setLoadingAsset(false));
    }, [id, navigate]);

    // Load company users
    useEffect(() => {
        if (!selectedCompany?.id) { setCompanyUsers([]); return; }
        setLoadingUsers(true);
        companyService.getCompanyUsers(selectedCompany.id)
            .then(res => setCompanyUsers(res.data || []))
            .catch(() => setCompanyUsers([]))
            .finally(() => setLoadingUsers(false));
    }, [selectedCompany?.id]);

    const set = useCallback((field) => (e) => {
        const val = e.target.type === "checkbox" ? e.target.checked : e.target.value;
        setForm(f => ({ ...f, [field]: val }));
        if (errors[field]) setErrors(er => { const n = { ...er }; delete n[field]; return n; });
    }, [errors]);

    const validate = () => {
        const errs = {};
        if (!form.hostname.trim()) errs.hostname = "Hostname is required";
        if (!form.assetType) errs.assetType = "Asset type is required";
        return errs;
    };

    const handleSubmit = async (e) => {
        e.preventDefault();
        const errs = validate();
        if (Object.keys(errs).length) {
            setErrors(errs);
            toast.error("Please fill in all required fields");
            window.scrollTo({ top: 0, behavior: "smooth" });
            return;
        }

        setSaving(true);
        try {
            const payload = {
                hostname: form.hostname.trim(),
                assetType: form.assetType,
                status: form.status,
                formFactor: form.formFactor || undefined,
                manufacturer: form.manufacturer || undefined,
                model: form.model || undefined,
                modelVersion: form.modelVersion || undefined,
                cpuName: form.cpuName || undefined,
                cpuCores: form.cpuCores ? parseInt(form.cpuCores) : undefined,
                cpuSpeedGHz: form.cpuSpeedGHz ? parseFloat(form.cpuSpeedGHz) : undefined,
                totalMemoryGB: form.totalMemoryGB ? parseInt(form.totalMemoryGB) : undefined,
                memoryType: form.memoryType || undefined,
                totalStorageGB: form.totalStorageGB ? parseInt(form.totalStorageGB) : undefined,
                primaryStorageType: form.primaryStorageType || undefined,
                osName: form.osName || undefined,
                osVersion: form.osVersion || undefined,
                osArchitecture: form.osArchitecture || undefined,
                ipAddress: form.ipAddress || undefined,
                macAddress: form.macAddress || undefined,
                domainName: form.domainName || undefined,
                isDomainJoined: form.isDomainJoined,
                assignedUserId: assignedUser?.id || undefined,
                assignedUserName: assignedUser?.displayName || assignedUser?.username || undefined,
                assignedUserEmail: assignedUser?.email || undefined,
                department: department || undefined,
                location: location || undefined,
                purchaseDate: form.purchaseDate ? `${form.purchaseDate}T00:00:00` : undefined,
                purchasePrice: form.purchasePrice ? parseFloat(form.purchasePrice) : undefined,
                purchaseCurrency: form.purchaseCurrency || undefined,
                purchaseVendor: form.purchaseVendor || undefined,
                warrantyEndDate: form.warrantyEndDate ? `${form.warrantyEndDate}T00:00:00` : undefined,
                notes: form.notes || undefined,
            };

            await assetService.updateAsset(id, payload);
            toast.success("Asset updated successfully!");
            navigate(`/dashboard/assets/${id}`);
        } catch (err) {
            console.error("Failed to update asset:", err);
            const msg = err.response?.data?.message || err.response?.data || "Failed to update asset";
            toast.error(typeof msg === "string" ? msg : "Failed to update asset");
        } finally {
            setSaving(false);
        }
    };

    if (loadingAsset) {
        return (
            <div className="flex h-64 items-center justify-center">
                <Spinner className="h-12 w-12" />
            </div>
        );
    }

    return (
        <form onSubmit={handleSubmit} className={`flex flex-col gap-6 pb-12 max-w-4xl mx-auto transition-all duration-500 ${mounted ? "opacity-100 translate-y-0" : "opacity-0 translate-y-4"}`}>

            {/* Header */}
            <div className="flex items-center justify-between gap-4">
                <div className="flex items-center gap-3">
                    <button type="button" onClick={() => navigate(`/dashboard/assets/${id}`)}
                        className="p-2 rounded-xl border border-gray-200 dark:border-white/10 hover:bg-gray-100 dark:hover:bg-white/5 transition-colors">
                        <ArrowLeftIcon className="h-4 w-4 text-gray-500 dark:text-gray-400" />
                    </button>
                    <div className="flex items-center gap-3">
                        <div className="h-10 w-10 rounded-xl flex items-center justify-center bg-[#207ba7]/10">
                            <ComputerDesktopIcon className="h-5 w-5 text-[#207ba7]" />
                        </div>
                        <div>
                            <Typography variant="h4" className="font-bold text-gray-900 dark:text-white">Edit Asset</Typography>
                            <Typography variant="small" className="text-gray-500 dark:text-gray-400 font-mono">{assetTag}</Typography>
                        </div>
                    </div>
                </div>
                <div className="flex items-center gap-2">
                    <Button type="button" variant="outlined" size="sm"
                        className="border-gray-300 dark:border-white/20 text-gray-600 dark:text-gray-300 rounded-xl"
                        onClick={() => navigate(`/dashboard/assets/${id}`)}>
                        Cancel
                    </Button>
                    <Button type="submit" size="sm" disabled={saving}
                        className="flex items-center gap-2 bg-[#1a6386] hover:bg-[#165370] rounded-xl">
                        {saving ? <Spinner className="h-4 w-4" /> : <CheckIcon className="h-4 w-4" />}
                        {saving ? "Saving..." : "Save Changes"}
                    </Button>
                </div>
            </div>

            {/* Identity */}
            <SectionCard icon={ComputerDesktopIcon} title="Asset Identity" color="#207ba7">
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-5">
                    <Field label="Hostname" required error={errors.hostname}>
                        <StyledInput value={form.hostname} onChange={set("hostname")} placeholder="e.g. DESKTOP-ABC123" error={errors.hostname} />
                    </Field>
                    <Field label="Serial Number">
                        <StyledInput value={form.serialNumber} readOnly placeholder="Cannot be changed" />
                    </Field>
                    <Field label="Asset Tag">
                        <StyledInput value={assetTag} readOnly />
                    </Field>
                </div>
            </SectionCard>

            {/* Classification */}
            <SectionCard icon={ServerIcon} title="Classification" color="#8b5cf6">
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-5">
                    <Field label="Asset Type" required error={errors.assetType}>
                        <StyledSelect value={form.assetType} onChange={set("assetType")} error={errors.assetType}>
                            {ASSET_TYPES.map(t => <option key={t.value} value={t.value}>{t.label}</option>)}
                        </StyledSelect>
                    </Field>
                    <Field label="Status">
                        <StyledSelect value={form.status} onChange={set("status")}>
                            {ASSET_STATUSES.map(s => <option key={s.value} value={s.value}>{s.label}</option>)}
                        </StyledSelect>
                    </Field>
                    <Field label="Form Factor">
                        <StyledSelect value={form.formFactor} onChange={set("formFactor")}>
                            {FORM_FACTORS.map(f => <option key={f.value} value={f.value}>{f.label}</option>)}
                        </StyledSelect>
                    </Field>
                    <Field label="Manufacturer">
                        <StyledInput value={form.manufacturer} onChange={set("manufacturer")} placeholder="e.g. Dell, HP, Lenovo" />
                    </Field>
                    <Field label="Model">
                        <StyledInput value={form.model} onChange={set("model")} placeholder="e.g. Latitude 5530" />
                    </Field>
                    <Field label="Model Version">
                        <StyledInput value={form.modelVersion} onChange={set("modelVersion")} placeholder="e.g. Rev A01" />
                    </Field>
                </div>
            </SectionCard>

            {/* Hardware */}
            <SectionCard icon={CpuChipIcon} title="Hardware Specs" color="#22c55e">
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-5">
                    <div className="sm:col-span-2">
                        <Field label="CPU Name">
                            <StyledInput value={form.cpuName} onChange={set("cpuName")} placeholder="e.g. Intel Core i7-1260P" />
                        </Field>
                    </div>
                    <Field label="CPU Cores">
                        <StyledInput type="number" value={form.cpuCores} onChange={set("cpuCores")} placeholder="e.g. 12" />
                    </Field>
                    <Field label="CPU Speed (GHz)">
                        <StyledInput type="number" value={form.cpuSpeedGHz} onChange={set("cpuSpeedGHz")} placeholder="e.g. 2.1" />
                    </Field>
                    <Field label="RAM (GB)">
                        <StyledInput type="number" value={form.totalMemoryGB} onChange={set("totalMemoryGB")} placeholder="e.g. 16" />
                    </Field>
                    <Field label="Memory Type">
                        <StyledSelect value={form.memoryType} onChange={set("memoryType")}>
                            {MEMORY_TYPES.map(m => <option key={m} value={m}>{m}</option>)}
                        </StyledSelect>
                    </Field>
                    <Field label="Storage (GB)">
                        <StyledInput type="number" value={form.totalStorageGB} onChange={set("totalStorageGB")} placeholder="e.g. 512" />
                    </Field>
                    <Field label="Storage Type">
                        <StyledSelect value={form.primaryStorageType} onChange={set("primaryStorageType")}>
                            {STORAGE_TYPES.map(s => <option key={s} value={s}>{s}</option>)}
                        </StyledSelect>
                    </Field>
                </div>
            </SectionCard>

            {/* OS & Network */}
            <SectionCard icon={GlobeAltIcon} title="OS & Network" color="#3b82f6">
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-5">
                    <div className="sm:col-span-2">
                        <Field label="OS Name">
                            <StyledInput value={form.osName} onChange={set("osName")} placeholder="e.g. Windows 11 Pro" />
                        </Field>
                    </div>
                    <Field label="Architecture">
                        <StyledSelect value={form.osArchitecture} onChange={set("osArchitecture")}>
                            {OS_ARCHS.map(a => <option key={a} value={a}>{a}</option>)}
                        </StyledSelect>
                    </Field>
                    <Field label="OS Version">
                        <StyledInput value={form.osVersion} onChange={set("osVersion")} placeholder="e.g. 22H2" />
                    </Field>
                    <Field label="IP Address">
                        <StyledInput value={form.ipAddress} onChange={set("ipAddress")} placeholder="e.g. 192.168.1.100" />
                    </Field>
                    <Field label="MAC Address">
                        <StyledInput value={form.macAddress} onChange={set("macAddress")} placeholder="e.g. AA:BB:CC:DD:EE:FF" />
                    </Field>
                    <Field label="Domain Name">
                        <StyledInput value={form.domainName} onChange={set("domainName")} placeholder="e.g. company.local" />
                    </Field>
                    <div className="flex items-center gap-2 pt-1">
                        <input type="checkbox" id="domainJoined" checked={form.isDomainJoined} onChange={set("isDomainJoined")} className="w-4 h-4 rounded accent-blue-600" />
                        <label htmlFor="domainJoined" className="text-sm text-gray-700 dark:text-gray-300 select-none cursor-pointer">Domain Joined</label>
                    </div>
                </div>
            </SectionCard>

            {/* Assignment */}
            <SectionCard icon={UserIcon} title="Assignment" color="#f59e0b">
                {selectedCompany ? (
                    <div className="flex items-center gap-2 mb-5 text-sm text-amber-700 dark:text-amber-300 bg-amber-50 dark:bg-amber-900/20 border border-amber-200 dark:border-amber-800 rounded-xl px-4 py-2.5">
                        <BuildingOfficeIcon className="h-4 w-4 shrink-0" />
                        <span>Showing users from <strong>{selectedCompany.displayName}</strong></span>
                    </div>
                ) : (
                    <div className="flex items-center gap-2 mb-5 text-sm text-gray-500 bg-gray-50 dark:bg-gray-800/50 border border-gray-200 dark:border-gray-700 rounded-xl px-4 py-2.5">
                        <BuildingOfficeIcon className="h-4 w-4 shrink-0" />
                        <span>Select a company from the navbar to pick a different user</span>
                    </div>
                )}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
                    <div className="sm:col-span-2">
                        <Field label="Assign To User">
                            {selectedCompany && companyUsers.length > 0 ? (
                                <UserPicker
                                    users={companyUsers}
                                    loading={loadingUsers}
                                    selected={assignedUser}
                                    onSelect={u => { setAssignedUser(u); if (u.department) setDepartment(u.department); }}
                                    onClear={() => setAssignedUser(null)}
                                />
                            ) : (
                                <p className="text-xs text-gray-400 py-2">
                                    {assignedUser
                                        ? <span className="text-sm text-gray-700 dark:text-gray-300">Currently assigned to <strong>{assignedUser.displayName || assignedUser.username}</strong></span>
                                        : "No user assigned."}
                                </p>
                            )}
                        </Field>
                    </div>
                    <Field label="Department">
                        <StyledInput value={department} onChange={e => setDepartment(e.target.value)} placeholder="e.g. Engineering" />
                    </Field>
                    <Field label="Location / Office">
                        <StyledInput value={location} onChange={e => setLocation(e.target.value)} placeholder="e.g. Paris HQ - Floor 3" />
                    </Field>
                </div>
            </SectionCard>

            {/* Purchase */}
            <SectionCard icon={ShoppingCartIcon} title="Purchase Info" color="#ef4444">
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-5">
                    <Field label="Vendor">
                        <StyledInput value={form.purchaseVendor} onChange={set("purchaseVendor")} placeholder="e.g. CDW, Dell Direct" />
                    </Field>
                    <Field label="Purchase Price">
                        <StyledInput type="number" value={form.purchasePrice} onChange={set("purchasePrice")} placeholder="e.g. 1299.00" />
                    </Field>
                    <Field label="Currency">
                        <StyledSelect value={form.purchaseCurrency} onChange={set("purchaseCurrency")}>
                            {CURRENCIES.map(c => <option key={c} value={c}>{c}</option>)}
                        </StyledSelect>
                    </Field>
                    <Field label="Purchase Date">
                        <StyledInput type="date" value={form.purchaseDate} onChange={set("purchaseDate")} />
                    </Field>
                    <Field label="Warranty End Date">
                        <StyledInput type="date" value={form.warrantyEndDate} onChange={set("warrantyEndDate")} />
                    </Field>
                </div>
            </SectionCard>

            {/* Notes */}
            <SectionCard icon={DocumentTextIcon} title="Notes" color="#6b7280">
                <textarea value={form.notes} onChange={set("notes")} rows={4}
                    placeholder="Any additional notes about this asset..."
                    className="w-full rounded-lg border border-gray-300 dark:border-gray-700 px-3 py-2.5 text-sm bg-white dark:bg-gray-800 dark:text-white placeholder-gray-400 outline-none focus:border-blue-500 resize-none"
                />
            </SectionCard>

            {/* Sticky bottom bar */}
            <div className="sticky bottom-4 z-10">
                <div className="flex items-center justify-between gap-4 bg-white dark:bg-gray-900 border border-gray-200 dark:border-white/10 rounded-2xl shadow-xl px-6 py-4">
                    <div className="text-sm text-gray-500 dark:text-gray-400">
                        {assignedUser
                            ? <span className="flex items-center gap-2"><CheckIcon className="h-4 w-4 text-green-500" />Assigned to <strong className="text-gray-800 dark:text-white">{assignedUser.displayName || assignedUser.username}</strong></span>
                            : <span className="text-gray-400">No user assigned</span>
                        }
                    </div>
                    <div className="flex items-center gap-2">
                        <Button type="button" variant="outlined" size="sm"
                            className="border-gray-300 dark:border-white/20 text-gray-600 dark:text-gray-300 rounded-xl"
                            onClick={() => navigate(`/dashboard/assets/${id}`)}>
                            Cancel
                        </Button>
                        <Button type="submit" size="sm" disabled={saving}
                            className="flex items-center gap-2 bg-[#1a6386] hover:bg-[#165370] rounded-xl min-w-[130px] justify-center">
                            {saving ? <Spinner className="h-4 w-4" /> : <CheckIcon className="h-4 w-4" />}
                            {saving ? "Saving..." : "Save Changes"}
                        </Button>
                    </div>
                </div>
            </div>
        </form>
    );
}

export default AssetEdit;