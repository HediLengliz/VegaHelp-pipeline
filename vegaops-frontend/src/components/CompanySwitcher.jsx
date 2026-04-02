import React, { useState, useEffect, useRef } from "react";
import { Typography, Spinner } from "@material-tailwind/react";
import {
  BuildingOfficeIcon,
  MagnifyingGlassIcon,
  XMarkIcon,
  ChevronDownIcon,
  CheckCircleIcon,
} from "@heroicons/react/24/solid";
import { useCompany } from "@/contexts/CompanyContext";

function getInitials(name) {
  if (!name) return "?";
  return name
    .split(" ")
    .map((w) => w[0])
    .join("")
    .slice(0, 2)
    .toUpperCase();
}

function StatusDot({ status }) {
  const isActive = status === "ACTIVE";
  return (
    <span
      className={`inline-block h-2 w-2 rounded-full ${
        isActive ? "bg-green-500" : "bg-gray-400"
      }`}
      title={isActive ? "Active" : "Inactive"}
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
    setSearch("");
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
        className={`flex items-center gap-2 rounded-xl border px-3 py-2 text-sm transition-all duration-200
          ${
            selectedCompany
              ? "border-cyan-300 bg-cyan-50 text-cyan-800 dark:border-cyan-700 dark:bg-cyan-900/20 dark:text-cyan-300"
              : "border-gray-200 bg-white text-gray-600 dark:border-gray-700 dark:bg-gray-800 dark:text-gray-300"
          }
          hover:border-cyan-400 hover:bg-cyan-50 dark:hover:border-cyan-600 dark:hover:bg-cyan-900/10`}
      >
        {selectedCompany ? (
          <>
            <div className="flex h-6 w-6 shrink-0 items-center justify-center rounded-lg bg-cyan-500 text-[10px] font-bold text-white">
              {getInitials(selectedCompany.displayName)}
            </div>
            <span className="hidden max-w-[100px] truncate text-xs font-medium sm:inline">
              {selectedCompany.displayName}
            </span>
            <XMarkIcon
              className="h-3.5 w-3.5 shrink-0 text-cyan-500 transition-colors hover:text-red-500"
              onClick={handleClear}
            />
          </>
        ) : (
          <>
            <BuildingOfficeIcon className="h-5 w-5 shrink-0 text-gray-400" />
            <span className="hidden whitespace-nowrap text-xs text-gray-500 dark:text-gray-400 sm:inline">
              {loadingCompanies ? "Loading..." : "All Companies"}
            </span>
            <ChevronDownIcon
              className={`h-3.5 w-3.5 shrink-0 text-gray-400 transition-transform duration-200 ${
                open ? "rotate-180" : ""
              }`}
            />
          </>
        )}
      </button>

      {/* Dropdown */}
      {open && (
        <div
          className="absolute right-0 z-50 mt-2 flex max-h-[400px] w-64 flex-col overflow-hidden rounded-2xl border border-gray-200 bg-white shadow-2xl dark:border-gray-700 dark:bg-gray-900 sm:w-72"
          style={{ maxWidth: "calc(100vw - 1rem)" }}
        >
          {/* Search */}
          <div className="border-b border-gray-100 p-3 dark:border-gray-800">
            <div className="flex items-center gap-2 rounded-lg bg-gray-50 px-3 py-2 dark:bg-gray-800">
              <MagnifyingGlassIcon className="h-4 w-4 shrink-0 text-gray-400" />
              <input
                autoFocus
                type="text"
                placeholder="Search companies..."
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
            {selectedCompany && (
              <button
                onClick={handleClear}
                className="mt-2 w-full rounded py-1 text-xs text-red-500 transition-colors hover:bg-red-50 hover:text-red-700 dark:hover:bg-red-900/10 dark:hover:text-red-400"
              >
                Clear selection
              </button>
            )}
          </div>

          {/* Company List */}
          <div className="flex-1 overflow-y-auto">
            {loadingCompanies ? (
              <div className="flex items-center justify-center gap-2 py-8">
                <Spinner className="h-5 w-5" color="cyan" />
                <Typography variant="small" className="text-gray-500">
                  Loading companies...
                </Typography>
              </div>
            ) : filtered.length === 0 ? (
              <div className="py-8 text-center">
                <BuildingOfficeIcon className="mx-auto mb-2 h-10 w-10 text-gray-300 dark:text-gray-600" />
                <Typography variant="small" className="text-gray-500">
                  {search ? "No results found" : "No companies available"}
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
                      className={`flex w-full items-center gap-3 px-4 py-3 text-left transition-colors hover:bg-gray-50 dark:hover:bg-gray-800/50 ${
                        isSelected ? "bg-cyan-50 dark:bg-cyan-900/10" : ""
                      }`}
                    >
                      {/* Company Avatar */}
                      <div
                        className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-xl text-xs font-bold text-white ${
                          isSelected
                            ? "bg-cyan-500"
                            : "bg-gradient-to-br from-gray-500 to-gray-600 dark:from-gray-600 dark:to-gray-700"
                        }`}
                      >
                        {getInitials(company.displayName)}
                      </div>

                      {/* Info */}
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center gap-1.5">
                          <StatusDot status={company.status} />
                          <Typography
                            variant="small"
                            className="truncate text-xs font-semibold leading-tight text-gray-900 dark:text-white"
                          >
                            {company.displayName}
                          </Typography>
                        </div>
                        {company.domain && (
                          <Typography
                            variant="small"
                            className="mt-0.5 truncate text-[11px] text-gray-500 dark:text-gray-400"
                          >
                            {company.domain}
                          </Typography>
                        )}
                        <Typography
                          variant="small"
                          className="mt-0.5 text-[10px] text-gray-400 dark:text-gray-500"
                        >
                          {company.userCount}{" "}
                          {company.userCount === 1 ? "user" : "users"}
                        </Typography>
                      </div>

                      {isSelected && (
                        <CheckCircleIcon className="h-4 w-4 shrink-0 text-cyan-500" />
                      )}
                    </button>
                  );
                })}
              </div>
            )}
          </div>

          {/* Footer */}
          <div className="border-t border-gray-100 bg-gray-50 px-4 py-2 dark:border-gray-800 dark:bg-gray-800/50">
            <Typography
              variant="small"
              className="text-center text-[11px] text-gray-400"
            >
              {filtered.length} of {companies.length}{" "}
              {companies.length === 1 ? "company" : "companies"}
            </Typography>
          </div>
        </div>
      )}
    </div>
  );
}

export default CompanySwitcher;
