import React, { useState, useEffect, useCallback } from "react";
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
    CloudArrowDownIcon,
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
        <div className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full border ${config.bg} ${config.border} ${config.text} backdrop-blur-sm transition-all hover:shadow-lg ${config.glow}`}>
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
            <span className={`h-2.5 w-2.5 rounded-full bg-gradient-to-br ${config.gradient} ${config.pulse ? 'animate-pulse shadow-lg shadow-red-500/50' : ''}`} />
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
        <Dialog open={isOpen} handler={onClose} size="md" className="dark:bg-gray-900">
            <DialogHeader className="flex flex-col items-center gap-4 pt-8 pb-4 border-b dark:border-gray-800">
                <div className="relative">
                    <div className="absolute inset-0 bg-red-500/20 blur-2xl rounded-full animate-pulse" />
                    <div className="relative p-4 bg-gradient-to-br from-red-500/20 to-rose-600/20 rounded-2xl border border-red-500/30">
                        <CheckCircleIcon className="h-10 w-10 text-red-500" />
                    </div>
                </div>
                <div className="text-center">
                    <Typography variant="h4" className="font-bold dark:text-white">
                        Close Ticket
                    </Typography>
                    <Typography variant="small" className="text-gray-500 dark:text-gray-400 mt-1">
                        {ticketNumber}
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
const ComplianceModal = ({ isOpen, onClose, onConfirm, ticketNumber, loading, reason, setReason }) => {
    const violationTypes = [
        { id: 'unresolved', label: 'Unresolved Issue', desc: 'Ticket closed but problem persists', icon: ExclamationTriangleIcon, color: 'red' },
        { id: 'sla_breach', label: 'SLA Breach', desc: 'Response/resolution time exceeded', icon: ClockIcon, color: 'orange' },
        { id: 'quality', label: 'Quality Issue', desc: 'Resolution did not meet standards', icon: FlagIcon, color: 'amber' },
        { id: 'process', label: 'Process Violation', desc: 'Procedure not followed correctly', icon: ShieldExclamationIcon, color: 'purple' },
    ];
    
    const [selectedType, setSelectedType] = useState('');

    if (!isOpen) return null;

    return (
        <Dialog open={isOpen} handler={onClose} size="lg" className="dark:bg-gray-900">
            <DialogHeader className="flex items-center gap-4 border-b dark:border-gray-800 pb-6">
                <div className="p-3 bg-gradient-to-br from-amber-500/20 to-orange-600/20 rounded-xl border border-amber-500/30">
                    <ShieldExclamationIcon className="h-7 w-7 text-amber-500" />
                </div>
                <div>
                    <Typography variant="h4" className="font-bold dark:text-white">
                        File Compliance Violation
                    </Typography>
                    <Typography variant="small" className="text-gray-500 dark:text-gray-400">
                        {ticketNumber}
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
                                        className={`p-4 rounded-xl border-2 transition-all text-left ${
                                            isSelected 
                                                ? `bg-gradient-to-br ${colorClasses[type.color]} border-current shadow-lg` 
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
                    className="bg-gradient-to-r from-amber-500 to-orange-600 shadow-lg shadow-amber-500/30"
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
                            <span>File Violation</span>
                        </div>
                    )}
                </Button>
            </DialogFooter>
        </Dialog>
    );
};

// ============ MODERN SATISFACTION DIALOG ============
const SatisfactionDialog = ({ isOpen, onClose, onSubmit, ticketNumber, loading }) => {
    const [rating, setRating] = useState(0);
    const [comment, setComment] = useState('');
    const [selectedAspects, setSelectedAspects] = useState([]);

    const aspects = [
        { id: 'response', label: 'Response Time' },
        { id: 'solution', label: 'Solution Quality' },
        { id: 'communication', label: 'Communication' },
        { id: 'professionalism', label: 'Professionalism' },
    ];

    const toggleAspect = (id) => {
        setSelectedAspects(prev => 
            prev.includes(id) ? prev.filter(a => a !== id) : [...prev, id]
        );
    };

    const handleSubmit = () => {
        onSubmit({ rating, comment, aspects: selectedAspects });
        // Reset
        setRating(0);
        setComment('');
        setSelectedAspects([]);
    };

    if (!isOpen) return null;

    return (
        <Dialog open={isOpen} handler={onClose} size="md" className="dark:bg-gray-900">
            <DialogHeader className="flex flex-col items-center gap-4 pt-8 pb-4 border-b dark:border-gray-800">
                <div className="relative">
                    <div className="absolute inset-0 bg-gradient-to-r from-amber-400/30 to-yellow-500/30 blur-2xl rounded-full animate-pulse" />
                    <div className="relative p-4 bg-gradient-to-br from-amber-100 to-yellow-50 dark:from-amber-900/30 dark:to-yellow-900/20 rounded-2xl border border-amber-300/50">
                        <StarIconSolid className="h-10 w-10 text-amber-500" />
                    </div>
                </div>
                <div className="text-center">
                    <Typography variant="h4" className="font-bold dark:text-white">
                        How was your experience?
                    </Typography>
                    <Typography variant="small" className="text-gray-500 dark:text-gray-400 mt-1">
                        Your feedback helps us improve our service
                    </Typography>
                </div>
            </DialogHeader>
            
            <DialogBody className="px-8 py-6">
                <div className="space-y-6">
                    {/* Star Rating */}
                    <div className="flex flex-col items-center gap-4">
                        <Typography className="text-sm font-medium text-gray-700 dark:text-gray-300">
                            Rate your satisfaction
                        </Typography>
                        <StarRating rating={rating} setRating={setRating} size="xl" />
                        <Typography className="text-sm text-gray-500 dark:text-gray-400">
                            {rating === 0 ? 'Select a rating' : 
                             rating <= 2 ? 'Needs Improvement' : 
                             rating === 3 ? 'Average' : 
                             'Excellent!'}
                        </Typography>
                    </div>

                    {/* Aspects Selection */}
                    {rating > 0 && (
                        <div className="animate-fade-in">
                            <Typography className="text-sm font-medium text-gray-700 dark:text-gray-300 mb-3">
                                What went well? (Select all that apply)
                            </Typography>
                            <div className="flex flex-wrap gap-2">
                                {aspects.map((aspect) => (
                                    <button
                                        key={aspect.id}
                                        onClick={() => toggleAspect(aspect.id)}
                                        className={`px-3 py-1.5 rounded-full text-sm font-medium transition-all ${
                                            selectedAspects.includes(aspect.id)
                                                ? 'bg-gradient-to-r from-amber-500 to-yellow-500 text-white shadow-md'
                                                : 'bg-gray-100 dark:bg-gray-800 text-gray-600 dark:text-gray-400 hover:bg-gray-200 dark:hover:bg-gray-700'
                                        }`}
                                    >
                                        {aspect.label}
                                    </button>
                                ))}
                            </div>
                        </div>
                    )}

                    {/* Comment */}
                    <div>
                        <Typography className="text-sm font-medium text-gray-700 dark:text-gray-300 mb-3">
                            Additional feedback (optional)
                        </Typography>
                        <Textarea
                            value={comment}
                            onChange={(e) => setComment(e.target.value)}
                            rows={3}
                            className="dark:text-white resize-none"
                            labelProps={{ className: "dark:text-gray-400" }}
                            placeholder="Tell us more about your experience..."
                        />
                    </div>
                </div>
            </DialogBody>
            
            <DialogFooter className="gap-3 px-8 pb-8 border-t dark:border-gray-800 pt-6">
                <Button variant="text" color="gray" onClick={onClose} className="dark:text-gray-400">
                    Skip
                </Button>
                <Button
                    className="bg-gradient-to-r from-amber-500 to-yellow-500 shadow-lg shadow-amber-500/30"
                    disabled={rating === 0 || loading}
                    onClick={handleSubmit}
                >
                    {loading ? (
                        <div className="flex items-center gap-2">
                            <Spinner className="h-4 w-4" />
                            <span>Submitting...</span>
                        </div>
                    ) : (
                        <div className="flex items-center gap-2">
                            <PaperAirplaneIcon className="h-4 w-4" />
                            <span>Submit Feedback</span>
                        </div>
                    )}
                </Button>
            </DialogFooter>
        </Dialog>
    );
};

// ============ MODERN AUDIT TIMELINE COMPONENT ============
const AuditTimeline = ({ audits, loading }) => {
    if (loading) {
        return (
            <div className="flex justify-center py-20">
                <div className="relative">
                    <div className="absolute inset-0 bg-blue-500/20 blur-xl rounded-full animate-pulse" />
                    <Spinner className="h-10 w-10 text-blue-500 relative" />
                </div>
            </div>
        );
    }

    if (audits.length === 0) {
        return (
            <div className="text-center py-20">
                <div className="relative inline-block">
                    <div className="absolute inset-0 bg-gray-500/10 blur-xl rounded-full" />
                    <DocumentTextIcon className="h-16 w-16 text-gray-300 dark:text-gray-600 relative" />
                </div>
                <Typography className="text-gray-500 dark:text-gray-400 mt-4">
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

    const formatDate = (dateString) => {
        const date = new Date(dateString);
        return {
            date: date.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' }),
            time: date.toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit' }),
        };
    };

    return (
        <div className="relative">
            {/* Timeline Line */}
            <div className="absolute left-8 top-0 bottom-0 w-px bg-gradient-to-b from-transparent via-gray-300 dark:via-gray-600 to-transparent" />
            
            <div className="space-y-6">
                {audits.map((audit, index) => {
                    const actionConfig = getActionIcon(audit.action);
                    const Icon = actionConfig.icon;
                    const { date, time } = formatDate(audit.timestamp);
                    const isFirst = index === 0;

                    return (
                        <div 
                            key={audit.id || index} 
                            className={`relative flex gap-6 group ${isFirst ? 'animate-fade-in' : ''}`}
                            style={{ animationDelay: `${index * 50}ms` }}
                        >
                            {/* Icon */}
                            <div className={`relative z-10 flex-shrink-0 w-16 h-16 rounded-2xl ${actionConfig.bg} border border-current border-opacity-20 flex items-center justify-center transition-all duration-300 group-hover:scale-110 group-hover:shadow-lg`}>
                                <div className={`p-2 rounded-xl bg-gradient-to-br ${actionConfig.color}`}>
                                    <Icon className="h-5 w-5 text-white" />
                                </div>
                                {isFirst && (
                                    <div className="absolute -top-1 -right-1 h-3 w-3 bg-blue-500 rounded-full border-2 border-white dark:border-gray-800 animate-pulse" />
                                )}
                            </div>

                            {/* Content Card */}
                            <div className="flex-1 pt-2">
                                <div className="bg-white dark:bg-gray-800/50 rounded-2xl p-5 border border-gray-100 dark:border-gray-700 shadow-sm hover:shadow-md transition-all duration-300 group-hover:border-gray-200 dark:group-hover:border-gray-600">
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
                                        <Chip 
                                            value={audit.action?.split('_')[0]} 
                                            size="sm"
                                            className="bg-gradient-to-r from-gray-100 to-gray-50 dark:from-gray-700 dark:to-gray-800 text-gray-700 dark:text-gray-300 border-0 text-xs"
                                        />
                                    </div>
                                    
                                    {audit.description && (
                                        <Typography className="text-gray-600 dark:text-gray-400 text-sm leading-relaxed mb-4">
                                            {audit.description}
                                        </Typography>
                                    )}

                                    {/* User Info */}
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

                                    {/* Changes/Details if available */}
                                    {audit.changes && audit.changes.length > 0 && (
                                        <div className="mt-4 p-3 bg-gray-50 dark:bg-gray-900/50 rounded-xl">
                                            <Typography className="text-xs font-semibold text-gray-500 dark:text-gray-400 uppercase tracking-wider mb-2">
                                                Changes Made
                                            </Typography>
                                            <div className="space-y-1">
                                                {audit.changes.map((change, idx) => (
                                                    <div key={idx} className="flex items-center gap-2 text-sm">
                                                        <span className="text-gray-400">{change.field}:</span>
                                                        <span className="text-red-500 line-through">{change.old}</span>
                                                        <ArrowRightIcon className="h-3 w-3 text-gray-400" />
                                                        <span className="text-emerald-500">{change.new}</span>
                                                    </div>
                                                ))}
                                            </div>
                                        </div>
                                    )}
                                </div>
                            </div>
                        </div>
                    );
                })}
            </div>
        </div>
    );
};

export function Tickets() {
    const { user } = useAuth();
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
    const [syncing, setSyncing] = useState(false);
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
    const [isComplianceModalOpen, setIsComplianceModalOpen] = useState(false);
    const [isCloseModalOpen, setIsCloseModalOpen] = useState(false);
    const [ticketAudits, setTicketAudits] = useState([]);
    const [loadingAudits, setLoadingAudits] = useState(false);
    const [complianceReason, setComplianceReason] = useState("");
    const [submittingCompliance, setSubmittingCompliance] = useState(false);
    const [replyTo, setReplyTo] = useState(null);
    const [showSatisfactionDialog, setShowSatisfactionDialog] = useState(false);
    const [closingTicket, setClosingTicket] = useState(false);

    const isRegularUser = user?.role === 'USER';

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

    // Handle search - triggers immediate fetch
    const handleSearch = useCallback(() => {
        fetchTickets();
    }, [fetchTickets]);

    const handleSync = async () => {
        try {
            setSyncing(true);
            toast.info("Starting ticket sync with SuperOps...");
            const result = await ticketService.syncSuperOpsTickets();
            toast.success(result.message || "Sync completed successfully");
            fetchTickets();
        } catch (error) {
            console.error("Ticket sync failed:", error);
            toast.error("SuperOps ticket synchronization failed");
        } finally {
            setSyncing(false);
        }
    };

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
        setSelectedTicket(ticket);
        setComplianceReason("");
        setIsComplianceModalOpen(true);
    };

    const handleFileCompliance = async (violationType) => {
        if (!complianceReason.trim() || !selectedTicket) return;

        setSubmittingCompliance(true);
        try {
            await ticketService.fileComplianceViolation(selectedTicket.id, complianceReason);
            setIsComplianceModalOpen(false);
            setComplianceReason("");
            toast.success("Compliance report filed successfully");
            fetchTickets();
        } catch (error) {
            console.error("Failed to file compliance:", error);
            toast.error("Failed to file compliance report");
        } finally {
            setSubmittingCompliance(false);
        }
    };

    const canFileCompliance = (ticket) => {
        return (ticket.status === 'CLOSED' && !ticket.resolution) ||
               ticket.slaResponseBreached || ticket.slaResolutionBreached;
    };

    const handleCloseTicket = async () => {
        if (!selectedTicket) return;
        
        setClosingTicket(true);
        try {
            await ticketService.closeTicket(selectedTicket.id);
            toast.success("Ticket closed successfully");
            setIsCloseModalOpen(false);
            setIsDetailOpen(false);
            setShowSatisfactionDialog(true);
            fetchTickets();
        } catch (error) {
            console.error("Close failed:", error);
            toast.error("Failed to close ticket");
        } finally {
            setClosingTicket(false);
        }
    };

    const handleSatisfactionSubmit = async ({ rating, comment, aspects }) => {
        try {
            await ticketService.updateTicket(selectedTicket.id, {
                satisfactionRating: rating,
                satisfactionComment: comment,
                satisfactionAspects: aspects
            });
            toast.success("Thank you for your feedback!");
            setShowSatisfactionDialog(false);
            fetchTickets();
        } catch (error) {
            console.error("Rating failed:", error);
            toast.error("Failed to submit feedback");
        }
    };

    return (
        <div className="mt-8 mb-8 flex flex-col gap-8 animate-fade-in">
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
                <div className="flex gap-3">
                    {!isRegularUser && (
                        <Button
                            variant="outlined"
                            onClick={handleSync}
                            disabled={syncing}
                            className="flex items-center gap-2 border-gray-300 dark:border-gray-600 dark:text-gray-300 hover:bg-gray-50 dark:hover:bg-gray-800 transition-all font-bold"
                        >
                            {syncing ? (
                                <div className="h-4 w-4 border-2 border-blue-500/30 border-t-blue-500 rounded-full animate-spin" />
                            ) : (
                                <CloudArrowDownIcon className="h-5 w-5" />
                            )}
                            {syncing ? "Syncing..." : "Sync SuperOps"}
                        </Button>
                    )}
                    <Button
                        className="flex items-center gap-2 bg-gradient-to-r from-[#1a6386] to-[#207ba7] shadow-lg shadow-[#1a6386]/30 hover:shadow-[#1a6386]/40 transition-all font-bold"
                        onClick={openCreateModal}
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
                        <Tabs value={activeTab} className="w-full lg:w-auto">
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

                        <div className="flex items-center gap-3 w-full lg:w-auto">
                            <select
                                className="text-xs font-bold border border-blue-gray-100 rounded-lg p-2.5 bg-white dark:bg-gray-800 dark:border-gray-700 dark:text-white outline-none focus:border-blue-500 transition-all"
                                value={sortBy}
                                onChange={(e) => setSortBy(e.target.value)}
                            >
                                <option value="createdAt">Sort by Date</option>
                                <option value="priority">Sort by Priority</option>
                                <option value="status">Sort by Status</option>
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
                            <Tooltip content="Refresh">
                                <IconButton variant="outlined" onClick={fetchTickets} className="dark:border-gray-600 dark:text-gray-300">
                                    <ArrowPathIcon className={`h-4 w-4 ${loading ? 'animate-spin' : ''}`} />
                                </IconButton>
                            </Tooltip>
                        </div>
                    </div>
                </CardHeader>

                <CardBody className="px-0 pt-0 pb-2">
                    <div className="overflow-x-auto">
                        <table className="w-full min-w-[900px] table-auto">
                            <thead>
                                <tr className="bg-gray-50/80 dark:bg-gray-800/80 backdrop-blur-sm">
                                    {["Ticket", "Subject", "Status", "Priority", "Requester", "Created", "Actions"].map((el) => (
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
                                ) : tickets.length === 0 ? (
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
                                    tickets.map((ticket, key) => (
                                        <tr
                                            key={ticket.id}
                                            className="hover:bg-gray-50/80 dark:hover:bg-gray-800/50 transition-all cursor-pointer group border-b border-gray-50 dark:border-gray-700/50 last:border-b-0"
                                            onClick={() => openTicketDetail(ticket)}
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
                                                <StatusBadge status={ticket.status} />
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
                                                    {formatDate(ticket.createdAt)}
                                                </Typography>
                                            </td>
                                            <td className="py-4 px-6" onClick={(e) => e.stopPropagation()}>
                                                <div className="flex items-center gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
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

            {/* Create/Edit Modal */}
            <Dialog open={isModalOpen} handler={() => setIsModalOpen(false)} size="md" className="dark:bg-gray-900">
                <DialogHeader className="flex items-center gap-3 dark:text-white border-b dark:border-gray-700 pb-4">
                    <div className="p-2 bg-gradient-to-br from-blue-500/20 to-cyan-500/20 rounded-xl border border-blue-500/30">
                        <DocumentTextIcon className="h-6 w-6 text-blue-600 dark:text-blue-400" />
                    </div>
                    <div>
                        <Typography variant="h5">
                            {selectedTicket ? "Edit Ticket" : "Create New Ticket"}
                        </Typography>
                        <Typography variant="small" className="font-normal text-gray-500 dark:text-gray-400">
                            {selectedTicket ? `Editing ${selectedTicket.ticketNumber}` : "Fill in the details below"}
                        </Typography>
                    </div>
                </DialogHeader>
                <DialogBody className="max-h-[60vh] overflow-y-auto">
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                        <div className="md:col-span-2">
                            <Input
                                label="Subject"
                                name="subject"
                                value={formData.subject}
                                onChange={handleInputChange}
                                required
                                className="dark:text-white"
                                labelProps={{ className: "dark:text-gray-400" }}
                            />
                        </div>

                        <Select
                            label="Priority"
                            value={formData.priority}
                            onChange={(val) => handleSelectChange("priority", val)}
                            className="dark:text-white"
                            labelProps={{ className: "dark:text-gray-400" }}
                            menuProps={{ className: "dark:bg-gray-800 dark:border-gray-700" }}
                        >
                            {TICKET_PRIORITIES.map((p) => (
                                <Option key={p} value={p} className="dark:text-white dark:hover:bg-gray-700">
                                    <PriorityBadge priority={p} />
                                </Option>
                            ))}
                        </Select>

                        <Select
                            label="Category"
                            value={formData.category}
                            onChange={(val) => handleSelectChange("category", val)}
                            className="dark:text-white"
                            labelProps={{ className: "dark:text-gray-400" }}
                            menuProps={{ className: "dark:bg-gray-800 dark:border-gray-700" }}
                        >
                            {TICKET_CATEGORIES.map((c) => (
                                <Option key={c} value={c} className="dark:text-white dark:hover:bg-gray-700">
                                    {c.replace(/_/g, ' ')}
                                </Option>
                            ))}
                        </Select>

                        <div className="md:col-span-2">
                            <Textarea
                                label="Description"
                                name="description"
                                value={formData.description}
                                onChange={handleInputChange}
                                rows={5}
                                className="dark:text-white"
                                labelProps={{ className: "dark:text-gray-400" }}
                            />
                        </div>
                    </div>
                </DialogBody>
                <DialogFooter className="gap-2 border-t dark:border-gray-700 pt-4">
                    <Button variant="text" color="gray" onClick={() => setIsModalOpen(false)}>
                        Cancel
                    </Button>
                    <Button
                        className="bg-gradient-to-r from-[#1a6386] to-[#207ba7] shadow-lg shadow-[#1a6386]/30"
                        onClick={handleSubmit}
                    >
                        {selectedTicket ? "Update Ticket" : "Create Ticket"}
                    </Button>
                </DialogFooter>
            </Dialog>

            {/* Ticket Detail Modal */}
            <Dialog
                open={isDetailOpen}
                handler={() => setIsDetailOpen(false)}
                size="xl"
                className="dark:bg-gray-900 max-h-[90vh] overflow-hidden"
            >
                <DialogHeader className="flex items-center justify-between dark:text-white border-b dark:border-gray-700 pb-4">
                    <div className="flex items-center gap-4">
                        <Typography variant="h5" className="font-bold">
                            {selectedTicket?.ticketNumber || "Ticket"}
                        </Typography>
                        {selectedTicket && <StatusBadge status={selectedTicket.status} />}
                        {selectedTicket && <PriorityBadge priority={selectedTicket.priority} />}
                    </div>
                    <IconButton variant="text" onClick={() => setIsDetailOpen(false)}>
                        <XMarkIcon className="h-5 w-5" />
                    </IconButton>
                </DialogHeader>
                <DialogBody className="max-h-[calc(90vh-180px)] overflow-y-auto p-0">
                    {loadingDetail ? (
                        <div className="flex items-center justify-center py-20">
                            <div className="relative">
                                <div className="absolute inset-0 bg-blue-500/20 blur-xl rounded-full animate-pulse" />
                                <Spinner className="h-10 w-10 text-blue-500 relative" />
                            </div>
                        </div>
                    ) : (
                        <div className="grid grid-cols-1 lg:grid-cols-3 gap-0">
                            <div className="lg:col-span-2 p-6 border-r dark:border-gray-700">
                                <Typography variant="h6" className="font-bold mb-2 dark:text-white text-xl">
                                    {ticketDetail?.subject || "No Subject"}
                                </Typography>
                                <Typography className="text-gray-600 dark:text-gray-400 mb-6 whitespace-pre-wrap leading-relaxed">
                                    {ticketDetail?.description || "No description available"}
                                </Typography>

                                <div className="border-t dark:border-gray-700 pt-6">
                                    <div className="flex items-center gap-2 mb-4">
                                        <div className="p-1.5 bg-blue-50 dark:bg-blue-900/20 rounded-lg">
                                            <ChatBubbleLeftRightIcon className="h-5 w-5 text-blue-600 dark:text-blue-400" />
                                        </div>
                                        <Typography variant="h6" className="font-bold dark:text-white">
                                            Comments ({comments.length})
                                        </Typography>
                                    </div>

                                    <div className="space-y-4 mb-6 max-h-60 overflow-y-auto pr-2">
                                        {comments.length === 0 ? (
                                            <Typography className="text-gray-500 dark:text-gray-400 text-center py-8">
                                                No comments yet
                                            </Typography>
                                        ) : (
                                            <div className="space-y-4">
                                                {comments
                                                    .filter(c => !c.parentId)
                                                    .map((comment) => (
                                                        <div key={comment.id} className="space-y-3">
                                                            <div className="flex gap-3 p-4 bg-gray-50 dark:bg-gray-800/50 rounded-xl border border-gray-100 dark:border-gray-700 group/comment hover:shadow-md transition-all">
                                                                <Avatar
                                                                    src={`https://ui-avatars.com/api/?name=${encodeURIComponent(comment.authorName || 'User')}&background=random&size=32`}
                                                                    size="sm"
                                                                    className="border-2 border-white dark:border-gray-700"
                                                                />
                                                                <div className="flex-1">
                                                                    <div className="flex items-center justify-between mb-1">
                                                                        <div className="flex items-center gap-2">
                                                                            <Typography variant="small" className="font-bold dark:text-white">
                                                                                {comment.authorName}
                                                                            </Typography>
                                                                            <Typography variant="small" className="text-gray-500 dark:text-gray-400 text-[10px]">
                                                                                {formatDate(comment.createdAt)}
                                                                            </Typography>
                                                                            {!comment.isPublic && !comment.public && (
                                                                                <div className="flex items-center gap-1 px-2 py-0.5 bg-amber-100 dark:bg-amber-900/30 rounded-full">
                                                                                    <LockClosedIcon className="h-3 w-3 text-amber-600" />
                                                                                    <span className="text-[10px] font-medium text-amber-700 dark:text-amber-300">Internal</span>
                                                                                </div>
                                                                            )}
                                                                        </div>
                                                                        <div className="flex items-center gap-1 opacity-0 group-hover/comment:opacity-100 transition-opacity">
                                                                            <Tooltip content="Reply">
                                                                                <IconButton variant="text" size="xs" onClick={() => setReplyTo(comment)}>
                                                                                    <ArrowUturnLeftIcon className="h-3.5 w-3.5" />
                                                                                </IconButton>
                                                                            </Tooltip>
                                                                            <div className="flex gap-1 bg-white dark:bg-gray-700 rounded-full px-2 py-0.5 shadow-sm border dark:border-gray-600">
                                                                                {['👍', '👎', '😊', '✅'].map(emoji => (
                                                                                    <button
                                                                                        key={emoji}
                                                                                        onClick={() => handleAddReaction(comment.id, emoji)}
                                                                                        className="hover:scale-125 transition-transform px-0.5 text-sm"
                                                                                    >
                                                                                        {emoji}
                                                                                    </button>
                                                                                ))}
                                                                            </div>
                                                                        </div>
                                                                    </div>
                                                                    <Typography variant="small" className="text-gray-700 dark:text-gray-300">
                                                                        {comment.content}
                                                                    </Typography>
                                                                    {comment.reactions && Object.keys(comment.reactions).length > 0 && (
                                                                        <div className="flex gap-2 mt-3">
                                                                            {Object.entries(comment.reactions).map(([emoji, count]) => (
                                                                                <div key={emoji} className="flex items-center gap-1 bg-white dark:bg-gray-700 px-2 py-0.5 rounded-full text-xs border dark:border-gray-600">
                                                                                    <span>{emoji}</span>
                                                                                    <span className="font-bold text-gray-700 dark:text-gray-300">{count}</span>
                                                                                </div>
                                                                            ))}
                                                                        </div>
                                                                    )}
                                                                </div>
                                                            </div>
                                                            {/* Render Replies */}
                                                            {comments.filter(r => r.parentId === comment.id).map(reply => (
                                                                <div key={reply.id} className="flex gap-3 p-3 ml-8 bg-blue-50/50 dark:bg-blue-900/10 rounded-xl border-l-2 border-blue-300 dark:border-blue-700">
                                                                    <Avatar
                                                                        src={`https://ui-avatars.com/api/?name=${encodeURIComponent(reply.authorName || 'User')}&background=random&size=24`}
                                                                        size="xs"
                                                                        className="border-2 border-white dark:border-gray-700"
                                                                    />
                                                                    <div className="flex-1">
                                                                        <div className="flex items-center gap-2 mb-1">
                                                                            <Typography variant="small" className="font-bold text-xs dark:text-white">
                                                                                {reply.authorName}
                                                                            </Typography>
                                                                            <Typography variant="small" className="text-gray-500 dark:text-gray-400 text-[10px]">
                                                                                {formatDate(reply.createdAt)}
                                                                            </Typography>
                                                                        </div>
                                                                        <Typography variant="small" className="text-gray-700 dark:text-gray-300 text-xs">
                                                                            {reply.content}
                                                                        </Typography>
                                                                    </div>
                                                                </div>
                                                            ))}
                                                        </div>
                                                    ))}
                                            </div>
                                        )}
                                    </div>

                                    <div className="space-y-4 pt-6 mt-4 border-t dark:border-gray-700">
                                        {replyTo && (
                                            <div className="flex items-center justify-between bg-blue-50 dark:bg-blue-900/20 px-4 py-3 rounded-xl border border-blue-200 dark:border-blue-800">
                                                <Typography variant="small" className="text-blue-600 dark:text-blue-400 flex items-center gap-2">
                                                    <ArrowUturnLeftIcon className="h-4 w-4" />
                                                    Replying to <strong>{replyTo.authorName}</strong>
                                                </Typography>
                                                <IconButton variant="text" size="sm" onClick={() => setReplyTo(null)}>
                                                    <XMarkIcon className="h-4 w-4 text-gray-500" />
                                                </IconButton>
                                            </div>
                                        )}
                                        <div className="flex gap-2">
                                            <Textarea
                                                label={replyTo ? "Write a reply..." : "Add a comment..."}
                                                value={newComment}
                                                onChange={(e) => setNewComment(e.target.value)}
                                                rows={2}
                                                className="dark:text-white flex-1"
                                                labelProps={{ className: "dark:text-gray-400" }}
                                            />
                                            <Button
                                                size="sm"
                                                className="h-fit mt-auto bg-gradient-to-r from-[#1a6386] to-[#207ba7] shadow-lg shadow-[#1a6386]/30"
                                                onClick={handleAddComment}
                                                disabled={submittingComment || !newComment.trim()}
                                            >
                                                {submittingComment ? (
                                                    <Spinner className="h-4 w-4" />
                                                ) : (
                                                    <PaperAirplaneIcon className="h-4 w-4" />
                                                )}
                                            </Button>
                                        </div>
                                    </div>
                                </div>
                            </div>

                            <div className="p-6 bg-gray-50/50 dark:bg-gray-800/30">
                                <Typography variant="h6" className="font-bold mb-6 dark:text-white flex items-center gap-2">
                                    <DocumentTextIcon className="h-5 w-5 text-gray-500" />
                                    Ticket Details
                                </Typography>

                                <div className="space-y-5">
                                    <div className="p-4 bg-white dark:bg-gray-800 rounded-xl border border-gray-100 dark:border-gray-700 shadow-sm">
                                        <Typography variant="small" className="text-gray-500 dark:text-gray-400 mb-2 flex items-center gap-2">
                                            <UserIcon className="h-4 w-4" />
                                            Requester
                                        </Typography>
                                        <div className="flex items-center gap-3">
                                            <Avatar
                                                src={`https://ui-avatars.com/api/?name=${encodeURIComponent(ticketDetail?.requesterName || 'User')}&background=random&size=32`}
                                                size="sm"
                                                className="border-2 border-white dark:border-gray-700"
                                            />
                                            <div>
                                                <Typography variant="small" className="font-semibold dark:text-white">
                                                    {ticketDetail?.requesterName || "Unknown"}
                                                </Typography>
                                                <Typography variant="small" className="text-gray-500 dark:text-gray-400 text-xs">
                                                    {ticketDetail?.requesterEmail || "No Email"}
                                                </Typography>
                                            </div>
                                        </div>
                                    </div>

                                    <div className="p-4 bg-white dark:bg-gray-800 rounded-xl border border-gray-100 dark:border-gray-700 shadow-sm">
                                        <Typography variant="small" className="text-gray-500 dark:text-gray-400 mb-2 flex items-center gap-2">
                                            <UserIcon className="h-4 w-4" />
                                            Assignee
                                        </Typography>
                                        {ticketDetail?.assigneeName ? (
                                            <div className="flex items-center gap-3">
                                                <Avatar
                                                    src={`https://ui-avatars.com/api/?name=${encodeURIComponent(ticketDetail.assigneeName)}&background=random&size=32`}
                                                    size="sm"
                                                    className="border-2 border-white dark:border-gray-700"
                                                />
                                                <Typography variant="small" className="font-semibold dark:text-white">
                                                    {ticketDetail.assigneeName}
                                                </Typography>
                                            </div>
                                        ) : (
                                            <div className="flex items-center gap-2 text-amber-600">
                                                <ExclamationTriangleIcon className="h-4 w-4" />
                                                <Typography variant="small">Unassigned</Typography>
                                            </div>
                                        )}
                                    </div>

                                    <div className="p-4 bg-white dark:bg-gray-800 rounded-xl border border-gray-100 dark:border-gray-700 shadow-sm">
                                        <Typography variant="small" className="text-gray-500 dark:text-gray-400 mb-2 flex items-center gap-2">
                                            <TagIcon className="h-4 w-4" />
                                            Category
                                        </Typography>
                                        <Chip
                                            size="sm"
                                            value={ticketDetail?.category?.replace(/_/g, ' ') || "N/A"}
                                            className="w-fit bg-gradient-to-r from-gray-100 to-gray-50 dark:from-gray-700 dark:to-gray-800 text-gray-700 dark:text-gray-300 border-0"
                                        />
                                    </div>

                                    <div className="p-4 bg-white dark:bg-gray-800 rounded-xl border border-gray-100 dark:border-gray-700 shadow-sm">
                                        <Typography variant="small" className="text-gray-500 dark:text-gray-400 mb-2 flex items-center gap-2">
                                            <CalendarIcon className="h-4 w-4" />
                                            Timeline
                                        </Typography>
                                        <div className="space-y-2 text-sm">
                                            <div className="flex justify-between">
                                                <span className="text-gray-500 dark:text-gray-400">Created:</span>
                                                <span className="font-medium dark:text-white">{formatDate(ticketDetail?.createdAt)}</span>
                                            </div>
                                            <div className="flex justify-between">
                                                <span className="text-gray-500 dark:text-gray-400">Updated:</span>
                                                <span className="font-medium dark:text-white">{formatDate(ticketDetail?.updatedAt)}</span>
                                            </div>
                                        </div>
                                    </div>

                                    {slaStatus && (
                                        <div className="p-4 bg-white dark:bg-gray-800 rounded-xl border border-gray-100 dark:border-gray-700 shadow-sm">
                                            <Typography variant="small" className="text-gray-500 dark:text-gray-400 mb-3 flex items-center gap-2">
                                                <ClockIcon className="h-4 w-4" />
                                                SLA Status
                                            </Typography>
                                            <div className={`p-3 rounded-lg ${slaStatus.breached ? 'bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800' :
                                                slaStatus.atRisk ? 'bg-amber-50 dark:bg-amber-900/20 border border-amber-200 dark:border-amber-800' :
                                                    'bg-emerald-50 dark:bg-emerald-900/20 border border-emerald-200 dark:border-emerald-800'
                                                }`}>
                                                <div className="flex items-center gap-2 mb-2">
                                                    {slaStatus.breached ? (
                                                        <ExclamationTriangleIcon className="h-5 w-5 text-red-500" />
                                                    ) : slaStatus.atRisk ? (
                                                        <ClockIcon className="h-5 w-5 text-amber-500" />
                                                    ) : (
                                                        <CheckCircleIcon className="h-5 w-5 text-emerald-500" />
                                                    )}
                                                    <Typography variant="small" className="font-bold">
                                                        {slaStatus.breached ? 'SLA Breached' :
                                                            slaStatus.atRisk ? 'At Risk' : 'On Track'}
                                                    </Typography>
                                                </div>
                                                {slaStatus.responseDeadline && (
                                                    <Typography variant="small" className="text-gray-600 dark:text-gray-400">
                                                        Response: {formatDate(slaStatus.responseDeadline)}
                                                    </Typography>
                                                )}
                                                {slaStatus.resolutionDeadline && (
                                                    <Typography variant="small" className="text-gray-600 dark:text-gray-400 block mt-1">
                                                        Resolution: {formatDate(slaStatus.resolutionDeadline)}
                                                    </Typography>
                                                )}
                                            </div>
                                        </div>
                                    )}

                                    {ticketDetail?.resolution && (
                                        <div className="p-4 bg-emerald-50 dark:bg-emerald-900/20 rounded-xl border border-emerald-200 dark:border-emerald-800">
                                            <Typography variant="small" className="text-emerald-700 dark:text-emerald-300 font-medium mb-1 flex items-center gap-2">
                                                <CheckCircleIcon className="h-4 w-4" />
                                                Resolution
                                            </Typography>
                                            <Typography variant="small" className="text-emerald-800 dark:text-emerald-400 text-xs">
                                                {ticketDetail.resolution}
                                            </Typography>
                                        </div>
                                    )}
                                </div>
                            </div>
                        </div>
                    )}
                </DialogBody>
                <DialogFooter className="gap-2 border-t dark:border-gray-700 pt-4">
                    <Button variant="text" color="gray" onClick={() => setIsDetailOpen(false)}>
                        Close
                    </Button>
                    {selectedTicket?.status === 'CLOSED' ? (
                        <Button
                            variant="outlined"
                            color="green"
                            className="border-emerald-500 text-emerald-500 hover:bg-emerald-50 dark:hover:bg-emerald-900/20"
                            onClick={async () => {
                                try {
                                    await ticketService.reopenTicket(selectedTicket.id);
                                    toast.success("Ticket reopened successfully");
                                    setIsDetailOpen(false);
                                    fetchTickets();
                                } catch (error) {
                                    console.error("Reopen failed:", error);
                                    toast.error("Failed to reopen ticket");
                                }
                            }}
                        >
                            <ArrowUturnLeftIcon className="h-4 w-4 mr-2" />
                            Reopen Ticket
                        </Button>
                    ) : (
                        <Button
                            variant="outlined"
                            color="red"
                            className="border-red-500 text-red-500 hover:bg-red-50 dark:hover:bg-red-900/20"
                            onClick={() => setIsCloseModalOpen(true)}
                        >
                            <CheckCircleIcon className="h-4 w-4 mr-2" />
                            Close Ticket
                        </Button>
                    )}
                    <Button
                        className="bg-gradient-to-r from-[#1a6386] to-[#207ba7] shadow-lg shadow-[#1a6386]/30"
                        onClick={() => {
                            setIsDetailOpen(false);
                            openEditModal(selectedTicket);
                        }}
                    >
                        <PencilIcon className="h-4 w-4 mr-2" />
                        Edit Ticket
                    </Button>
                </DialogFooter>
            </Dialog>

            {/* Audit Modal */}
            <Dialog
                open={isAuditModalOpen}
                handler={() => setIsAuditModalOpen(false)}
                size="lg"
                className="dark:bg-gray-900 scrollbar-none"
            >
                <DialogHeader className="flex items-center gap-4 dark:text-white border-b dark:border-gray-700 pb-6">
                    <div className="p-3 bg-gradient-to-br from-blue-500/20 to-cyan-500/20 rounded-xl border border-blue-500/30">
                        <ClipboardDocumentListIcon className="h-7 w-7 text-blue-600 dark:text-blue-400" />
                    </div>
                    <div>
                        <Typography variant="h4" className="font-bold">Audit Trail</Typography>
                        <Typography variant="small" className="text-gray-500 dark:text-gray-400">
                            {selectedTicket?.ticketNumber} - Complete history
                        </Typography>
                    </div>
                </DialogHeader>
                <DialogBody className="max-h-[60vh] overflow-y-auto px-8 py-6">
                    <AuditTimeline audits={ticketAudits} loading={loadingAudits} />
                </DialogBody>
                <DialogFooter className="border-t dark:border-gray-700 pt-4">
                    <Button variant="gradient" color="blue" onClick={() => setIsAuditModalOpen(false)}>
                        Close
                    </Button>
                </DialogFooter>
            </Dialog>

            {/* Enhanced Modals */}
            <ComplianceModal
                isOpen={isComplianceModalOpen}
                onClose={() => setIsComplianceModalOpen(false)}
                onConfirm={handleFileCompliance}
                ticketNumber={selectedTicket?.ticketNumber}
                loading={submittingCompliance}
                reason={complianceReason}
                setReason={setComplianceReason}
            />

            <CloseTicketModal
                isOpen={isCloseModalOpen}
                onClose={() => setIsCloseModalOpen(false)}
                onConfirm={handleCloseTicket}
                ticketNumber={selectedTicket?.ticketNumber}
                loading={closingTicket}
            />

            <SatisfactionDialog
                isOpen={showSatisfactionDialog}
                onClose={() => setShowSatisfactionDialog(false)}
                onSubmit={handleSatisfactionSubmit}
                ticketNumber={selectedTicket?.ticketNumber}
                loading={false}
            />
        </div>
    );
}

export default Tickets;
