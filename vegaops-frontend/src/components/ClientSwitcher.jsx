import React, { useState, useEffect, useRef } from 'react';
import { Typography, Avatar, Spinner, Chip } from '@material-tailwind/react';
import {
  UserCircleIcon,
  MagnifyingGlassIcon,
  XMarkIcon,
  ChevronDownIcon,
  CheckCircleIcon,
  LockClosedIcon,
} from '@heroicons/react/24/solid';
import { useClient } from '@/contexts/ClientContext';

function getInitials(name) {
  if (!name) return '?';
  return name
    .split(' ')
    .map((w) => w[0])
    .join('')
    .slice(0, 2)
    .toUpperCase();
}

function StatusBadge({ enabled }) {
  if (enabled === false) {
    return (
      <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded text-[10px] font-medium bg-red-100 text-red-700 dark:bg-red-900/30 dark:text-red-400">
        <LockClosedIcon className="w-2.5 h-2.5" />
        Locked
      </span>
    );
  }
  return (
    <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded text-[10px] font-medium bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-400">
      <CheckCircleIcon className="w-2.5 h-2.5" />
      Active
    </span>
  );
}

function RoleChip({ role }) {
  if (!role) return null;
  const isAdmin = role.toUpperCase().includes('ADMIN');
  return (
    <span
      className={`inline-flex px-1.5 py-0.5 rounded text-[10px] font-medium ${
        isAdmin
          ? 'bg-red-50 text-red-600 dark:bg-red-900/20 dark:text-red-400'
          : 'bg-cyan-50 text-cyan-600 dark:bg-cyan-900/20 dark:text-cyan-400'
      }`}
    >
      {role}
    </span>
  );
}

export function ClientSwitcher() {
  const { selectedClient, setSelectedClient, clearClient, adClients, loadingClients, isPrivilegedRole } =
    useClient();

  const [open, setOpen] = useState(false);
  const [search, setSearch] = useState('');
  const containerRef = useRef(null);

  // Close on outside click
  useEffect(() => {
    const handler = (e) => {
      if (containerRef.current && !containerRef.current.contains(e.target)) {
        setOpen(false);
      }
    };
    document.addEventListener('mousedown', handler);
    return () => document.removeEventListener('mousedown', handler);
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
    setSearch('');
  };

  const handleClear = (e) => {
    e.stopPropagation();
    clearClient();
    setOpen(false);
  };

  return (
    <div ref={containerRef} className="relative client-switcher-container">
      {/* Trigger Button */}
      <button
        onClick={() => setOpen((o) => !o)}
        className={`flex items-center gap-2 px-3 py-2 rounded-xl border transition-all duration-200 text-sm
          ${
            selectedClient
              ? 'border-cyan-300 bg-cyan-50 text-cyan-800 dark:border-cyan-700 dark:bg-cyan-900/20 dark:text-cyan-300'
              : 'border-gray-200 bg-white text-gray-600 dark:border-gray-700 dark:bg-gray-800 dark:text-gray-300'
          }
          hover:border-cyan-400 hover:bg-cyan-50 dark:hover:border-cyan-600 dark:hover:bg-cyan-900/10`}
      >
        {selectedClient ? (
          <>
            <div className="w-6 h-6 rounded-full bg-cyan-500 flex items-center justify-center text-white text-xs font-bold shrink-0">
              {getInitials(selectedClient.displayName)}
            </div>
            <span className="max-w-[120px] truncate font-medium">
              {selectedClient.displayName}
            </span>
            <XMarkIcon
              className="w-3.5 h-3.5 text-cyan-500 hover:text-red-500 shrink-0"
              onClick={handleClear}
            />
          </>
        ) : (
          <>
            <UserCircleIcon className="w-5 h-5 text-gray-400 shrink-0" />
            <span className="text-gray-500 dark:text-gray-400 text-xs">
              {loadingClients ? 'Loading...' : 'Select Client'}
            </span>
            <ChevronDownIcon className={`w-3.5 h-3.5 text-gray-400 shrink-0 transition-transform ${open ? 'rotate-180' : ''}`} />
          </>
        )}
      </button>

      {/* Dropdown */}
      {open && (
        <div className="absolute right-0 mt-2 w-80 max-h-[420px] flex flex-col rounded-2xl border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-900 shadow-2xl z-50 overflow-hidden">
          {/* Search Header */}
          <div className="p-3 border-b border-gray-100 dark:border-gray-800">
            <div className="flex items-center gap-2 px-3 py-2 bg-gray-50 dark:bg-gray-800 rounded-lg">
              <MagnifyingGlassIcon className="w-4 h-4 text-gray-400 shrink-0" />
              <input
                autoFocus
                type="text"
                placeholder="Search clients..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                className="flex-1 bg-transparent text-sm text-gray-700 dark:text-gray-300 outline-none placeholder-gray-400"
              />
              {search && (
                <button onClick={() => setSearch('')}>
                  <XMarkIcon className="w-4 h-4 text-gray-400 hover:text-gray-600" />
                </button>
              )}
            </div>
            {selectedClient && (
              <button
                onClick={handleClear}
                className="mt-2 w-full text-xs text-red-500 hover:text-red-700 dark:hover:text-red-400 py-1 text-center rounded hover:bg-red-50 dark:hover:bg-red-900/10 transition-colors"
              >
                Clear selection
              </button>
            )}
          </div>

          {/* Client List */}
          <div className="overflow-y-auto flex-1">
            {loadingClients ? (
              <div className="flex items-center justify-center py-8 gap-2">
                <Spinner className="h-5 w-5" color="cyan" />
                <Typography variant="small" className="text-gray-500">
                  Loading clients...
                </Typography>
              </div>
            ) : filtered.length === 0 ? (
              <div className="py-8 text-center">
                <UserCircleIcon className="w-10 h-10 mx-auto text-gray-300 dark:text-gray-600 mb-2" />
                <Typography variant="small" className="text-gray-500">
                  {search ? 'No results found' : 'No clients available'}
                </Typography>
              </div>
            ) : (
              <div className="divide-y divide-gray-100 dark:divide-gray-800">
                {filtered.map((client) => {
                  const isSelected =
                    selectedClient?.id === client.id ||
                    selectedClient?.userPrincipalName === client.userPrincipalName;
                  return (
                    <button
                      key={client.id || client.userPrincipalName}
                      onClick={() => handleSelect(client)}
                      className={`w-full flex items-start gap-3 px-4 py-3 text-left transition-colors hover:bg-gray-50 dark:hover:bg-gray-800/50 ${
                        isSelected ? 'bg-cyan-50 dark:bg-cyan-900/10' : ''
                      }`}
                    >
                      {/* Avatar */}
                      <div
                        className={`w-9 h-9 rounded-full flex items-center justify-center text-white text-xs font-bold shrink-0 ${
                          isSelected ? 'bg-cyan-500' : 'bg-gray-400 dark:bg-gray-600'
                        }`}
                      >
                        {getInitials(client.displayName)}
                      </div>

                      {/* Info */}
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center gap-2 flex-wrap">
                          <Typography
                            variant="small"
                            className="font-semibold text-gray-900 dark:text-white text-xs leading-tight"
                          >
                            {client.displayName}
                          </Typography>
                          <StatusBadge enabled={client.accountEnabled} />
                          {client.appRole && <RoleChip role={client.appRole} />}
                        </div>
                        <Typography
                          variant="small"
                          className="text-[11px] text-gray-500 dark:text-gray-400 truncate mt-0.5"
                        >
                          {client.mail || client.userPrincipalName}
                        </Typography>
                        {client.department && (
                          <Typography
                            variant="small"
                            className="text-[10px] text-gray-400 dark:text-gray-500 truncate"
                          >
                            {client.department}
                          </Typography>
                        )}
                      </div>

                      {isSelected && (
                        <CheckCircleIcon className="w-4 h-4 text-cyan-500 shrink-0 mt-1" />
                      )}
                    </button>
                  );
                })}
              </div>
            )}
          </div>

          {/* Footer count */}
          <div className="px-4 py-2 border-t border-gray-100 dark:border-gray-800 bg-gray-50 dark:bg-gray-800/50">
            <Typography variant="small" className="text-[11px] text-gray-400 text-center">
              {filtered.length} of {adClients.length} clients
            </Typography>
          </div>
        </div>
      )}
    </div>
  );
}

export default ClientSwitcher;
