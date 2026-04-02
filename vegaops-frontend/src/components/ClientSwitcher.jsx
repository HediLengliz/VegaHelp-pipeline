import React, { useState, useEffect, useRef } from "react";
import { Typography, Avatar, Spinner, Chip } from "@material-tailwind/react";
import {
  UserCircleIcon,
  MagnifyingGlassIcon,
  XMarkIcon,
  ChevronDownIcon,
  CheckCircleIcon,
  LockClosedIcon,
} from "@heroicons/react/24/solid";
import { useClient } from "@/contexts/ClientContext";

function getInitials(name) {
  if (!name) return "?";
  return name
    .split(" ")
    .map((w) => w[0])
    .join("")
    .slice(0, 2)
    .toUpperCase();
}

function StatusBadge({ enabled }) {
  if (enabled === false) {
    return (
      <span className="inline-flex items-center gap-1 rounded bg-red-100 px-1.5 py-0.5 text-[10px] font-medium text-red-700 dark:bg-red-900/30 dark:text-red-400">
        <LockClosedIcon className="h-2.5 w-2.5" />
        Locked
      </span>
    );
  }
  return (
    <span className="inline-flex items-center gap-1 rounded bg-green-100 px-1.5 py-0.5 text-[10px] font-medium text-green-700 dark:bg-green-900/30 dark:text-green-400">
      <CheckCircleIcon className="h-2.5 w-2.5" />
      Active
    </span>
  );
}

function RoleChip({ role }) {
  if (!role) return null;
  const isAdmin = role.toUpperCase().includes("ADMIN");
  return (
    <span
      className={`inline-flex rounded px-1.5 py-0.5 text-[10px] font-medium ${
        isAdmin
          ? "bg-red-50 text-red-600 dark:bg-red-900/20 dark:text-red-400"
          : "bg-cyan-50 text-cyan-600 dark:bg-cyan-900/20 dark:text-cyan-400"
      }`}
    >
      {role}
    </span>
  );
}

export function ClientSwitcher() {
  const {
    selectedClient,
    setSelectedClient,
    clearClient,
    adClients,
    loadingClients,
    isPrivilegedRole,
  } = useClient();

  const [open, setOpen] = useState(false);
  const [search, setSearch] = useState("");
  const containerRef = useRef(null);

  // Close on outside click
  useEffect(() => {
    const handler = (e) => {
      if (containerRef.current && !containerRef.current.contains(e.target)) {
        setOpen(false);
      }
    };
    document.addEventListener("mousedown", handler);
    return () => document.removeEventListener("mousedown", handler);
  }, []);

  if (!isPrivilegedRole) return null;

  const filtered = adClients.filter((c) => {
    if (!search) return true;
    const q = search.toLowerCase();
    return (
      c.displayName?.toLowerCase().includes(q) ||
      c.mail?.toLowerCase().includes(q) ||
      c.userPrincipalName?.toLowerCase().includes(q) ||
      c.department?.toLowerCase().includes(q)
    );
  });

  const handleSelect = (client) => {
    setSelectedClient(client);
    setOpen(false);
    setSearch("");
  };

  const handleClear = (e) => {
    e.stopPropagation();
    clearClient();
    setOpen(false);
  };

  return (
    <div ref={containerRef} className="client-switcher-container relative">
      {/* Trigger Button */}
      <button
        onClick={() => setOpen((o) => !o)}
        className={`flex items-center gap-2 rounded-xl border px-3 py-2 text-sm transition-all duration-200
          ${
            selectedClient
              ? "border-cyan-300 bg-cyan-50 text-cyan-800 dark:border-cyan-700 dark:bg-cyan-900/20 dark:text-cyan-300"
              : "border-gray-200 bg-white text-gray-600 dark:border-gray-700 dark:bg-gray-800 dark:text-gray-300"
          }
          hover:border-cyan-400 hover:bg-cyan-50 dark:hover:border-cyan-600 dark:hover:bg-cyan-900/10`}
      >
        {selectedClient ? (
          <>
            <div className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-cyan-500 text-xs font-bold text-white">
              {getInitials(selectedClient.displayName)}
            </div>
            <span className="max-w-[120px] truncate font-medium">
              {selectedClient.displayName}
            </span>
            <XMarkIcon
              className="h-3.5 w-3.5 shrink-0 text-cyan-500 hover:text-red-500"
              onClick={handleClear}
            />
          </>
        ) : (
          <>
            <UserCircleIcon className="h-5 w-5 shrink-0 text-gray-400" />
            <span className="text-xs text-gray-500 dark:text-gray-400">
              {loadingClients ? "Loading..." : "Select Client"}
            </span>
            <ChevronDownIcon
              className={`h-3.5 w-3.5 shrink-0 text-gray-400 transition-transform ${open ? "rotate-180" : ""}`}
            />
          </>
        )}
      </button>

      {/* Dropdown */}
      {open && (
        <div className="absolute right-0 z-50 mt-2 flex max-h-[420px] w-80 flex-col overflow-hidden rounded-2xl border border-gray-200 bg-white shadow-2xl dark:border-gray-700 dark:bg-gray-900">
          {/* Search Header */}
          <div className="border-b border-gray-100 p-3 dark:border-gray-800">
            <div className="flex items-center gap-2 rounded-lg bg-gray-50 px-3 py-2 dark:bg-gray-800">
              <MagnifyingGlassIcon className="h-4 w-4 shrink-0 text-gray-400" />
              <input
                autoFocus
                type="text"
                placeholder="Search clients..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                className="flex-1 bg-transparent text-sm text-gray-700 placeholder-gray-400 outline-none dark:text-gray-300"
              />
              {search && (
                <button onClick={() => setSearch("")}>
                  <XMarkIcon className="h-4 w-4 text-gray-400 hover:text-gray-600" />
                </button>
              )}
            </div>
            {selectedClient && (
              <button
                onClick={handleClear}
                className="mt-2 w-full rounded py-1 text-center text-xs text-red-500 transition-colors hover:bg-red-50 hover:text-red-700 dark:hover:bg-red-900/10 dark:hover:text-red-400"
              >
                Clear selection
              </button>
            )}
          </div>

          {/* Client List */}
          <div className="flex-1 overflow-y-auto">
            {loadingClients ? (
              <div className="flex items-center justify-center gap-2 py-8">
                <Spinner className="h-5 w-5" color="cyan" />
                <Typography variant="small" className="text-gray-500">
                  Loading clients...
                </Typography>
              </div>
            ) : filtered.length === 0 ? (
              <div className="py-8 text-center">
                <UserCircleIcon className="mx-auto mb-2 h-10 w-10 text-gray-300 dark:text-gray-600" />
                <Typography variant="small" className="text-gray-500">
                  {search ? "No results found" : "No clients available"}
                </Typography>
              </div>
            ) : (
              <div className="divide-y divide-gray-100 dark:divide-gray-800">
                {filtered.map((client) => {
                  const isSelected =
                    selectedClient?.id === client.id ||
                    selectedClient?.userPrincipalName ===
                      client.userPrincipalName;
                  return (
                    <button
                      key={client.id || client.userPrincipalName}
                      onClick={() => handleSelect(client)}
                      className={`flex w-full items-start gap-3 px-4 py-3 text-left transition-colors hover:bg-gray-50 dark:hover:bg-gray-800/50 ${
                        isSelected ? "bg-cyan-50 dark:bg-cyan-900/10" : ""
                      }`}
                    >
                      {/* Avatar */}
                      <div
                        className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-xs font-bold text-white ${
                          isSelected
                            ? "bg-cyan-500"
                            : "bg-gray-400 dark:bg-gray-600"
                        }`}
                      >
                        {getInitials(client.displayName)}
                      </div>

                      {/* Info */}
                      <div className="min-w-0 flex-1">
                        <div className="flex flex-wrap items-center gap-2">
                          <Typography
                            variant="small"
                            className="text-xs font-semibold leading-tight text-gray-900 dark:text-white"
                          >
                            {client.displayName}
                          </Typography>
                          <StatusBadge enabled={client.accountEnabled} />
                          {client.appRole && <RoleChip role={client.appRole} />}
                        </div>
                        <Typography
                          variant="small"
                          className="mt-0.5 truncate text-[11px] text-gray-500 dark:text-gray-400"
                        >
                          {client.mail || client.userPrincipalName}
                        </Typography>
                        {client.department && (
                          <Typography
                            variant="small"
                            className="truncate text-[10px] text-gray-400 dark:text-gray-500"
                          >
                            {client.department}
                          </Typography>
                        )}
                      </div>

                      {isSelected && (
                        <CheckCircleIcon className="mt-1 h-4 w-4 shrink-0 text-cyan-500" />
                      )}
                    </button>
                  );
                })}
              </div>
            )}
          </div>

          {/* Footer count */}
          <div className="border-t border-gray-100 bg-gray-50 px-4 py-2 dark:border-gray-800 dark:bg-gray-800/50">
            <Typography
              variant="small"
              className="text-center text-[11px] text-gray-400"
            >
              {filtered.length} of {adClients.length} clients
            </Typography>
          </div>
        </div>
      )}
    </div>
  );
}

export default ClientSwitcher;
