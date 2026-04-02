import React, { useState } from "react";
import {
  Input,
  Button,
  Card,
  CardBody,
  CardHeader,
  Alert,
  Spinner,
  Typography,
  Chip,
} from "@material-tailwind/react";
import {
  CheckCircleIcon,
  XCircleIcon,
  ExclamationTriangleIcon,
} from "@heroicons/react/24/solid";
import { useUsers } from "@/hooks/useUsers";
import { useAssets } from "@/hooks/useAssets";

// ─── Lightweight Modal (no Framer Motion / no animation lag) ──────────────────
function Modal({ open, onClose, size = "sm", children }) {
  if (!open) return null;
  const widths = {
    xs: "max-w-sm",
    sm: "max-w-md",
    md: "max-w-lg",
    xl: "max-w-4xl",
  };
  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4"
      style={{ background: "rgba(0,0,0,0.50)" }}
      onClick={onClose}
    >
      <div
        className={`w-full rounded-2xl bg-white shadow-2xl dark:bg-gray-900 ${widths[size] || widths.sm} flex max-h-[90vh] flex-col overflow-hidden`}
        onClick={(e) => e.stopPropagation()}
      >
        {children}
      </div>
    </div>
  );
}

/**
 * LinkAdDialog - Dialog for linking a user to an AD account
 */
export function LinkAdDialog({ open, onClose, userId, username, onSuccess }) {
  const [adUsername, setAdUsername] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const { linkAdAccount } = useUsers();

  const handleLink = async () => {
    if (!adUsername.trim()) {
      setError("Please enter the AD username");
      return;
    }
    setLoading(true);
    setError("");
    try {
      const result = await linkAdAccount(userId, adUsername, username);
      if (result.success) {
        onSuccess?.();
        setAdUsername("");
        onClose();
      } else {
        setError(result.error || "Failed to link AD account");
      }
    } catch (err) {
      setError(err.message || "Error linking AD account");
    } finally {
      setLoading(false);
    }
  };

  return (
    <Modal open={open} onClose={onClose} size="sm">
      <div className="shrink-0 border-b border-gray-100 px-6 pb-4 pt-5 dark:border-gray-800">
        <span className="text-base font-bold text-gray-900 dark:text-white">
          Link AD Account
        </span>
      </div>
      <div className="flex flex-col gap-4 overflow-y-auto px-6 py-4">
        {error && (
          <div className="flex items-start gap-3 rounded-lg border border-red-200 bg-red-50 p-3 dark:border-red-800 dark:bg-red-900/20">
            <ExclamationTriangleIcon className="mt-0.5 h-4 w-4 shrink-0 text-red-500" />
            <span className="text-sm text-red-700 dark:text-red-400">
              {error}
            </span>
          </div>
        )}
        <div>
          <label className="mb-1 block text-sm font-medium text-gray-700 dark:text-gray-300">
            AD Username
          </label>
          <Input
            type="text"
            placeholder="e.g., john.doe or john.doe@company.com"
            value={adUsername}
            onChange={(e) => setAdUsername(e.target.value)}
            disabled={loading}
            crossOrigin
          />
          <p className="mt-1 text-xs text-gray-500 dark:text-gray-400">
            VegaOps User: <strong>{username}</strong>
          </p>
        </div>
      </div>
      <div className="flex shrink-0 items-center justify-end gap-2 border-t border-gray-100 px-6 py-4 dark:border-gray-800">
        <button
          onClick={onClose}
          disabled={loading}
          className="rounded-lg px-4 py-2 text-sm font-medium text-gray-600 transition-colors hover:bg-gray-100 disabled:opacity-50 dark:hover:bg-gray-800"
        >
          Cancel
        </button>
        <button
          onClick={handleLink}
          disabled={loading || !adUsername.trim()}
          className="flex items-center gap-2 rounded-lg bg-cyan-600 px-4 py-2 text-sm font-medium text-white transition-colors hover:bg-cyan-700 disabled:opacity-60"
        >
          {loading ? (
            <span className="h-3.5 w-3.5 animate-spin rounded-full border-2 border-white/30 border-t-white" />
          ) : (
            <CheckCircleIcon className="h-4 w-4" />
          )}
          {loading ? "Linking..." : "Link Account"}
        </button>
      </div>
    </Modal>
  );
}

/**
 * UnlinkAdDialog - Dialog for unlinking a user from their AD account
 */
export function UnlinkAdDialog({
  open,
  onClose,
  userId,
  username,
  adUsername,
  onSuccess,
}) {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const { unlinkAdAccount } = useUsers();

  const handleUnlink = async () => {
    setLoading(true);
    setError("");
    try {
      const result = await unlinkAdAccount(userId, username);
      if (result.success) {
        onSuccess?.();
        onClose();
      } else setError(result.error || "Failed to unlink AD account");
    } catch (err) {
      setError(err.message || "Error unlinking AD account");
    } finally {
      setLoading(false);
    }
  };

  return (
    <Modal open={open} onClose={onClose} size="sm">
      <div className="shrink-0 border-b border-gray-100 px-6 pb-4 pt-5 dark:border-gray-800">
        <span className="text-base font-bold text-orange-600">
          Unlink AD Account
        </span>
      </div>
      <div className="flex flex-col gap-4 overflow-y-auto px-6 py-4">
        {error && (
          <div className="flex items-start gap-3 rounded-lg border border-red-200 bg-red-50 p-3 dark:border-red-800 dark:bg-red-900/20">
            <ExclamationTriangleIcon className="mt-0.5 h-4 w-4 shrink-0 text-red-500" />
            <span className="text-sm text-red-700 dark:text-red-400">
              {error}
            </span>
          </div>
        )}
        <div className="flex items-start gap-3 rounded-lg border border-orange-200 bg-orange-50 p-3 dark:border-orange-800 dark:bg-orange-900/10">
          <ExclamationTriangleIcon className="mt-0.5 h-4 w-4 shrink-0 text-orange-500" />
          <span className="text-sm text-orange-700 dark:text-orange-400">
            This will remove the link between this user and their Active
            Directory account. The user will no longer be able to perform AD
            operations.
          </span>
        </div>
        <Typography variant="small">
          Are you sure you want to unlink <strong>{username}</strong> from AD
          account <strong>{adUsername}</strong>?
        </Typography>
      </div>
      <div className="flex shrink-0 items-center justify-end gap-2 border-t border-gray-100 px-6 py-4 dark:border-gray-800">
        <button
          onClick={onClose}
          disabled={loading}
          className="rounded-lg px-4 py-2 text-sm font-medium text-gray-600 transition-colors hover:bg-gray-100 disabled:opacity-50 dark:hover:bg-gray-800"
        >
          Cancel
        </button>
        <button
          onClick={handleUnlink}
          disabled={loading}
          className="flex items-center gap-2 rounded-lg bg-red-600 px-4 py-2 text-sm font-medium text-white transition-colors hover:bg-red-700 disabled:opacity-60"
        >
          {loading ? (
            <span className="h-3.5 w-3.5 animate-spin rounded-full border-2 border-white/30 border-t-white" />
          ) : (
            <XCircleIcon className="h-4 w-4" />
          )}
          {loading ? "Unlinking..." : "Unlink Account"}
        </button>
      </div>
    </Modal>
  );
}

/**
 * AssignAssetDialog - Dialog for assigning a device/asset to a user
 */
export function AssignAssetDialog({
  open,
  onClose,
  userId,
  username,
  onSuccess,
}) {
  const [assetId, setAssetId] = useState("");
  const [deviceName, setDeviceName] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const { assignAsset } = useAssets();

  const handleAssign = async () => {
    if (!assetId.trim() && !deviceName.trim()) {
      setError("Please enter either Asset ID or Device Name");
      return;
    }
    setLoading(true);
    setError("");
    try {
      const result = await assignAsset(userId, assetId || deviceName);
      if (result.success) {
        onSuccess?.();
        setAssetId("");
        setDeviceName("");
        onClose();
      } else {
        setError(result.error || "Failed to assign asset");
      }
    } catch (err) {
      setError(err.message || "Error assigning asset");
    } finally {
      setLoading(false);
    }
  };

  return (
    <Modal open={open} onClose={onClose} size="sm">
      <div className="shrink-0 border-b border-gray-100 px-6 pb-4 pt-5 dark:border-gray-800">
        <span className="text-base font-bold text-gray-900 dark:text-white">
          Assign Device to User
        </span>
      </div>
      <div className="flex flex-col gap-4 overflow-y-auto px-6 py-4">
        {error && (
          <div className="flex items-start gap-3 rounded-lg border border-red-200 bg-red-50 p-3 dark:border-red-800 dark:bg-red-900/20">
            <ExclamationTriangleIcon className="mt-0.5 h-4 w-4 shrink-0 text-red-500" />
            <span className="text-sm text-red-700 dark:text-red-400">
              {error}
            </span>
          </div>
        )}
        <Typography variant="small" color="gray">
          Link a device or asset to user: <strong>{username}</strong>
        </Typography>
        <div>
          <label className="mb-1 block text-sm font-medium text-gray-700 dark:text-gray-300">
            Asset ID
          </label>
          <Input
            type="text"
            placeholder="e.g., ASSET-12345"
            value={assetId}
            onChange={(e) => setAssetId(e.target.value)}
            disabled={loading}
            crossOrigin
          />
        </div>
        <div className="flex items-center gap-3">
          <div className="flex-1 border-t border-gray-300 dark:border-gray-600" />
          <span className="text-sm text-gray-500 dark:text-gray-400">OR</span>
          <div className="flex-1 border-t border-gray-300 dark:border-gray-600" />
        </div>
        <div>
          <label className="mb-1 block text-sm font-medium text-gray-700 dark:text-gray-300">
            Device Name / Computer Name
          </label>
          <Input
            type="text"
            placeholder="e.g., WORKSTATION-01 or LAPTOP-ABC123"
            value={deviceName}
            onChange={(e) => setDeviceName(e.target.value)}
            disabled={loading}
            crossOrigin
          />
          <p className="mt-1 text-xs text-gray-500 dark:text-gray-400">
            Device name will be looked up in Active Directory
          </p>
        </div>
      </div>
      <div className="flex shrink-0 items-center justify-end gap-2 border-t border-gray-100 px-6 py-4 dark:border-gray-800">
        <button
          onClick={onClose}
          disabled={loading}
          className="rounded-lg px-4 py-2 text-sm font-medium text-gray-600 transition-colors hover:bg-gray-100 disabled:opacity-50 dark:hover:bg-gray-800"
        >
          Cancel
        </button>
        <button
          onClick={handleAssign}
          disabled={loading || (!assetId.trim() && !deviceName.trim())}
          className="flex items-center gap-2 rounded-lg bg-cyan-600 px-4 py-2 text-sm font-medium text-white transition-colors hover:bg-cyan-700 disabled:opacity-60"
        >
          {loading ? (
            <span className="h-3.5 w-3.5 animate-spin rounded-full border-2 border-white/30 border-t-white" />
          ) : (
            <CheckCircleIcon className="h-4 w-4" />
          )}
          {loading ? "Assigning..." : "Assign Device"}
        </button>
      </div>
    </Modal>
  );
}

/**
 * RemoveAssetDialog - Dialog for removing an asset from a user
 */
export function RemoveAssetDialog({
  open,
  onClose,
  userId,
  assetId,
  assetName,
  onSuccess,
}) {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const { removeAsset } = useAssets();

  const handleRemove = async () => {
    if (!assetId) {
      setError("Asset ID is required");
      return;
    }
    setLoading(true);
    setError("");
    try {
      const result = await removeAsset(assetId);
      if (result.success) {
        onSuccess?.();
        onClose();
      } else setError(result.error || "Failed to remove asset");
    } catch (err) {
      setError(err.message || "Error removing asset");
    } finally {
      setLoading(false);
    }
  };

  return (
    <Modal open={open} onClose={onClose} size="sm">
      <div className="shrink-0 border-b border-gray-100 px-6 pb-4 pt-5 dark:border-gray-800">
        <span className="text-base font-bold text-orange-600">
          Remove Assigned Asset
        </span>
      </div>
      <div className="flex flex-col gap-4 overflow-y-auto px-6 py-4">
        {error && (
          <div className="flex items-start gap-3 rounded-lg border border-red-200 bg-red-50 p-3 dark:border-red-800 dark:bg-red-900/20">
            <ExclamationTriangleIcon className="mt-0.5 h-4 w-4 shrink-0 text-red-500" />
            <span className="text-sm text-red-700 dark:text-red-400">
              {error}
            </span>
          </div>
        )}
        <div className="flex items-start gap-3 rounded-lg border border-orange-200 bg-orange-50 p-3 dark:border-orange-800 dark:bg-orange-900/10">
          <ExclamationTriangleIcon className="mt-0.5 h-4 w-4 shrink-0 text-orange-500" />
          <span className="text-sm text-orange-700 dark:text-orange-400">
            This will unassign the device from the user. The asset will remain
            in inventory.
          </span>
        </div>
        <Typography variant="small">
          Remove asset <strong>{assetName || assetId}</strong> from user{" "}
          <strong>{userId}</strong>?
        </Typography>
      </div>
      <div className="flex shrink-0 items-center justify-end gap-2 border-t border-gray-100 px-6 py-4 dark:border-gray-800">
        <button
          onClick={onClose}
          disabled={loading}
          className="rounded-lg px-4 py-2 text-sm font-medium text-gray-600 transition-colors hover:bg-gray-100 disabled:opacity-50 dark:hover:bg-gray-800"
        >
          Cancel
        </button>
        <button
          onClick={handleRemove}
          disabled={loading}
          className="flex items-center gap-2 rounded-lg bg-red-600 px-4 py-2 text-sm font-medium text-white transition-colors hover:bg-red-700 disabled:opacity-60"
        >
          {loading ? (
            <span className="h-3.5 w-3.5 animate-spin rounded-full border-2 border-white/30 border-t-white" />
          ) : (
            <XCircleIcon className="h-4 w-4" />
          )}
          {loading ? "Removing..." : "Remove Asset"}
        </button>
      </div>
    </Modal>
  );
}

/**
 * UserAdStatusCard - Card component displaying user's AD status and linked asset
 */
export function UserAdStatusCard({ userId, username, adUsername, asset }) {
  const [loading, setLoading] = useState(false);
  const [adStatus, setAdStatus] = useState(null);
  const [statusError, setStatusError] = useState("");
  const { getAdStatus } = useUsers();

  const handleRefresh = async () => {
    setLoading(true);
    setStatusError("");
    try {
      const result = await getAdStatus(userId, username);
      if (result.success) setAdStatus(result.data);
      else setStatusError(result.error || "Failed to fetch status");
    } catch (err) {
      setStatusError(err.message || "Error fetching AD status");
    } finally {
      setLoading(false);
    }
  };

  return (
    <Card>
      <CardHeader
        floated={false}
        shadow={false}
        className="m-0 rounded-none bg-transparent p-0"
      >
        <div className="flex items-center justify-between border-b border-gray-200 p-4 dark:border-gray-700">
          <Typography variant="h6">{username} - AD Status</Typography>
          <Button
            size="sm"
            variant="text"
            onClick={handleRefresh}
            disabled={loading}
            className="flex items-center gap-2"
          >
            {loading ? <Spinner className="h-4 w-4" /> : null}
            Refresh
          </Button>
        </div>
      </CardHeader>
      <CardBody className="space-y-4">
        {adUsername && (
          <div className="flex items-center gap-2">
            <Typography variant="small" color="gray">
              AD Username:
            </Typography>
            <Chip value={adUsername} variant="outlined" />
          </div>
        )}
        {statusError && <Alert color="red">{statusError}</Alert>}
        {adStatus && (
          <div className="space-y-3">
            <div className="grid grid-cols-2 gap-4">
              <div>
                <Typography
                  variant="small"
                  color="gray"
                  className="font-normal"
                >
                  Account Status
                </Typography>
                <Chip
                  value={adStatus.enabled ? "Active" : "Disabled"}
                  variant="outlined"
                  color={adStatus.enabled ? "green" : "red"}
                  size="sm"
                />
              </div>
              <div>
                <Typography
                  variant="small"
                  color="gray"
                  className="font-normal"
                >
                  Last Login
                </Typography>
                <Typography variant="small">
                  {adStatus.lastLogin
                    ? new Date(adStatus.lastLogin).toLocaleString()
                    : "Never"}
                </Typography>
              </div>
              {adStatus.passwordExpiry && (
                <div>
                  <Typography
                    variant="small"
                    color="gray"
                    className="font-normal"
                  >
                    Password Expiry
                  </Typography>
                  <Typography variant="small">
                    {new Date(adStatus.passwordExpiry).toLocaleDateString()}
                  </Typography>
                </div>
              )}
            </div>
          </div>
        )}
        {asset && (
          <div className="mt-4 rounded-lg border border-gray-200 bg-gray-100 p-3 dark:border-gray-700 dark:bg-gray-800">
            <Typography variant="small" className="mb-2 font-semibold">
              Assigned Device
            </Typography>
            <div className="space-y-2">
              <div>
                <Typography
                  variant="small"
                  color="gray"
                  className="font-normal"
                >
                  Device Name
                </Typography>
                <Typography variant="small">{asset.computerName}</Typography>
              </div>
              {asset.bitLockerStatus && (
                <div>
                  <Typography
                    variant="small"
                    color="gray"
                    className="font-normal"
                  >
                    BitLocker Status
                  </Typography>
                  <Chip
                    value={
                      asset.bitLockerStatus.enabled ? "Enabled" : "Disabled"
                    }
                    color={asset.bitLockerStatus.enabled ? "green" : "orange"}
                    size="sm"
                    variant="outlined"
                  />
                </div>
              )}
            </div>
          </div>
        )}
      </CardBody>
    </Card>
  );
}

/**
 * AdStatusDialog - Full user detail dialog with live Azure AD status
 */
export function AdStatusDialog({ open, onClose, userIdentifier, username }) {
  const [loading, setLoading] = useState(false);
  const [status, setStatus] = useState(null);
  const [error, setError] = useState("");
  const [copied, setCopied] = useState("");
  const { getUserStatus } = useUsers();

  const fetchStatus = async () => {
    if (!userIdentifier) {
      setError("Missing user identifier");
      return;
    }
    setLoading(true);
    setError("");
    try {
      const result = await getUserStatus(userIdentifier);
      setStatus(result);
    } catch (err) {
      setError(err.message || "Failed to fetch AD status");
    } finally {
      setLoading(false);
    }
  };

  React.useEffect(() => {
    if (open) {
      setStatus(null);
      setError("");
      fetchStatus();
    }
  }, [open, userIdentifier]);

  const fmt = (val) => {
    if (!val) return "—";
    const d = new Date(val);
    return isNaN(d) ? val : d.toLocaleString();
  };

  const copyToClipboard = (value, key) => {
    if (!value || value === "—") return;
    navigator.clipboard.writeText(value).then(() => {
      setCopied(key);
      setTimeout(() => setCopied(""), 2000);
    });
  };

  const accountBadge = () => {
    if (!status) return null;
    if (status.found === false)
      return <Chip value="Not Linked to AD" color="blue-gray" size="sm" />;
    if (status.locked || status.isLocked)
      return <Chip value="Locked" color="red" size="sm" />;
    if (status.isDisabled || status.enabled === false)
      return <Chip value="Disabled" color="orange" size="sm" />;
    return <Chip value="Active" color="green" size="sm" />;
  };

  const initials = (status?.displayName || username || userIdentifier || "?")
    .split(" ")
    .map((w) => w[0])
    .join("")
    .slice(0, 2)
    .toUpperCase();

  return (
    <Modal open={open} onClose={onClose} size="xl">
      {/* Header */}
      <div className="flex shrink-0 items-center justify-between border-b border-gray-200 px-6 py-4 dark:border-gray-700">
        <div className="flex items-center gap-3">
          <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-cyan-500 to-blue-600 shadow-md">
            <span className="text-sm font-bold text-white">{initials}</span>
          </div>
          <div>
            <Typography
              variant="h6"
              className="font-bold text-gray-900 dark:text-white"
            >
              {status?.displayName || username || userIdentifier}
            </Typography>
            <Typography variant="small" color="gray">
              {status?.userPrincipalName || status?.email || userIdentifier}
            </Typography>
          </div>
        </div>
        <div className="flex items-center gap-2">{accountBadge()}</div>
      </div>

      {/* Body */}
      <div className="flex-1 space-y-5 overflow-y-auto px-6 py-4">
        {loading && (
          <div className="flex flex-col items-center justify-center gap-3 py-14">
            <Spinner className="h-10 w-10 text-cyan-500" />
            <Typography variant="small" color="gray" className="animate-pulse">
              Fetching user details from Azure AD...
            </Typography>
          </div>
        )}

        {error && !loading && (
          <div className="flex items-start gap-3 rounded-lg border border-red-200 bg-red-50 p-3 dark:border-red-800 dark:bg-red-900/20">
            <ExclamationTriangleIcon className="mt-0.5 h-4 w-4 shrink-0 text-red-500" />
            <div>
              <p className="text-sm font-semibold text-red-700 dark:text-red-400">
                Failed to load AD status
              </p>
              <p className="text-sm text-red-600 dark:text-red-300">{error}</p>
            </div>
          </div>
        )}

        {status && !loading && (
          <>
            {status.found === false ? (
              /* ── Not linked to Azure AD ── */
              <div className="space-y-3">
                <div className="flex items-start gap-3 rounded-xl border border-blue-200 bg-blue-50 p-4 dark:border-blue-800 dark:bg-blue-900/10">
                  <ExclamationTriangleIcon className="mt-0.5 h-5 w-5 shrink-0 text-blue-500" />
                  <div>
                    <p className="text-sm font-semibold text-blue-700 dark:text-blue-400">
                      Not linked to Azure AD
                    </p>
                    <p className="mt-0.5 text-sm text-blue-600 dark:text-blue-300">
                      This user has no Azure AD link. Use{" "}
                      <strong>Link AD Account</strong> from the Actions menu to
                      connect their Azure AD identity. Once linked, all status
                      details will be available here.
                    </p>
                  </div>
                </div>
                {status.username && (
                  <div className="rounded-lg border border-gray-200 bg-gray-50 p-3 text-sm dark:border-gray-700 dark:bg-gray-800">
                    <span className="text-xs text-gray-500 dark:text-gray-400">
                      Local username:{" "}
                    </span>
                    <span className="font-mono text-gray-800 dark:text-gray-200">
                      {status.username}
                    </span>
                  </div>
                )}
              </div>
            ) : (
              /* ── AD data found ── */
              <>
                {/* Account Status Badges */}
                <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
                  <StatusBadge
                    label="Account"
                    ok={
                      !status.locked &&
                      !status.isLocked &&
                      status.enabled !== false &&
                      !status.isDisabled
                    }
                    trueLabel="Active"
                    falseLabel={
                      status.locked || status.isLocked ? "Locked" : "Disabled"
                    }
                  />
                  <StatusBadge
                    label="Locked Out"
                    ok={!(status.locked || status.isLocked)}
                    trueLabel="No"
                    falseLabel="Yes"
                    invertColors
                  />
                  <StatusBadge
                    label="Pwd Expired"
                    ok={!status.passwordExpired}
                    trueLabel="No"
                    falseLabel="Yes"
                    invertColors
                  />
                  {status.mfaEnabled !== undefined && (
                    <StatusBadge
                      label="MFA"
                      ok={status.mfaEnabled}
                      trueLabel="Enabled"
                      falseLabel="Disabled"
                    />
                  )}
                </div>

                <div className="border-t border-gray-100 dark:border-gray-700" />

                {/* Identity */}
                <SectionHeader label="Identity" />
                <div className="grid grid-cols-1 gap-x-8 gap-y-3 sm:grid-cols-2">
                  <CopyableRow
                    label="Username / SAM"
                    value={
                      status.username ||
                      status.onPremisesSamAccountName ||
                      username
                    }
                    copyKey="username"
                    copied={copied}
                    onCopy={copyToClipboard}
                  />
                  <CopyableRow
                    label="Display Name"
                    value={status.displayName}
                    copyKey="displayName"
                    copied={copied}
                    onCopy={copyToClipboard}
                  />
                  <CopyableRow
                    label="Email / UPN"
                    value={status.userPrincipalName || status.email}
                    copyKey="email"
                    copied={copied}
                    onCopy={copyToClipboard}
                  />
                  <InfoRow
                    label="Mail (Primary)"
                    value={status.mail || status.email}
                  />
                  <InfoRow
                    label="First Name"
                    value={status.givenName || status.firstName}
                  />
                  <InfoRow
                    label="Last Name"
                    value={status.surname || status.lastName}
                  />
                  <InfoRow label="Department" value={status.department} />
                  <InfoRow
                    label="Job Title"
                    value={status.title || status.jobTitle}
                  />
                  <InfoRow
                    label="Company"
                    value={status.companyName || status.company}
                  />
                  <InfoRow label="Employee ID" value={status.employeeId} />
                  <InfoRow label="User Type" value={status.userType} />
                  <InfoRow
                    label="Usage Location"
                    value={status.usageLocation}
                  />
                </div>

                <div className="border-t border-gray-100 dark:border-gray-700" />

                {/* Contact */}
                {(status.phone ||
                  status.telephoneNumber ||
                  status.mobile ||
                  status.mobilePhone ||
                  status.officeLocation ||
                  status.streetAddress ||
                  status.city ||
                  status.state ||
                  status.country ||
                  status.postalCode) && (
                  <>
                    <SectionHeader label="Contact & Location" />
                    <div className="grid grid-cols-1 gap-x-8 gap-y-3 sm:grid-cols-2">
                      <InfoRow
                        label="Phone"
                        value={status.telephoneNumber || status.phone}
                      />
                      <InfoRow
                        label="Mobile"
                        value={status.mobilePhone || status.mobile}
                      />
                      <InfoRow
                        label="Office Location"
                        value={
                          status.officeLocation ||
                          status.physicalDeliveryOfficeName
                        }
                      />
                      <InfoRow
                        label="Street Address"
                        value={status.streetAddress}
                      />
                      <InfoRow label="City" value={status.city} />
                      <InfoRow label="State / Province" value={status.state} />
                      <InfoRow label="Postal Code" value={status.postalCode} />
                      <InfoRow label="Country" value={status.country} />
                    </div>
                    <div className="border-t border-gray-100 dark:border-gray-700" />
                  </>
                )}

                {/* On-Premises */}
                <SectionHeader label="On-Premises / AD Sync" />
                <div className="grid grid-cols-1 gap-x-8 gap-y-3 sm:grid-cols-2">
                  <StatusBadge
                    label="On-Premises Sync"
                    ok={!!status.onPremisesSyncEnabled}
                    trueLabel="Synced"
                    falseLabel="Cloud Only"
                  />
                  <InfoRow
                    label="SAM Account Name"
                    value={status.onPremisesSamAccountName}
                  />
                  <InfoRow
                    label="Last Sync Time"
                    value={fmt(status.onPremisesLastSyncDateTime)}
                  />
                  <InfoRow
                    label="UPN Suffix"
                    value={status.onPremisesUserPrincipalName}
                  />
                  {status.distinguishedName && (
                    <div className="sm:col-span-2">
                      <CopyableRow
                        label="Distinguished Name"
                        value={status.distinguishedName}
                        copyKey="dn"
                        copied={copied}
                        onCopy={copyToClipboard}
                        mono
                      />
                    </div>
                  )}
                </div>

                <div className="border-t border-gray-100 dark:border-gray-700" />

                {/* Azure AD Identifiers */}
                <SectionHeader label="Azure AD Identifiers" />
                <div className="grid grid-cols-1 gap-y-3">
                  <CopyableRow
                    label="Object ID (Azure AD)"
                    value={status.objectId || status.id}
                    copyKey="objectId"
                    copied={copied}
                    onCopy={copyToClipboard}
                    mono
                  />
                  <CopyableRow
                    label="Object GUID (On-Prem)"
                    value={status.objectGuid}
                    copyKey="objectGuid"
                    copied={copied}
                    onCopy={copyToClipboard}
                    mono
                  />
                  <CopyableRow
                    label="Immutable ID"
                    value={status.onPremisesImmutableId}
                    copyKey="immutableId"
                    copied={copied}
                    onCopy={copyToClipboard}
                    mono
                  />
                  {status.proxyAddresses?.length > 0 && (
                    <div>
                      <Typography
                        variant="small"
                        color="gray"
                        className="mb-1 text-xs"
                      >
                        Proxy Addresses
                      </Typography>
                      <div className="flex flex-wrap gap-1">
                        {(Array.isArray(status.proxyAddresses)
                          ? status.proxyAddresses
                          : [status.proxyAddresses]
                        ).map((addr, i) => (
                          <Chip
                            key={i}
                            value={addr}
                            size="sm"
                            variant="outlined"
                            className="font-mono text-xs"
                          />
                        ))}
                      </div>
                    </div>
                  )}
                </div>

                <div className="border-t border-gray-100 dark:border-gray-700" />

                {/* Activity */}
                <SectionHeader label="Activity & Timestamps" />
                <div className="grid grid-cols-1 gap-x-8 gap-y-3 sm:grid-cols-2">
                  <InfoRow
                    label="Last Sign-In"
                    value={fmt(
                      status.lastSignInDateTime ||
                        status.lastLogon ||
                        status.lastLogin,
                    )}
                  />
                  <InfoRow
                    label="Password Last Set"
                    value={fmt(
                      status.lastPasswordChangeDateTime ||
                        status.passwordLastSet ||
                        status.lastPasswordReset,
                    )}
                  />
                  <InfoRow
                    label="Account Created"
                    value={fmt(status.createdDateTime || status.accountCreated)}
                  />
                  <InfoRow
                    label="Refresh Token Valid From"
                    value={fmt(status.refreshTokensValidFromDateTime)}
                  />
                  {(status.lockoutTime || status.isLocked) && (
                    <InfoRow
                      label="Lockout Time"
                      value={fmt(status.lockoutTime)}
                    />
                  )}
                  {status.preferredLanguage && (
                    <InfoRow
                      label="Preferred Language"
                      value={status.preferredLanguage}
                    />
                  )}
                </div>

                {/* Licenses */}
                {status.assignedLicenses?.length > 0 && (
                  <>
                    <div className="border-t border-gray-100 dark:border-gray-700" />
                    <SectionHeader label="Assigned Licenses" />
                    <div className="flex flex-wrap gap-2">
                      {status.assignedLicenses.map((lic, i) => (
                        <Chip
                          key={i}
                          value={
                            lic.skuId || lic.skuPartNumber || `License ${i + 1}`
                          }
                          size="sm"
                          color="blue"
                          variant="ghost"
                        />
                      ))}
                    </div>
                  </>
                )}

                {/* Groups */}
                {status.groups?.length > 0 && (
                  <>
                    <div className="border-t border-gray-100 dark:border-gray-700" />
                    <SectionHeader label="Group Memberships" />
                    <div className="flex flex-wrap gap-2">
                      {status.groups.map((g, i) => (
                        <Chip
                          key={i}
                          value={g.displayName || g.name || g}
                          size="sm"
                          color="cyan"
                          variant="ghost"
                        />
                      ))}
                    </div>
                  </>
                )}
              </>
            )}
          </>
        )}
      </div>

      {/* Footer */}
      <div className="flex shrink-0 items-center justify-end gap-2 border-t border-gray-200 px-6 py-4 dark:border-gray-700">
        <button
          onClick={onClose}
          disabled={loading}
          className="rounded-lg px-4 py-2 text-sm font-medium text-gray-600 transition-colors hover:bg-gray-100 disabled:opacity-50 dark:hover:bg-gray-800"
        >
          Close
        </button>
        <button
          onClick={fetchStatus}
          disabled={loading}
          className="flex items-center gap-2 rounded-lg bg-cyan-600 px-4 py-2 text-sm font-medium text-white transition-colors hover:bg-cyan-700 disabled:opacity-60"
        >
          {loading ? (
            <span className="h-3.5 w-3.5 animate-spin rounded-full border-2 border-white/30 border-t-white" />
          ) : (
            <CheckCircleIcon className="h-4 w-4" />
          )}
          Refresh
        </button>
      </div>
    </Modal>
  );
}

// ── Small helper sub-components ─────────────────────────────────────────────

function SectionHeader({ label }) {
  return (
    <p className="mb-1 text-xs font-semibold uppercase tracking-wider text-gray-400">
      {label}
    </p>
  );
}

function InfoRow({ label, value, mono = false }) {
  return (
    <div>
      <p className="mb-0.5 text-xs text-gray-500">{label}</p>
      <p
        className={`break-all text-sm font-medium text-gray-900 dark:text-white ${mono ? "font-mono text-xs" : ""}`}
      >
        {value || "—"}
      </p>
    </div>
  );
}

function CopyableRow({ label, value, copyKey, copied, onCopy, mono = false }) {
  const displayValue = value || "—";
  const isCopied = copied === copyKey;
  return (
    <div>
      <p className="mb-0.5 text-xs text-gray-500">{label}</p>
      <div className="group flex items-center gap-2">
        <p
          className={`flex-1 break-all text-sm font-medium text-gray-900 dark:text-white ${mono ? "font-mono text-xs" : ""}`}
        >
          {displayValue}
        </p>
        {value && value !== "—" && (
          <button
            onClick={() => onCopy(value, copyKey)}
            className="rounded border border-gray-200 bg-white px-1.5 py-0.5 text-xs text-gray-400 opacity-0 transition-opacity hover:border-cyan-400 hover:text-cyan-500 group-hover:opacity-100 dark:border-gray-700 dark:bg-gray-800"
            title="Copy to clipboard"
          >
            {isCopied ? "✓" : "copy"}
          </button>
        )}
      </div>
    </div>
  );
}

function StatusBadge({ label, ok, trueLabel, falseLabel }) {
  return (
    <div className="flex flex-col gap-1">
      <p className="text-xs text-gray-500">{label}</p>
      <span
        className={`inline-flex w-fit items-center rounded-full px-2 py-0.5 text-xs font-medium ${
          ok
            ? "bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-400"
            : "bg-red-100 text-red-700 dark:bg-red-900/30 dark:text-red-400"
        }`}
      >
        {ok ? trueLabel : falseLabel}
      </span>
    </div>
  );
}
