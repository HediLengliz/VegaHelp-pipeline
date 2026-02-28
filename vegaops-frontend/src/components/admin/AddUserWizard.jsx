import React, { useState, useEffect } from 'react';
import {
  CloudIcon,
  ServerIcon,
  CheckCircleIcon,
  XCircleIcon,
  UserPlusIcon,
  ChevronRightIcon,
  ChevronLeftIcon,
} from '@heroicons/react/24/solid';
import { adUserService } from '@/services/adUserService';
import { identityService } from '@/services/identityService';

// ─── Lightweight Modal (no Framer Motion / no portal) ─────────────────────────
function Modal({ open, onClose, children }) {
  if (!open) return null;
  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4"
      style={{ background: 'rgba(0,0,0,0.45)' }}
      onClick={onClose}
    >
      <div
        className="bg-white dark:bg-gray-900 rounded-2xl shadow-2xl w-full max-w-lg max-h-[92vh] flex flex-col overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        {children}
      </div>
    </div>
  );
}

// ─── Azure AD password complexity helper ──────────────────────────────────────
// Azure AD requires: 8+ chars AND at least 3 of: uppercase, lowercase, digit, special
function checkPasswordComplexity(password) {
  if (!password || password.length < 8) return false;
  const checks = [
    /[A-Z]/.test(password),
    /[a-z]/.test(password),
    /[0-9]/.test(password),
    /[^A-Za-z0-9]/.test(password),
  ];
  return checks.filter(Boolean).length >= 3;
}

function PasswordRequirements({ password }) {
  const reqs = [
    { label: 'At least 8 characters', met: password.length >= 8 },
    { label: 'Uppercase (A–Z)', met: /[A-Z]/.test(password) },
    { label: 'Lowercase (a–z)', met: /[a-z]/.test(password) },
    { label: 'Number (0–9)', met: /[0-9]/.test(password) },
    { label: 'Special char (!@#$…)', met: /[^A-Za-z0-9]/.test(password) },
  ];
  const metCount = reqs.filter((r) => r.met).length;
  return (
    <div className="mt-2 p-2.5 rounded-lg bg-gray-50 dark:bg-gray-800 border border-gray-200 dark:border-gray-700">
      <p className="text-[10px] font-semibold text-gray-500 dark:text-gray-400 mb-1.5">
        Azure AD requires 8+ chars + 3 of 4 complexity rules ({metCount}/5 met)
      </p>
      <div className="grid grid-cols-2 gap-1">
        {reqs.map(({ label, met }) => (
          <div
            key={label}
            className={`flex items-center gap-1 text-[10px] ${met ? 'text-green-600 dark:text-green-400' : 'text-gray-400'}`}
          >
            <span>{met ? '✓' : '○'}</span>
            <span>{label}</span>
          </div>
        ))}
      </div>
    </div>
  );
}

// ─── Step Indicator ──────────────────────────────────────────────────────────
function StepIndicator({ currentStep, steps }) {
  return (
    <div className="flex items-center justify-between mb-6 px-2">
      {steps.map((label, idx) => {
        const stepNum = idx + 1;
        const active = stepNum === currentStep;
        const done = stepNum < currentStep;
        return (
          <React.Fragment key={label}>
            <div className="flex flex-col items-center gap-1">
              <div
                className={`w-8 h-8 rounded-full flex items-center justify-center text-sm font-bold transition-colors
                  ${done ? 'bg-green-500 text-white' : active ? 'bg-cyan-500 text-white' : 'bg-gray-200 dark:bg-gray-700 text-gray-500 dark:text-gray-400'}`}
              >
                {done ? <CheckCircleIcon className="w-5 h-5" /> : stepNum}
              </div>
              <span className={`text-[10px] font-medium ${active ? 'text-cyan-600 dark:text-cyan-400' : 'text-gray-400'}`}>
                {label}
              </span>
            </div>
            {idx < steps.length - 1 && (
              <div className={`flex-1 h-0.5 mx-2 ${done ? 'bg-green-400' : 'bg-gray-200 dark:bg-gray-700'}`} />
            )}
          </React.Fragment>
        );
      })}
    </div>
  );
}

// ─── Step 1: Environment ─────────────────────────────────────────────────────
function EnvironmentStep({ value, onChange }) {
  const options = [
    { key: 'AZURE_AD', label: 'Azure AD', desc: 'Cloud-only via Microsoft Graph API', icon: CloudIcon, color: 'cyan' },
    { key: 'ON_PREMISES', label: 'On-Premises', desc: 'Traditional AD on Windows Server DC', icon: ServerIcon, color: 'blue' },
    {
      key: 'HYBRID',
      label: 'Hybrid',
      desc: 'Both Azure AD and on-premises synced',
      icon: ({ className }) => (
        <span className={className} style={{ display: 'flex', gap: 2 }}>
          <CloudIcon className="w-4 h-4" />
          <ServerIcon className="w-4 h-4" />
        </span>
      ),
      color: 'purple',
    },
  ];

  return (
    <div className="space-y-3">
      <p className="font-semibold text-gray-900 dark:text-white text-sm">Select Environment</p>
      <p className="text-gray-500 dark:text-gray-400 text-xs">Where should this user account be created?</p>
      <div className="grid gap-3 mt-4">
        {options.map(({ key, label, desc, icon: Icon, color }) => {
          const selected = value === key;
          return (
            <button
              key={key}
              type="button"
              onClick={() => onChange(key)}
              className={`flex items-center gap-4 p-4 rounded-xl border-2 text-left transition-all duration-150 w-full
                ${selected
                  ? `border-${color}-400 bg-${color}-50 dark:bg-${color}-900/10`
                  : 'border-gray-200 dark:border-gray-700 hover:border-gray-300 dark:hover:border-gray-600'
                }`}
            >
              <div className={`w-10 h-10 rounded-lg flex items-center justify-center ${selected ? `bg-${color}-100 dark:bg-${color}-900/20` : 'bg-gray-100 dark:bg-gray-800'}`}>
                <Icon className={`w-5 h-5 ${selected ? `text-${color}-500` : 'text-gray-400'}`} />
              </div>
              <div>
                <p className={`text-sm font-semibold ${selected ? `text-${color}-700 dark:text-${color}-300` : 'text-gray-900 dark:text-white'}`}>{label}</p>
                <p className="text-xs text-gray-500 dark:text-gray-400">{desc}</p>
              </div>
              {selected && <CheckCircleIcon className={`w-5 h-5 ml-auto text-${color}-500`} />}
            </button>
          );
        })}
      </div>
    </div>
  );
}

// ─── Step 2: User Details ────────────────────────────────────────────────────
function UserDetailsStep({ data, onChange, environmentType, tenantDomain }) {
  const isOnPrem = environmentType === 'ON_PREMISES';
  const isHybrid = environmentType === 'HYBRID';
  const isAzure = !isOnPrem;

  const usernamePreview = isAzure && data.username
    ? `${data.username.trim().toLowerCase().replace(/\s+/g, '.')}@${tenantDomain}`
    : '';

  const inputCls = 'w-full px-3 py-2 text-sm border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-800 text-gray-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-cyan-500';

  return (
    <div className="space-y-4">
      <p className="font-semibold text-gray-900 dark:text-white text-sm">User Details</p>

      <div className="grid grid-cols-2 gap-3">
        <div>
          <label className="block text-xs font-medium text-gray-700 dark:text-gray-300 mb-1">First Name *</label>
          <input type="text" value={data.firstName || ''} onChange={(e) => onChange('firstName', e.target.value)} placeholder="Alice" className={inputCls} />
        </div>
        <div>
          <label className="block text-xs font-medium text-gray-700 dark:text-gray-300 mb-1">Last Name *</label>
          <input type="text" value={data.lastName || ''} onChange={(e) => onChange('lastName', e.target.value)} placeholder="Johnson" className={inputCls} />
        </div>
      </div>

      <div>
        <label className="block text-xs font-medium text-gray-700 dark:text-gray-300 mb-1">Display Name *</label>
        <input type="text" value={data.displayName || ''} onChange={(e) => onChange('displayName', e.target.value)} placeholder="Alice Johnson" className={inputCls} />
      </div>

      {/* Azure AD / Hybrid — split UPN into username + auto-appended @tenantDomain */}
      {isAzure && (
        <div>
          <label className="block text-xs font-medium text-gray-700 dark:text-gray-300 mb-1">
            Username * <span className="text-gray-400 font-normal">(builds Azure AD UPN)</span>
          </label>
          <input
            type="text"
            value={data.username || ''}
            onChange={(e) => onChange('username', e.target.value)}
            placeholder="alice.johnson"
            className={inputCls}
          />
          {usernamePreview && (
            <p className="text-cyan-600 dark:text-cyan-400 text-xs mt-1 font-mono">UPN: {usernamePreview}</p>
          )}
        </div>
      )}

      {/* On-prem / Hybrid fields */}
      {(isOnPrem || isHybrid) && (
        <>
          <div>
            <label className="block text-xs font-medium text-gray-700 dark:text-gray-300 mb-1">
              SAM Account Name{isOnPrem ? ' *' : ''}
            </label>
            <input type="text" value={data.samAccountName || ''} onChange={(e) => onChange('samAccountName', e.target.value)} className={inputCls} />
          </div>
          <div>
            <label className="block text-xs font-medium text-gray-700 dark:text-gray-300 mb-1">OU Path</label>
            <input type="text" value={data.ouPath || ''} onChange={(e) => onChange('ouPath', e.target.value)} placeholder="OU=Staff,DC=company,DC=local" className={inputCls} />
          </div>
        </>
      )}

      <div className="grid grid-cols-2 gap-3">
        <div>
          <label className="block text-xs font-medium text-gray-700 dark:text-gray-300 mb-1">Department</label>
          <input type="text" value={data.department || ''} onChange={(e) => onChange('department', e.target.value)} placeholder="Engineering" className={inputCls} />
        </div>
        <div>
          <label className="block text-xs font-medium text-gray-700 dark:text-gray-300 mb-1">Job Title</label>
          <input type="text" value={data.jobTitle || ''} onChange={(e) => onChange('jobTitle', e.target.value)} placeholder="IT Specialist" className={inputCls} />
        </div>
      </div>

      <div>
        <label className="block text-xs font-medium text-gray-700 dark:text-gray-300 mb-1">Temporary Password *</label>
        <input
          type="password"
          value={data.password || ''}
          onChange={(e) => onChange('password', e.target.value)}
          placeholder="Must meet Azure AD complexity rules"
          className={inputCls}
        />
        {data.password && <PasswordRequirements password={data.password} />}
      </div>

      <label className="flex items-center gap-2 cursor-pointer select-none">
        <input
          type="checkbox"
          checked={data.forceChangePasswordNextSignIn !== false}
          onChange={(e) => onChange('forceChangePasswordNextSignIn', e.target.checked)}
          className="w-4 h-4 rounded border-gray-300 accent-cyan-600"
        />
        <span className="text-xs text-gray-700 dark:text-gray-300">Require password change on first login</span>
      </label>
    </div>
  );
}

// ─── Step 3: App Role ────────────────────────────────────────────────────────
function AppRoleStep({ value, onChange }) {
  const roles = [
    {
      key: 'USER',
      label: 'End User',
      desc: 'Standard company employee. Can create tickets, view their own device, and use the self-service AI assistant. No admin access.',
      color: 'green',
    },
    {
      key: 'IT_SUPPORT',
      label: 'IT Support',
      desc: 'Can view and manage assets, unlock accounts, reset passwords, and handle tickets across companies.',
      color: 'cyan',
    },
    {
      key: 'ADMIN',
      label: 'Administrator',
      desc: 'Full access to all management features including user creation, role management, and system config.',
      color: 'red',
    },
  ];

  return (
    <div className="space-y-3">
      <p className="font-semibold text-gray-900 dark:text-white text-sm">Assign App Role</p>
      <p className="text-gray-500 dark:text-gray-400 text-xs">This controls what the user can do inside the VegaOps application.</p>
      <div className="grid gap-3 mt-4">
        {roles.map(({ key, label, desc, color }) => {
          const selected = value === key;
          return (
            <button
              key={key}
              type="button"
              onClick={() => onChange(key)}
              className={`flex items-start gap-4 p-4 rounded-xl border-2 text-left transition-all w-full
                ${selected
                  ? `border-${color}-400 bg-${color}-50 dark:bg-${color}-900/10`
                  : 'border-gray-200 dark:border-gray-700 hover:border-gray-300'
                }`}
            >
              <div className="flex-1">
                <p className={`text-sm font-semibold ${selected ? `text-${color}-700 dark:text-${color}-300` : 'text-gray-900 dark:text-white'}`}>{label}</p>
                <p className="text-xs text-gray-500 dark:text-gray-400 mt-1">{desc}</p>
              </div>
              {selected && <CheckCircleIcon className={`w-5 h-5 mt-0.5 text-${color}-500`} />}
            </button>
          );
        })}
      </div>
    </div>
  );
}

// ─── Step 4: Review & Create ─────────────────────────────────────────────────
function ReviewStep({ form, tenantDomain }) {
  const mailNickname = (form.username || '').trim().toLowerCase().replace(/\s+/g, '.');
  const upn = form.environmentType !== 'ON_PREMISES' && mailNickname
    ? `${mailNickname}@${tenantDomain}`
    : '—';

  const rows = [
    ['Environment', form.environmentType],
    ['Display Name', form.displayName],
    ['UPN / Email', upn],
    ['First Name', form.firstName],
    ['Last Name', form.lastName],
    ['Department', form.department],
    ['Job Title', form.jobTitle],
    ['App Role', form.appRole],
    ['Force Password Change', form.forceChangePasswordNextSignIn ? 'Yes' : 'No'],
    ...(form.samAccountName ? [['SAM Account', form.samAccountName]] : []),
    ...(form.ouPath ? [['OU Path', form.ouPath]] : []),
  ].filter(([, v]) => v);

  return (
    <div className="space-y-4">
      <p className="font-semibold text-gray-900 dark:text-white text-sm">Review & Create</p>
      <div className="bg-gray-50 dark:bg-gray-800 rounded-xl p-4 space-y-2">
        {rows.map(([label, val]) => (
          <div key={label} className="flex justify-between items-center text-sm py-1 border-b border-gray-100 dark:border-gray-700 last:border-0">
            <span className="text-gray-500 dark:text-gray-400">{label}</span>
            <span className="font-medium text-gray-900 dark:text-white max-w-[60%] text-right truncate">{val}</span>
          </div>
        ))}
      </div>
      <div className="p-3 rounded-xl bg-amber-50 dark:bg-amber-900/10 border border-amber-200 dark:border-amber-800">
        <p className="text-xs text-amber-800 dark:text-amber-400">
          The temporary password will not be shown after creation. Copy it before sharing with the user.
        </p>
      </div>
    </div>
  );
}

// ─── Main Wizard ─────────────────────────────────────────────────────────────
const STEPS = ['Environment', 'Details', 'Role', 'Review'];

const DEFAULT_FORM = {
  environmentType: 'AZURE_AD',
  displayName: '',
  username: '',          // UPN is built as username@tenantDomain before submit
  firstName: '',
  lastName: '',
  password: '',
  forceChangePasswordNextSignIn: true,
  department: '',
  jobTitle: '',
  appRole: 'USER',
  accountEnabled: true,
  samAccountName: '',
  ouPath: '',
};

export function AddUserWizard({ open, onClose, onSuccess, companyId = null, companyName = null }) {
  const [step, setStep] = useState(1);
  // Company users default to USER role; standalone creation defaults to IT_SUPPORT
  const [form, setForm] = useState({ ...DEFAULT_FORM, appRole: companyId ? 'USER' : 'IT_SUPPORT' });
  const [submitting, setSubmitting] = useState(false);
  const [result, setResult] = useState(null); // { success, message }
  const [tenantDomain, setTenantDomain] = useState('veganext.com');

  // Fetch verified Azure AD tenant domain when wizard opens
  useEffect(() => {
    if (open) {
      identityService.getTenantDomain()
        .then((d) => { if (d) setTenantDomain(d); })
        .catch(() => {}); // keep default
    }
  }, [open]);

  const updateField = (name, value) => setForm((prev) => ({ ...prev, [name]: value }));

  const canAdvance = () => {
    if (step === 1) return !!form.environmentType;
    if (step === 2) {
      const needsUpn = form.environmentType !== 'ON_PREMISES';
      const hasUpn = !needsUpn || form.username.trim();
      return !!(form.displayName.trim() && form.firstName.trim() && checkPasswordComplexity(form.password) && hasUpn);
    }
    if (step === 3) return !!form.appRole;
    return true;
  };

  const handleNext = () => { if (step < 4) setStep((s) => s + 1); };
  const handleBack = () => { if (step > 1) setStep((s) => s - 1); };

  const handleCreate = async () => {
    setSubmitting(true);
    setResult(null);
    try {
      const mailNickname = (form.username || '').trim().toLowerCase().replace(/\s+/g, '.');
      const upn = form.environmentType !== 'ON_PREMISES'
        ? `${mailNickname}@${tenantDomain}`
        : undefined;

      const payload = {
        ...form,
        userPrincipalName: upn,
        mailNickname,
        ...(companyId ? { companyId } : {}),
      };
      // Remove blank optional fields
      Object.keys(payload).forEach((k) => { if (payload[k] === '') delete payload[k]; });

      const response = await adUserService.createFullUser(payload);
      const data = response?.data;
      const success = data?.success !== false;
      setResult({ success, message: data?.message || (success ? 'User created successfully.' : 'Creation failed.') });
      if (success && onSuccess) onSuccess();
    } catch (err) {
      const msg = err.response?.data?.message || err.message || 'An error occurred.';
      setResult({ success: false, message: msg });
    } finally {
      setSubmitting(false);
    }
  };

  const handleClose = () => {
    if (submitting) return;
    setStep(1);
    setForm({ ...DEFAULT_FORM, appRole: companyId ? 'USER' : 'IT_SUPPORT' });
    setResult(null);
    onClose();
  };

  return (
    <Modal open={open} onClose={handleClose}>
      {/* Header */}
      <div className="flex items-center gap-3 px-6 pt-5 pb-4 border-b border-gray-100 dark:border-gray-800 shrink-0">
        <UserPlusIcon className="w-6 h-6 text-cyan-500" />
        <div>
          <span className="text-base font-bold text-gray-900 dark:text-white">Add Staff User</span>
          {companyName && (
            <p className="text-xs text-cyan-600 dark:text-cyan-400 mt-0.5">
              Adding to: {companyName}
            </p>
          )}
        </div>
      </div>

      {/* Body */}
      <div className="px-6 pt-4 pb-2 overflow-y-auto flex-1">
        {result ? (
          <div className="flex flex-col items-center gap-4 py-4">
            {result.success ? (
              <CheckCircleIcon className="w-16 h-16 text-green-500" />
            ) : (
              <XCircleIcon className="w-16 h-16 text-red-500" />
            )}
            <p className={`font-semibold text-base ${result.success ? 'text-green-600' : 'text-red-600'}`}>
              {result.success ? 'User Created!' : 'Creation Failed'}
            </p>
            <p className="text-sm text-center text-gray-600 dark:text-gray-300 max-w-sm">
              {result.message}
            </p>
          </div>
        ) : (
          <>
            <StepIndicator currentStep={step} steps={STEPS} />

            {step === 1 && (
              <EnvironmentStep value={form.environmentType} onChange={(v) => updateField('environmentType', v)} />
            )}
            {step === 2 && (
              <UserDetailsStep
                data={form}
                onChange={updateField}
                environmentType={form.environmentType}
                tenantDomain={tenantDomain}
              />
            )}
            {step === 3 && (
              <AppRoleStep value={form.appRole} onChange={(v) => updateField('appRole', v)} />
            )}
            {step === 4 && <ReviewStep form={form} tenantDomain={tenantDomain} />}
          </>
        )}
      </div>

      {/* Footer */}
      <div className="flex justify-between gap-3 px-6 py-4 border-t border-gray-100 dark:border-gray-800 shrink-0">
        {result ? (
          <button
            onClick={handleClose}
            className={`flex items-center gap-2 px-4 py-2 text-sm font-medium rounded-lg text-white transition-colors ${result.success ? 'bg-green-600 hover:bg-green-700' : 'bg-red-600 hover:bg-red-700'}`}
          >
            <CheckCircleIcon className="w-4 h-4" />
            {result.success ? 'Done' : 'Close'}
          </button>
        ) : (
          <>
            <button
              onClick={step === 1 ? handleClose : handleBack}
              disabled={submitting}
              className="flex items-center gap-1 px-4 py-2 text-sm font-medium text-gray-600 dark:text-gray-400 hover:bg-gray-100 dark:hover:bg-gray-800 rounded-lg transition-colors disabled:opacity-50"
            >
              {step === 1 ? 'Cancel' : (
                <>
                  <ChevronLeftIcon className="w-4 h-4" />
                  Back
                </>
              )}
            </button>

            {step < 4 ? (
              <button
                onClick={handleNext}
                disabled={!canAdvance()}
                className="flex items-center gap-1 px-4 py-2 text-sm font-medium bg-cyan-600 hover:bg-cyan-700 disabled:opacity-50 text-white rounded-lg transition-colors"
              >
                Next
                <ChevronRightIcon className="w-4 h-4" />
              </button>
            ) : (
              <button
                onClick={handleCreate}
                disabled={submitting}
                className="flex items-center gap-2 px-4 py-2 text-sm font-medium bg-cyan-600 hover:bg-cyan-700 disabled:opacity-60 text-white rounded-lg transition-colors"
              >
                {submitting ? (
                  <>
                    <span className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                    Creating...
                  </>
                ) : (
                  <>
                    <UserPlusIcon className="w-4 h-4" />
                    Create User
                  </>
                )}
              </button>
            )}
          </>
        )}
      </div>
    </Modal>
  );
}

export default AddUserWizard;
