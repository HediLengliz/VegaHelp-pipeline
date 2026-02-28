import React, { useState, useEffect, useCallback, useRef } from "react";
import { useNavigate } from "react-router-dom";
import { Typography, Input, Spinner, Button } from "@material-tailwind/react";
import {
  ArrowLeftIcon,
  ShieldExclamationIcon,
  MagnifyingGlassIcon,
  ArrowRightIcon,
  HashtagIcon,
  FunnelIcon,
} from "@heroicons/react/24/outline";
import { ticketService } from "@/services/ticketService";

// ─── Priority badge ────────────────────────────────────────────────────────────
const PRIORITY_STYLE = {
  LOW:      "bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-300",
  MEDIUM:   "bg-yellow-100 text-yellow-700 dark:bg-yellow-900/30 dark:text-yellow-300",
  HIGH:     "bg-orange-100 text-orange-700 dark:bg-orange-900/30 dark:text-orange-300",
  CRITICAL: "bg-red-100 text-red-700 dark:bg-red-900/30 dark:text-red-300",
};

const STATUS_STYLE = {
  NEW:            "bg-blue-100 text-blue-700 dark:bg-blue-900/30 dark:text-blue-300",
  OPEN:           "bg-emerald-100 text-emerald-700 dark:bg-emerald-900/30 dark:text-emerald-300",
  IN_PROGRESS:    "bg-amber-100 text-amber-700 dark:bg-amber-900/30 dark:text-amber-300",
  PENDING_USER:   "bg-purple-100 text-purple-700 dark:bg-purple-900/30 dark:text-purple-300",
  PENDING_VENDOR: "bg-indigo-100 text-indigo-700 dark:bg-indigo-900/30 dark:text-indigo-300",
  ON_HOLD:        "bg-gray-100 text-gray-700 dark:bg-gray-800 dark:text-gray-300",
  RESOLVED:       "bg-teal-100 text-teal-700 dark:bg-teal-900/30 dark:text-teal-300",
  CLOSED:         "bg-gray-100 text-gray-500 dark:bg-gray-800 dark:text-gray-500",
};

function Badge({ value, map }) {
  const cls = map[value] || "bg-gray-100 text-gray-600 dark:bg-gray-800 dark:text-gray-400";
  return (
    <span className={`inline-flex items-center px-2 py-0.5 rounded-full text-xs font-semibold ${cls}`}>
      {value?.replace(/_/g, " ")}
    </span>
  );
}

const ALL_STATUSES = ["NEW", "OPEN", "IN_PROGRESS", "PENDING_USER", "PENDING_VENDOR", "ON_HOLD", "RESOLVED", "CLOSED"];

// ─── Main Page ─────────────────────────────────────────────────────────────────
export default function TicketCompliancePick() {
  const navigate = useNavigate();

  const [tickets, setTickets]         = useState([]);
  const [loading, setLoading]         = useState(true);
  const [search, setSearch]           = useState("");
  const [statusFilter, setStatusFilter] = useState("");
  const [page, setPage]               = useState(0);
  const [totalPages, setTotalPages]   = useState(1);
  const [totalElements, setTotalElements] = useState(0);
  const debounceRef = useRef(null);
  const PAGE_SIZE = 20;

  const fetchTickets = useCallback(async (q, status, pg) => {
    setLoading(true);
    try {
      let res;
      if (q.trim()) {
        res = await ticketService.searchTickets(q.trim(), pg, PAGE_SIZE);
      } else if (status) {
        res = await ticketService.getTicketsByStatus(status, pg, PAGE_SIZE);
      } else {
        res = await ticketService.getAllTickets(pg, PAGE_SIZE, "createdAt", "DESC");
      }
      setTickets(res?.content || []);
      setTotalPages(res?.totalPages || 1);
      setTotalElements(res?.totalElements || 0);
    } catch {
      setTickets([]);
    } finally {
      setLoading(false);
    }
  }, []);

  // Initial load
  useEffect(() => {
    fetchTickets(search, statusFilter, page);
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [page, statusFilter]);

  // Debounced search
  const handleSearchChange = (val) => {
    setSearch(val);
    if (debounceRef.current) clearTimeout(debounceRef.current);
    debounceRef.current = setTimeout(() => {
      setPage(0);
      fetchTickets(val, statusFilter, 0);
    }, 300);
  };

  const handleStatusFilter = (s) => {
    const next = s === statusFilter ? "" : s;
    setStatusFilter(next);
    setPage(0);
  };

  const handleSelect = (ticket) => {
    navigate(`/dashboard/tickets/compliance?ticketId=${ticket.id}&mode=file`);
  };

  return (
    <div className="min-h-screen bg-gray-50 dark:bg-gray-950 px-4 py-6 sm:px-6 lg:px-8">
      <div className="max-w-4xl mx-auto space-y-5">

        {/* ── Header ─────────────────────────────────────────────────────── */}
        <div className="flex items-center gap-4">
          <button
            onClick={() => navigate("/dashboard/tickets")}
            className="flex items-center justify-center w-9 h-9 rounded-xl bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 shadow-sm hover:bg-gray-50 dark:hover:bg-gray-700 transition-colors"
          >
            <ArrowLeftIcon className="w-4 h-4 text-gray-600 dark:text-gray-300" />
          </button>
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-amber-500 flex items-center justify-center shadow-md">
              <ShieldExclamationIcon className="w-5 h-5 text-white" />
            </div>
            <div>
              <Typography variant="h5" className="text-gray-900 dark:text-white font-bold">
                Select a Ticket
              </Typography>
              <Typography variant="small" className="text-gray-500 dark:text-gray-400">
                Choose which ticket to file a compliance violation against
              </Typography>
            </div>
          </div>
          <div className="ml-auto">
            <Button
              variant="outlined"
              size="sm"
              className="border-amber-500 text-amber-600 hover:bg-amber-50 dark:hover:bg-amber-900/10 text-xs"
              onClick={() => navigate("/dashboard/tickets/compliance")}
            >
              View All Violations
            </Button>
          </div>
        </div>

        {/* ── Search & Filters ────────────────────────────────────────────── */}
        <div className="bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-800 rounded-2xl p-4 space-y-3">
          <Input
            label="Search by ticket # or subject"
            value={search}
            onChange={(e) => handleSearchChange(e.target.value)}
            className="dark:text-white"
            labelProps={{ className: "dark:text-gray-400" }}
            icon={<MagnifyingGlassIcon className="h-4 w-4 text-gray-400" />}
          />
          <div className="flex items-center gap-2 flex-wrap">
            <div className="flex items-center gap-1 text-xs text-gray-400 dark:text-gray-500 shrink-0">
              <FunnelIcon className="h-3.5 w-3.5" />
              Status:
            </div>
            {ALL_STATUSES.map((s) => (
              <button
                key={s}
                onClick={() => handleStatusFilter(s)}
                className={`px-2.5 py-1 rounded-lg text-xs font-medium transition-colors ${
                  statusFilter === s
                    ? "bg-amber-500 text-white"
                    : "bg-gray-100 dark:bg-gray-800 text-gray-600 dark:text-gray-400 hover:bg-gray-200 dark:hover:bg-gray-700"
                }`}
              >
                {s.replace(/_/g, " ")}
              </button>
            ))}
          </div>
        </div>

        {/* ── Ticket List ─────────────────────────────────────────────────── */}
        <div className="bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-800 rounded-2xl overflow-hidden">
          {/* Table header */}
          <div className="grid grid-cols-[auto_1fr_auto_auto_auto] gap-4 px-6 py-3 border-b border-gray-100 dark:border-gray-800 bg-gray-50 dark:bg-gray-800/50">
            <span className="text-xs font-bold uppercase tracking-wider text-gray-400 dark:text-gray-500">Ticket #</span>
            <span className="text-xs font-bold uppercase tracking-wider text-gray-400 dark:text-gray-500">Subject</span>
            <span className="text-xs font-bold uppercase tracking-wider text-gray-400 dark:text-gray-500">Status</span>
            <span className="text-xs font-bold uppercase tracking-wider text-gray-400 dark:text-gray-500">Priority</span>
            <span />
          </div>

          {loading ? (
            <div className="flex justify-center items-center py-20">
              <Spinner className="h-8 w-8 text-amber-500" />
            </div>
          ) : tickets.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-16 gap-3 text-gray-400 dark:text-gray-500">
              <ShieldExclamationIcon className="h-10 w-10" />
              <Typography variant="small">No tickets found</Typography>
            </div>
          ) : (
            <div className="divide-y divide-gray-100 dark:divide-gray-800">
              {tickets.map((ticket) => (
                <button
                  key={ticket.id}
                  type="button"
                  onClick={() => handleSelect(ticket)}
                  className="w-full grid grid-cols-[auto_1fr_auto_auto_auto] gap-4 items-center px-6 py-4 text-left hover:bg-amber-50/60 dark:hover:bg-amber-900/10 transition-colors group"
                >
                  {/* Ticket # */}
                  <div className="flex items-center gap-2 shrink-0 w-28">
                    <div className="p-1.5 bg-blue-50 dark:bg-blue-900/20 rounded-lg shrink-0">
                      <HashtagIcon className="h-3.5 w-3.5 text-blue-500" />
                    </div>
                    <span className="text-xs font-bold text-blue-600 dark:text-blue-400 truncate">
                      {ticket.ticketNumber}
                    </span>
                  </div>

                  {/* Subject */}
                  <span className="text-sm font-medium text-gray-800 dark:text-gray-200 truncate text-left">
                    {ticket.subject}
                  </span>

                  {/* Status */}
                  <Badge value={ticket.status} map={STATUS_STYLE} />

                  {/* Priority */}
                  <Badge value={ticket.priority} map={PRIORITY_STYLE} />

                  {/* Arrow */}
                  <ArrowRightIcon className="h-4 w-4 text-gray-300 dark:text-gray-600 group-hover:text-amber-500 group-hover:translate-x-0.5 transition-all shrink-0" />
                </button>
              ))}
            </div>
          )}

          {/* Pagination */}
          {totalPages > 1 && (
            <div className="flex items-center justify-between px-6 py-4 border-t border-gray-100 dark:border-gray-800">
              <Typography variant="small" className="text-gray-400 dark:text-gray-500">
                {totalElements} ticket{totalElements !== 1 ? "s" : ""}
              </Typography>
              <div className="flex gap-2">
                <Button
                  variant="outlined"
                  size="sm"
                  disabled={page === 0}
                  onClick={() => setPage((p) => p - 1)}
                  className="border-gray-300 dark:border-gray-700 text-gray-600 dark:text-gray-400"
                >
                  Previous
                </Button>
                <span className="flex items-center text-xs text-gray-400 px-2">
                  {page + 1} / {totalPages}
                </span>
                <Button
                  variant="outlined"
                  size="sm"
                  disabled={page >= totalPages - 1}
                  onClick={() => setPage((p) => p + 1)}
                  className="border-gray-300 dark:border-gray-700 text-gray-600 dark:text-gray-400"
                >
                  Next
                </Button>
              </div>
            </div>
          )}
        </div>

      </div>
    </div>
  );
}
