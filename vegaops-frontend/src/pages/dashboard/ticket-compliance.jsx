import React, { useState, useEffect, useCallback } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import {
    Typography,
    Button,
    Textarea,
    Spinner,
    Chip,
    Input,
    IconButton,
    Tooltip,
} from "@material-tailwind/react";
import {
    ShieldExclamationIcon,
    ArrowLeftIcon,
    ExclamationTriangleIcon,
    ClockIcon,
    FlagIcon,
    CheckCircleIcon,
    XMarkIcon,
    PlusIcon,
    TrashIcon,
    PencilIcon,
    MagnifyingGlassIcon,
    DocumentTextIcon,
    HashtagIcon,
    CalendarIcon,
    UserIcon,
    EyeIcon,
} from "@heroicons/react/24/outline";
import { ticketService } from "@/services/ticketService";
import { useAuth } from "@/contexts/AuthContext";
import { toast } from "react-toastify";

// ─── Constants ────────────────────────────────────────────────────────────────
const VIOLATION_TYPES = [
    {
        id: "unresolved",
        label: "Unresolved Issue",
        desc: "Ticket closed but problem persists",
        icon: ExclamationTriangleIcon,
        color: "red",
        bg: "from-red-500/10 to-rose-600/10 border-red-500/30 text-red-600 dark:text-red-400",
    },
    {
        id: "sla_breach",
        label: "SLA Breach",
        desc: "Response/resolution time exceeded",
        icon: ClockIcon,
        color: "orange",
        bg: "from-orange-500/10 to-amber-600/10 border-orange-500/30 text-orange-600 dark:text-orange-400",
    },
    {
        id: "quality",
        label: "Quality Issue",
        desc: "Resolution did not meet standards",
        icon: FlagIcon,
        color: "amber",
        bg: "from-amber-500/10 to-yellow-600/10 border-amber-500/30 text-amber-600 dark:text-amber-400",
    },
    {
        id: "process",
        label: "Process Violation",
        desc: "Procedure not followed correctly",
        icon: ShieldExclamationIcon,
        color: "purple",
        bg: "from-purple-500/10 to-indigo-600/10 border-purple-500/30 text-purple-600 dark:text-purple-400",
    },
];

const VIOLATION_LABEL = {
    unresolved: "Unresolved Issue",
    sla_breach: "SLA Breach",
    quality: "Quality Issue",
    process: "Process Violation",
};

// ─── Helpers ──────────────────────────────────────────────────────────────────
function formatDate(dateStr) {
    if (!dateStr) return "—";
    return new Date(dateStr).toLocaleString("en-US", {
        month: "short",
        day: "numeric",
        year: "numeric",
        hour: "2-digit",
        minute: "2-digit",
    });
}

// ─── Violation Type Selector ──────────────────────────────────────────────────
function ViolationTypeSelector({ selected, onChange }) {
    return (
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {VIOLATION_TYPES.map((type) => {
                const Icon = type.icon;
                const isSelected = selected === type.id;
                return (
                    <button
                        key={type.id}
                        type="button"
                        onClick={() => onChange(type.id)}
                        className={`p-4 rounded-xl border-2 transition-all text-left ${
                            isSelected
                                ? `bg-gradient-to-br ${type.bg} border-current`
                                : "bg-gray-50 dark:bg-gray-800/50 border-transparent hover:border-gray-200 dark:hover:border-gray-700"
                        }`}
                    >
                        <Icon
                            className={`h-6 w-6 mb-2 ${
                                isSelected ? "" : "text-gray-400 dark:text-gray-500"
                            }`}
                        />
                        <Typography
                            className={`font-semibold text-sm ${
                                isSelected ? "" : "text-gray-800 dark:text-white"
                            }`}
                        >
                            {type.label}
                        </Typography>
                        <Typography className="text-xs text-gray-500 dark:text-gray-400 mt-0.5">
                            {type.desc}
                        </Typography>
                    </button>
                );
            })}
        </div>
    );
}

// ─── Ticket Search ────────────────────────────────────────────────────────────
function TicketSearchInput({ value, onChange, onSearch, results, onSelect, loading }) {
    return (
        <div className="relative">
            <Input
                label="Search ticket by number or subject..."
                value={value}
                onChange={(e) => onChange(e.target.value)}
                onKeyDown={(e) => e.key === "Enter" && onSearch()}
                className="dark:text-white"
                labelProps={{ className: "dark:text-gray-400" }}
                icon={
                    loading ? (
                        <Spinner className="h-4 w-4 text-blue-500" />
                    ) : (
                        <MagnifyingGlassIcon
                            className="h-4 w-4 cursor-pointer hover:text-blue-500 transition-colors"
                            onClick={onSearch}
                        />
                    )
                }
            />
            {results.length > 0 && (
                <div className="absolute z-50 top-full left-0 right-0 mt-1 bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-700 rounded-xl shadow-xl max-h-48 overflow-y-auto">
                    {results.map((t) => (
                        <button
                            key={t.id}
                            type="button"
                            onClick={() => onSelect(t)}
                            className="w-full px-4 py-3 text-left hover:bg-gray-50 dark:hover:bg-gray-800 transition-colors border-b border-gray-100 dark:border-gray-800 last:border-b-0"
                        >
                            <div className="flex items-center gap-2">
                                <span className="font-bold text-xs text-blue-600 dark:text-blue-400">
                                    {t.ticketNumber}
                                </span>
                                <span className="text-sm text-gray-700 dark:text-gray-300 truncate">
                                    {t.subject}
                                </span>
                            </div>
                            <span className="text-xs text-gray-400">{t.status?.replace(/_/g, " ")}</span>
                        </button>
                    ))}
                </div>
            )}
        </div>
    );
}

// ─── Filing Form ──────────────────────────────────────────────────────────────
function ComplianceFilingForm({ preselectedTicket, editTicket, onSuccess, onCancel }) {
    const [ticketSearch, setTicketSearch] = useState("");
    const [searchResults, setSearchResults] = useState([]);
    const [searching, setSearching] = useState(false);
    const [selectedTicket, setSelectedTicket] = useState(preselectedTicket || editTicket || null);
    const [violationType, setViolationType] = useState(editTicket?.complianceViolationType || "");
    const [reason, setReason] = useState(editTicket?.complianceViolationReason || "");
    const [submitting, setSubmitting] = useState(false);
    const isEdit = Boolean(editTicket);

    const handleSearch = async () => {
        if (!ticketSearch.trim()) return;
        setSearching(true);
        try {
            const res = await ticketService.searchTickets(ticketSearch, 0, 10);
            setSearchResults(res?.content || []);
        } catch {
            setSearchResults([]);
        } finally {
            setSearching(false);
        }
    };

    const handleSelect = (ticket) => {
        setSelectedTicket(ticket);
        setSearchResults([]);
        setTicketSearch("");
    };

    const handleSubmit = async () => {
        if (!selectedTicket || !violationType || !reason.trim()) {
            toast.error("Please fill in all fields");
            return;
        }
        setSubmitting(true);
        try {
            if (isEdit) {
                await ticketService.updateComplianceViolation(
                    selectedTicket.id,
                    reason,
                    violationType
                );
                toast.success("Compliance violation updated");
            } else {
                await ticketService.fileComplianceViolation(
                    selectedTicket.id,
                    reason,
                    violationType
                );
                toast.success("Compliance violation filed");
            }
            onSuccess?.();
        } catch (err) {
            console.error(err);
            toast.error("Failed to save compliance violation");
        } finally {
            setSubmitting(false);
        }
    };

    return (
        <div className="bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-800 rounded-2xl p-6 space-y-6">
            {/* Section header */}
            <div className="flex items-center gap-3 pb-4 border-b border-gray-100 dark:border-gray-800">
                <div className="p-2.5 bg-amber-500/10 dark:bg-amber-500/20 rounded-xl border border-amber-500/20">
                    <ShieldExclamationIcon className="h-6 w-6 text-amber-500" />
                </div>
                <div>
                    <Typography className="font-bold text-gray-900 dark:text-white">
                        {isEdit ? "Edit Compliance Violation" : "File New Compliance Violation"}
                    </Typography>
                    <Typography variant="small" className="text-gray-500 dark:text-gray-400">
                        {isEdit
                            ? `Editing violation on ${editTicket?.ticketNumber}`
                            : "Select a ticket and describe the violation"}
                    </Typography>
                </div>
            </div>

            {/* Ticket selector */}
            {!isEdit && (
                <div>
                    <Typography className="text-sm font-semibold text-gray-700 dark:text-gray-300 mb-2">
                        Ticket *
                    </Typography>
                    {selectedTicket ? (
                        <div className="flex items-center justify-between p-3 bg-blue-50 dark:bg-blue-900/20 rounded-xl border border-blue-200 dark:border-blue-800">
                            <div className="flex items-center gap-3">
                                <HashtagIcon className="h-4 w-4 text-blue-500" />
                                <span className="font-bold text-sm text-blue-700 dark:text-blue-300">
                                    {selectedTicket.ticketNumber}
                                </span>
                                <span className="text-sm text-gray-600 dark:text-gray-400 truncate max-w-xs">
                                    {selectedTicket.subject}
                                </span>
                            </div>
                            <button
                                type="button"
                                onClick={() => setSelectedTicket(null)}
                                className="text-xs text-gray-400 hover:text-red-500 transition-colors"
                            >
                                <XMarkIcon className="h-4 w-4" />
                            </button>
                        </div>
                    ) : (
                        <TicketSearchInput
                            value={ticketSearch}
                            onChange={setTicketSearch}
                            onSearch={handleSearch}
                            results={searchResults}
                            onSelect={handleSelect}
                            loading={searching}
                        />
                    )}
                </div>
            )}

            {/* Violation type */}
            <div>
                <Typography className="text-sm font-semibold text-gray-700 dark:text-gray-300 mb-3">
                    Violation Type *
                </Typography>
                <ViolationTypeSelector selected={violationType} onChange={setViolationType} />
            </div>

            {/* Description */}
            <div>
                <Typography className="text-sm font-semibold text-gray-700 dark:text-gray-300 mb-2">
                    Description *
                </Typography>
                <Textarea
                    value={reason}
                    onChange={(e) => setReason(e.target.value)}
                    rows={4}
                    className="dark:text-white resize-none"
                    labelProps={{ className: "dark:text-gray-400" }}
                    placeholder="Provide specific details about the compliance violation..."
                />
            </div>

            {/* Notice */}
            <div className="bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800 rounded-xl p-4">
                <div className="flex items-start gap-3">
                    <ExclamationTriangleIcon className="h-5 w-5 text-red-500 mt-0.5 shrink-0" />
                    <Typography className="text-red-700 dark:text-red-400 text-sm">
                        This violation will be escalated to management and may trigger an audit of related tickets.
                    </Typography>
                </div>
            </div>

            {/* Actions */}
            <div className="flex justify-end gap-3 pt-2">
                {onCancel && (
                    <Button
                        variant="text"
                        color="gray"
                        onClick={onCancel}
                        className="dark:text-gray-400"
                    >
                        Cancel
                    </Button>
                )}
                <Button
                    className="bg-gradient-to-r from-amber-500 to-orange-600 shadow-md shadow-amber-500/30 flex items-center gap-2"
                    disabled={!violationType || !reason.trim() || (!isEdit && !selectedTicket) || submitting}
                    onClick={handleSubmit}
                >
                    {submitting ? (
                        <Spinner className="h-4 w-4" />
                    ) : (
                        <ShieldExclamationIcon className="h-4 w-4" />
                    )}
                    {isEdit ? "Save Changes" : "File Violation"}
                </Button>
            </div>
        </div>
    );
}

// ─── Violation Row ─────────────────────────────────────────────────────────────
function ViolationRow({ ticket, onEdit, onClear, onView }) {
    const label = VIOLATION_LABEL[ticket.complianceViolationType] || "Compliance";
    const colorMap = {
        unresolved: "bg-red-50 text-red-700 dark:bg-red-900/20 dark:text-red-300",
        sla_breach: "bg-orange-50 text-orange-700 dark:bg-orange-900/20 dark:text-orange-300",
        quality: "bg-amber-50 text-amber-700 dark:bg-amber-900/20 dark:text-amber-300",
        process: "bg-purple-50 text-purple-700 dark:bg-purple-900/20 dark:text-purple-300",
    };
    const chipCls =
        colorMap[ticket.complianceViolationType] ||
        "bg-gray-50 text-gray-700 dark:bg-gray-800 dark:text-gray-300";

    return (
        <tr className="hover:bg-gray-50/80 dark:hover:bg-gray-800/50 transition-all border-b border-gray-100 dark:border-gray-700/50 last:border-b-0 group">
            <td className="py-4 px-6">
                <div className="flex items-center gap-2">
                    <div className="p-1.5 bg-blue-50 dark:bg-blue-900/20 rounded-lg">
                        <HashtagIcon className="h-4 w-4 text-blue-500" />
                    </div>
                    <Typography variant="small" className="font-bold text-blue-600 dark:text-blue-400">
                        {ticket.ticketNumber}
                    </Typography>
                </div>
            </td>
            <td className="py-4 px-6">
                <Typography
                    variant="small"
                    className="font-medium text-gray-800 dark:text-gray-200 max-w-xs truncate"
                >
                    {ticket.subject || "—"}
                </Typography>
            </td>
            <td className="py-4 px-6">
                <span
                    className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold ${chipCls}`}
                >
                    {label}
                </span>
            </td>
            <td className="py-4 px-6">
                <Typography
                    variant="small"
                    className="text-gray-600 dark:text-gray-400 max-w-xs truncate"
                >
                    {ticket.complianceViolationReason || "—"}
                </Typography>
            </td>
            <td className="py-4 px-6">
                <div className="flex items-center gap-1.5">
                    <UserIcon className="h-4 w-4 text-gray-400" />
                    <Typography variant="small" className="text-gray-600 dark:text-gray-400">
                        {ticket.complianceFiledByName || "—"}
                    </Typography>
                </div>
            </td>
            <td className="py-4 px-6">
                <div className="flex items-center gap-1.5">
                    <CalendarIcon className="h-4 w-4 text-gray-400" />
                    <Typography variant="small" className="text-gray-500 dark:text-gray-400">
                        {formatDate(ticket.complianceFiledAt)}
                    </Typography>
                </div>
            </td>
            <td className="py-4 px-6" onClick={(e) => e.stopPropagation()}>
                <div className="flex items-center gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                    <Tooltip content="View Details">
                        <IconButton variant="text" size="sm" onClick={() => onView(ticket)}>
                            <EyeIcon className="h-4 w-4 text-gray-500 dark:text-gray-400" />
                        </IconButton>
                    </Tooltip>
                    <Tooltip content="Edit Violation">
                        <IconButton variant="text" size="sm" onClick={() => onEdit(ticket)}>
                            <PencilIcon className="h-4 w-4 text-blue-500" />
                        </IconButton>
                    </Tooltip>
                    <Tooltip content="Clear Violation">
                        <IconButton variant="text" size="sm" onClick={() => onClear(ticket.id)}>
                            <TrashIcon className="h-4 w-4 text-red-500" />
                        </IconButton>
                    </Tooltip>
                </div>
            </td>
        </tr>
    );
}

// ─── Detail Panel ─────────────────────────────────────────────────────────────
function ViolationDetailPanel({ ticket, onClose }) {
    if (!ticket) return null;
    const label = VIOLATION_LABEL[ticket.complianceViolationType] || "Compliance";
    return (
        <div className="bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-800 rounded-2xl p-6 space-y-5">
            <div className="flex items-center justify-between">
                <div className="flex items-center gap-3">
                    <ShieldExclamationIcon className="h-6 w-6 text-amber-500" />
                    <Typography className="font-bold text-gray-900 dark:text-white">
                        Compliance Details
                    </Typography>
                </div>
                <IconButton variant="text" size="sm" onClick={onClose}>
                    <XMarkIcon className="h-5 w-5 text-gray-500" />
                </IconButton>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                    <Typography variant="small" className="text-gray-400 mb-1">Ticket</Typography>
                    <Typography className="font-bold text-blue-600 dark:text-blue-400">
                        {ticket.ticketNumber}
                    </Typography>
                </div>
                <div>
                    <Typography variant="small" className="text-gray-400 mb-1">Subject</Typography>
                    <Typography className="font-semibold text-gray-900 dark:text-white">
                        {ticket.subject || "—"}
                    </Typography>
                </div>
                <div>
                    <Typography variant="small" className="text-gray-400 mb-1">Violation Type</Typography>
                    <Typography className="font-semibold text-gray-900 dark:text-white">
                        {label}
                    </Typography>
                </div>
                <div>
                    <Typography variant="small" className="text-gray-400 mb-1">Filed By</Typography>
                    <Typography className="font-semibold text-gray-900 dark:text-white">
                        {ticket.complianceFiledByName || "—"}
                    </Typography>
                </div>
                <div>
                    <Typography variant="small" className="text-gray-400 mb-1">Filed At</Typography>
                    <Typography className="text-gray-700 dark:text-gray-300">
                        {formatDate(ticket.complianceFiledAt)}
                    </Typography>
                </div>
                <div>
                    <Typography variant="small" className="text-gray-400 mb-1">Ticket Status</Typography>
                    <span className="text-sm font-semibold text-gray-700 dark:text-gray-300">
                        {ticket.status?.replace(/_/g, " ")}
                    </span>
                </div>
            </div>
            <div>
                <Typography variant="small" className="text-gray-400 mb-1">Description</Typography>
                <div className="bg-gray-50 dark:bg-gray-800 rounded-xl p-4">
                    <Typography className="text-gray-700 dark:text-gray-300 whitespace-pre-wrap text-sm">
                        {ticket.complianceViolationReason || "—"}
                    </Typography>
                </div>
            </div>
        </div>
    );
}

// ─── Main Page ─────────────────────────────────────────────────────────────────
export function TicketCompliance() {
    const navigate = useNavigate();
    const [searchParams] = useSearchParams();
    const { user } = useAuth();

    // URL params
    const urlTicketId = searchParams.get("ticketId");
    const urlMode = searchParams.get("mode"); // "file" | "edit"

    // State
    const [violations, setViolations] = useState([]);
    const [loading, setLoading] = useState(true);
    const [showForm, setShowForm] = useState(Boolean(urlTicketId));
    const [editingTicket, setEditingTicket] = useState(null);
    const [preselectedTicket, setPreselectedTicket] = useState(null);
    const [viewingTicket, setViewingTicket] = useState(null);
    const [filter, setFilter] = useState("all"); // "all" | "mine"
    const [pagination, setPagination] = useState({ page: 0, size: 20, total: 0 });

    // Load preselected ticket from URL param
    useEffect(() => {
        if (urlTicketId) {
            ticketService.getTicketById(urlTicketId)
                .then((ticket) => {
                    if (urlMode === "edit") {
                        setEditingTicket(ticket);
                        setShowForm(true);
                    } else {
                        setPreselectedTicket(ticket);
                        setShowForm(true);
                    }
                })
                .catch(() => {
                    toast.error("Could not load ticket");
                });
        }
    }, [urlTicketId, urlMode]);

    const fetchViolations = useCallback(async () => {
        setLoading(true);
        try {
            const res = await ticketService.getComplianceTickets(
                pagination.page,
                pagination.size,
                filter === "mine"
            );
            setViolations(res?.content || []);
            setPagination((prev) => ({ ...prev, total: res?.totalElements || 0 }));
        } catch (err) {
            console.error(err);
            setViolations([]);
        } finally {
            setLoading(false);
        }
    }, [pagination.page, pagination.size, filter]);

    useEffect(() => {
        fetchViolations();
    }, [fetchViolations]);

    const handleClear = async (ticketId) => {
        if (!window.confirm("Clear this compliance violation?")) return;
        try {
            await ticketService.clearComplianceViolation(ticketId);
            toast.success("Compliance violation cleared");
            fetchViolations();
        } catch {
            toast.error("Failed to clear compliance violation");
        }
    };

    const handleFormSuccess = () => {
        setShowForm(false);
        setEditingTicket(null);
        setPreselectedTicket(null);
        fetchViolations();
        // Clear URL params
        navigate("/dashboard/tickets/compliance", { replace: true });
    };

    const handleFormCancel = () => {
        setShowForm(false);
        setEditingTicket(null);
        setPreselectedTicket(null);
        navigate("/dashboard/tickets/compliance", { replace: true });
    };

    const totalPages = Math.ceil(pagination.total / pagination.size) || 1;
    const isAdmin = user?.role === "ADMIN" || user?.role === "SUPERADMIN" || user?.role === "IT_SUPPORT";

    return (
        <div className="flex flex-col gap-6 pb-8">
            {/* Header */}
            <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
                <div className="flex items-center gap-4">
                    <button
                        onClick={() => navigate("/dashboard/tickets")}
                        className="p-2 rounded-xl hover:bg-gray-100 dark:hover:bg-gray-800 transition-colors"
                    >
                        <ArrowLeftIcon className="h-5 w-5 text-gray-600 dark:text-gray-400" />
                    </button>
                    <div>
                        <div className="flex items-center gap-2">
                            <ShieldExclamationIcon className="h-6 w-6 text-amber-500" />
                            <Typography variant="h4" className="font-bold text-gray-900 dark:text-white">
                                Compliance Management
                            </Typography>
                        </div>
                        <Typography variant="small" className="text-gray-500 dark:text-gray-400 mt-0.5 ml-8">
                            Track and manage ticket compliance violations
                        </Typography>
                    </div>
                </div>
                {isAdmin && !showForm && (
                    <Button
                        className="flex items-center gap-2 bg-gradient-to-r from-amber-500 to-orange-600 shadow-md shadow-amber-500/30"
                        onClick={() => setShowForm(true)}
                    >
                        <PlusIcon className="h-4 w-4" />
                        File New Violation
                    </Button>
                )}
            </div>

            {/* Stats bar */}
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-4">
                <div className="bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-800 rounded-2xl p-5">
                    <Typography variant="small" className="text-gray-500 dark:text-gray-400 font-semibold uppercase tracking-wider text-xs mb-1">
                        Total Violations
                    </Typography>
                    <Typography variant="h3" className="font-bold text-gray-900 dark:text-white">
                        {pagination.total}
                    </Typography>
                </div>
                <div className="bg-amber-50 dark:bg-amber-900/20 border border-amber-200 dark:border-amber-800 rounded-2xl p-5">
                    <Typography variant="small" className="text-amber-700 dark:text-amber-300 font-semibold uppercase tracking-wider text-xs mb-1">
                        Showing
                    </Typography>
                    <Typography variant="h3" className="font-bold text-amber-800 dark:text-amber-200">
                        {violations.length}
                    </Typography>
                </div>
                <div className="bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-800 rounded-2xl p-5 col-span-2 sm:col-span-1">
                    <Typography variant="small" className="text-gray-500 dark:text-gray-400 font-semibold uppercase tracking-wider text-xs mb-1">
                        Filter
                    </Typography>
                    <div className="flex gap-2 mt-1">
                        {["all", "mine"].map((f) => (
                            <button
                                key={f}
                                onClick={() => {
                                    setFilter(f);
                                    setPagination((p) => ({ ...p, page: 0 }));
                                }}
                                className={`px-3 py-1 rounded-lg text-xs font-semibold transition-colors capitalize ${
                                    filter === f
                                        ? "bg-amber-500 text-white"
                                        : "bg-gray-100 dark:bg-gray-800 text-gray-600 dark:text-gray-400 hover:bg-gray-200 dark:hover:bg-gray-700"
                                }`}
                            >
                                {f === "mine" ? "Filed by me" : "All"}
                            </button>
                        ))}
                    </div>
                </div>
            </div>

            {/* Filing form (shown when user wants to file or edit) */}
            {showForm && (
                <ComplianceFilingForm
                    preselectedTicket={preselectedTicket}
                    editTicket={editingTicket}
                    onSuccess={handleFormSuccess}
                    onCancel={handleFormCancel}
                />
            )}

            {/* Detail panel */}
            {viewingTicket && (
                <ViolationDetailPanel
                    ticket={viewingTicket}
                    onClose={() => setViewingTicket(null)}
                />
            )}

            {/* Violations table */}
            <div className="bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-800 rounded-2xl overflow-hidden">
                <div className="px-6 py-4 border-b border-gray-100 dark:border-gray-800">
                    <Typography className="font-bold text-gray-900 dark:text-white">
                        Compliance Violations
                    </Typography>
                </div>

                {loading ? (
                    <div className="flex justify-center items-center py-16">
                        <Spinner className="h-8 w-8 text-amber-500" />
                    </div>
                ) : violations.length === 0 ? (
                    <div className="flex flex-col items-center justify-center py-16 gap-4">
                        <div className="p-4 bg-gray-50 dark:bg-gray-800 rounded-full">
                            <DocumentTextIcon className="h-10 w-10 text-gray-300 dark:text-gray-600" />
                        </div>
                        <Typography className="text-gray-500 dark:text-gray-400">
                            No compliance violations found
                        </Typography>
                    </div>
                ) : (
                    <div className="overflow-x-auto">
                        <table className="w-full min-w-[900px] table-auto">
                            <thead>
                                <tr className="bg-gray-50/80 dark:bg-gray-800/80">
                                    {["Ticket", "Subject", "Violation Type", "Description", "Filed By", "Filed At", "Actions"].map(
                                        (col) => (
                                            <th
                                                key={col}
                                                className="border-b border-gray-100 dark:border-gray-700 py-4 px-6 text-left"
                                            >
                                                <Typography
                                                    variant="small"
                                                    className="text-xs font-bold uppercase tracking-wider text-gray-500 dark:text-gray-400"
                                                >
                                                    {col}
                                                </Typography>
                                            </th>
                                        )
                                    )}
                                </tr>
                            </thead>
                            <tbody>
                                {violations.map((ticket) => (
                                    <ViolationRow
                                        key={ticket.id}
                                        ticket={ticket}
                                        onEdit={(t) => {
                                            setEditingTicket(t);
                                            setPreselectedTicket(null);
                                            setShowForm(true);
                                            setViewingTicket(null);
                                        }}
                                        onClear={handleClear}
                                        onView={(t) => {
                                            setViewingTicket(t);
                                            setShowForm(false);
                                        }}
                                    />
                                ))}
                            </tbody>
                        </table>
                    </div>
                )}

                {/* Pagination */}
                {totalPages > 1 && (
                    <div className="flex items-center justify-between px-6 py-4 border-t border-gray-100 dark:border-gray-700">
                        <Typography variant="small" className="text-gray-500 dark:text-gray-400">
                            Showing {violations.length} of {pagination.total} violations
                        </Typography>
                        <div className="flex gap-2">
                            <Button
                                variant="outlined"
                                size="sm"
                                disabled={pagination.page === 0}
                                onClick={() => setPagination((p) => ({ ...p, page: p.page - 1 }))}
                            >
                                Previous
                            </Button>
                            <Button
                                variant="outlined"
                                size="sm"
                                disabled={pagination.page >= totalPages - 1}
                                onClick={() => setPagination((p) => ({ ...p, page: p.page + 1 }))}
                            >
                                Next
                            </Button>
                        </div>
                    </div>
                )}
            </div>
        </div>
    );
}

export default TicketCompliance;
