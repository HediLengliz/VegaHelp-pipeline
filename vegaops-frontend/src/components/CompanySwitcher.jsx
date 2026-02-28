import React, { useState, useEffect, useRef } from 'react';
import { Typography, Spinner } from '@material-tailwind/react';
import {
  BuildingOfficeIcon,
  MagnifyingGlassIcon,
  XMarkIcon,
  ChevronDownIcon,
  CheckCircleIcon,
} from '@heroicons/react/24/solid';
import { useCompany } from '@/contexts/CompanyContext';

function getInitials(name) {
  if (!name) return '?';
  return name
    .split(' ')
    .map((w) => w[0])
    .join('')
    .slice(0, 2)
    .toUpperCase();
}

function StatusDot({ status }) {
  const isActive = status === 'ACTIVE';
  return (
    <span
      className={`inline-block w-2 h-2 rounded-full ${
        isActive ? 'bg-green-500' : 'bg-gray-400'
      }`}
      title={isActive ? 'Active' : 'Inactive'}
    />
  );
}

export function CompanySwitcher() {
  const {
    selectedCompany,
    setSelectedCompany,
    clearCompany,
    companies,
    loadingCompanies,
    isPrivilegedRole,
  } = useCompany();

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

  // Only render for privileged roles
  if (!isPrivilegedRole) return null;

  const filtered = companies.filter((c) => {
    if (!search) return true;
    const q = search.toLowerCase();
    return (
      c.displayName?.toLowerCase().includes(q) ||
      c.name?.toLowerCase().includes(q) ||
      c.domain?.toLowerCase().includes(q)
    );
  });

  const handleSelect = (company) => {
    setSelectedCompany(company);
    setOpen(false);
    setSearch('');
  };

  const handleClear = (e) => {
    e.stopPropagation();
    clearCompany();
    setOpen(false);
  };

  return (
    <div ref={containerRef} className="relative">
      {/* Trigger Button */}
      <button
        onClick={() => setOpen((o) => !o)}
        className={`flex items-center gap-2 px-3 py-2 rounded-xl border transition-all duration-200 text-sm
          ${
            selectedCompany
              ? 'border-cyan-300 bg-cyan-50 text-cyan-800 dark:border-cyan-700 dark:bg-cyan-900/20 dark:text-cyan-300'
              : 'border-gray-200 bg-white text-gray-600 dark:border-gray-700 dark:bg-gray-800 dark:text-gray-300'
          }
          hover:border-cyan-400 hover:bg-cyan-50 dark:hover:border-cyan-600 dark:hover:bg-cyan-900/10`}
      >
        {selectedCompany ? (
          <>
            <div className="w-6 h-6 rounded-lg bg-cyan-500 flex items-center justify-center text-white text-[10px] font-bold shrink-0">
              {getInitials(selectedCompany.displayName)}
            </div>
            <span className="hidden sm:inline max-w-[100px] truncate font-medium text-xs">
              {selectedCompany.displayName}
            </span>
            <XMarkIcon
              className="w-3.5 h-3.5 text-cyan-500 hover:text-red-500 shrink-0 transition-colors"
              onClick={handleClear}
            />
          </>
        ) : (
          <>
            <BuildingOfficeIcon className="w-5 h-5 text-gray-400 shrink-0" />
            <span className="hidden sm:inline text-gray-500 dark:text-gray-400 text-xs whitespace-nowrap">
              {loadingCompanies ? 'Loading...' : 'All Companies'}
            </span>
            <ChevronDownIcon
              className={`w-3.5 h-3.5 text-gray-400 shrink-0 transition-transform duration-200 ${
                open ? 'rotate-180' : ''
              }`}
            />
          </>
        )}
      </button>

      {/* Dropdown */}
      {open && (
        <div className="absolute right-0 mt-2 w-64 sm:w-72 max-h-[400px] flex flex-col rounded-2xl border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-900 shadow-2xl z-50 overflow-hidden" style={{ maxWidth: 'calc(100vw - 1rem)' }}>
          {/* Search */}
          <div className="p-3 border-b border-gray-100 dark:border-gray-800">
            <div className="flex items-center gap-2 px-3 py-2 bg-gray-50 dark:bg-gray-800 rounded-lg">
              <MagnifyingGlassIcon className="w-4 h-4 text-gray-400 shrink-0" />
              <input
                autoFocus
                type="text"
                placeholder="Search companies..."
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
            {selectedCompany && (
              <button
                onClick={handleClear}
                className="mt-2 w-full text-xs text-red-500 hover:text-red-700 dark:hover:text-red-400 py-1 rounded hover:bg-red-50 dark:hover:bg-red-900/10 transition-colors"
              >
                Clear selection
              </button>
            )}
          </div>

          {/* Company List */}
          <div className="overflow-y-auto flex-1">
            {loadingCompanies ? (
              <div className="flex items-center justify-center py-8 gap-2">
                <Spinner className="h-5 w-5" color="cyan" />
                <Typography variant="small" className="text-gray-500">
                  Loading companies...
                </Typography>
              </div>
            ) : filtered.length === 0 ? (
              <div className="py-8 text-center">
                <BuildingOfficeIcon className="w-10 h-10 mx-auto text-gray-300 dark:text-gray-600 mb-2" />
                <Typography variant="small" className="text-gray-500">
                  {search ? 'No results found' : 'No companies available'}
                </Typography>
              </div>
            ) : (
              <div className="divide-y divide-gray-100 dark:divide-gray-800">
                {filtered.map((company) => {
                  const isSelected = selectedCompany?.id === company.id;
                  return (
                    <button
                      key={company.id}
                      onClick={() => handleSelect(company)}
                      className={`w-full flex items-center gap-3 px-4 py-3 text-left transition-colors hover:bg-gray-50 dark:hover:bg-gray-800/50 ${
                        isSelected ? 'bg-cyan-50 dark:bg-cyan-900/10' : ''
                      }`}
                    >
                      {/* Company Avatar */}
                      <div
                        className={`w-9 h-9 rounded-xl flex items-center justify-center text-white text-xs font-bold shrink-0 ${
                          isSelected
                            ? 'bg-cyan-500'
                            : 'bg-gradient-to-br from-gray-500 to-gray-600 dark:from-gray-600 dark:to-gray-700'
                        }`}
                      >
                        {getInitials(company.displayName)}
                      </div>

                      {/* Info */}
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center gap-1.5">
                          <StatusDot status={company.status} />
                          <Typography
                            variant="small"
                            className="font-semibold text-gray-900 dark:text-white text-xs leading-tight truncate"
                          >
                            {company.displayName}
                          </Typography>
                        </div>
                        {company.domain && (
                          <Typography
                            variant="small"
                            className="text-[11px] text-gray-500 dark:text-gray-400 truncate mt-0.5"
                          >
                            {company.domain}
                          </Typography>
                        )}
                        <Typography
                          variant="small"
                          className="text-[10px] text-gray-400 dark:text-gray-500 mt-0.5"
                        >
                          {company.userCount} {company.userCount === 1 ? 'user' : 'users'}
                        </Typography>
                      </div>

                      {isSelected && (
                        <CheckCircleIcon className="w-4 h-4 text-cyan-500 shrink-0" />
                      )}
                    </button>
                  );
                })}
              </div>
            )}
          </div>

          {/* Footer */}
          <div className="px-4 py-2 border-t border-gray-100 dark:border-gray-800 bg-gray-50 dark:bg-gray-800/50">
            <Typography
              variant="small"
              className="text-[11px] text-gray-400 text-center"
            >
              {filtered.length} of {companies.length}{' '}
              {companies.length === 1 ? 'company' : 'companies'}
            </Typography>
          </div>
        </div>
      )}
    </div>
  );
}

export default CompanySwitcher;
