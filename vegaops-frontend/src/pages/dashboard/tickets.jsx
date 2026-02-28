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
    ArrowUturnLeftIcon,
    PaperAirplaneIcon,
    LockClosedIcon,
    GlobeAltIcon,
    CalendarIcon,
    HashtagIcon,
    TagIcon,
    FlagIcon,
    ArrowRightIcon,
} from "@heroicons/react/24/outline";
import {
    StarIcon as StarIconSolid,
} from "@heroicons/react/24/solid";
import { ticketService, TICKET_PRIORITIES, TICKET_CATEGORIES, TICKET_STATUSES } from "@/services/ticketService";
import { commentService } from "@/services/commentService";
import { slaService } from "@/services/slaService";
import { auditService } from "@/services/auditService";
import { useAuth } from "@/contexts/AuthContext";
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

// ============ MODERN STATUS BADGE COMPONENT ============
const StatusBadge = ({ status }) => {
    const getStatusConfig = (status) => {
        const configs = {
            NEW: { 
                color: "blue", 
                bg: "bg-blue-500/10 dark:bg-blue-500/20",
                border: "border-blue-500/30 dark:border-blue-400/40",
                text: "text-blue-700 dark:text-blue-300",
                icon: PlusIcon,
                glow: "shadow-blue-500/20"
            },
            OPEN: { 
                color: "green", 
                bg: "bg-emerald-500/10 dark:bg-emerald-500/20",
                border: "border-emerald-500/30 dark:border-emerald-400/40",
                text: "text-emerald-700 dark:text-emerald-300",
                icon: CheckCircleIcon,
                glow: "shadow-emerald-500/20"
            },
            IN_PROGRESS: { 
                color: "amber", 
                bg: "bg-amber-500/10 dark:bg-amber-500/20",
                border: "border-amber-500/30 dark:border-amber-400/40",
                text: "text-amber-700 dark:text-amber-300",
                icon: ArrowPathIcon,
                glow: "shadow-amber-500/20"
            },
            PENDING_USER: { 
                color: "purple", 
                bg: "bg-purple-500/10 dark:bg-purple-500/20",
                border: "border-purple-500/30 dark:border-purple-400/40",
                text: "text-purple-700 dark:text-purple-300",
                icon: ClockIcon,
                glow: "shadow-purple-500/20"
            },
            PENDING_VENDOR: { 
                color: "indigo", 
                bg: "bg-indigo-500/10 dark:bg-indigo-500/20",
                border: "border-indigo-500/30 dark:border-indigo-400/40",
                text: "text-indigo-700 dark:text-indigo-300",
                icon: ClockIcon,
                glow: "shadow-indigo-500/20"
            },
            ON_HOLD: { 
                color: "gray", 
                bg: "bg-gray-500/10 dark:bg-gray-500/20",
                border: "border-gray-500/30 dark:border-gray-400/40",
                text: "text-gray-700 dark:text-gray-300",
                icon: ClockIcon,
                glow: "shadow-gray-500/20"
            },
            RESOLVED: { 
                color: "teal", 
                bg: "bg-teal-500/10 dark:bg-teal-500/20",
                border: "border-teal-500/30 dark:border-teal-400/40",
                text: "text-teal-700 dark:text-teal-300",
                icon: CheckCircleIcon,
                glow: "shadow-teal-500/20"
            },
            CLOSED: { 
                color: "slate", 
                bg: "bg-slate-500/10 dark:bg-slate-500/20",
                border: "border-slate-500/30 dark:border-slate-400/40",
                text: "text-slate-700 dark:text-slate-300",
                icon: XMarkIcon,
                glow: "shadow-slate-500/20"
            },
            CANCELLED: { 
                color: "rose", 
                bg: "bg-rose-500/10 dark:bg-rose-500/20",
                border: "border-rose-500/30 dark:border-rose-400/40",
                text: "text-rose-700 dark:text-rose-300",
                icon: XMarkIcon,
                glow: "shadow-rose-500/20"
            },
        };
        return configs[status] || configs.NEW;
    };

    const config = getStatusConfig(status);
    const Icon = config.icon;

    return (
        <div className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full border ${config.bg} ${config.border} ${config.text} transition-colors`}>
            <Icon className="h-3.5 w-3.5" />
            <span className="text-xs font-semibold tracking-wide uppercase">{status?.replace(/_/g, ' ')}</span>
        </div>
    );
};

// ============ MODERN PRIORITY BADGE COMPONENT ============
const PriorityBadge = ({ priority }) => {
    const getPriorityConfig = (priority) => {
        const configs = {
            CRITICAL: { 
                label: "Critical", 
                gradient: "from-red-500 to-rose-600",
                bg: "bg-red-50 dark:bg-red-900/20",
                text: "text-red-700 dark:text-red-300",
                pulse: true
            },
            HIGH: { 
                label: "High", 
                gradient: "from-orange-500 to-amber-600",
                bg: "bg-orange-50 dark:bg-orange-900/20",
                text: "text-orange-700 dark:text-orange-300",
                pulse: false
            },
            MEDIUM: { 
                label: "Medium", 
                gradient: "from-blue-500 to-cyan-600",
                bg: "bg-blue-50 dark:bg-blue-900/20",
                text: "text-blue-700 dark:text-blue-300",
                pulse: false
            },
            LOW: { 
                label: "Low", 
                gradient: "from-emerald-500 to-teal-600",
                bg: "bg-emerald-50 dark:bg-emerald-900/20",
                text: "text-emerald-700 dark:text-emerald-300",
                pulse: false
            },
        };
        return configs[priority] || configs.MEDIUM;
    };

    const config = getPriorityConfig(priority);

    return (
        <div className={`inline-flex items-center gap-2 px-3 py-1.5 rounded-full ${config.bg} ${config.text} border border-current border-opacity-20`}>
            <span className={`h-2.5 w-2.5 rounded-full bg-gradient-to-br ${config.gradient} ${config.pulse ? 'animate-pulse' : ''}`} />
            <span className="text-xs font-bold tracking-wide">{config.label}</span>
        </div>
    );
};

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
                    className={`bg-gradient-to-r from-red-500 to-rose-600 shadow-lg shadow-red-500/30 ${
                        confirmationText !== requiredText ? 'opacity-50 cursor-not-allowed' : 'hover:shadow-red-500/40'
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
                                        className={`p-4 rounded-xl border-2 transition-colors text-left ${
                                            isSelected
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

const AuditTimeline = React.memo(({ audits, loading }) => {
    if (loading) {
        return (
            <div className="flex justify-center py-20">
                <Spinner className="h-8 w-8 text-blue-500" />
            </div>
        );
    }

    if (!audits || audits.length === 0) {
        return (
            <div className="text-center py-20">
                <DocumentTextIcon className="h-12 w-12 text-gray-300 dark:text-gray-600 mx-auto" />
                <Typography className="text-gray-500 dark:text-gray-400 mt-3">
                    No audit records found
                </Typography>
            </div>
        );
    }

    const getActionIcon = (action) => {
        const icons = {
            CREATED: { icon: PlusIcon, color: 'from-emerald-500 to-green-600', bg: 'bg-emerald-100 dark:bg-emerald-900/30' },
            UPDATED: { icon: PencilIcon, color: 'from-blue-500 to-cyan-600', bg: 'bg-blue-100 dark:bg-blue-900/30' },
            ASSIGNED: { icon: UserIcon, color: 'from-purple-500 to-indigo-600', bg: 'bg-purple-100 dark:bg-purple-900/30' },
            CLOSED: { icon: CheckCircleIcon, color: 'from-slate-500 to-gray-600', bg: 'bg-slate-100 dark:bg-slate-900/30' },
            REOPENED: { icon: ArrowUturnLeftIcon, color: 'from-amber-500 to-orange-600', bg: 'bg-amber-100 dark:bg-amber-900/30' },
            COMMENTED: { icon: ChatBubbleLeftRightIcon, color: 'from-pink-500 to-rose-600', bg: 'bg-pink-100 dark:bg-pink-900/30' },
            ESCALATED: { icon: FlagIcon, color: 'from-red-500 to-rose-600', bg: 'bg-red-100 dark:bg-red-900/30' },
        };
        return icons[action?.split('_')[0]] || icons.UPDATED;
    };

    const formatAuditDate = (dateString) => {
        const date = new Date(dateString);
        return {
            date: date.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' }),
            time: date.toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit' }),
        };
    };

    return (
        <div className="relative">
            <div className="absolute left-8 top-0 bottom-0 w-px bg-gradient-to-b from-transparent via-gray-200 dark:via-gray-700 to-transparent" />
            <div className="space-y-6">
                {audits.map((audit, index) => {
                    const actionConfig = getActionIcon(audit.action);
                    const Icon = actionConfig.icon;
                    const { date, time } = formatAuditDate(audit.timestamp);

                    return (
                        <div
                            key={audit.id || index}
                            className="relative flex gap-6"
                        >
                            <div className={`relative z-10 flex-shrink-0 w-14 h-14 rounded-2xl ${actionConfig.bg} border border-current border-opacity-20 flex items-center justify-center`}>
                                <div className={`p-2 rounded-xl bg-gradient-to-br ${actionConfig.color}`}>
                                    <Icon className="h-5 w-5 text-white" />
                                </div>
                            </div>

                            <div className="flex-1 pt-1">
                                <div className="bg-white dark:bg-gray-800/50 rounded-2xl p-5 border border-gray-100 dark:border-gray-700">
                                    <div className="flex items-start justify-between mb-3">
                                        <div>
                                            <Typography className="font-bold text-gray-900 dark:text-white text-lg">
                                                {audit.action?.replace(/_/g, ' ')}
                                            </Typography>
                                            <div className="flex items-center gap-2 mt-1 text-sm text-gray-500 dark:text-gray-400">
                                                <CalendarIcon className="h-4 w-4" />
                                                <span>{date}</span>
                                                <span className="text-gray-300">|</span>
                                                <ClockIcon className="h-4 w-4" />
                                                <span>{time}</span>
                                            </div>
                                        </div>
                                    </div>

                                    {audit.description && (
                                        <Typography className="text-gray-600 dark:text-gray-400 text-sm leading-relaxed mb-4">
                                            {audit.description}
                                        </Typography>
                                    )}

                                    <div className="flex items-center gap-3 pt-4 border-t border-gray-100 dark:border-gray-700">
                                        <Avatar
                                            src={`https://ui-avatars.com/api/?name=${encodeURIComponent(audit.userName || 'User')}&background=random&size=32`}
                                            size="sm"
                                            className="border-2 border-white dark:border-gray-700 shadow-sm"
                                        />
                                        <div>
                                            <Typography className="text-sm font-semibold text-gray-900 dark:text-white">
                                                {audit.userName || "Unknown User"}
                                            </Typography>
                                            <Typography className="text-xs text-gray-500 dark:text-gray-400">
                                                {audit.userEmail || "No email available"}
                                            </Typography>
                                        </div>
                                    </div>
                                </div>
                            </div>
                        </div>
                    );
                })}
            </div>
        </div>
    );
});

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
    const [isAuditModalOpen, setIsAuditModalOpen] = useState(false);
    const [isCloseModalOpen, setIsCloseModalOpen] = useState(false);
    const [ticketAudits, setTicketAudits] = useState([]);
    const [loadingAudits, setLoadingAudits] = useState(false);
    const [auditPage, setAuditPage] = useState(0);
    const [auditPageSize, setAuditPageSize] = useState(20);
    const [replyTo, setReplyTo] = useState(null);
    const [showSatisfactionDialog, setShowSatisfactionDialog] = useState(false);
    const [closingTicket, setClosingTicket] = useState(false);
    const [isComplianceDetailOpen, setIsComplianceDetailOpen] = useState(false);
    const [complianceDetailTicket, setComplianceDetailTicket] = useState(null);

    const isRegularUser = false; // USER role removed — all users are staff (ADMIN/IT_SUPPORT/SUPERADMIN)
    const isITSupport = user?.role === 'IT_SUPPORT';

    const [companyUsers, setCompanyUsers] = useState([]);

    // Load company users whenever selectedCompany changes (for ticket filtering)
    useEffect(() => {
        if (!selectedCompany?.id) { setCompanyUsers([]); return; }
        companyService.getCompanyUsers(selectedCompany.id)
            .then(res => setCompanyUsers(res.data || []))
            .catch(() => setCompanyUsers([]));
    }, [selectedCompany?.id]);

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
        ];

    const [sortBy, setSortBy] = useState("createdAt");

    const fetchTickets = useCallback(async () => {
        setLoading(true);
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
                    default:
                        response = isRegularUser
                            ? await ticketService.getMySubmittedTickets(pagination.page, pagination.size)
                            : await ticketService.getAllTickets(pagination.page, pagination.size);
                }
            }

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

    // Auto-refresh every 30 seconds
    useEffect(() => {
        const interval = setInterval(() => {
            fetchTickets();
        }, 30000);
        return () => clearInterval(interval);
    }, [fetchTickets]);

    // Handle search - triggers immediate fetch
    const handleSearch = useCallback(() => {
        fetchTickets();
    }, [fetchTickets]);

    const handleDelete = async (id) => {
        if (window.confirm("Are you sure you want to delete this ticket?")) {
            try {
                await ticketService.deleteTicket(id);
                fetchTickets();
                toast.success("Ticket deleted successfully");
            } catch (error) {
                console.error("Delete failed:", error);
                toast.error("Failed to delete ticket");
            }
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

    const openTicketDetail = async (ticket) => {
        setSelectedTicket(ticket);
        setIsDetailOpen(true);
        setLoadingDetail(true);

        try {
            const [detail, commentsData, sla, auditHistory] = await Promise.all([
                ticketService.getTicketDetail(ticket.id).catch(() => null),
                commentService.getComments(ticket.id).catch(() => []),
                slaService.getSlaStatus(ticket.id).catch(() => null),
                auditService.getTicketHistory(ticket.id).catch(() => []),
            ]);

            setTicketDetail(detail || ticket);
            setComments(commentsData || []);
            setSlaStatus(sla);
            setHistory(auditHistory || []);
        } catch (error) {
            console.error("Failed to load ticket detail:", error);
            setTicketDetail(ticket);
        } finally {
            setLoadingDetail(false);
        }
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

    const openAuditModal = async (ticket) => {
        setSelectedTicket(ticket);
        setIsAuditModalOpen(true);
        setLoadingAudits(true);
        setAuditPage(0);
        try {
            const audits = await auditService.getTicketAudits(ticket.id);
            setTicketAudits(audits?.content || []);
        } catch (error) {
            console.error("Failed to fetch ticket audits:", error);
            setTicketAudits([]);
        } finally {
            setLoadingAudits(false);
        }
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

    const handleClearCompliance = async (ticketId) => {
        if (!window.confirm("Clear this compliance violation?")) return;
        try {
            await ticketService.clearComplianceViolation(ticketId);
            toast.success("Compliance cleared");
            fetchTickets();
        } catch (error) {
            console.error("Failed to clear compliance:", error);
            toast.error("Failed to clear compliance");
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

    const totalAuditPages = Math.max(1, Math.ceil(ticketAudits.length / auditPageSize));
    const pagedAudits = ticketAudits.slice(
        auditPage * auditPageSize,
        auditPage * auditPageSize + auditPageSize
    );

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

    // When IT_SUPPORT has a company selected, filter tickets to that company's users
    const displayedTickets = (isITSupport && selectedCompany && companyUserEmails.size > 0)
        ? tickets.filter(t => t.requesterEmail && companyUserEmails.has(t.requesterEmail.toLowerCase()))
        : tickets;

    return (
        <div className="mt-8 mb-8 flex flex-col gap-8">
            {/* Company Filter Banner */}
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
            <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
                <div>
                    <Typography variant="h4" color="blue-gray" className="font-bold dark:text-white">
                        Ticket Management
                    </Typography>
                    <Typography variant="small" className="text-gray-600 dark:text-gray-400 mt-1">
                        Manage and track all support tickets efficiently
                    </Typography>
                </div>
                <div className="flex gap-3 flex-wrap">
                    {!isRegularUser && (
                        <Button
                            variant="outlined"
                            className="flex items-center gap-2 border-amber-500 text-amber-600 hover:bg-amber-50 dark:hover:bg-amber-900/10 transition-all font-bold"
                            onClick={() => navigate("/dashboard/tickets/compliance/pick")}
                        >
                            <ShieldExclamationIcon className="h-5 w-5" />
                            Compliance
                        </Button>
                    )}
                    <Button
                        className="flex items-center gap-2 bg-gradient-to-r from-[#1a6386] to-[#207ba7] shadow-lg shadow-[#1a6386]/30 hover:shadow-[#1a6386]/40 transition-all font-bold"
                        onClick={() => navigate("/dashboard/tickets/create")}
                    >
                        <PlusIcon className="h-5 w-5" />
                        Create Ticket
                    </Button>
                </div>
            </div>

            {/* Tickets Table Card */}
            <Card className="border border-gray-100 dark:border-gray-700 shadow-soft dark:bg-gray-900 overflow-hidden">
                <CardHeader floated={false} shadow={false} className="rounded-none bg-transparent p-6">
                    <div className="flex flex-col lg:flex-row items-start lg:items-center justify-between gap-4">
                        <div className="w-full lg:w-auto overflow-x-auto">
                        <Tabs value={activeTab} className="w-full lg:w-auto min-w-max lg:min-w-0">
                            <TabsHeader className="bg-gray-100/80 dark:bg-gray-800/80 backdrop-blur-sm">
                                {tabs.map(({ value, label, icon: Icon }) => (
                                    <Tab
                                        key={value}
                                        value={value}
                                        onClick={() => setActiveTab(value)}
                                        className="text-sm font-medium whitespace-nowrap flex items-center gap-2"
                                    >
                                        <Icon className="h-4 w-4" />
                                        {label}
                                    </Tab>
                                ))}
                            </TabsHeader>
                        </Tabs>
                        </div>

                        <div className="flex items-center gap-3 w-full lg:w-auto">
                            <select className="text-xs font-bold border border-blue-gray-100 rounded-lg p-2.5 bg-white dark:bg-gray-900 dark:border-gray-700 dark:text-white outline-none focus:border-blue-500 dark:focus:border-blue-400 transition-all cursor-pointer"
                                value={sortBy}
                                onChange={(e) => setSortBy(e.target.value)}
                            >
                                <option value="createdAt" className="dark:bg-gray-900 dark:text-white">Sort by Date</option>
                                <option value="priority" className="dark:bg-gray-900 dark:text-white">Sort by Priority</option>
                                <option value="status" className="dark:bg-gray-900 dark:text-white">Sort by Status</option>
                            </select>
                            <div className="relative flex-1 lg:w-80">
                                <Input
                                    type="text"
                                    label="Search tickets..."
                                    value={searchQuery}
                                    onChange={(e) => setSearchQuery(e.target.value)}
                                    onKeyPress={(e) => e.key === "Enter" && handleSearch()}
                                    className="pr-10 dark:text-white"
                                    labelProps={{ className: "dark:text-gray-400" }}
                                    icon={
                                        <MagnifyingGlassIcon
                                            className="h-5 w-5 cursor-pointer hover:text-blue-500 transition-colors"
                                            onClick={handleSearch}
                                        />
                                    }
                                />
                            </div>
                        </div>
                    </div>
                </CardHeader>

                <CardBody className="px-0 pt-0 pb-2">
                    <div className="overflow-x-auto">
                        <table className="w-full min-w-[900px] table-auto">
                            <thead>
                                <tr className="bg-gray-50/80 dark:bg-gray-800/80 backdrop-blur-sm">
                                    {activeTab === "compliance"
                                        ? ["Ticket", "Subject", "Violation", "Priority", "Requester", "Filed", "Actions"]
                                        : ["Ticket", "Subject", "Status", "Priority", "Requester", "Created", "Actions"]
                                    .map((el) => (
                                        <th key={el} className="border-b border-gray-100 dark:border-gray-700 py-4 px-6 text-left">
                                            <Typography variant="small" className="text-xs font-bold uppercase tracking-wider text-gray-500 dark:text-gray-400">
                                                {el}
                                            </Typography>
                                        </th>
                                    ))}
                                </tr>
                            </thead>
                            <tbody>
                                {loading ? (
                                    <tr>
                                        <td colSpan="7" className="text-center py-16">
                                            <div className="relative inline-block">
                                                <div className="absolute inset-0 bg-blue-500/20 blur-xl rounded-full animate-pulse" />
                                                <Spinner className="h-8 w-8 mx-auto text-blue-500 relative" />
                                            </div>
                                            <Typography className="mt-4 text-gray-500 dark:text-gray-400">Loading tickets...</Typography>
                                        </td>
                                    </tr>
                                ) : displayedTickets.length === 0 ? (
                                    <tr>
                                        <td colSpan="7" className="text-center py-16">
                                            <div className="flex flex-col items-center gap-3">
                                                <div className="relative">
                                                    <div className="absolute inset-0 bg-gray-500/10 blur-xl rounded-full" />
                                                    <DocumentTextIcon className="h-12 w-12 text-gray-300 dark:text-gray-600 relative" />
                                                </div>
                                                <Typography className="text-gray-500 dark:text-gray-400">No tickets found</Typography>
                                            </div>
                                        </td>
                                    </tr>
                                ) : (
                                    displayedTickets.map((ticket) => (
                                        <tr
                                            key={ticket.id}
                                            className="hover:bg-gray-50/80 dark:hover:bg-gray-800/50 transition-all cursor-pointer group border-b border-gray-50 dark:border-gray-700/50 last:border-b-0"
                                            onClick={() => activeTab === "compliance" ? openComplianceDetail(ticket) : openTicketDetail(ticket)}
                                        >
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
                                                <Typography variant="small" className="font-medium text-gray-800 dark:text-gray-200 max-w-[280px] truncate">
                                                    {ticket.subject}
                                                </Typography>
                                            </td>
                                            <td className="py-4 px-6">
                                                {activeTab === "compliance" ? (
                                                    <Chip
                                                        size="sm"
                                                        value={getViolationLabel(ticket.complianceViolationType)}
                                                        className="rounded-full bg-amber-500/10 text-amber-700 dark:text-amber-300"
                                                    />
                                                ) : (
                                                    <StatusBadge status={ticket.status} />
                                                )}
                                            </td>
                                            <td className="py-4 px-6">
                                                <PriorityBadge priority={ticket.priority} />
                                            </td>
                                            <td className="py-4 px-6">
                                                <div className="flex items-center gap-2">
                                                    <Avatar
                                                        src={`https://ui-avatars.com/api/?name=${encodeURIComponent(ticket.requesterName || 'User')}&background=random&size=32`}
                                                        alt={ticket.requesterName}
                                                        size="xs"
                                                        className="border-2 border-white dark:border-gray-700 shadow-sm"
                                                    />
                                                    <Typography variant="small" className="font-medium dark:text-gray-300">
                                                        {ticket.requesterName || "Unknown"}
                                                    </Typography>
                                                </div>
                                            </td>
                                            <td className="py-4 px-6">
                                                <Typography variant="small" className="text-gray-600 dark:text-gray-400">
                                                    {formatDate(activeTab === "compliance" ? ticket.complianceFiledAt : ticket.createdAt)}
                                                </Typography>
                                            </td>
                                            <td className="py-4 px-6" onClick={(e) => e.stopPropagation()}>
                                                <div className="flex items-center gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                                                    {activeTab === "compliance" ? (
                                                        <>
                                                            <Tooltip content="View Compliance">
                                                                <IconButton variant="text" size="sm" onClick={() => openComplianceDetail(ticket)}>
                                                                    <EyeIcon className="h-4 w-4 text-gray-600 dark:text-gray-400" />
                                                                </IconButton>
                                                            </Tooltip>
                                                            <Tooltip content="Edit Compliance">
                                                                <IconButton variant="text" size="sm" onClick={() => openComplianceEdit(ticket)}>
                                                                    <PencilIcon className="h-4 w-4 text-blue-600 dark:text-blue-400" />
                                                                </IconButton>
                                                            </Tooltip>
                                                            <Tooltip content="Delete Compliance">
                                                                <IconButton variant="text" size="sm" onClick={() => handleClearCompliance(ticket.id)}>
                                                                    <TrashIcon className="h-4 w-4 text-red-500" />
                                                                </IconButton>
                                                            </Tooltip>
                                                        </>
                                                    ) : (
                                                        <>
                                                            <Tooltip content="View Details">
                                                                <IconButton variant="text" size="sm" onClick={() => openTicketDetail(ticket)}>
                                                                    <EyeIcon className="h-4 w-4 text-gray-600 dark:text-gray-400" />
                                                                </IconButton>
                                                            </Tooltip>
                                                            <Tooltip content="View Audits">
                                                                <IconButton variant="text" size="sm" onClick={() => openAuditModal(ticket)}>
                                                                    <ClipboardDocumentListIcon className="h-4 w-4 text-blue-600 dark:text-blue-400" />
                                                                </IconButton>
                                                            </Tooltip>
                                                            {!isRegularUser && canFileCompliance(ticket) && (
                                                                <Tooltip content="File Compliance">
                                                                    <IconButton variant="text" size="sm" onClick={() => openComplianceModal(ticket)}>
                                                                        <ShieldExclamationIcon className="h-4 w-4 text-amber-600 dark:text-amber-400" />
                                                                    </IconButton>
                                                                </Tooltip>
                                                            )}
                                                            <Tooltip content="Edit">
                                                                <IconButton variant="text" size="sm" onClick={() => openEditModal(ticket)}>
                                                                    <PencilIcon className="h-4 w-4 text-gray-600 dark:text-gray-400" />
                                                                </IconButton>
                                                            </Tooltip>
                                                            <Tooltip content="Delete">
                                                                <IconButton variant="text" size="sm" onClick={() => handleDelete(ticket.id)}>
                                                                    <TrashIcon className="h-4 w-4 text-red-500" />
                                                                </IconButton>
                                                            </Tooltip>
                                                        </>
                                                    )}
                                                </div>
                                            </td>
                                        </tr>
                                    ))
                                )}
                            </tbody>
                        </table>
                    </div>

                    {pagination.totalPages > 1 && (
                        <div className="flex items-center justify-between px-6 py-4 border-t border-gray-100 dark:border-gray-700">
                            <Typography variant="small" className="text-gray-600 dark:text-gray-400">
                                Showing {tickets.length} of {pagination.totalElements} tickets
                            </Typography>
                            <div className="flex items-center gap-2">
                                <Button
                                    variant="outlined"
                                    size="sm"
                                    disabled={pagination.page === 0}
                                    onClick={() => setPagination(prev => ({ ...prev, page: prev.page - 1 }))}
                                >
                                    Previous
                                </Button>
                                <Button
                                    variant="outlined"
                                    size="sm"
                                    disabled={pagination.page >= pagination.totalPages - 1}
                                    onClick={() => setPagination(prev => ({ ...prev, page: prev.page + 1 }))}
                                >
                                    Next
                                </Button>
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
n                                labelProps={{ className: "dark:text-gray-400" }}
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

            <Dialog
                open={isDetailOpen}
                handler={() => setIsDetailOpen(false)}
                size="xl"
                className="dark:bg-gray-900 max-h-[90vh] overflow-hidden"
                animate={dialogAnimate}
            >
                <DialogHeader className="flex items-center gap-4 border-b dark:border-gray-800 pb-4">
                    <div className="p-3 bg-gradient-to-br from-blue-500/20 to-teal-600/20 rounded-xl border border-blue-500/30">
                        <EyeIcon className="h-7 w-7 text-blue-500" />
                    </div>
                    <div>
                        <Typography variant="h4" className="font-bold dark:text-white">
                            Ticket Details
                        </Typography>
                        <Typography variant="small" className="text-gray-500 dark:text-gray-400">
                            {selectedTicket?.ticketNumber || "-"}
                        </Typography>
                    </div>
                </DialogHeader>

                <DialogBody className="p-6">
                    {loadingDetail ? (
                        <div className="flex justify-center py-20">
                            <Spinner className="h-10 w-10 text-blue-500" />
                        </div>
                    ) : (
                        <div className="space-y-4">
                            <div>
                                <Typography className="text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                                    Subject
                                </Typography>
                                <Typography className="text-gray-900 dark:text-white">
                                    {ticketDetail?.subject || "-"}
                                </Typography>
                            </div>

                            <div>
                                <Typography className="text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                                    Description
                                </Typography>
                                <Typography className="text-gray-900 dark:text-white whitespace-pre-wrap">
                                    {ticketDetail?.description || "-"}
                                </Typography>
                            </div>

                            <div className="grid grid-cols-2 gap-4">
                                <div>
                                    <Typography className="text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                                        Status
                                    </Typography>
                                    <StatusBadge status={ticketDetail?.status} />
                                </div>
                                <div>
                                    <Typography className="text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                                        Priority
                                    </Typography>
                                    <PriorityBadge priority={ticketDetail?.priority} />
                                </div>
                            </div>

                            <div>
                                <Typography className="text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                                    Requester
                                </Typography>
                                <div className="flex items-center gap-2">
                                    <Avatar
                                        src={`https://ui-avatars.com/api/?name=${encodeURIComponent(ticketDetail?.requesterName || 'User')}&background=random&size=32`}
                                        alt={ticketDetail?.requesterName || "User"}
                                        size="xs"
                                        className="border-2 border-white dark:border-gray-700 shadow-sm"
                                    />
                                    <Typography className="text-gray-900 dark:text-white">
                                        {ticketDetail?.requesterName || "Unknown"}
                                    </Typography>
                                </div>
                            </div>

                            <div>
                                <Typography className="text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                                    Created At
                                </Typography>
                                <Typography className="text-gray-900 dark:text-white">
                                    {formatDate(ticketDetail?.createdAt)}
                                </Typography>
                            </div>

                            <div>
                                <Typography className="text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                                    Updated At
                                </Typography>
                                <Typography className="text-gray-900 dark:text-white">
                                    {formatDate(ticketDetail?.updatedAt)}
                                </Typography>
                            </div>
                        </div>
                    )}
                </DialogBody>

                <DialogFooter className="border-t dark:border-gray-800 pt-4">
                    <Button variant="text" color="gray" onClick={() => setIsDetailOpen(false)}>
                        Close
                    </Button>
                </DialogFooter>
            </Dialog>

            <Dialog
                open={isAuditModalOpen}
                handler={() => setIsAuditModalOpen(false)}
                size="lg"
                className="dark:bg-gray-900 scrollbar-none"
                animate={dialogAnimate}
            >
                <DialogHeader className="flex items-center gap-4 border-b dark:border-gray-800 pb-4">
                    <div className="p-3 bg-gradient-to-br from-green-500/20 to-teal-600/20 rounded-xl border border-green-500/30">
                        <ClipboardDocumentListIcon className="h-7 w-7 text-green-500" />
                    </div>
                    <div>
                        <Typography variant="h4" className="font-bold dark:text-white">
                            Ticket Audit Trail
                        </Typography>
                        <Typography variant="small" className="text-gray-500 dark:text-gray-400">
                            {selectedTicket?.ticketNumber || "-"}
                        </Typography>
                    </div>
                </DialogHeader>

                <DialogBody className="px-6 py-4">
                    {loadingAudits ? (
                        <div className="flex justify-center py-20">
                            <Spinner className="h-10 w-10 text-blue-500" />
                        </div>
                    ) : (
                        <div className="space-y-4">
                            {ticketAudits.length === 0 ? (
                                <div className="text-center py-10">
                                    <DocumentTextIcon className="h-16 w-16 text-gray-300 dark:text-gray-600 mx-auto" />
                                    <Typography className="text-gray-500 dark:text-gray-400 mt-4">
                                        No audit records found for this ticket
                                    </Typography>
                                </div>
                            ) : (
                                <AuditTimeline audits={pagedAudits} loading={loadingAudits} />
                            )}
                        </div>
                    )}
                </DialogBody>

                <DialogFooter className="border-t dark:border-gray-800 pt-4 flex items-center justify-between">
                    <div className="flex items-center gap-3">
                        <Typography variant="small" className="text-gray-500 dark:text-gray-400">
                            Page {auditPage + 1} of {totalAuditPages}
                        </Typography>
                        <div className="flex items-center gap-2">
                            <Typography variant="small" className="text-gray-500 dark:text-gray-400">
                                Page size
                            </Typography>
                            <select
                                className="text-xs font-bold border border-blue-gray-100 rounded-lg px-2 py-1 bg-white dark:bg-gray-900 dark:border-gray-700 dark:text-white outline-none focus:border-blue-500 dark:focus:border-blue-400 transition-colors cursor-pointer"
                                value={auditPageSize}
                                onChange={(e) => {
                                    setAuditPage(0);
                                    setAuditPageSize(Number(e.target.value));
                                }}
                            >
                                {[10, 20, 50, 100].map((size) => (
                                    <option key={size} value={size} className="dark:bg-gray-900 dark:text-white">{size}</option>
                                ))}
                            </select>
                        </div>
                    </div>
                    <div className="flex items-center gap-2">
                        <Button
                            variant="outlined"
                            size="sm"
                            disabled={auditPage === 0}
                            onClick={() => setAuditPage((prev) => Math.max(0, prev - 1))}
                        >
                            Previous
                        </Button>
                        <Button
                            variant="outlined"
                            size="sm"
                            disabled={auditPage >= totalAuditPages - 1}
                            onClick={() => setAuditPage((prev) => Math.min(totalAuditPages - 1, prev + 1))}
                        >
                            Next
                        </Button>
                        <Button variant="text" color="gray" onClick={() => setIsAuditModalOpen(false)}>
                            Close
                        </Button>
                    </div>
                </DialogFooter>
            </Dialog>

            <ComplianceDetailDialog
                isOpen={isComplianceDetailOpen}
                onClose={() => setIsComplianceDetailOpen(false)}
                ticket={complianceDetailTicket}
                violationLabel={getViolationLabel(complianceDetailTicket?.complianceViolationType)}
                formatDate={formatDate}
            />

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
