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
  LOW: "bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-300",
  MEDIUM:
    "bg-yellow-100 text-yellow-700 dark:bg-yellow-900/30 dark:text-yellow-300",
  HIGH: "bg-orange-100 text-orange-700 dark:bg-orange-900/30 dark:text-orange-300",
  CRITICAL: "bg-red-100 text-red-700 dark:bg-red-900/30 dark:text-red-300",
};

const STATUS_STYLE = {
  NEW: "bg-blue-100 text-blue-700 dark:bg-blue-900/30 dark:text-blue-300",
  OPEN: "bg-emerald-100 text-emerald-700 dark:bg-emerald-900/30 dark:text-emerald-300",
  IN_PROGRESS:
    "bg-amber-100 text-amber-700 dark:bg-amber-900/30 dark:text-amber-300",
  PENDING_USER:
    "bg-purple-100 text-purple-700 dark:bg-purple-900/30 dark:text-purple-300",
  PENDING_VENDOR:
    "bg-indigo-100 text-indigo-700 dark:bg-indigo-900/30 dark:text-indigo-300",
  ON_HOLD: "bg-gray-100 text-gray-700 dark:bg-gray-800 dark:text-gray-300",
  RESOLVED: "bg-teal-100 text-teal-700 dark:bg-teal-900/30 dark:text-teal-300",
  CLOSED: "bg-gray-100 text-gray-500 dark:bg-gray-800 dark:text-gray-500",
};

function Badge({ value, map }) {
  const cls =
    map[value] ||
    "bg-gray-100 text-gray-600 dark:bg-gray-800 dark:text-gray-400";
  return (
    <span
      className={`inline-flex items-center rounded-full px-2 py-0.5 text-xs font-semibold ${cls}`}
    >
      {value?.replace(/_/g, " ")}
    </span>
  );
}

const ALL_STATUSES = [
  "NEW",
  "OPEN",
  "IN_PROGRESS",
  "PENDING_USER",
  "PENDING_VENDOR",
  "ON_HOLD",
  "RESOLVED",
  "CLOSED",
];

// ─── Main Page ─────────────────────────────────────────────────────────────────
export default function TicketCompliancePick() {
  const navigate = useNavigate();

  const [tickets, setTickets] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("");
  const [page, setPage] = useState(0);
  const [totalPages, setTotalPages] = useState(1);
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
        res = await ticketService.getAllTickets(
          pg,
          PAGE_SIZE,
          "createdAt",
          "DESC",
        );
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
    <div className="dark:bg-gray-950 min-h-screen bg-gray-50 px-4 py-6 sm:px-6 lg:px-8">
      <div className="mx-auto max-w-4xl space-y-5">
        {/* ── Header ─────────────────────────────────────────────────────── */}
        <div className="flex items-center gap-4">
          <button
            onClick={() => navigate("/dashboard/tickets")}
            className="flex h-9 w-9 items-center justify-center rounded-xl border border-gray-200 bg-white shadow-sm transition-colors hover:bg-gray-50 dark:border-gray-700 dark:bg-gray-800 dark:hover:bg-gray-700"
          >
            <ArrowLeftIcon className="h-4 w-4 text-gray-600 dark:text-gray-300" />
          </button>
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-amber-500 shadow-md">
              <ShieldExclamationIcon className="h-5 w-5 text-white" />
            </div>
            <div>
              <Typography
                variant="h5"
                className="font-bold text-gray-900 dark:text-white"
              >
                Select a Ticket
              </Typography>
              <Typography
                variant="small"
                className="text-gray-500 dark:text-gray-400"
              >
                Choose which ticket to file a compliance violation against
              </Typography>
            </div>
          </div>
          <div className="ml-auto">
            <Button
              variant="outlined"
              size="sm"
              className="border-amber-500 text-xs text-amber-600 hover:bg-amber-50 dark:hover:bg-amber-900/10"
              onClick={() => navigate("/dashboard/tickets/compliance")}
            >
              View All Violations
            </Button>
          </div>
        </div>

        {/* ── Search & Filters ────────────────────────────────────────────── */}
        <div className="space-y-3 rounded-2xl border border-gray-200 bg-white p-4 dark:border-gray-800 dark:bg-gray-900">
          <Input
            label="Search by ticket # or subject"
            value={search}
            onChange={(e) => handleSearchChange(e.target.value)}
            className="dark:text-white"
            labelProps={{ className: "dark:text-gray-400" }}
            icon={<MagnifyingGlassIcon className="h-4 w-4 text-gray-400" />}
          />
          <div className="flex flex-wrap items-center gap-2">
            <div className="flex shrink-0 items-center gap-1 text-xs text-gray-400 dark:text-gray-500">
              <FunnelIcon className="h-3.5 w-3.5" />
              Status:
            </div>
            {ALL_STATUSES.map((s) => (
              <button
                key={s}
                onClick={() => handleStatusFilter(s)}
                className={`rounded-lg px-2.5 py-1 text-xs font-medium transition-colors ${
                  statusFilter === s
                    ? "bg-amber-500 text-white"
                    : "bg-gray-100 text-gray-600 hover:bg-gray-200 dark:bg-gray-800 dark:text-gray-400 dark:hover:bg-gray-700"
                }`}
              >
                {s.replace(/_/g, " ")}
              </button>
            ))}
          </div>
        </div>

        {/* ── Ticket List ─────────────────────────────────────────────────── */}
        <div className="overflow-hidden rounded-2xl border border-gray-200 bg-white dark:border-gray-800 dark:bg-gray-900">
          {/* Table header */}
          <div className="grid grid-cols-[auto_1fr_auto_auto_auto] gap-4 border-b border-gray-100 bg-gray-50 px-6 py-3 dark:border-gray-800 dark:bg-gray-800/50">
            <span className="text-xs font-bold uppercase tracking-wider text-gray-400 dark:text-gray-500">
              Ticket #
            </span>
            <span className="text-xs font-bold uppercase tracking-wider text-gray-400 dark:text-gray-500">
              Subject
            </span>
            <span className="text-xs font-bold uppercase tracking-wider text-gray-400 dark:text-gray-500">
              Status
            </span>
            <span className="text-xs font-bold uppercase tracking-wider text-gray-400 dark:text-gray-500">
              Priority
            </span>
            <span />
          </div>

          {loading ? (
            <div className="flex items-center justify-center py-20">
              <Spinner className="h-8 w-8 text-amber-500" />
            </div>
          ) : tickets.length === 0 ? (
            <div className="flex flex-col items-center justify-center gap-3 py-16 text-gray-400 dark:text-gray-500">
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
                  className="group grid w-full grid-cols-[auto_1fr_auto_auto_auto] items-center gap-4 px-6 py-4 text-left transition-colors hover:bg-amber-50/60 dark:hover:bg-amber-900/10"
                >
                  {/* Ticket # */}
                  <div className="flex w-28 shrink-0 items-center gap-2">
                    <div className="shrink-0 rounded-lg bg-blue-50 p-1.5 dark:bg-blue-900/20">
                      <HashtagIcon className="h-3.5 w-3.5 text-blue-500" />
                    </div>
                    <span className="truncate text-xs font-bold text-blue-600 dark:text-blue-400">
                      {ticket.ticketNumber}
                    </span>
                  </div>

                  {/* Subject */}
                  <span className="truncate text-left text-sm font-medium text-gray-800 dark:text-gray-200">
                    {ticket.subject}
                  </span>

                  {/* Status */}
                  <Badge value={ticket.status} map={STATUS_STYLE} />

                  {/* Priority */}
                  <Badge value={ticket.priority} map={PRIORITY_STYLE} />

                  {/* Arrow */}
                  <ArrowRightIcon className="h-4 w-4 shrink-0 text-gray-300 transition-all group-hover:translate-x-0.5 group-hover:text-amber-500 dark:text-gray-600" />
                </button>
              ))}
            </div>
          )}

          {/* Pagination */}
          {totalPages > 1 && (
            <div className="flex items-center justify-between border-t border-gray-100 px-6 py-4 dark:border-gray-800">
              <Typography
                variant="small"
                className="text-gray-400 dark:text-gray-500"
              >
                {totalElements} ticket{totalElements !== 1 ? "s" : ""}
              </Typography>
              <div className="flex gap-2">
                <Button
                  variant="outlined"
                  size="sm"
                  disabled={page === 0}
                  onClick={() => setPage((p) => p - 1)}
                  className="border-gray-300 text-gray-600 dark:border-gray-700 dark:text-gray-400"
                >
                  Previous
                </Button>
                <span className="flex items-center px-2 text-xs text-gray-400">
                  {page + 1} / {totalPages}
                </span>
                <Button
                  variant="outlined"
                  size="sm"
                  disabled={page >= totalPages - 1}
                  onClick={() => setPage((p) => p + 1)}
                  className="border-gray-300 text-gray-600 dark:border-gray-700 dark:text-gray-400"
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
