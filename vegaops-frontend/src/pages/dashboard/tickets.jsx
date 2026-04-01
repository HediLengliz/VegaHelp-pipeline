import React, { useState, useEffect, useCallback, useMemo } from "react";
import { useNavigate } from "react-router-dom";
import {
    Card,
    CardHeader,
    CardBody,
    Typography,
    Button,
    IconButton,
    Tooltip,
    Chip,
    Input,
    Dialog,
    DialogHeader,
    DialogBody,
    DialogFooter,
    Select,
    Option,
    Textarea,
    Tabs,
    TabsHeader,
    Tab,
    Avatar,
    Spinner,
    Progress,
} from "@material-tailwind/react";
import {
    PencilIcon,
    TrashIcon,
    EyeIcon,
    PlusIcon,
    MagnifyingGlassIcon,
    FunnelIcon,
    ArrowPathIcon,
    ClockIcon,
    UserIcon,
    ExclamationTriangleIcon,
    CheckCircleIcon,
    XMarkIcon,
    ChatBubbleLeftRightIcon,
    DocumentTextIcon,
    ChartBarIcon,
    ClipboardDocumentListIcon,
    ShieldExclamationIcon,
    StarIcon,
    PaperAirplaneIcon,
    LockClosedIcon,
    GlobeAltIcon,
    CalendarIcon,
    TagIcon,
    FlagIcon,
    ArrowRightIcon,
    MapPinIcon,
    WrenchScrewdriverIcon,
    BoltIcon,
} from "@heroicons/react/24/outline";
import {
    StarIcon as StarIconSolid,
} from "@heroicons/react/24/solid";
import { ticketService, TICKET_PRIORITIES, TICKET_CATEGORIES, TICKET_STATUSES } from "@/services/ticketService";
import { commentService } from "@/services/commentService";
import { slaService } from "@/services/slaService";
import { useAuth } from "@/contexts/AuthContext";
import { useNotifications } from "@/contexts/NotificationContext";
import { toast } from "react-toastify";
import { useCompany } from "@/contexts/CompanyContext";
import { companyService } from "@/services/companyService";
import {
    BuildingOfficeIcon,
} from "@heroicons/react/24/solid";

const dialogAnimate = {
    mount: { opacity: 1, scale: 1 },
    unmount: { opacity: 0, scale: 0.98 },
};

// ============ STATUS BADGE ============
const STATUS_CFG = {
    NEW: { dot: "bg-blue-500", bg: "bg-blue-50 dark:bg-transparent", text: "text-blue-700 dark:text-blue-300", label: "New" },
    OPEN: { dot: "bg-emerald-500", bg: "bg-emerald-50 dark:bg-transparent", text: "text-emerald-700 dark:text-emerald-300", label: "Open" },
    IN_PROGRESS: { dot: "bg-amber-500", bg: "bg-amber-50 dark:bg-transparent", text: "text-amber-700 dark:text-amber-300", label: "In Progress" },
    PENDING_USER: { dot: "bg-purple-500", bg: "bg-purple-50 dark:bg-transparent", text: "text-purple-700 dark:text-purple-300", label: "Pending User" },
    PENDING_VENDOR: { dot: "bg-indigo-500", bg: "bg-indigo-50 dark:bg-transparent", text: "text-indigo-700 dark:text-indigo-300", label: "Pending Vendor" },
    ON_HOLD: { dot: "bg-gray-400", bg: "bg-gray-100 dark:bg-transparent", text: "text-gray-600 dark:text-gray-400", label: "On Hold" },
    RESOLVED: { dot: "bg-teal-500", bg: "bg-teal-50 dark:bg-transparent", text: "text-teal-700 dark:text-teal-300", label: "Resolved" },
    CLOSED: { dot: "bg-slate-400", bg: "bg-slate-100 dark:bg-transparent", text: "text-slate-600 dark:text-slate-400", label: "Closed" },
    CANCELLED: { dot: "bg-rose-500", bg: "bg-rose-50 dark:bg-transparent", text: "text-rose-700 dark:text-rose-300", label: "Cancelled" },
};

const StatusBadge = ({ status }) => {
    const cfg = STATUS_CFG[status] || STATUS_CFG.NEW;
    return (
        <span className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-semibold ${cfg.bg} ${cfg.text}`}>
            <span className={`w-1.5 h-1.5 rounded-full shrink-0 ${cfg.dot}`} />
            {cfg.label}
        </span>
    );
};

// ============ PRIORITY BADGE ============
const PRIORITY_CFG = {
    CRITICAL: { dot: "bg-red-500 animate-pulse", bg: "bg-red-50 dark:bg-transparent", text: "text-red-700 dark:text-red-300", label: "Critical" },
    HIGH: { dot: "bg-orange-500", bg: "bg-orange-50 dark:bg-transparent", text: "text-orange-700 dark:text-orange-300", label: "High" },
    MEDIUM: { dot: "bg-blue-500", bg: "bg-blue-50 dark:bg-transparent", text: "text-blue-700 dark:text-blue-300", label: "Medium" },
    LOW: { dot: "bg-emerald-500", bg: "bg-emerald-50 dark:bg-transparent", text: "text-emerald-700 dark:text-emerald-300", label: "Low" },
};

const PriorityBadge = ({ priority }) => {
    const cfg = PRIORITY_CFG[priority] || PRIORITY_CFG.MEDIUM;
    return (
        <span className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-semibold ${cfg.bg} ${cfg.text}`}>
            <span className={`w-1.5 h-1.5 rounded-full shrink-0 ${cfg.dot}`} />
            {cfg.label}
        </span>
    );
};

// ── Priority row accent (left border colour) ──────────────────────────────
const priorityAccent = (p) => ({
    CRITICAL: "border-l-4 border-l-red-500",
    HIGH: "border-l-4 border-l-orange-400",
    MEDIUM: "border-l-4 border-l-blue-400",
    LOW: "border-l-4 border-l-emerald-400",
}[p] || "border-l-4 border-l-gray-200 dark:border-l-gray-700");

// ============ TICKET TYPE BADGE ============
const TICKET_TYPE_CFG = {
    INCIDENT: {
        icon: BoltIcon,
        bg: "bg-red-50 dark:bg-red-500/10",
        text: "text-red-700 dark:text-red-300",
        border: "border-red-200 dark:border-red-800",
        label: "Incident",
    },
    SERVICE_REQUEST: {
        icon: WrenchScrewdriverIcon,
        bg: "bg-violet-50 dark:bg-violet-500/10",
        text: "text-violet-700 dark:text-violet-300",
        border: "border-violet-200 dark:border-violet-800",
        label: "Service",
    },
};

const TicketTypeBadge = ({ type }) => {
    const cfg = TICKET_TYPE_CFG[type] || TICKET_TYPE_CFG.INCIDENT;
    const Icon = cfg.icon;
    return (
        <span className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[10px] font-bold uppercase tracking-wide border ${cfg.bg} ${cfg.text} ${cfg.border}`}>
            <Icon className="h-3 w-3 shrink-0" />
            {cfg.label}
        </span>
    );
};

// ── Shared ticket row ─────────────────────────────────────────────────────
const TicketRow = ({ ticket, activeTab, clientNameMap, onView, onAudit, onCompliance, onDelete, isRegularUser, canFileCompliance, getViolationLabel, formatDate, navigate }) => (
    <tr
        className={`group bg-white dark:bg-gray-900 hover:bg-blue-50/60 dark:hover:bg-gray-800/80 border-b border-gray-100 dark:border-gray-800 transition-all cursor-pointer ${priorityAccent(ticket.priority)}`}
        onClick={() => onView(ticket)}
    >
        {/* Type — always visible */}
        <td className="py-3 px-3 w-[90px]">
            <TicketTypeBadge type={ticket.superOpsTicketType} />
        </td>

        {/* ID — always visible */}
        <td className="py-3 px-3 w-[90px]">
            <span className="text-[11px] font-bold text-[#1a6386] dark:text-cyan-400 font-mono tracking-tight whitespace-nowrap">
                #{ticket.superOpsDisplayId || ticket.ticketNumber}
            </span>
        </td>

        {/* Subject — fills remaining space */}
        <td className="py-3 px-3">
            <div className="flex flex-col gap-0.5">
                <span className="text-[13px] font-medium text-gray-800 dark:text-gray-100 line-clamp-1 block">{ticket.subject}</span>
                <div className="flex items-center gap-2">
                    <StatusBadge status={activeTab === "compliance" ? null : ticket.status} />
                    <PriorityBadge priority={ticket.priority} />
                </div>
            </div>
        </td>

        {/* Requester — hidden on mobile */}
        <td className="py-3 px-3 w-[150px] hidden md:table-cell">
            <div className="flex items-center gap-2 max-w-[140px]">
                <img
                    src={`https://ui-avatars.com/api/?name=${encodeURIComponent(ticket.requesterName || "User")}&background=6366f1&color=fff&size=28&bold=true`}
                    className="w-6 h-6 rounded-full shrink-0 ring-2 ring-white dark:ring-gray-800"
                    alt=""
                />
                <div className="min-w-0">
                    <span className="text-[12px] font-medium text-gray-700 dark:text-gray-200 truncate block">{ticket.requesterName || "Unknown"}</span>
                    {ticket.requesterEmail && (
                        <span className="text-[10px] text-gray-400 dark:text-gray-500 truncate block">{ticket.requesterEmail}</span>
                    )}
                </div>
            </div>
        </td>

        {/* Company — hidden below lg, non-compliance only */}
        {activeTab !== "compliance" && (
            <td className="py-3 px-3 w-[150px] hidden lg:table-cell">
                {ticket.superOpsClientId ? (
                    <div className="flex items-center gap-1.5 max-w-[140px]">
                        <div className="w-6 h-6 rounded-md bg-indigo-100 dark:bg-indigo-900/40 flex items-center justify-center shrink-0">
                            <BuildingOfficeIcon className="h-3.5 w-3.5 text-indigo-600 dark:text-indigo-400" />
                        </div>
                        <span className="text-[12px] font-medium text-gray-700 dark:text-gray-300 truncate">{ticket.superOpsClientName || clientNameMap[ticket.superOpsClientId] || ticket.superOpsClientId}</span>
                    </div>
                ) : <span className="text-gray-300 dark:text-gray-600 text-xs select-none">—</span>}
            </td>
        )}

        {/* Location — hidden below lg */}
        {activeTab !== "compliance" && (
            <td className="py-3 px-3 w-[130px] hidden lg:table-cell">
                {ticket.superOpsSiteName ? (
                    <div className="flex items-center gap-1.5 max-w-[120px]">
                        <MapPinIcon className="h-3.5 w-3.5 text-emerald-500 shrink-0" />
                        <span className="text-[11px] text-gray-600 dark:text-gray-400 truncate">{ticket.superOpsSiteName}</span>
                    </div>
                ) : <span className="text-gray-300 dark:text-gray-600 text-xs select-none">—</span>}
            </td>
        )}

        {/* Technician — hidden below xl */}
        {activeTab !== "compliance" && (
            <td className="py-3 px-3 w-[140px] hidden xl:table-cell">
                {ticket.superOpsTechnicianName ? (
                    <div className="flex items-center gap-1.5 max-w-[130px]">
                        <img
                            src={`https://ui-avatars.com/api/?name=${encodeURIComponent(ticket.superOpsTechnicianName)}&background=059669&color=fff&size=24&bold=true`}
                            className="w-5 h-5 rounded-full shrink-0 ring-2 ring-white dark:ring-gray-800"
                            alt=""
                        />
                        <span className="text-[11px] font-medium text-gray-600 dark:text-gray-400 truncate">{ticket.superOpsTechnicianName}</span>
                    </div>
                ) : <span className="text-gray-300 dark:text-gray-600 text-xs select-none">—</span>}
            </td>
        )}

        {/* Created — hidden on mobile */}
        <td className="py-3 px-3 w-[110px] hidden sm:table-cell">
            <div className="flex items-center gap-1.5">
                <CalendarIcon className="h-3.5 w-3.5 text-gray-400 shrink-0" />
                <span className="text-[11px] text-gray-500 dark:text-gray-400 whitespace-nowrap">
                    {formatDate(activeTab === "compliance" ? ticket.complianceFiledAt : ticket.createdAt)}
                </span>
            </div>
        </td>

        {/* Actions — always visible, sticky right */}
        <td
            className="py-2 px-2 w-[120px] sticky right-0 bg-white dark:bg-gray-900 group-hover:bg-blue-50/60 dark:group-hover:bg-gray-800/80 flex-shrink-0 transition-colors shadow-[-8px_0_12px_-4px_rgba(0,0,0,0.04)] dark:shadow-[-8px_0_12px_-4px_rgba(0,0,0,0.5)] border-l border-gray-100 dark:border-gray-800"
            onClick={(e) => e.stopPropagation()}
        >
            <div className="flex items-center gap-0.5 justify-end">
                <Tooltip content="View">
                    <button onClick={() => onView(ticket)} className="p-1.5 rounded-lg hover:bg-sky-100 dark:hover:bg-sky-900/30 text-gray-400 hover:text-sky-600 dark:hover:text-sky-400 transition-colors">
                        <EyeIcon className="h-3.5 w-3.5" />
                    </button>
                </Tooltip>
                {activeTab === "compliance" ? (
                    <>
                        <Tooltip content="Edit compliance">
                            <button onClick={() => onCompliance(ticket, "edit")} className="p-1.5 rounded-lg hover:bg-blue-100 dark:hover:bg-blue-900/30 text-gray-400 hover:text-blue-600 dark:hover:text-blue-400 transition-colors">
                                <PencilIcon className="h-3.5 w-3.5" />
                            </button>
                        </Tooltip>
                        <Tooltip content="Delete">
                            <button onClick={() => onDelete(ticket.id)} className="p-1.5 rounded-lg hover:bg-red-100 dark:hover:bg-red-900/30 text-gray-400 hover:text-red-500 transition-colors">
                                <TrashIcon className="h-3.5 w-3.5" />
                            </button>
                        </Tooltip>
                    </>
                ) : (
                    <>
                        <Tooltip content="Audits">
                            <button onClick={() => onAudit(ticket)} className="p-1.5 rounded-lg hover:bg-blue-100 dark:hover:bg-blue-900/30 text-gray-400 hover:text-blue-600 dark:hover:text-blue-400 transition-colors">
                                <ClipboardDocumentListIcon className="h-3.5 w-3.5" />
                            </button>
                        </Tooltip>
                        {!isRegularUser && canFileCompliance(ticket) && (
                            <Tooltip content="Compliance">
                                <button onClick={() => onCompliance(ticket, "file")} className="p-1.5 rounded-lg hover:bg-amber-100 dark:hover:bg-amber-900/30 text-gray-400 hover:text-amber-600 dark:hover:text-amber-400 transition-colors">
                                    <ShieldExclamationIcon className="h-3.5 w-3.5" />
                                </button>
                            </Tooltip>
                        )}
                        <Tooltip content="Delete">
                            <button onClick={() => onDelete(ticket.id)} className="p-1.5 rounded-lg hover:bg-red-100 dark:hover:bg-red-900/30 text-gray-400 hover:text-red-500 transition-colors">
                                <TrashIcon className="h-3.5 w-3.5" />
                            </button>
                        </Tooltip>
                    </>
                )}
            </div>
        </td>
    </tr>
);

// ============ MODERN STAR RATING COMPONENT ============
const StarRating = ({ rating, setRating, size = "lg", readonly = false }) => {
    const [hoverRating, setHoverRating] = useState(0);

    const sizeClasses = {
        sm: "h-5 w-5",
        md: "h-7 w-7",
        lg: "h-10 w-10",
        xl: "h-12 w-12"
    };

    return (
        <div className="flex gap-1">
            {[1, 2, 3, 4, 5].map((star) => {
                const isFilled = (hoverRating || rating) >= star;
                const isHalf = (hoverRating || rating) >= star - 0.5 && (hoverRating || rating) < star;

                return (
                    <button
                        key={star}
                        type="button"
                        disabled={readonly}
                        onClick={() => !readonly && setRating?.(star)}
                        onMouseEnter={() => !readonly && setHoverRating(star)}
                        onMouseLeave={() => !readonly && setHoverRating(0)}
                        className={`relative transition-all duration-200 ${readonly ? 'cursor-default' : 'cursor-pointer hover:scale-110'}
                            ${isFilled ? 'text-amber-400 drop-shadow-lg' : 'text-gray-300 dark:text-gray-600'}`}
                    >
                        {/* Background star (gray) */}
                        <StarIcon className={`${sizeClasses[size]} transition-all duration-200`} />

                        {/* Foreground star (filled with gradient) */}
                        <div className={`absolute inset-0 transition-all duration-200 ${isFilled ? 'opacity-100' : 'opacity-0'}`}>
                            <StarIconSolid
                                className={`${sizeClasses[size]} ${star <= 2 ? 'text-gradient-red' : star === 3 ? 'text-gradient-amber' : 'text-gradient-green'}`}
                                style={{
                                    fill: star <= 2 ? 'url(#gradientRed)' : star === 3 ? 'url(#gradientAmber)' : 'url(#gradientGreen)',
                                    filter: 'drop-shadow(0 2px 4px rgba(251, 191, 36, 0.4))'
                                }}
                            />
                        </div>
                    </button>
                );
            })}

            {/* SVG Gradients */}
            <svg className="absolute w-0 h-0">
                <defs>
                    <linearGradient id="gradientRed" x1="0%" y1="0%" x2="100%" y2="100%">
                        <stop offset="0%" stopColor="#ef4444" />
                        <stop offset="100%" stopColor="#dc2626" />
                    </linearGradient>
                    <linearGradient id="gradientAmber" x1="0%" y1="0%" x2="100%" y2="100%">
                        <stop offset="0%" stopColor="#fbbf24" />
                        <stop offset="100%" stopColor="#f59e0b" />
                    </linearGradient>
                    <linearGradient id="gradientGreen" x1="0%" y1="0%" x2="100%" y2="100%">
                        <stop offset="0%" stopColor="#10b981" />
                        <stop offset="100%" stopColor="#059669" />
                    </linearGradient>
                </defs>
            </svg>
        </div>
    );
};

// ============ MODERN CLOSE CONFIRMATION MODAL ============
const CloseTicketModal = ({ isOpen, onClose, onConfirm, ticketNumber, loading }) => {
    const [confirmationText, setConfirmationText] = useState('');
    const requiredText = 'CLOSE';

    if (!isOpen) return null;

    return (
        <Dialog open={isOpen} handler={onClose} size="md" className="dark:bg-gray-900" animate={dialogAnimate}>
            <DialogHeader className="flex flex-col items-center gap-4 pt-8 pb-4 border-b dark:border-gray-800">
                <div className="relative">
                    <div className="absolute inset-0 bg-red-500/20 blur-lg rounded-full opacity-60" />
                    <div className="relative p-4 bg-gradient-to-br from-red-500/20 to-rose-600/20 rounded-2xl border border-red-500/30">
                        <CheckCircleIcon className="h-10 w-10 text-red-500" />
                    </div>
                </div>
                <div className="text-center">
                    <Typography variant="h4" className="font-bold dark:text-white">
                        Close Ticket
                    </Typography>
                    <Typography variant="small" className="text-gray-500 dark:text-gray-400 mt-1">
                        {ticketNumber || "-"}
                    </Typography>
                </div>
            </DialogHeader>

            <DialogBody className="px-8 py-6">
                <div className="space-y-4">
                    <div className="bg-amber-50 dark:bg-amber-900/20 border border-amber-200 dark:border-amber-800 rounded-xl p-4">
                        <div className="flex items-start gap-3">
                            <ExclamationTriangleIcon className="h-5 w-5 text-amber-500 mt-0.5 shrink-0" />
                            <div>
                                <Typography className="text-amber-800 dark:text-amber-300 font-medium text-sm">
                                    Before closing, please ensure:
                                </Typography>
                                <ul className="mt-2 text-sm text-amber-700 dark:text-amber-400 space-y-1">
                                    <li>• The issue has been resolved</li>
                                    <li>• All necessary actions are completed</li>
                                    <li>• The requester has been notified</li>
                                </ul>
                            </div>
                        </div>
                    </div>

                    <div className="pt-4">
                        <Typography className="text-sm text-gray-600 dark:text-gray-400 mb-3">
                            Type <strong className="text-red-500">{requiredText}</strong> to confirm:
                        </Typography>
                        <Input
                            type="text"
                            value={confirmationText}
                            onChange={(e) => setConfirmationText(e.target.value)}
                            placeholder={requiredText}
                            className="dark:text-white text-center text-lg tracking-widest font-mono"
                            labelProps={{ className: "dark:text-gray-400" }}
                        />
                    </div>
                </div>
            </DialogBody>

            <DialogFooter className="gap-3 px-8 pb-8 border-t dark:border-gray-800 pt-6">
                <Button
                    variant="text"
                    color="gray"
                    onClick={onClose}
                    className="dark:text-gray-400"
                >
                    Cancel
                </Button>
                <Button
                    className={`bg-gradient-to-r from-red-500 to-rose-600 shadow-lg shadow-red-500/30 ${confirmationText !== requiredText ? 'opacity-50 cursor-not-allowed' : 'hover:shadow-red-500/40'
                        }`}
                    disabled={confirmationText !== requiredText || loading}
                    onClick={onConfirm}
                >
                    {loading ? (
                        <div className="flex items-center gap-2">
                            <Spinner className="h-4 w-4" />
                            <span>Closing...</span>
                        </div>
                    ) : (
                        <div className="flex items-center gap-2">
                            <CheckCircleIcon className="h-4 w-4" />
                            <span>Confirm Close</span>
                        </div>
                    )}
                </Button>
            </DialogFooter>
        </Dialog>
    );
};

// ============ MODERN COMPLIANCE MODAL ============
const ComplianceModal = ({ isOpen, onClose, onConfirm, ticketNumber, loading, reason, setReason, initialType, modeLabel }) => {
    const violationTypes = [
        { id: 'unresolved', label: 'Unresolved Issue', desc: 'Ticket closed but problem persists', icon: ExclamationTriangleIcon, color: 'red' },
        { id: 'sla_breach', label: 'SLA Breach', desc: 'Response/resolution time exceeded', icon: ClockIcon, color: 'orange' },
        { id: 'quality', label: 'Quality Issue', desc: 'Resolution did not meet standards', icon: FlagIcon, color: 'amber' },
        { id: 'process', label: 'Process Violation', desc: 'Procedure not followed correctly', icon: ShieldExclamationIcon, color: 'purple' },
    ];

    const [selectedType, setSelectedType] = useState('');

    useEffect(() => {
        if (isOpen) {
            setSelectedType(initialType || '');
        }
    }, [isOpen, initialType]);

    if (!isOpen) return null;

    return (
        <Dialog open={isOpen} handler={onClose} size="lg" className="dark:bg-gray-900" animate={dialogAnimate}>
            <DialogHeader className="flex items-center gap-4 border-b dark:border-gray-800 pb-6">
                <div className="p-3 bg-gradient-to-br from-amber-500/20 to-orange-600/20 rounded-xl border border-amber-500/30">
                    <ShieldExclamationIcon className="h-7 w-7 text-amber-500" />
                </div>
                <div>
                    <Typography variant="h4" className="font-bold dark:text-white">
                        {modeLabel || "File Compliance Violation"}
                    </Typography>
                    <Typography variant="small" className="text-gray-500 dark:text-gray-400">
                        {ticketNumber || "-"}
                    </Typography>
                </div>
            </DialogHeader>

            <DialogBody className="px-8 py-6">
                <div className="space-y-6">
                    {/* Violation Type Selection */}
                    <div>
                        <Typography className="text-sm font-medium text-gray-700 dark:text-gray-300 mb-3">
                            Select Violation Type
                        </Typography>
                        <div className="grid grid-cols-2 gap-3">
                            {violationTypes.map((type) => {
                                const Icon = type.icon;
                                const isSelected = selectedType === type.id;
                                const colorClasses = {
                                    red: 'from-red-500/10 to-rose-600/10 border-red-500/30 text-red-600',
                                    orange: 'from-orange-500/10 to-amber-600/10 border-orange-500/30 text-orange-600',
                                    amber: 'from-amber-500/10 to-yellow-600/10 border-amber-500/30 text-amber-600',
                                    purple: 'from-purple-500/10 to-indigo-600/10 border-purple-500/30 text-purple-600',
                                };

                                return (
                                    <button
                                        key={type.id}
                                        onClick={() => setSelectedType(type.id)}
                                        className={`p-4 rounded-xl border-2 transition-colors text-left ${isSelected
                                            ? `bg-gradient-to-br ${colorClasses[type.color]} border-current`
                                            : 'bg-gray-50 dark:bg-gray-800 border-transparent hover:border-gray-200 dark:hover:border-gray-700'
                                            }`}
                                    >
                                        <Icon className={`h-6 w-6 mb-2 ${isSelected ? '' : 'text-gray-400'}`} />
                                        <Typography className={`font-semibold text-sm ${isSelected ? '' : 'dark:text-white'}`}>
                                            {type.label}
                                        </Typography>
                                        <Typography className="text-xs text-gray-500 dark:text-gray-400 mt-1">
                                            {type.desc}
                                        </Typography>
                                    </button>
                                );
                            })}
                        </div>
                    </div>

                    {/* Detailed Description */}
                    <div>
                        <Typography className="text-sm font-medium text-gray-700 dark:text-gray-300 mb-3">
                            Detailed Description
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

                    {/* Warning Notice */}
                    <div className="bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800 rounded-xl p-4">
                        <div className="flex items-start gap-3">
                            <ExclamationTriangleIcon className="h-5 w-5 text-red-500 mt-0.5 shrink-0" />
                            <div>
                                <Typography className="text-red-800 dark:text-red-300 font-medium text-sm">
                                    Important Notice
                                </Typography>
                                <Typography className="text-red-700 dark:text-red-400 text-sm mt-1">
                                    This compliance violation will be escalated to management and may trigger an audit of related tickets.
                                </Typography>
                            </div>
                        </div>
                    </div>
                </div>
            </DialogBody>

            <DialogFooter className="gap-3 px-8 pb-8 border-t dark:border-gray-800 pt-6">
                <Button variant="text" color="gray" onClick={onClose} className="dark:text-gray-400">
                    Cancel
                </Button>
                <Button
                    className="bg-gradient-to-r from-amber-500 to-orange-600"
                    disabled={!selectedType || !reason.trim() || loading}
                    onClick={() => onConfirm(selectedType)}
                >
                    {loading ? (
                        <div className="flex items-center gap-2">
                            <Spinner className="h-4 w-4" />
                            <span>Filing...</span>
                        </div>
                    ) : (
                        <div className="flex items-center gap-2">
                            <ShieldExclamationIcon className="h-4 w-4" />
                            <span>{modeLabel ? "Save Violation" : "File Violation"}</span>
                        </div>
                    )}
                </Button>
            </DialogFooter>
        </Dialog>
    );
};

const ComplianceDetailDialog = ({ isOpen, onClose, ticket, violationLabel, formatDate }) => {
    if (!isOpen || !ticket) return null;

    return (
        <Dialog open={isOpen} handler={onClose} size="md" className="dark:bg-gray-900" animate={dialogAnimate}>
            <DialogHeader className="flex items-center gap-3 border-b dark:border-gray-800 pb-4">
                <ShieldExclamationIcon className="h-6 w-6 text-amber-500" />
                <div>
                    <Typography variant="h5" className="font-bold dark:text-white">
                        Compliance Details
                    </Typography>
                    <Typography variant="small" className="text-gray-500 dark:text-gray-400">
                        {ticket.ticketNumber}
                    </Typography>
                </div>
            </DialogHeader>
            <DialogBody className="space-y-4">
                <div>
                    <Typography variant="small" className="text-gray-500 dark:text-gray-400">Subject</Typography>
                    <Typography className="text-gray-900 dark:text-white font-semibold">
                        {ticket.subject || "-"}
                    </Typography>
                </div>
                <div>
                    <Typography variant="small" className="text-gray-500 dark:text-gray-400">Violation Type</Typography>
                    <Typography className="text-gray-900 dark:text-white font-semibold">
                        {violationLabel}
                    </Typography>
                </div>
                <div>
                    <Typography variant="small" className="text-gray-500 dark:text-gray-400">Description</Typography>
                    <Typography className="text-gray-900 dark:text-white whitespace-pre-wrap">
                        {ticket.complianceViolationReason || "-"}
                    </Typography>
                </div>
                <div className="grid grid-cols-2 gap-4">
                    <div>
                        <Typography variant="small" className="text-gray-500 dark:text-gray-400">Filed By</Typography>
                        <Typography className="text-gray-900 dark:text-white">
                            {ticket.complianceFiledByName || "-"}
                        </Typography>
                    </div>
                    <div>
                        <Typography variant="small" className="text-gray-500 dark:text-gray-400">Filed At</Typography>
                        <Typography className="text-gray-900 dark:text-white">
                            {formatDate(ticket.complianceFiledAt)}
                        </Typography>
                    </div>
                </div>
            </DialogBody>
            <DialogFooter className="border-t dark:border-gray-800 pt-4">
                <Button variant="text" color="gray" onClick={onClose}>
                    Close
                </Button>
            </DialogFooter>
        </Dialog>
    );
};

const SatisfactionDialog = ({ isOpen, onClose, onSubmit, ticketNumber, loading }) => {
    const [rating, setRating] = useState(0);
    const [comment, setComment] = useState("");
    const [aspects, setAspects] = useState([]);

    const aspectOptions = [
        { id: "response", label: "Response Time" },
        { id: "solution", label: "Solution Quality" },
        { id: "communication", label: "Communication" },
        { id: "professionalism", label: "Professionalism" },
    ];

    const toggleAspect = (id) => {
        setAspects((prev) => (prev.includes(id) ? prev.filter((a) => a !== id) : [...prev, id]));
    };

    const handleSubmit = () => {
        onSubmit({ rating, comment, aspects });
        setRating(0);
        setComment("");
        setAspects([]);
    };

    if (!isOpen) return null;

    return (
        <Dialog open={isOpen} handler={onClose} size="md" className="dark:bg-gray-900" animate={dialogAnimate}>
            <DialogHeader className="border-b dark:border-gray-800">
                <div>
                    <Typography variant="h4" className="font-bold dark:text-white">
                        Satisfaction Feedback
                    </Typography>
                    <Typography variant="small" className="text-gray-500 dark:text-gray-400">
                        {ticketNumber || "-"}
                    </Typography>
                </div>
            </DialogHeader>
            <DialogBody className="space-y-5">
                <div>
                    <Typography className="text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                        Rating
                    </Typography>
                    <div className="flex items-center gap-2">
                        {[1, 2, 3, 4, 5].map((value) => (
                            <Button
                                key={value}
                                variant={rating === value ? "filled" : "outlined"}
                                size="sm"
                                onClick={() => setRating(value)}
                                className={rating === value ? "bg-amber-500" : ""}
                            >
                                {value}
                            </Button>
                        ))}
                    </div>
                </div>
                <div>
                    <Typography className="text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                        What went well?
                    </Typography>
                    <div className="flex flex-wrap gap-2">
                        {aspectOptions.map((option) => (
                            <Button
                                key={option.id}
                                variant={aspects.includes(option.id) ? "filled" : "outlined"}
                                size="sm"
                                onClick={() => toggleAspect(option.id)}
                                className={aspects.includes(option.id) ? "bg-blue-500" : ""}
                            >
                                {option.label}
                            </Button>
                        ))}
                    </div>
                </div>
                <div>
                    <Typography className="text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                        Comment
                    </Typography>
                    <Textarea
                        value={comment}
                        onChange={(e) => setComment(e.target.value)}
                        rows={3}
                        className="dark:text-white"
                        labelProps={{ className: "dark:text-gray-400" }}
                        placeholder="Optional feedback"
                    />
                </div>
            </DialogBody>
            <DialogFooter className="gap-2 border-t dark:border-gray-800">
                <Button variant="text" color="gray" onClick={onClose}>
                    Cancel
                </Button>
                <Button
                    className="bg-gradient-to-r from-amber-500 to-yellow-500"
                    disabled={rating === 0 || loading}
                    onClick={handleSubmit}
                >
                    {loading ? "Submitting..." : "Submit"}
                </Button>
            </DialogFooter>
        </Dialog>
    );
};

export function Tickets() {
    const { user } = useAuth();
    const { selectedCompany, clearCompany } = useCompany();
    const { ticketRefreshSignal } = useNotifications();
    const navigate = useNavigate();
    const [tickets, setTickets] = useState([]);
    const [loading, setLoading] = useState(true);
    const [searchQuery, setSearchQuery] = useState("");
    const [activeTab, setActiveTab] = useState("all");
    const [isModalOpen, setIsModalOpen] = useState(false);
    const [isDetailOpen, setIsDetailOpen] = useState(false);
    const [selectedTicket, setSelectedTicket] = useState(null);
    const [ticketDetail, setTicketDetail] = useState(null);
    const [comments, setComments] = useState([]);
    const [slaStatus, setSlaStatus] = useState(null);
    const [history, setHistory] = useState([]);
    const [loadingDetail, setLoadingDetail] = useState(false);
    const [newComment, setNewComment] = useState("");
    const [submittingComment, setSubmittingComment] = useState(false);
    const [formData, setFormData] = useState({
        subject: "",
        description: "",
        priority: "MEDIUM",
        category: "OTHER",
    });
    const [pagination, setPagination] = useState({
        page: 0,
        size: 20,
        totalPages: 0,
        totalElements: 0,
    });

    // Enhanced Modal States
    const [isCloseModalOpen, setIsCloseModalOpen] = useState(false);
    const [replyTo, setReplyTo] = useState(null);
    const [showSatisfactionDialog, setShowSatisfactionDialog] = useState(false);
    const [closingTicket, setClosingTicket] = useState(false);
    const [isComplianceDetailOpen, setIsComplianceDetailOpen] = useState(false);
    const [complianceDetailTicket, setComplianceDetailTicket] = useState(null);
    const [deleteConfirmId, setDeleteConfirmId] = useState(null);
    const [deleteLoading, setDeleteLoading] = useState(false);
    const [clearConfirmId, setClearConfirmId] = useState(null);
    const [clearLoading, setClearLoading] = useState(false);

    const isRegularUser = false; // USER role removed — all users are staff (ADMIN/IT_SUPPORT/SUPERADMIN)
    const isITSupport = user?.role === 'IT_SUPPORT';

    const [companyUsers, setCompanyUsers] = useState([]);
    const [superOpsClients, setSuperOpsClients] = useState([]);
    const [selectedClientId, setSelectedClientId] = useState("");

    // Load company users whenever selectedCompany changes (for ticket filtering)
    useEffect(() => {
        if (!selectedCompany?.id) { setCompanyUsers([]); return; }
        companyService.getCompanyUsers(selectedCompany.id)
            .then(res => setCompanyUsers(res.data || []))
            .catch(() => setCompanyUsers([]));
    }, [selectedCompany?.id]);

    // Load SuperOps clients for the client filter dropdown
    useEffect(() => {
        ticketService.getSuperOpsClients()
            .then(clients => setSuperOpsClients(clients))
            .catch(() => setSuperOpsClients([]));
    }, []);

    // Build identifier set from company users (emails + usernames)
    const companyUserEmails = useMemo(() => {
        const s = new Set();
        companyUsers.forEach(u => {
            if (u.email) s.add(u.email.toLowerCase());
            if (u.username) s.add(u.username.toLowerCase());
        });
        return s;
    }, [companyUsers]);

    const tabs = isRegularUser
        ? [
            { value: "all", label: "My Tickets", icon: DocumentTextIcon },
            { value: "open", label: "Open", icon: CheckCircleIcon },
        ]
        : [
            { value: "all", label: "All Tickets", icon: DocumentTextIcon },
            { value: "open", label: "Open", icon: CheckCircleIcon },
            { value: "my", label: "My Tickets", icon: UserIcon },
            { value: "unassigned", label: "Unassigned", icon: UserIcon },
            { value: "overdue", label: "Overdue", icon: ClockIcon },
            { value: "compliance", label: "Compliance", icon: ShieldExclamationIcon },
            { value: "resolved", label: "Resolved", icon: CheckCircleIcon },
            { value: "closed", label: "Closed", icon: LockClosedIcon },
        ];

    const [sortBy, setSortBy] = useState("createdAt");

    const fetchTickets = useCallback(async (silent = false) => {
        if (!silent) setLoading(true);
        try {
            let response;
            if (searchQuery.trim()) {
                response = await ticketService.searchTickets(searchQuery, pagination.page, pagination.size);
            } else {
                switch (activeTab) {
                    case "open":
                        response = await ticketService.getOpenTickets(pagination.page, pagination.size);
                        break;
                    case "my":
                        response = await ticketService.getMyTickets(pagination.page, pagination.size);
                        break;
                    case "unassigned":
                        response = await ticketService.getUnassignedTickets(pagination.page, pagination.size);
                        break;
                    case "overdue":
                        response = await ticketService.getOverdueTickets(pagination.page, pagination.size);
                        break;
                    case "compliance":
                        response = await ticketService.getComplianceTickets(pagination.page, pagination.size, true);
                        break;
                    case "resolved":
                        response = await ticketService.getTicketsByStatus("RESOLVED", pagination.page, pagination.size);
                        break;
                    case "closed":
                        response = await ticketService.getTicketsByStatus("CLOSED", pagination.page, pagination.size);
                        break;
                    default:
                        response = isRegularUser
                            ? await ticketService.getMySubmittedTickets(pagination.page, pagination.size)
                            : await ticketService.getAllTickets(pagination.page, pagination.size);
                }
            }

            if (!response) { setTickets([]); return; }

            const sortedTickets = (response.content || []).sort((a, b) => {
                if (sortBy === "createdAt") return new Date(b.createdAt) - new Date(a.createdAt);
                if (sortBy === "priority") {
                    const order = { CRITICAL: 0, HIGH: 1, MEDIUM: 2, LOW: 3 };
                    return order[a.priority] - order[b.priority];
                }
                if (sortBy === "status") return a.status.localeCompare(b.status);
                return 0;
            });

            setTickets(sortedTickets);
            setPagination(prev => ({
                ...prev,
                totalPages: response.totalPages || 0,
                totalElements: response.totalElements || 0,
            }));
        } catch (error) {
            console.error("Failed to fetch tickets:", error);
            setTickets([]);
        } finally {
            setLoading(false);
        }
    }, [activeTab, pagination.page, pagination.size, searchQuery, sortBy]);

    useEffect(() => {
        const delayDebounceFn = setTimeout(() => {
            fetchTickets();
        }, 300);

        return () => clearTimeout(delayDebounceFn);
    }, [fetchTickets]);

    // Instant refresh when a ticket WebSocket event arrives (SuperOps real-time model:
    // SuperOps webhook → backend syncs DB → Kafka → WebSocket → signal increments → refetch)
    useEffect(() => {
        if (ticketRefreshSignal > 0) fetchTickets(true);
    }, [ticketRefreshSignal]); // eslint-disable-line react-hooks/exhaustive-deps

    // Fallback poll every 30s — covers WebSocket gaps / reconnect windows
    useEffect(() => {
        const interval = setInterval(() => fetchTickets(true), 30000);
        return () => clearInterval(interval);
    }, [fetchTickets]);

    // Handle search - triggers immediate fetch
    const handleSearch = useCallback(() => {
        fetchTickets();
    }, [fetchTickets]);

    const handleDelete = (id) => {
        setDeleteConfirmId(id);
    };

    const confirmDelete = async () => {
        if (!deleteConfirmId) return;
        setDeleteLoading(true);
        try {
            await ticketService.deleteTicket(deleteConfirmId);
            fetchTickets();
            toast.success("Ticket deleted successfully");
        } catch (error) {
            console.error("Delete failed:", error);
            toast.error("Failed to delete ticket");
        } finally {
            setDeleteLoading(false);
            setDeleteConfirmId(null);
        }
    };

    const openCreateModal = () => {
        setSelectedTicket(null);
        setFormData({
            subject: "",
            description: "",
            priority: "MEDIUM",
            category: "OTHER",
        });
        setIsModalOpen(true);
    };

    const openEditModal = (ticket) => {
        setSelectedTicket(ticket);
        setFormData({
            subject: ticket.subject,
            description: ticket.description,
            priority: ticket.priority,
            category: ticket.category,
        });
        setIsModalOpen(true);
    };

    const openTicketDetail = (ticket) => {
        navigate(`/dashboard/tickets/${ticket.id}`);
    };

    const handleInputChange = (e) => {
        const { name, value } = e.target;
        setFormData((prev) => ({ ...prev, [name]: value }));
    };

    const handleSelectChange = (name, value) => {
        setFormData((prev) => ({ ...prev, [name]: value }));
    };

    const handleSubmit = async () => {
        try {
            if (selectedTicket) {
                await ticketService.updateTicket(selectedTicket.id, formData);
                toast.success("Ticket updated successfully");
            } else {
                await ticketService.createTicket(formData);
                toast.success("Ticket created successfully");
            }
            setIsModalOpen(false);
            fetchTickets();
        } catch (error) {
            console.error("Submit failed:", error);
            toast.error("Failed to save ticket");
        }
    };

    const handleAddComment = async () => {
        if (!newComment.trim() || !selectedTicket) return;

        setSubmittingComment(true);
        try {
            await commentService.addComment(selectedTicket.id, {
                content: newComment,
                isPublic: true,
                parentId: replyTo?.id
            });
            const updatedComments = await commentService.getComments(selectedTicket.id);
            setComments(updatedComments || []);
            setNewComment("");
            setReplyTo(null);
            toast.success("Comment added successfully");
        } catch (error) {
            console.error("Failed to add comment:", error);
            toast.error("Failed to add comment");
        } finally {
            setSubmittingComment(false);
        }
    };

    const handleAddReaction = async (commentId, emoji) => {
        try {
            await commentService.addReaction(commentId, emoji);
            const updatedComments = await commentService.getComments(selectedTicket.id);
            setComments(updatedComments || []);
        } catch (error) {
            console.error("Failed to add reaction:", error);
            toast.error("Failed to add reaction");
        }
    };

    const formatDate = (dateString) => {
        if (!dateString) return "-";
        return new Date(dateString).toLocaleDateString('en-US', {
            month: 'short',
            day: 'numeric',
            year: 'numeric',
            hour: '2-digit',
            minute: '2-digit',
        });
    };

    const openAuditPage = (ticket) => {
        navigate(`/dashboard/tickets/${ticket.id}/audits`);
    };

    const openComplianceModal = (ticket) => {
        navigate(`/dashboard/tickets/compliance?ticketId=${ticket.id}&mode=file`);
    };

    const openComplianceEdit = (ticket) => {
        navigate(`/dashboard/tickets/compliance?ticketId=${ticket.id}&mode=edit`);
    };

    const openComplianceDetail = (ticket) => {
        setComplianceDetailTicket(ticket);
        setIsComplianceDetailOpen(true);
    };

    const handleClearCompliance = (ticketId) => {
        setClearConfirmId(ticketId);
    };

    const confirmClearCompliance = async () => {
        if (!clearConfirmId) return;
        setClearLoading(true);
        try {
            await ticketService.clearComplianceViolation(clearConfirmId);
            toast.success("Compliance violation cleared");
            fetchTickets();
        } catch (error) {
            console.error("Failed to clear compliance:", error);
            toast.error("Failed to clear compliance");
        } finally {
            setClearLoading(false);
            setClearConfirmId(null);
        }
    };

    const handleSatisfactionSubmit = async ({ rating, comment, aspects }) => {
        if (!selectedTicket) return;
        try {
            await ticketService.updateTicket(selectedTicket.id, {
                satisfactionRating: rating,
                satisfactionComment: comment,
                satisfactionAspects: aspects,
            });
            toast.success("Thank you for your feedback!");
            setShowSatisfactionDialog(false);
            fetchTickets();
        } catch (error) {
            console.error("Rating failed:", error);
            toast.error("Failed to submit feedback");
        }
    };

    const canFileCompliance = (ticket) => {
        if (!ticket) return false;
        return (ticket.status === "CLOSED" && !ticket.resolution) ||
            ticket.slaResponseBreached ||
            ticket.slaResolutionBreached;
    };

    const violationTypeLabels = {
        unresolved: "Unresolved Issue",
        sla_breach: "SLA Breach",
        quality: "Quality Issue",
        process: "Process Violation",
    };

    const getViolationLabel = (type) => {
        return violationTypeLabels[type] || "Compliance";
    };

    // IT_SUPPORT must select a company before viewing tickets
    if (isITSupport && !selectedCompany) {
        return (
            <div className="flex flex-col items-center justify-center min-h-[60vh] gap-6 text-center px-4">
                <div className="w-20 h-20 rounded-full bg-cyan-50 dark:bg-cyan-900/20 flex items-center justify-center">
                    <BuildingOfficeIcon className="h-10 w-10 text-cyan-500" />
                </div>
                <div>
                    <Typography variant="h5" className="font-bold text-gray-800 dark:text-white mb-2">
                        Select a Company First
                    </Typography>
                    <Typography variant="small" className="text-gray-500 dark:text-gray-400 max-w-sm">
                        Use the company switcher in the navbar to select a client company. Ticket data is scoped per company.
                    </Typography>
                </div>
            </div>
        );
    }

    // Filter by selected company — match by SuperOps client ID OR by company user emails
    const byCompanyUsers = (() => {
        if (!selectedCompany) return tickets;
        const clientId = selectedCompany.superOpsClientId;
        const hasEmails = companyUserEmails.size > 0;
        if (!clientId && !hasEmails) return tickets;
        return tickets.filter(t => {
            if (clientId && t.superOpsClientId === clientId) return true;
            if (hasEmails && t.requesterEmail && companyUserEmails.has(t.requesterEmail.toLowerCase())) return true;
            return false;
        });
    })();

    // Further filter by selected SuperOps client dropdown
    const displayedTickets = selectedClientId
        ? byCompanyUsers.filter(t => t.superOpsClientId === selectedClientId)
        : byCompanyUsers;

    // Build clientId → clientName map
    const clientNameMap = useMemo(() => {
        const m = {};
        superOpsClients.forEach(c => { m[c.clientId] = c.clientName; });
        return m;
    }, [superOpsClients]);

    // Group tickets by client when "All clients" view is active
    const groupedTickets = useMemo(() => {
        if (selectedClientId || superOpsClients.length === 0 || activeTab === "compliance") return null;
        const groups = {};
        displayedTickets.forEach(t => {
            const key = t.superOpsClientId || "__unassigned__";
            if (!groups[key]) groups[key] = [];
            groups[key].push(t);
        });
        return Object.entries(groups).sort(([a], [b]) => {
            if (a === "__unassigned__") return 1;
            if (b === "__unassigned__") return -1;
            return (clientNameMap[a] || a).localeCompare(clientNameMap[b] || b);
        });
    }, [displayedTickets, selectedClientId, superOpsClients, activeTab, clientNameMap]);

    return (
        <div className="mt-6 mb-10 flex flex-col gap-6 w-full min-w-0">

            {/* Azure AD Company Filter Banner */}
            {selectedCompany && (
                <div className="flex items-center justify-between gap-3 px-4 py-3 rounded-xl bg-cyan-50 dark:bg-cyan-900/20 border border-cyan-200 dark:border-cyan-800">
                    <div className="flex items-center gap-2 text-sm text-cyan-800 dark:text-cyan-300">
                        <span className="font-semibold">Company:</span>
                        <span>{selectedCompany.displayName}</span>
                        {selectedCompany.domain && (
                            <span className="text-cyan-600 dark:text-cyan-400 text-xs">
                                ({selectedCompany.domain})
                            </span>
                        )}
                        <span className="text-xs text-cyan-500 italic ml-2">— filtered view</span>
                    </div>
                    <button
                        onClick={clearCompany}
                        className="text-xs text-cyan-600 dark:text-cyan-400 hover:text-red-500 font-medium transition-colors px-2 py-1 rounded hover:bg-red-50 dark:hover:bg-red-900/10"
                    >
                        Clear
                    </button>
                </div>
            )}

            {/* Header */}
            <div>
                <Typography variant="h4" color="blue-gray" className="font-bold dark:text-white">
                    Ticket Management
                </Typography>
                <Typography variant="small" className="text-gray-600 dark:text-gray-400 mt-1">
                    Manage and track all support tickets efficiently
                </Typography>
            </div>

            {/* Tickets Table Card */}
            <Card className="border border-gray-200 dark:border-gray-800 shadow-md dark:shadow-lg dark:shadow-gray-900/50 bg-white dark:bg-gray-900 overflow-hidden rounded-2xl w-full min-w-0">
                {/* ── Toolbar ── */}
                <div className="px-4 pt-4 pb-3 border-b border-gray-200 dark:border-gray-800 flex flex-col gap-3">

                    {/* Row 1: tabs + action buttons */}
                    <div className="flex flex-wrap items-center gap-2 justify-between">
                        {/* Pill tabs — scroll on very small screens */}
                        <div className="overflow-x-auto shrink-0 max-w-full pb-1">
                            <div className="flex gap-0.5 bg-gray-100 dark:bg-gray-800 rounded-xl p-1 w-fit min-w-0 border border-transparent dark:border-gray-700">
                                {tabs.map(({ value, label, icon: Icon }) => (
                                    <button
                                        key={value}
                                        onClick={() => setActiveTab(value)}
                                        className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold transition-all whitespace-nowrap ${activeTab === value
                                            ? "bg-white dark:bg-gray-700 text-gray-900 dark:text-white shadow-sm ring-1 ring-gray-900/5 dark:ring-gray-600"
                                            : "text-gray-500 dark:text-gray-400 hover:text-gray-700 dark:hover:text-gray-200"
                                            }`}
                                    >
                                        <Icon className="h-3.5 w-3.5 shrink-0" />
                                        <span className="hidden sm:inline">{label}</span>
                                    </button>
                                ))}
                            </div>
                        </div>

                        {/* Action buttons */}
                        <div className="flex items-center gap-2 shrink-0">
                            {!isRegularUser && (
                                <button
                                    onClick={() => navigate("/dashboard/tickets/compliance/pick")}
                                    className="flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-semibold border border-amber-300 dark:border-amber-700 text-amber-600 dark:text-amber-400 hover:bg-amber-50 dark:hover:bg-amber-900/20 transition-all whitespace-nowrap"
                                >
                                    <ShieldExclamationIcon className="h-3.5 w-3.5 shrink-0" />
                                    <span className="hidden sm:inline">Compliance</span>
                                </button>
                            )}
                            <button
                                onClick={() => navigate("/dashboard/tickets/create")}
                                className="flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-semibold bg-[#1a6386] hover:bg-[#155272] text-white shadow-sm transition-all whitespace-nowrap"
                            >
                                <PlusIcon className="h-3.5 w-3.5 shrink-0" />
                                <span className="hidden sm:inline">New Ticket</span>
                            </button>
                        </div>
                    </div>

                    {/* Row 2: search + filters + count */}
                    <div className="flex flex-wrap items-center gap-2">
                        {/* Search — grows to fill space on mobile */}
                        <div className="flex items-center gap-2 flex-1 min-w-[160px] bg-gray-50 dark:bg-gray-800/60 border border-gray-200 dark:border-gray-700 rounded-xl px-3 py-2">
                            <MagnifyingGlassIcon className="h-3.5 w-3.5 text-gray-400 shrink-0" />
                            <input
                                type="text"
                                placeholder="Search tickets..."
                                value={searchQuery}
                                onChange={(e) => setSearchQuery(e.target.value)}
                                onKeyDown={(e) => e.key === "Enter" && handleSearch()}
                                className="bg-transparent text-xs text-gray-700 dark:text-gray-200 placeholder-gray-400 dark:placeholder-gray-500 outline-none w-full min-w-0"
                            />
                            {searchQuery && (
                                <button onClick={() => setSearchQuery("")} className="text-gray-400 hover:text-gray-600 dark:hover:text-gray-300 shrink-0">
                                    <XMarkIcon className="h-3.5 w-3.5" />
                                </button>
                            )}
                        </div>

                        {/* Client filter */}
                        {superOpsClients.length > 0 && (
                            <div className={`flex items-center gap-1.5 border rounded-xl px-3 py-2 transition-all shrink-0 ${selectedClientId
                                ? "border-indigo-400 dark:border-indigo-600 bg-indigo-50 dark:bg-indigo-900/30"
                                : "border-gray-200 dark:border-gray-700 bg-gray-50 dark:bg-gray-800/60"
                                }`}>
                                <BuildingOfficeIcon className={`h-3.5 w-3.5 shrink-0 ${selectedClientId ? "text-indigo-500" : "text-gray-400"}`} />
                                <select
                                    className={`text-xs font-medium bg-transparent border-0 focus:outline-none cursor-pointer max-w-[150px] ${selectedClientId ? "text-indigo-700 dark:text-indigo-300" : "text-gray-600 dark:text-gray-300"
                                        }`}
                                    value={selectedClientId}
                                    onChange={(e) => setSelectedClientId(e.target.value)}
                                >
                                    <option value="">All clients</option>
                                    {superOpsClients.map((c) => (
                                        <option key={c.clientId} value={c.clientId}>{c.clientName}</option>
                                    ))}
                                </select>
                                {selectedClientId && (
                                    <button onClick={() => setSelectedClientId("")} className="text-indigo-400 hover:text-red-500 transition-colors shrink-0">
                                        <XMarkIcon className="h-3 w-3" />
                                    </button>
                                )}
                            </div>
                        )}

                        {/* Sort */}
                        <div className="flex items-center gap-1.5 border border-gray-200 dark:border-gray-700 rounded-xl px-3 py-2 bg-gray-50 dark:bg-gray-800/60 shrink-0">
                            <FunnelIcon className="h-3.5 w-3.5 text-gray-400 shrink-0" />
                            <select
                                className="text-xs font-medium bg-transparent border-0 text-gray-600 dark:text-gray-300 focus:outline-none cursor-pointer"
                                value={sortBy}
                                onChange={(e) => setSortBy(e.target.value)}
                            >
                                <option value="createdAt">Date</option>
                                <option value="priority">Priority</option>
                                <option value="status">Status</option>
                            </select>
                        </div>

                        {/* Count */}
                        <span className="ml-auto text-xs text-gray-400 dark:text-gray-500 font-medium whitespace-nowrap shrink-0">
                            {pagination.totalElements ?? displayedTickets.length} ticket{(pagination.totalElements ?? displayedTickets.length) !== 1 ? "s" : ""}
                        </span>
                    </div>
                </div>

                <CardBody className="px-0 pt-0 pb-0">
                    <div className="overflow-x-auto w-full">
                        <table className="w-full table-auto">
                            <thead>
                                <tr className="bg-gray-50 dark:bg-gray-800/50 border-b border-gray-200 dark:border-gray-800">
                                    {/* Type */}
                                    <th className="py-2.5 px-3 text-left w-[90px]">
                                        <span className="text-[10px] font-bold uppercase tracking-widest text-gray-400 dark:text-gray-500">Type</span>
                                    </th>
                                    {/* ID */}
                                    <th className="py-2.5 px-3 text-left w-[90px]">
                                        <span className="text-[10px] font-bold uppercase tracking-widest text-gray-400 dark:text-gray-500">ID</span>
                                    </th>
                                    {/* Subject + Status + Priority */}
                                    <th className="py-2.5 px-3 text-left">
                                        <span className="text-[10px] font-bold uppercase tracking-widest text-gray-400 dark:text-gray-500">Subject</span>
                                    </th>
                                    {/* Requester */}
                                    <th className="py-2.5 px-3 text-left w-[150px] hidden md:table-cell">
                                        <span className="text-[10px] font-bold uppercase tracking-widest text-gray-400 dark:text-gray-500">Requester</span>
                                    </th>
                                    {/* Company */}
                                    {activeTab !== "compliance" && (
                                        <th className="py-2.5 px-3 text-left w-[150px] hidden lg:table-cell">
                                            <span className="text-[10px] font-bold uppercase tracking-widest text-gray-400 dark:text-gray-500">Company</span>
                                        </th>
                                    )}
                                    {/* Location */}
                                    {activeTab !== "compliance" && (
                                        <th className="py-2.5 px-3 text-left w-[130px] hidden lg:table-cell">
                                            <span className="text-[10px] font-bold uppercase tracking-widest text-gray-400 dark:text-gray-500">Location</span>
                                        </th>
                                    )}
                                    {/* Technician */}
                                    {activeTab !== "compliance" && (
                                        <th className="py-2.5 px-3 text-left w-[140px] hidden xl:table-cell">
                                            <span className="text-[10px] font-bold uppercase tracking-widest text-gray-400 dark:text-gray-500">Technician</span>
                                        </th>
                                    )}
                                    {/* Created */}
                                    <th className="py-2.5 px-3 text-left w-[110px] hidden sm:table-cell">
                                        <span className="text-[10px] font-bold uppercase tracking-widest text-gray-400 dark:text-gray-500">
                                            {activeTab === "compliance" ? "Filed" : "Created"}
                                        </span>
                                    </th>
                                    {/* Actions — sticky right */}
                                    <th className="py-2.5 px-3 text-right w-[120px] sticky right-0 bg-gray-50 dark:bg-gray-800 border-l border-gray-100 dark:border-gray-800">
                                        <span className="text-[10px] font-bold uppercase tracking-widest text-gray-400 dark:text-gray-500">Actions</span>
                                    </th>
                                </tr>
                            </thead>
                            <tbody className="divide-y divide-gray-100 dark:divide-gray-800 bg-white dark:bg-transparent">
                                {loading ? (
                                    <tr>
                                        <td colSpan={20} className="text-center py-16">
                                            <div className="relative inline-block">
                                                <div className="absolute inset-0 bg-blue-500/20 blur-xl rounded-full animate-pulse" />
                                                <Spinner className="h-8 w-8 mx-auto text-blue-500 relative" />
                                            </div>
                                            <Typography className="mt-4 text-gray-500 dark:text-gray-400">Loading tickets...</Typography>
                                        </td>
                                    </tr>
                                ) : displayedTickets.length === 0 ? (
                                    <tr>
                                        <td colSpan={20} className="text-center py-16">
                                            <div className="flex flex-col items-center gap-3">
                                                <DocumentTextIcon className="h-10 w-10 text-gray-300 dark:text-gray-600" />
                                                <Typography className="text-gray-500 dark:text-gray-400">No tickets found</Typography>
                                            </div>
                                        </td>
                                    </tr>
                                ) : groupedTickets ? (
                                    groupedTickets.map(([clientId, clientTickets]) => (
                                        <React.Fragment key={clientId}>
                                            <tr>
                                                <td colSpan={20} className="px-4 py-2 bg-gray-50/80 dark:bg-gray-800 border-y border-gray-100 dark:border-gray-800">
                                                    <div className="flex items-center gap-2">
                                                        <BuildingOfficeIcon className="h-4 w-4 text-indigo-500 dark:text-indigo-400" />
                                                        <span className="text-sm font-semibold text-gray-800 dark:text-gray-200">
                                                            {clientId === "__unassigned__"
                                                                ? "No Client Assigned"
                                                                : (clientNameMap[clientId] || clientId)}
                                                        </span>
                                                        <span className="ml-auto text-xs text-gray-400 dark:text-gray-500 font-medium">
                                                            {clientTickets.length} ticket{clientTickets.length !== 1 ? "s" : ""}
                                                        </span>
                                                    </div>
                                                </td>
                                            </tr>
                                            {clientTickets.map((ticket) => (
                                                <TicketRow
                                                    key={ticket.id}
                                                    ticket={ticket}
                                                    activeTab={activeTab}
                                                    clientNameMap={clientNameMap}
                                                    onView={openTicketDetail}
                                                    onAudit={openAuditPage}
                                                    onCompliance={(t, mode) => mode === "edit" ? openComplianceEdit(t) : openComplianceModal(t)}
                                                    onEdit={() => navigate(`/dashboard/tickets/${ticket.id}/edit`)}
                                                    onDelete={handleDelete}
                                                    isRegularUser={isRegularUser}
                                                    canFileCompliance={canFileCompliance}
                                                    getViolationLabel={getViolationLabel}
                                                    formatDate={formatDate}
                                                    navigate={navigate}
                                                />
                                            ))}
                                        </React.Fragment>
                                    ))
                                ) : (
                                    displayedTickets.map((ticket) => (
                                        <TicketRow
                                            key={ticket.id}
                                            ticket={ticket}
                                            activeTab={activeTab}
                                            clientNameMap={clientNameMap}
                                            onView={activeTab === "compliance" ? openComplianceDetail : openTicketDetail}
                                            onAudit={openAuditPage}
                                            onCompliance={(t, mode) => mode === "edit" ? openComplianceEdit(t) : openComplianceModal(t)}
                                            onEdit={() => navigate(`/dashboard/tickets/${ticket.id}/edit`)}
                                            onDelete={activeTab === "compliance" ? handleClearCompliance : handleDelete}
                                            isRegularUser={isRegularUser}
                                            canFileCompliance={canFileCompliance}
                                            getViolationLabel={getViolationLabel}
                                            formatDate={formatDate}
                                            navigate={navigate}
                                        />
                                    ))
                                )}
                            </tbody>
                        </table>
                    </div>

                    {/* ── Pagination ────────────────────────────────── */}
                    {pagination.totalPages > 0 && (
                        <div className="flex flex-wrap items-center justify-between gap-3 px-4 py-3 border-t border-gray-100 dark:border-gray-700/60">
                            {/* Summary */}
                            <p className="text-xs text-gray-500 dark:text-gray-400 order-2 sm:order-1">
                                Showing{" "}
                                <span className="font-semibold text-gray-700 dark:text-gray-200">
                                    {pagination.page * pagination.size + 1}–{Math.min((pagination.page + 1) * pagination.size, pagination.totalElements)}
                                </span>{" "}
                                of{" "}
                                <span className="font-semibold text-gray-700 dark:text-gray-200">{pagination.totalElements}</span>{" "}
                                tickets
                            </p>

                            {/* Page controls */}
                            <div className="flex items-center gap-1 order-1 sm:order-2">
                                {/* Prev */}
                                <button
                                    disabled={pagination.page === 0}
                                    onClick={() => setPagination(prev => ({ ...prev, page: prev.page - 1 }))}
                                    className="flex items-center gap-1 px-3 py-1.5 rounded-lg text-xs font-medium border border-gray-200 dark:border-gray-700 text-gray-600 dark:text-gray-300 bg-white dark:bg-gray-800 hover:bg-gray-50 dark:hover:bg-gray-700 disabled:opacity-40 disabled:cursor-not-allowed transition-colors"
                                >
                                    ← Prev
                                </button>

                                {/* Page numbers */}
                                {(() => {
                                    const total = pagination.totalPages;
                                    const cur = pagination.page;
                                    const pages = [];
                                    if (total <= 7) {
                                        for (let i = 0; i < total; i++) pages.push(i);
                                    } else {
                                        pages.push(0);
                                        if (cur > 2) pages.push("…");
                                        for (let i = Math.max(1, cur - 1); i <= Math.min(total - 2, cur + 1); i++) pages.push(i);
                                        if (cur < total - 3) pages.push("…");
                                        pages.push(total - 1);
                                    }
                                    return pages.map((p, idx) =>
                                        p === "…" ? (
                                            <span key={`ellipsis-${idx}`} className="px-2 py-1.5 text-xs text-gray-400 dark:text-gray-500">…</span>
                                        ) : (
                                            <button
                                                key={p}
                                                onClick={() => setPagination(prev => ({ ...prev, page: p }))}
                                                className={`w-8 h-8 rounded-lg text-xs font-semibold transition-all ${p === cur
                                                    ? "text-white shadow-md"
                                                    : "text-gray-600 dark:text-gray-300 bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 hover:bg-gray-50 dark:hover:bg-gray-700"
                                                    }`}
                                                style={p === cur ? { background: "linear-gradient(135deg,#0ea5e9,#0284c7)", boxShadow: "0 2px 8px rgba(2,132,199,0.35)" } : {}}
                                            >
                                                {p + 1}
                                            </button>
                                        )
                                    );
                                })()}

                                {/* Next */}
                                <button
                                    disabled={pagination.page >= pagination.totalPages - 1}
                                    onClick={() => setPagination(prev => ({ ...prev, page: prev.page + 1 }))}
                                    className="flex items-center gap-1 px-3 py-1.5 rounded-lg text-xs font-medium border border-gray-200 dark:border-gray-700 text-gray-600 dark:text-gray-300 bg-white dark:bg-gray-800 hover:bg-gray-50 dark:hover:bg-gray-700 disabled:opacity-40 disabled:cursor-not-allowed transition-colors"
                                >
                                    Next →
                                </button>
                            </div>

                            {/* Page size picker */}
                            <div className="flex items-center gap-2 order-3">
                                <span className="text-xs text-gray-500 dark:text-gray-400">Per page</span>
                                <select
                                    value={pagination.size}
                                    onChange={e => setPagination(prev => ({ ...prev, size: Number(e.target.value), page: 0 }))}
                                    className="text-xs font-medium border border-gray-200 dark:border-gray-700 rounded-lg px-2 py-1.5 bg-white dark:bg-gray-800 text-gray-700 dark:text-gray-300 focus:outline-none focus:ring-2 focus:ring-sky-500 cursor-pointer [color-scheme:light] dark:[color-scheme:dark]"
                                >
                                    {[10, 20, 50, 100].map(s => <option key={s} value={s}>{s}</option>)}
                                </select>
                            </div>
                        </div>
                    )}
                </CardBody>
            </Card>

            {/* MODALS AND DIALOGS */}
            <Dialog open={isModalOpen} handler={() => setIsModalOpen(false)} size="md" className="dark:bg-gray-900" animate={dialogAnimate}>
                <DialogHeader className="flex items-center gap-4 border-b dark:border-gray-800 pb-4">
                    <div className="p-3 bg-gradient-to-br from-blue-500/20 to-teal-600/20 rounded-xl border border-blue-500/30">
                        <PencilIcon className="h-7 w-7 text-blue-500" />
                    </div>
                    <div>
                        <Typography variant="h4" className="font-bold dark:text-white">
                            {selectedTicket ? "Edit Ticket" : "Create Ticket"}
                        </Typography>
                        <Typography variant="small" className="text-gray-500 dark:text-gray-400">
                            {selectedTicket?.ticketNumber || "-"}
                        </Typography>
                    </div>
                </DialogHeader>

                <DialogBody className="px-8 py-6">
                    <div className="space-y-4">
                        <div>
                            <Typography className="text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                                Subject
                            </Typography>
                            <Input
                                type="text"
                                name="subject"
                                value={formData.subject}
                                onChange={handleInputChange}
                                placeholder="Enter ticket subject"
                                className="dark:text-white"
                                labelProps={{ className: "dark:text-gray-400" }}
                                required
                            />
                        </div>

                        <div>
                            <Typography className="text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                                Description
                            </Typography>
                            <Textarea
                                name="description"
                                value={formData.description}
                                onChange={handleInputChange}
                                rows={4}
                                className="dark:text-white resize-none"
                                labelProps={{ className: "dark:text-gray-400" }}
                                placeholder="Enter detailed description"
                                required
                            />
                        </div>

                        <div className="grid grid-cols-2 gap-4">
                            <div>
                                <Typography className="text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                                    Priority
                                </Typography>
                                <Select
                                    name="priority"
                                    value={formData.priority}
                                    onChange={(value) => handleSelectChange('priority', value)}
                                    className="dark:text-white"
                                    labelProps={{ className: "dark:text-gray-400" }}
                                    menuProps={{ className: "dark:bg-gray-900 dark:border-gray-700" }}
                                    required
                                >
                                    {Object.entries(TICKET_PRIORITIES).map(([key, value]) => (
                                        <Option key={key} value={key} className="capitalize dark:text-gray-200 dark:hover:bg-gray-700 dark:focus:bg-gray-700">
                                            {value}
                                        </Option>
                                    ))}
                                </Select>
                            </div>
                            <div>
                                <Typography className="text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                                    Category
                                </Typography>
                                <Select
                                    name="category"
                                    value={formData.category}
                                    onChange={(value) => handleSelectChange('category', value)}
                                    className="dark:text-white"
                                    labelProps={{ className: "dark:text-gray-400" }}
                                    menuProps={{ className: "dark:bg-gray-900 dark:border-gray-700" }}
                                    required
                                >
                                    {Object.entries(TICKET_CATEGORIES).map(([key, value]) => (
                                        <Option key={key} value={key} className="capitalize dark:text-gray-200 dark:hover:bg-gray-700 dark:focus:bg-gray-700">
                                            {value}
                                        </Option>
                                    ))}
                                </Select>
                            </div>
                        </div>
                    </div>
                </DialogBody>

                <DialogFooter className="gap-3 px-8 pb-8 border-t dark:border-gray-800 pt-6">
                    <Button variant="text" color="gray" onClick={() => setIsModalOpen(false)} className="dark:text-gray-400">
                        Cancel
                    </Button>
                    <Button
                        className="bg-gradient-to-r from-blue-500 to-teal-600 shadow-lg shadow-blue-500/30"
                        onClick={handleSubmit}
                        disabled={submittingComment}
                    >
                        {submittingComment ? (
                            <div className="flex items-center gap-2">
                                <Spinner className="h-4 w-4" />
                                <span>Saving...</span>
                            </div>
                        ) : (
                            <div className="flex items-center gap-2">
                                <CheckCircleIcon className="h-4 w-4" />
                                <span>{selectedTicket ? "Update Ticket" : "Create Ticket"}</span>
                            </div>
                        )}
                    </Button>
                </DialogFooter>
            </Dialog>

            <ComplianceDetailDialog
                isOpen={isComplianceDetailOpen}
                onClose={() => setIsComplianceDetailOpen(false)}
                ticket={complianceDetailTicket}
                violationLabel={getViolationLabel(complianceDetailTicket?.complianceViolationType)}
                formatDate={formatDate}
            />

            {/* ── Delete Confirmation Modal ─────────────────────────────── */}
            {deleteConfirmId && (
                <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
                    {/* backdrop */}
                    <div
                        className="absolute inset-0 bg-black/40 backdrop-blur-sm"
                        onClick={() => !deleteLoading && setDeleteConfirmId(null)}
                    />
                    {/* panel */}
                    <div className="relative bg-white dark:bg-gray-900 rounded-2xl shadow-2xl w-full max-w-sm border border-gray-200 dark:border-gray-700 overflow-hidden">
                        {/* red accent bar */}
                        <div className="h-1 bg-gradient-to-r from-red-500 to-rose-600" />
                        <div className="p-6">
                            {/* icon */}
                            <div className="flex items-center justify-center w-14 h-14 mx-auto mb-4 rounded-2xl bg-red-50 dark:bg-red-900/30 border border-red-200 dark:border-red-800">
                                <TrashIcon className="w-7 h-7 text-red-500 dark:text-red-400" />
                            </div>
                            <h3 className="text-center text-lg font-bold text-gray-900 dark:text-white mb-1">Delete Ticket</h3>
                            <p className="text-center text-sm text-gray-500 dark:text-gray-400 mb-6">
                                This action is permanent and cannot be undone.<br />
                                The ticket will also be closed in SuperOps.
                            </p>
                            <div className="flex gap-3">
                                <button
                                    disabled={deleteLoading}
                                    onClick={() => setDeleteConfirmId(null)}
                                    className="flex-1 px-4 py-2.5 rounded-xl text-sm font-medium border border-gray-200 dark:border-gray-700 text-gray-700 dark:text-gray-200 bg-white dark:bg-gray-800 hover:bg-gray-50 dark:hover:bg-gray-700 transition-colors disabled:opacity-50"
                                >
                                    Cancel
                                </button>
                                <button
                                    disabled={deleteLoading}
                                    onClick={confirmDelete}
                                    className="flex-1 px-4 py-2.5 rounded-xl text-sm font-semibold !text-white bg-red-600 hover:bg-red-700 dark:bg-red-500 dark:hover:bg-red-600 transition-colors disabled:opacity-50 flex items-center justify-center gap-2"
                                >
                                    {deleteLoading ? <Spinner className="w-4 h-4 !text-white" /> : <TrashIcon className="w-4 h-4" />}
                                    {deleteLoading ? "Deleting…" : "Delete"}
                                </button>
                            </div>
                        </div>
                    </div>
                </div>
            )}

            {/* ── Clear Compliance Confirmation Modal ───────────────────── */}
            {clearConfirmId && (
                <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
                    <div
                        className="absolute inset-0 bg-black/40 backdrop-blur-sm"
                        onClick={() => !clearLoading && setClearConfirmId(null)}
                    />
                    <div className="relative bg-white dark:bg-gray-900 rounded-2xl shadow-2xl w-full max-w-sm border border-gray-200 dark:border-gray-700 overflow-hidden">
                        <div className="h-1 bg-gradient-to-r from-amber-500 to-orange-600" />
                        <div className="p-6">
                            <div className="flex items-center justify-center w-14 h-14 mx-auto mb-4 rounded-2xl bg-amber-50 dark:bg-amber-900/30 border border-amber-200 dark:border-amber-800">
                                <ShieldExclamationIcon className="w-7 h-7 text-amber-500 dark:text-amber-400" />
                            </div>
                            <h3 className="text-center text-lg font-bold text-gray-900 dark:text-white mb-1">Clear Violation</h3>
                            <p className="text-center text-sm text-gray-500 dark:text-gray-400 mb-6">
                                This will remove the compliance violation record from this ticket.
                            </p>
                            <div className="flex gap-3">
                                <button
                                    disabled={clearLoading}
                                    onClick={() => setClearConfirmId(null)}
                                    className="flex-1 px-4 py-2.5 rounded-xl text-sm font-medium border border-gray-200 dark:border-gray-700 text-gray-700 dark:text-gray-200 bg-white dark:bg-gray-800 hover:bg-gray-50 dark:hover:bg-gray-700 transition-colors disabled:opacity-50"
                                >
                                    Cancel
                                </button>
                                <button
                                    disabled={clearLoading}
                                    onClick={confirmClearCompliance}
                                    className="flex-1 px-4 py-2.5 rounded-xl text-sm font-semibold !text-white bg-amber-600 hover:bg-amber-700 dark:bg-amber-500 dark:hover:bg-amber-600 transition-colors disabled:opacity-50 flex items-center justify-center gap-2"
                                >
                                    {clearLoading ? <Spinner className="w-4 h-4 !text-white" /> : <XMarkIcon className="w-4 h-4" />}
                                    {clearLoading ? "Clearing…" : "Clear Violation"}
                                </button>
                            </div>
                        </div>
                    </div>
                </div>
            )}

            <SatisfactionDialog
                isOpen={showSatisfactionDialog}
                onClose={() => setShowSatisfactionDialog(false)}
                onSubmit={handleSatisfactionSubmit}
                ticketNumber={selectedTicket?.ticketNumber || "-"}
                loading={false}
            />
        </div>
    );
}

export default Tickets;
