import React, { useState, useEffect } from "react";
import { useParams, useNavigate } from "react-router-dom";
import {
    Card,
    CardHeader,
    CardBody,
    Typography,
    Button,
    Spinner,
    Avatar,
} from "@material-tailwind/react";
import {
    ArrowLeftIcon,
    DocumentTextIcon,
    ClipboardDocumentListIcon,
    PlusIcon,
    PencilIcon,
    UserIcon,
    CheckCircleIcon,
    ArrowUturnLeftIcon,
    ChatBubbleLeftRightIcon,
    FlagIcon,
    CalendarIcon,
    ClockIcon,
} from "@heroicons/react/24/outline";
import { auditService } from "@/services/auditService";

const ACTION_CONFIGS = {
    CREATED:   { icon: PlusIcon,                  color: "from-emerald-500 to-green-600",  bg: "bg-emerald-100 dark:bg-emerald-900/30" },
    UPDATED:   { icon: PencilIcon,                color: "from-blue-500 to-cyan-600",      bg: "bg-blue-100 dark:bg-blue-900/30" },
    ASSIGNED:  { icon: UserIcon,                  color: "from-purple-500 to-indigo-600",  bg: "bg-purple-100 dark:bg-purple-900/30" },
    CLOSED:    { icon: CheckCircleIcon,           color: "from-slate-500 to-gray-600",     bg: "bg-slate-100 dark:bg-slate-900/30" },
    REOPENED:  { icon: ArrowUturnLeftIcon,        color: "from-amber-500 to-orange-600",   bg: "bg-amber-100 dark:bg-amber-900/30" },
    COMMENTED: { icon: ChatBubbleLeftRightIcon,   color: "from-pink-500 to-rose-600",      bg: "bg-pink-100 dark:bg-pink-900/30" },
    ESCALATED: { icon: FlagIcon,                  color: "from-red-500 to-rose-600",       bg: "bg-red-100 dark:bg-red-900/30" },
};

function getActionConfig(action) {
    return ACTION_CONFIGS[action?.split("_")[0]] || ACTION_CONFIGS.UPDATED;
}

function formatAuditDate(dateString) {
    const date = new Date(dateString);
    return {
        date: date.toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" }),
        time: date.toLocaleTimeString("en-US", { hour: "2-digit", minute: "2-digit" }),
    };
}

function AuditTimeline({ audits }) {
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

    return (
        <div className="relative">
            <div className="absolute left-8 top-0 bottom-0 w-px bg-gradient-to-b from-transparent via-gray-200 dark:via-gray-700 to-transparent" />
            <div className="space-y-6">
                {audits.map((audit, index) => {
                    const cfg = getActionConfig(audit.action);
                    const Icon = cfg.icon;
                    const { date, time } = formatAuditDate(audit.timestamp);
                    return (
                        <div key={audit.id || index} className="relative flex gap-6">
                            <div className={`relative z-10 flex-shrink-0 w-14 h-14 rounded-2xl ${cfg.bg} border border-current border-opacity-20 flex items-center justify-center`}>
                                <div className={`p-2 rounded-xl bg-gradient-to-br ${cfg.color}`}>
                                    <Icon className="h-5 w-5 text-white" />
                                </div>
                            </div>
                            <div className="flex-1 pt-1">
                                <div className="bg-white dark:bg-gray-800/50 rounded-2xl p-5 border border-gray-100 dark:border-gray-700">
                                    <Typography className="font-bold text-gray-900 dark:text-white text-lg">
                                        {audit.action?.replace(/_/g, " ")}
                                    </Typography>
                                    <div className="flex items-center gap-2 mt-1 text-sm text-gray-500 dark:text-gray-400">
                                        <CalendarIcon className="h-4 w-4" />
                                        <span>{date}</span>
                                        <span className="text-gray-300">|</span>
                                        <ClockIcon className="h-4 w-4" />
                                        <span>{time}</span>
                                    </div>
                                    {audit.description && (
                                        <Typography className="text-gray-600 dark:text-gray-400 text-sm leading-relaxed mt-3 mb-2">
                                            {audit.description}
                                        </Typography>
                                    )}
                                    <div className="flex items-center gap-3 mt-4 pt-4 border-t border-gray-100 dark:border-gray-700">
                                        <Avatar
                                            src={`https://ui-avatars.com/api/?name=${encodeURIComponent(audit.userName || "User")}&background=random&size=32`}
                                            size="sm"
                                            className="border-2 border-white dark:border-gray-700 shadow-sm"
                                        />
                                        <div>
                                            <Typography className="text-sm font-semibold text-gray-900 dark:text-white">
                                                {audit.userName || "Unknown User"}
                                            </Typography>
                                            <Typography className="text-xs text-gray-500 dark:text-gray-400">
                                                {audit.userEmail || "No email"}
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
}

export function TicketAudits() {
    const { id } = useParams();
    const navigate = useNavigate();
    const [allAudits, setAllAudits] = useState([]);
    const [loading, setLoading] = useState(true);
    const [page, setPage] = useState(0);
    const [pageSize, setPageSize] = useState(20);

    useEffect(() => {
        if (!id) return;
        setLoading(true);
        auditService.getTicketAudits(id, 0, 200)
            .then(data => setAllAudits(data?.content || []))
            .catch(() => setAllAudits([]))
            .finally(() => setLoading(false));
    }, [id]);

    const totalPages = Math.max(1, Math.ceil(allAudits.length / pageSize));
    const pagedAudits = allAudits.slice(page * pageSize, page * pageSize + pageSize);

    return (
        <div className="mt-8 mb-8 flex flex-col gap-6">
            <div className="flex items-center gap-3">
                <button
                    onClick={() => navigate(-1)}
                    className="flex items-center gap-2 text-sm text-gray-600 dark:text-gray-400 hover:text-[#1a6386] dark:hover:text-blue-400 transition-colors font-medium"
                >
                    <ArrowLeftIcon className="h-4 w-4" />
                    Back to Tickets
                </button>
            </div>

            <Card className="border border-gray-100 dark:border-gray-700 shadow-soft dark:bg-gray-900">
                <CardHeader
                    floated={false}
                    shadow={false}
                    className="rounded-none bg-transparent p-6 border-b border-gray-100 dark:border-gray-800"
                >
                    <div className="flex items-center gap-4">
                        <div className="p-3 bg-gradient-to-br from-green-500/20 to-teal-600/20 rounded-xl border border-green-500/30">
                            <ClipboardDocumentListIcon className="h-7 w-7 text-green-500" />
                        </div>
                        <div>
                            <Typography variant="h4" className="font-bold dark:text-white">
                                Ticket Audit Trail
                            </Typography>
                            <Typography variant="small" className="text-gray-500 dark:text-gray-400">
                                Ticket #{id}
                                {!loading && ` · ${allAudits.length} record${allAudits.length !== 1 ? "s" : ""}`}
                            </Typography>
                        </div>
                    </div>
                </CardHeader>

                <CardBody className="p-6">
                    {loading ? (
                        <div className="flex justify-center py-20">
                            <Spinner className="h-10 w-10 text-blue-500" />
                        </div>
                    ) : (
                        <AuditTimeline audits={pagedAudits} />
                    )}
                </CardBody>

                {!loading && allAudits.length > pageSize && (
                    <div className="flex flex-col sm:flex-row items-center justify-between gap-3 px-6 py-4 border-t border-gray-100 dark:border-gray-700">
                        <div className="flex items-center gap-3">
                            <Typography variant="small" className="text-gray-500 dark:text-gray-400">
                                Page {page + 1} of {totalPages}
                            </Typography>
                            <div className="flex items-center gap-2">
                                <Typography variant="small" className="text-gray-500 dark:text-gray-400">
                                    Page size
                                </Typography>
                                <select
                                    className="text-xs font-bold border border-gray-200 rounded-lg px-2 py-1 bg-white dark:bg-gray-900 dark:border-gray-700 dark:text-white outline-none focus:border-blue-500 transition-colors cursor-pointer"
                                    value={pageSize}
                                    onChange={(e) => { setPage(0); setPageSize(Number(e.target.value)); }}
                                >
                                    {[10, 20, 50, 100].map(s => (
                                        <option key={s} value={s} className="dark:bg-gray-900 dark:text-white">{s}</option>
                                    ))}
                                </select>
                            </div>
                        </div>
                        <div className="flex items-center gap-2">
                            <Button
                                variant="outlined"
                                size="sm"
                                disabled={page === 0}
                                onClick={() => setPage(p => Math.max(0, p - 1))}
                            >
                                Previous
                            </Button>
                            <Button
                                variant="outlined"
                                size="sm"
                                disabled={page >= totalPages - 1}
                                onClick={() => setPage(p => Math.min(totalPages - 1, p + 1))}
                            >
                                Next
                            </Button>
                        </div>
                    </div>
                )}
            </Card>
        </div>
    );
}

export default TicketAudits;