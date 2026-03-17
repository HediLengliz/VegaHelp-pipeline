import React, { useState, useEffect, useCallback, useMemo, useRef } from "react";
import { Typography, Spinner } from "@material-tailwind/react";
import {
  LinkIcon,
  BuildingOfficeIcon,
  UserGroupIcon,
  UsersIcon,
  MagnifyingGlassIcon,
  CheckCircleIcon,
  XMarkIcon,
  ArrowPathIcon,
  ExclamationTriangleIcon,
  ChevronDownIcon,
  CloudArrowUpIcon,
} from "@heroicons/react/24/solid";
import api from "@/services/api";
import { companyService } from "@/services/companyService";
import { userService } from "@/services/authService";
import { toast } from "react-hot-toast";

// ── Helpers ───────────────────────────────────────────────────────────────────
const soApi = {
  getClients:              ()         => api.get("/superops/cache/clients").then(r => r.data),
  getRequesters:           (clientId) => api.get(`/superops/cache/requesters${clientId ? `?clientId=${clientId}` : ""}`).then(r => r.data),
  getTechnicians:          ()         => api.get("/superops/technicians?pageSize=200").then(r => r.data),
  getMappings:             ()         => api.get("/superops/companies/mappings").then(r => r.data),
  getUserMappings:         (type)     => api.get(`/superops/user-mappings${type ? `?type=${type}` : ""}`).then(r => r.data),
  saveCompanyMap:          (body)     => api.post("/superops/company-mapping", body).then(r => r.data),
  saveUserMap:             (body)     => api.post("/superops/user-mappings", body).then(r => r.data),
  deleteUserMap:           (id)       => api.delete(`/superops/user-mappings/${id}`).then(r => r.data),
  syncCache:               ()         => api.post("/superops/cache/sync").then(r => r.data),
  syncCompanies:           ()         => api.post("/superops/companies/sync").then(r => r.data),
  syncCompaniesWithUsers:  ()         => api.post("/superops/companies/sync-with-users").then(r => r.data),
};

// ── Sub-components ────────────────────────────────────────────────────────────

function TabBtn({ id, active, icon: Icon, label, count }) {
  return (
    <button
      onClick={id}
      className={`flex items-center gap-2 px-5 py-2.5 rounded-xl text-sm font-semibold transition-all ${
        active
          ? "bg-white dark:bg-gray-700 shadow-sm text-[#1a6386] dark:text-blue-400"
          : "text-gray-500 hover:text-gray-800 dark:text-gray-400 dark:hover:text-white"
      }`}
    >
      <Icon className="h-4 w-4" />
      {label}
      {count != null && (
        <span className={`px-1.5 py-0.5 rounded-full text-[10px] font-bold ${
          active ? "bg-[#1a6386] text-white" : "bg-gray-200 dark:bg-gray-700 text-gray-600 dark:text-gray-300"
        }`}>{count}</span>
      )}
    </button>
  );
}

function SearchInput({ value, onChange, placeholder }) {
  return (
    <div className="relative">
      <MagnifyingGlassIcon className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-gray-400 pointer-events-none" />
      <input
        type="text"
        value={value}
        onChange={e => onChange(e.target.value)}
        placeholder={placeholder}
        className="w-full pl-9 pr-3 py-2 text-sm rounded-xl border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800 text-gray-900 dark:text-white placeholder-gray-400 outline-none focus:border-[#207ba7] transition-colors"
      />
    </div>
  );
}

function Card({ children, className = "" }) {
  return (
    <div className={`bg-white dark:bg-gray-900 rounded-2xl border border-gray-100 dark:border-gray-700 shadow-sm ${className}`}>
      {children}
    </div>
  );
}

function MappedBadge({ label }) {
  return (
    <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-semibold bg-green-50 text-green-700 dark:bg-green-900/20 dark:text-green-400">
      <CheckCircleIcon className="h-3 w-3" /> {label || "Linked"}
    </span>
  );
}

function UnmappedBadge() {
  return (
    <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-semibold bg-gray-100 text-gray-500 dark:bg-gray-700 dark:text-gray-400">
      Not linked
    </span>
  );
}

// ── User Selector Dropdown ────────────────────────────────────────────────────
function UserSelector({ vegaOpsUsers, value, onChange, placeholder = "Select VegaOps user" }) {
  const [open, setOpen] = useState(false);
  const [q, setQ] = useState("");

  const filtered = useMemo(() =>
    vegaOpsUsers.filter(u =>
      (u.username || "").toLowerCase().includes(q.toLowerCase()) ||
      (u.email    || "").toLowerCase().includes(q.toLowerCase()) ||
      (`${u.firstName} ${u.lastName}`).toLowerCase().includes(q.toLowerCase())
    ), [vegaOpsUsers, q]);

  const selected = vegaOpsUsers.find(u => u.id === value);

  return (
    <div className="relative">
      <button
        type="button"
        onClick={() => setOpen(o => !o)}
        className="w-full flex items-center justify-between px-3 py-2 text-sm rounded-xl border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800 text-gray-900 dark:text-white outline-none hover:border-[#207ba7] transition-colors"
      >
        <span className={selected ? "text-gray-900 dark:text-white" : "text-gray-400"}>
          {selected ? `${selected.firstName || ""} ${selected.lastName || ""} (${selected.username || selected.email})`.trim() : placeholder}
        </span>
        <ChevronDownIcon className="h-4 w-4 text-gray-400 shrink-0" />
      </button>

      {open && (
        <div className="absolute z-30 top-full mt-1 left-0 right-0 bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-xl shadow-xl overflow-hidden">
          <div className="p-2">
            <input
              autoFocus
              type="text"
              value={q}
              onChange={e => setQ(e.target.value)}
              placeholder="Search…"
              className="w-full px-3 py-1.5 text-sm rounded-lg border border-gray-200 dark:border-gray-700 bg-gray-50 dark:bg-gray-900 text-gray-900 dark:text-white outline-none"
            />
          </div>
          <div className="max-h-48 overflow-y-auto">
            <button
              onClick={() => { onChange(null); setOpen(false); setQ(""); }}
              className="w-full px-3 py-2 text-left text-sm text-gray-400 hover:bg-gray-50 dark:hover:bg-gray-700 transition-colors"
            >
              — Unlink —
            </button>
            {filtered.map(u => (
              <button
                key={u.id}
                onClick={() => { onChange(u); setOpen(false); setQ(""); }}
                className="w-full px-3 py-2 text-left text-sm hover:bg-gray-50 dark:hover:bg-gray-700 transition-colors"
              >
                <span className="font-semibold text-gray-900 dark:text-white">{u.firstName} {u.lastName}</span>
                <span className="text-gray-400 ml-2 text-xs">{u.username || u.email}</span>
              </button>
            ))}
            {filtered.length === 0 && <p className="px-3 py-2 text-sm text-gray-400">No results</p>}
          </div>
        </div>
      )}
    </div>
  );
}

// ── COMPANIES TAB ─────────────────────────────────────────────────────────────
function CompaniesTab({ vegaOpsCompanies, soClients, companyMappings, onRefresh, saving }) {
  const [q, setQ] = useState("");
  const [linkingId, setLinkingId] = useState(null);

  const mappingByVegaId = useMemo(() => {
    const m = {};
    (companyMappings || []).forEach(cm => { if (cm.vegaOpsCompanyId) m[cm.vegaOpsCompanyId] = cm; });
    return m;
  }, [companyMappings]);

  const soClientByAccountId = useMemo(() => {
    const m = {};
    (soClients || []).forEach(c => { m[c.accountId || c.clientId] = c; });
    return m;
  }, [soClients]);

  const filtered = useMemo(() =>
    (vegaOpsCompanies || []).filter(c =>
      (c.displayName || "").toLowerCase().includes(q.toLowerCase()) ||
      (c.domain || "").toLowerCase().includes(q.toLowerCase())
    ), [vegaOpsCompanies, q]);

  const handleLink = async (company, soClientId) => {
    const soClient = soClientByAccountId[soClientId];
    setLinkingId(company.id);
    try {
      await soApi.saveCompanyMap({
        vegaOpsCompanyId:   company.id,
        vegaOpsCompanyName: company.displayName,
        superOpsClientId:   soClientId,
        superOpsClientName: soClient?.name || soClient?.clientName || soClientId,
      });
      toast.success(`${company.displayName} linked to SuperOps`);
      onRefresh();
    } catch {
      toast.error("Failed to save company link");
    } finally {
      setLinkingId(null);
    }
  };

  const linkedCount = Object.keys(mappingByVegaId).filter(id => mappingByVegaId[id]?.superOpsClientId).length;

  return (
    <div className="space-y-4">
      {/* Stats bar */}
      <div className="grid grid-cols-3 gap-4">
        {[
          { label: "VegaOps Companies", value: vegaOpsCompanies.length, color: "blue" },
          { label: "SuperOps Clients",  value: soClients.length,        color: "violet" },
          { label: "Linked",            value: linkedCount,             color: "green" },
        ].map(({ label, value, color }) => (
          <Card key={label} className="p-4 text-center">
            <p className={`text-2xl font-extrabold text-${color}-600 dark:text-${color}-400`}>{value}</p>
            <p className="text-xs text-gray-500 mt-0.5">{label}</p>
          </Card>
        ))}
      </div>

      <SearchInput value={q} onChange={setQ} placeholder="Search companies…" />

      <div className="space-y-3">
        {filtered.map(company => {
          const mapping = mappingByVegaId[company.id];
          const isLinked = !!mapping?.superOpsClientId;
          const isLinking = linkingId === company.id;
          const initials = (company.displayName || "?").split(" ").map(w => w[0]).join("").slice(0, 2).toUpperCase();

          return (
            <Card key={company.id} className="p-5">
              <div className="flex items-start gap-4 flex-wrap">
                {/* VegaOps company */}
                <div className="flex items-center gap-3 flex-1 min-w-[200px]">
                  <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-cyan-500 to-blue-600 flex items-center justify-center text-white font-bold text-xs shrink-0">
                    {initials}
                  </div>
                  <div>
                    <p className="text-sm font-bold text-gray-900 dark:text-white">{company.displayName}</p>
                    {company.domain && <p className="text-xs text-gray-400">{company.domain}</p>}
                    <p className="text-xs text-gray-400">{company.userCount || 0} users</p>
                  </div>
                </div>

                {/* Link arrow */}
                <div className="flex items-center self-center">
                  <LinkIcon className={`h-4 w-4 ${isLinked ? "text-green-500" : "text-gray-300 dark:text-gray-600"}`} />
                </div>

                {/* SuperOps side */}
                <div className="flex-1 min-w-[200px]">
                  {isLinked ? (
                    <div className="flex items-center gap-2 flex-wrap">
                      <div className="flex items-center gap-2 px-3 py-2 rounded-xl bg-violet-50 dark:bg-violet-900/20 border border-violet-200 dark:border-violet-800">
                        <BuildingOfficeIcon className="h-4 w-4 text-violet-500 shrink-0" />
                        <div>
                          <p className="text-xs font-bold text-violet-800 dark:text-violet-300">{mapping.superOpsClientName || mapping.superOpsClientId}</p>
                          <p className="text-[10px] text-violet-500 font-mono">{mapping.superOpsClientId}</p>
                        </div>
                      </div>
                      <MappedBadge />
                    </div>
                  ) : (
                    <div className="flex items-center gap-2">
                      <select
                        onChange={e => e.target.value && handleLink(company, e.target.value)}
                        defaultValue=""
                        disabled={isLinking}
                        className="flex-1 px-3 py-2 text-sm rounded-xl border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800 text-gray-900 dark:text-white outline-none focus:border-violet-400 disabled:opacity-50"
                      >
                        <option value="">— Select SuperOps client —</option>
                        {soClients.map(c => (
                          <option key={c.accountId || c.clientId} value={c.accountId || c.clientId}>
                            {c.name || c.clientName}
                          </option>
                        ))}
                      </select>
                      {isLinking && <Spinner className="h-4 w-4 text-violet-500" />}
                      <UnmappedBadge />
                    </div>
                  )}
                </div>

                {/* Re-link button for already linked */}
                {isLinked && (
                  <div className="self-center">
                    <select
                      onChange={e => e.target.value && handleLink(company, e.target.value)}
                      value=""
                      disabled={isLinking}
                      className="px-2 py-1.5 text-xs rounded-lg border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800 text-gray-500 outline-none hover:border-violet-400 disabled:opacity-50"
                    >
                      <option value="">Change…</option>
                      {soClients.map(c => (
                        <option key={c.accountId || c.clientId} value={c.accountId || c.clientId}>
                          {c.name || c.clientName}
                        </option>
                      ))}
                    </select>
                  </div>
                )}
              </div>
            </Card>
          );
        })}

        {filtered.length === 0 && (
          <div className="py-12 text-center text-gray-400">
            <BuildingOfficeIcon className="h-10 w-10 mx-auto mb-2 opacity-30" />
            <p className="text-sm">No companies found</p>
          </div>
        )}
      </div>
    </div>
  );
}

// ── TECHNICIANS TAB ───────────────────────────────────────────────────────────
function TechniciansTab({ vegaOpsUsers, userMappings, onRefresh }) {
  const [soTechs, setSoTechs]   = useState([]);
  const [loading, setLoading]   = useState(true);
  const [q, setQ]               = useState("");
  const [savingId, setSavingId] = useState(null);

  useEffect(() => {
    soApi.getTechnicians()
      .then(res => setSoTechs(res?.technicians || res || []))
      .catch(() => setSoTechs([]))
      .finally(() => setLoading(false));
  }, []);

  const mappingBySoId = useMemo(() => {
    const m = {};
    (userMappings || [])
      .filter(um => um.mappingType === "TECHNICIAN")
      .forEach(um => { m[um.superOpsUserId] = um; });
    return m;
  }, [userMappings]);

  const itSupportUsers = useMemo(() =>
    (vegaOpsUsers || []).filter(u =>
      ["IT_SUPPORT", "IT_ADMIN", "ADMIN", "SUPERADMIN"].includes(u.role)
    ), [vegaOpsUsers]);

  const filtered = useMemo(() =>
    soTechs.filter(t =>
      `${t.firstName || ""} ${t.lastName || ""} ${t.email || ""}`.toLowerCase().includes(q.toLowerCase())
    ), [soTechs, q]);

  const handleLink = async (tech, vegaOpsUser) => {
    setSavingId(tech.userId);
    try {
      if (!vegaOpsUser) {
        // Unlink
        await soApi.deleteUserMap(tech.userId);
        toast.success(`Unlinked ${tech.firstName} ${tech.lastName}`);
      } else {
        await soApi.saveUserMap({
          superOpsUserId:   tech.userId,
          superOpsFirstName: tech.firstName,
          superOpsLastName:  tech.lastName,
          superOpsEmail:     tech.email,
          vegaOpsUserId:    vegaOpsUser.id,
          vegaOpsUsername:  vegaOpsUser.username || vegaOpsUser.email,
          vegaOpsEmail:     vegaOpsUser.email,
          mappingType:      "TECHNICIAN",
        });
        toast.success(`${tech.firstName} ${tech.lastName} linked to ${vegaOpsUser.firstName} ${vegaOpsUser.lastName}`);
      }
      onRefresh("technician");
    } catch {
      toast.error("Failed to save technician link");
    } finally {
      setSavingId(null);
    }
  };

  const linkedCount = Object.keys(mappingBySoId).length;

  return (
    <div className="space-y-4">
      <div className="grid grid-cols-3 gap-4">
        {[
          { label: "SuperOps Technicians", value: soTechs.length,     color: "blue" },
          { label: "VegaOps IT Staff",     value: itSupportUsers.length, color: "cyan" },
          { label: "Linked",               value: linkedCount,         color: "green" },
        ].map(({ label, value, color }) => (
          <Card key={label} className="p-4 text-center">
            <p className={`text-2xl font-extrabold text-${color}-600 dark:text-${color}-400`}>{value}</p>
            <p className="text-xs text-gray-500 mt-0.5">{label}</p>
          </Card>
        ))}
      </div>

      <SearchInput value={q} onChange={setQ} placeholder="Search technicians…" />

      {loading ? (
        <div className="py-10 flex justify-center"><Spinner className="h-6 w-6 text-[#1a6386]" /></div>
      ) : (
        <div className="space-y-3">
          {filtered.map(tech => {
            const mapping = mappingBySoId[tech.userId];
            const isSaving = savingId === tech.userId;
            return (
              <Card key={tech.userId} className="p-5">
                <div className="flex items-center gap-4 flex-wrap">
                  {/* SuperOps technician */}
                  <div className="flex items-center gap-3 flex-1 min-w-[200px]">
                    <div className="w-9 h-9 rounded-full bg-gradient-to-br from-indigo-400 to-purple-500 flex items-center justify-center text-white text-xs font-bold shrink-0">
                      {(tech.firstName?.[0] || "?")}{ (tech.lastName?.[0] || "")}
                    </div>
                    <div>
                      <p className="text-sm font-bold text-gray-900 dark:text-white">{tech.firstName} {tech.lastName}</p>
                      <p className="text-xs text-gray-400">{tech.email}</p>
                      <p className="text-[10px] text-gray-300 font-mono">{tech.userId}</p>
                    </div>
                  </div>

                  <LinkIcon className={`h-4 w-4 shrink-0 ${mapping ? "text-green-500" : "text-gray-300 dark:text-gray-600"}`} />

                  {/* VegaOps user selector */}
                  <div className="flex-1 min-w-[220px] flex items-center gap-2">
                    {isSaving ? (
                      <Spinner className="h-4 w-4 text-[#1a6386]" />
                    ) : (
                      <UserSelector
                        vegaOpsUsers={itSupportUsers}
                        value={mapping?.vegaOpsUserId}
                        onChange={user => handleLink(tech, user)}
                        placeholder="Link to IT Support user…"
                      />
                    )}
                    {mapping ? <MappedBadge label={mapping.vegaOpsUsername} /> : <UnmappedBadge />}
                  </div>
                </div>
              </Card>
            );
          })}
          {filtered.length === 0 && (
            <div className="py-12 text-center text-gray-400">
              <UserGroupIcon className="h-10 w-10 mx-auto mb-2 opacity-30" />
              <p className="text-sm">{soTechs.length === 0 ? "No technicians loaded from SuperOps" : "No results"}</p>
            </div>
          )}
        </div>
      )}
    </div>
  );
}

// ── REQUESTERS TAB ────────────────────────────────────────────────────────────
function RequestersTab({ vegaOpsUsers, userMappings, soClients, onRefresh }) {
  const [selectedClient, setSelectedClient] = useState("");
  const [requesters, setRequesters]         = useState([]);
  const [loading, setLoading]               = useState(false);
  const [q, setQ]                           = useState("");
  const [savingId, setSavingId]             = useState(null);

  useEffect(() => {
    if (!selectedClient) return;
    setLoading(true);
    soApi.getRequesters(selectedClient)
      .then(res => setRequesters(Array.isArray(res) ? res : []))
      .catch(() => setRequesters([]))
      .finally(() => setLoading(false));
  }, [selectedClient]);

  const mappingBySoId = useMemo(() => {
    const m = {};
    (userMappings || [])
      .filter(um => um.mappingType === "REQUESTER")
      .forEach(um => { m[um.superOpsUserId] = um; });
    return m;
  }, [userMappings]);

  const filtered = useMemo(() =>
    requesters.filter(r =>
      `${r.firstName || ""} ${r.lastName || ""} ${r.email || ""}`.toLowerCase().includes(q.toLowerCase())
    ), [requesters, q]);

  const handleLink = async (requester, vegaOpsUser) => {
    setSavingId(requester.userId);
    try {
      if (!vegaOpsUser) {
        await soApi.deleteUserMap(requester.userId);
        toast.success(`Unlinked ${requester.firstName} ${requester.lastName}`);
      } else {
        await soApi.saveUserMap({
          superOpsUserId:    requester.userId,
          superOpsFirstName: requester.firstName,
          superOpsLastName:  requester.lastName,
          superOpsEmail:     requester.email,
          vegaOpsUserId:     vegaOpsUser.id,
          vegaOpsUsername:   vegaOpsUser.username || vegaOpsUser.email,
          vegaOpsEmail:      vegaOpsUser.email,
          mappingType:       "REQUESTER",
          superOpsClientId:  selectedClient,
        });
        toast.success(`${requester.firstName} linked to ${vegaOpsUser.firstName} ${vegaOpsUser.lastName}`);
      }
      onRefresh("requester");
    } catch {
      toast.error("Failed to save requester link");
    } finally {
      setSavingId(null);
    }
  };

  const linkedCount = Object.values(mappingBySoId).filter(m => !selectedClient || m.superOpsClientId === selectedClient).length;

  return (
    <div className="space-y-4">
      {/* Client selector */}
      <Card className="p-4">
        <div className="flex items-center gap-3 flex-wrap">
          <BuildingOfficeIcon className="h-4 w-4 text-gray-400 shrink-0" />
          <Typography className="text-sm font-semibold text-gray-700 dark:text-gray-300 shrink-0">SuperOps Client:</Typography>
          <select
            value={selectedClient}
            onChange={e => { setSelectedClient(e.target.value); setQ(""); }}
            className="flex-1 min-w-[200px] px-3 py-2 text-sm rounded-xl border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800 text-gray-900 dark:text-white outline-none focus:border-[#207ba7]"
          >
            <option value="">— Select a SuperOps client to load requesters —</option>
            {soClients.map(c => (
              <option key={c.accountId || c.clientId} value={c.accountId || c.clientId}>
                {c.name || c.clientName}
              </option>
            ))}
          </select>
        </div>
      </Card>

      {selectedClient && (
        <>
          <div className="grid grid-cols-3 gap-4">
            {[
              { label: "Requesters",       value: requesters.length, color: "blue" },
              { label: "VegaOps Users",    value: vegaOpsUsers.length, color: "cyan" },
              { label: "Linked",           value: linkedCount,       color: "green" },
            ].map(({ label, value, color }) => (
              <Card key={label} className="p-4 text-center">
                <p className={`text-2xl font-extrabold text-${color}-600 dark:text-${color}-400`}>{value}</p>
                <p className="text-xs text-gray-500 mt-0.5">{label}</p>
              </Card>
            ))}
          </div>

          <SearchInput value={q} onChange={setQ} placeholder="Search requesters…" />

          {loading ? (
            <div className="py-10 flex justify-center"><Spinner className="h-6 w-6 text-[#1a6386]" /></div>
          ) : (
            <div className="space-y-3">
              {filtered.map(req => {
                const mapping = mappingBySoId[req.userId];
                const isSaving = savingId === req.userId;
                return (
                  <Card key={req.userId} className="p-5">
                    <div className="flex items-center gap-4 flex-wrap">
                      <div className="flex items-center gap-3 flex-1 min-w-[200px]">
                        <div className="w-9 h-9 rounded-full bg-gradient-to-br from-teal-400 to-cyan-500 flex items-center justify-center text-white text-xs font-bold shrink-0">
                          {(req.firstName?.[0] || "?")}{(req.lastName?.[0] || "")}
                        </div>
                        <div>
                          <p className="text-sm font-bold text-gray-900 dark:text-white">{req.firstName} {req.lastName}</p>
                          <p className="text-xs text-gray-400">{req.email}</p>
                          <p className="text-[10px] text-gray-300 font-mono">{req.userId}</p>
                        </div>
                      </div>

                      <LinkIcon className={`h-4 w-4 shrink-0 ${mapping ? "text-green-500" : "text-gray-300 dark:text-gray-600"}`} />

                      <div className="flex-1 min-w-[220px] flex items-center gap-2">
                        {isSaving ? (
                          <Spinner className="h-4 w-4 text-[#1a6386]" />
                        ) : (
                          <UserSelector
                            vegaOpsUsers={vegaOpsUsers}
                            value={mapping?.vegaOpsUserId}
                            onChange={user => handleLink(req, user)}
                            placeholder="Link to VegaOps user…"
                          />
                        )}
                        {mapping ? <MappedBadge label={mapping.vegaOpsUsername} /> : <UnmappedBadge />}
                      </div>
                    </div>
                  </Card>
                );
              })}
              {filtered.length === 0 && !loading && (
                <div className="py-12 text-center text-gray-400">
                  <UsersIcon className="h-10 w-10 mx-auto mb-2 opacity-30" />
                  <p className="text-sm">{requesters.length === 0 ? "No requesters found for this client" : "No results"}</p>
                </div>
              )}
            </div>
          )}
        </>
      )}
    </div>
  );
}

// ── MAIN PAGE ─────────────────────────────────────────────────────────────────
export function SuperOpsSync() {
  const [tab, setTab]                   = useState("companies");
  const [vegaOpsCompanies, setVegaOpsCompanies] = useState([]);
  const [vegaOpsUsers, setVegaOpsUsers] = useState([]);
  const [soClients, setSoClients]       = useState([]);
  const [companyMappings, setCompanyMappings] = useState([]);
  const [userMappings, setUserMappings] = useState([]);
  const [loading, setLoading]           = useState(true);
  const [syncing, setSyncing]           = useState(false);
  const [pushing, setPushing]           = useState(false);
  const [pushResult, setPushResult]     = useState(null); // result summary to display

  const loadAll = useCallback(async () => {
    setLoading(true);
    try {
      const [companies, users, clients, cMappings, uMappings] = await Promise.allSettled([
        companyService.listCompanies().then(r => r.data || []),
        userService.getAllUsers(0, 500).then(r => {
          const d = r?.data || r;
          return Array.isArray(d) ? d : (d?.content || []);
        }),
        soApi.getClients().then(r => Array.isArray(r) ? r : []),
        soApi.getMappings().then(r => Array.isArray(r) ? r : []),
        soApi.getUserMappings().then(r => Array.isArray(r) ? r : []),
      ]);

      setVegaOpsCompanies(companies.value || []);
      setVegaOpsUsers(users.value || []);
      setSoClients(clients.value || []);
      setCompanyMappings(cMappings.value || []);
      setUserMappings(uMappings.value || []);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { loadAll(); }, [loadAll]);

  const handleRefresh = useCallback((type) => {
    if (type === "technician" || type === "requester") {
      soApi.getUserMappings().then(r => setUserMappings(Array.isArray(r) ? r : [])).catch(() => {});
    } else {
      soApi.getMappings().then(r => setCompanyMappings(Array.isArray(r) ? r : [])).catch(() => {});
    }
  }, []);

  const handleSyncCache = async () => {
    setSyncing(true);
    try {
      await soApi.syncCache(); // returns 202 immediately; sync runs in background
      toast.success("Cache sync started — reloading data in 30 seconds…");
      // Give the backend time to complete the multi-client sync before reloading
      setTimeout(async () => {
        try { await loadAll(); } catch { /* best-effort */ }
        setSyncing(false);
      }, 30000);
    } catch {
      toast.error("Sync failed — check SuperOps integration status");
      setSyncing(false);
    }
  };

  const handlePushToSuperOps = async () => {
    setPushing(true);
    setPushResult(null);
    try {
      const result = await soApi.syncCompaniesWithUsers();
      setPushResult(result);
      const created = result.usersCreated ?? 0;
      const skipped = result.usersSkipped ?? 0;
      const cs = result.companySyncResult || {};
      toast.success(
        `Push complete — ${cs.created ?? 0} companies created, ${cs.linked ?? 0} linked, ${created} users created`
      );
      await loadAll();
    } catch (err) {
      toast.error("Push failed — " + (err?.response?.data?.message || err.message || "unknown error"));
    } finally {
      setPushing(false);
    }
  };

  const techMappings    = useMemo(() => userMappings.filter(m => m.mappingType === "TECHNICIAN"), [userMappings]);
  const reqMappings     = useMemo(() => userMappings.filter(m => m.mappingType === "REQUESTER"),  [userMappings]);
  const linkedCompanies = useMemo(() => companyMappings.filter(m => m.superOpsClientId).length,   [companyMappings]);

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-[60vh] gap-3">
        <Spinner className="h-6 w-6 text-[#1a6386]" />
        <Typography className="text-gray-500">Loading SuperOps data…</Typography>
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-6 pb-10">
      {/* Header */}
      <div className="flex items-start justify-between gap-4 flex-wrap">
        <div>
          <Typography variant="h4" className="font-bold text-gray-900 dark:text-white">
            SuperOps Integration
          </Typography>
          <Typography variant="small" className="text-gray-500 dark:text-gray-400 mt-0.5">
            Link VegaOps companies, technicians and users with SuperOps portal
          </Typography>
        </div>
        <div className="flex items-center gap-2 flex-wrap">
          {/* Pull: SuperOps → VegaOps cache */}
          <button
            onClick={handleSyncCache}
            disabled={syncing || pushing}
            className="flex items-center gap-2 px-4 py-2 rounded-xl bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 hover:border-[#207ba7] text-gray-700 dark:text-gray-200 text-sm font-semibold transition-colors disabled:opacity-60 shadow-sm"
          >
            <ArrowPathIcon className={`h-4 w-4 ${syncing ? "animate-spin" : ""}`} />
            {syncing ? "Syncing… (30s)" : "Pull from SuperOps"}
          </button>
          {/* Push: VegaOps companies + users → SuperOps */}
          <button
            onClick={handlePushToSuperOps}
            disabled={syncing || pushing}
            className="flex items-center gap-2 px-4 py-2 rounded-xl bg-[#1a6386] hover:bg-[#165370] text-white text-sm font-semibold transition-colors disabled:opacity-60 shadow-sm"
          >
            <CloudArrowUpIcon className={`h-4 w-4 ${pushing ? "animate-pulse" : ""}`} />
            {pushing ? "Pushing…" : "Push Companies & Users to SuperOps"}
          </button>
        </div>
      </div>

      {/* Push result summary */}
      {pushResult && (
        <div className="flex items-start gap-3 p-4 rounded-2xl bg-green-50 dark:bg-green-900/10 border border-green-200 dark:border-green-800">
          <CheckCircleIcon className="h-5 w-5 text-green-500 shrink-0 mt-0.5" />
          <div className="flex-1">
            <p className="text-sm font-semibold text-green-800 dark:text-green-300">Push complete</p>
            <div className="flex flex-wrap gap-3 mt-1.5">
              {[
                { label: "Companies created", value: pushResult.companySyncResult?.created ?? 0 },
                { label: "Companies linked",  value: pushResult.companySyncResult?.linked  ?? 0 },
                { label: "Companies skipped", value: pushResult.companySyncResult?.skipped ?? 0 },
                { label: "Users created",     value: pushResult.usersCreated  ?? 0 },
                { label: "Users skipped",     value: pushResult.usersSkipped  ?? 0 },
                { label: "Users failed",      value: pushResult.usersFailed   ?? 0, warn: true },
              ].map(({ label, value, warn }) => (
                <span key={label} className={`px-2.5 py-1 rounded-full text-xs font-semibold ${
                  warn && value > 0
                    ? "bg-amber-100 text-amber-700 dark:bg-amber-900/20 dark:text-amber-400"
                    : "bg-green-100 text-green-700 dark:bg-green-900/20 dark:text-green-400"
                }`}>
                  {value} {label}
                </span>
              ))}
            </div>
          </div>
          <button onClick={() => setPushResult(null)}>
            <XMarkIcon className="h-4 w-4 text-green-600 hover:text-green-800 dark:text-green-400" />
          </button>
        </div>
      )}

      {/* Status banner when SuperOps has no clients */}
      {soClients.length === 0 && (
        <div className="flex items-center gap-3 p-4 rounded-2xl bg-amber-50 dark:bg-amber-900/10 border border-amber-200 dark:border-amber-800">
          <ExclamationTriangleIcon className="h-5 w-5 text-amber-500 shrink-0" />
          <div>
            <p className="text-sm font-semibold text-amber-800 dark:text-amber-300">No SuperOps clients loaded</p>
            <p className="text-xs text-amber-600 dark:text-amber-400">
              Click "Sync from SuperOps" above to pull the latest clients, technicians and requesters from SuperOps.
            </p>
          </div>
        </div>
      )}

      {/* Tabs */}
      <div className="flex gap-1 p-1 bg-gray-100 dark:bg-gray-800 rounded-xl w-fit">
        <TabBtn id={() => setTab("companies")}  active={tab === "companies"}  icon={BuildingOfficeIcon} label="Companies"   count={linkedCompanies + "/" + vegaOpsCompanies.length} />
        <TabBtn id={() => setTab("technicians")} active={tab === "technicians"} icon={UserGroupIcon}     label="Technicians" count={techMappings.length} />
        <TabBtn id={() => setTab("requesters")} active={tab === "requesters"} icon={UsersIcon}          label="Requesters"  count={reqMappings.length} />
      </div>

      {/* Tab content */}
      {tab === "companies" && (
        <CompaniesTab
          vegaOpsCompanies={vegaOpsCompanies}
          soClients={soClients}
          companyMappings={companyMappings}
          onRefresh={() => handleRefresh("company")}
          saving={syncing}
        />
      )}
      {tab === "technicians" && (
        <TechniciansTab
          vegaOpsUsers={vegaOpsUsers}
          userMappings={techMappings}
          onRefresh={handleRefresh}
        />
      )}
      {tab === "requesters" && (
        <RequestersTab
          vegaOpsUsers={vegaOpsUsers}
          userMappings={reqMappings}
          soClients={soClients}
          onRefresh={handleRefresh}
        />
      )}
    </div>
  );
}

export default SuperOpsSync;
