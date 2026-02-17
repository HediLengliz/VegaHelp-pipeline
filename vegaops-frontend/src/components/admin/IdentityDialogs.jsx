import React, { useState } from 'react';
import {
  Dialog,
  DialogHeader,
  DialogBody,
  DialogFooter,
  Input,
  Button,
  Card,
  CardBody,
  CardHeader,
  Alert,
  Spinner,
  Typography,
  Chip,
} from '@material-tailwind/react';
import { CheckCircleIcon, XCircleIcon, ExclamationTriangleIcon } from '@heroicons/react/24/solid';
import { useUsers } from '@/hooks/useUsers';
import { useAssets } from '@/hooks/useAssets';

/**
 * LinkAdDialog - Dialog for linking a user to an AD account
 */
export function LinkAdDialog({ open, onClose, userId, username, onSuccess }) {
  const [adUsername, setAdUsername] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const { linkAdAccount } = useUsers();

  const handleLink = async () => {
    if (!adUsername.trim()) {
      setError('Please enter the AD username');
      return;
    }

    setLoading(true);
    setError('');
    try {
      const result = await linkAdAccount(userId, adUsername, username);
      if (result.success) {
        onSuccess?.();
        setAdUsername('');
        onClose();
      } else {
        setError(result.error || 'Failed to link AD account');
      }
    } catch (err) {
      setError(err.message || 'Error linking AD account');
    } finally {
      setLoading(false);
    }
  };

  return (
    <Dialog open={open} handler={onClose} size="sm">
      <DialogHeader className="flex items-center justify-between">
        <span>Link AD Account</span>
      </DialogHeader>
      <DialogBody className="space-y-4">
        {error && (
          <Alert color="red" className="flex items-start gap-3">
            <ExclamationTriangleIcon className="w-5 h-5 flex-shrink-0 mt-0.5" />
            <span>{error}</span>
          </Alert>
        )}
        <div className="space-y-2">
          <label className="block text-sm font-medium text-gray-700 dark:text-gray-300">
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
          <p className="text-xs text-gray-500 dark:text-gray-400">
            VegaOps User: <strong>{username}</strong>
          </p>
        </div>
      </DialogBody>
      <DialogFooter className="flex gap-3">
        <Button variant="text" color="gray" onClick={onClose} disabled={loading}>
          Cancel
        </Button>
        <Button
          color="cyan"
          onClick={handleLink}
          disabled={loading || !adUsername.trim()}
          className="flex items-center gap-2"
        >
          {loading ? (
            <>
              <Spinner className="h-4 w-4" />
              Linking...
            </>
          ) : (
            <>
              <CheckCircleIcon className="w-4 h-4" />
              Link Account
            </>
          )}
        </Button>
      </DialogFooter>
    </Dialog>
  );
}

/**
 * UnlinkAdDialog - Dialog for unlinking a user from their AD account
 */
export function UnlinkAdDialog({ open, onClose, userId, username, adUsername, onSuccess }) {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const { unlinkAdAccount } = useUsers();

  const handleUnlink = async () => {
    setLoading(true);
    setError('');
    try {
      const result = await unlinkAdAccount(userId, username);
      if (result.success) {
        onSuccess?.();
        onClose();
      } else {
        setError(result.error || 'Failed to unlink AD account');
      }
    } catch (err) {
      setError(err.message || 'Error unlinking AD account');
    } finally {
      setLoading(false);
    }
  };

  return (
    <Dialog open={open} handler={onClose} size="sm">
      <DialogHeader className="flex items-center justify-between">
        <span className="text-orange-600">Unlink AD Account</span>
      </DialogHeader>
      <DialogBody className="space-y-4">
        {error && (
          <Alert color="red" className="flex items-start gap-3">
            <ExclamationTriangleIcon className="w-5 h-5 flex-shrink-0 mt-0.5" />
            <span>{error}</span>
          </Alert>
        )}
        <Alert color="orange" className="flex items-start gap-3">
          <ExclamationTriangleIcon className="w-5 h-5 flex-shrink-0 mt-0.5" />
          <span>
            This will remove the link between this user and their Active Directory account.
            The user will no longer be able to perform AD operations.
          </span>
        </Alert>
        <div>
          <Typography variant="small">
            Are you sure you want to unlink <strong>{username}</strong> from AD account <strong>{adUsername}</strong>?
          </Typography>
        </div>
      </DialogBody>
      <DialogFooter className="flex gap-3">
        <Button variant="text" color="gray" onClick={onClose} disabled={loading}>
          Cancel
        </Button>
        <Button
          color="red"
          onClick={handleUnlink}
          disabled={loading}
          className="flex items-center gap-2"
        >
          {loading ? (
            <>
              <Spinner className="h-4 w-4" />
              Unlinking...
            </>
          ) : (
            <>
              <XCircleIcon className="w-4 h-4" />
              Unlink Account
            </>
          )}
        </Button>
      </DialogFooter>
    </Dialog>
  );
}

/**
 * AssignAssetDialog - Dialog for assigning a device/asset to a user
 */
export function AssignAssetDialog({ open, onClose, userId, username, onSuccess }) {
  const [assetId, setAssetId] = useState('');
  const [deviceName, setDeviceName] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const { assignAsset } = useAssets();

  const handleAssign = async () => {
    if (!assetId.trim() && !deviceName.trim()) {
      setError('Please enter either Asset ID or Device Name');
      return;
    }

    setLoading(true);
    setError('');
    try {
      const result = await assignAsset(userId, assetId || deviceName);
      if (result.success) {
        onSuccess?.();
        setAssetId('');
        setDeviceName('');
        onClose();
      } else {
        setError(result.error || 'Failed to assign asset');
      }
    } catch (err) {
      setError(err.message || 'Error assigning asset');
    } finally {
      setLoading(false);
    }
  };

  return (
    <Dialog open={open} handler={onClose} size="sm">
      <DialogHeader className="flex items-center justify-between">
        <span>Assign Device to User</span>
      </DialogHeader>
      <DialogBody className="space-y-4">
        {error && (
          <Alert color="red" className="flex items-start gap-3">
            <ExclamationTriangleIcon className="w-5 h-5 flex-shrink-0 mt-0.5" />
            <span>{error}</span>
          </Alert>
        )}
        <Typography variant="small" color="gray">
          Link a device or asset to user: <strong>{username}</strong>
        </Typography>
        <div className="space-y-2">
          <label className="block text-sm font-medium text-gray-700 dark:text-gray-300">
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
          <div className="flex-1 border-t border-gray-300 dark:border-gray-600"></div>
          <span className="text-sm text-gray-500 dark:text-gray-400">OR</span>
          <div className="flex-1 border-t border-gray-300 dark:border-gray-600"></div>
        </div>
        <div className="space-y-2">
          <label className="block text-sm font-medium text-gray-700 dark:text-gray-300">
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
          <p className="text-xs text-gray-500 dark:text-gray-400">
            Device name will be looked up in Active Directory
          </p>
        </div>
      </DialogBody>
      <DialogFooter className="flex gap-3">
        <Button variant="text" color="gray" onClick={onClose} disabled={loading}>
          Cancel
        </Button>
        <Button
          color="cyan"
          onClick={handleAssign}
          disabled={loading || (!assetId.trim() && !deviceName.trim())}
          className="flex items-center gap-2"
        >
          {loading ? (
            <>
              <Spinner className="h-4 w-4" />
              Assigning...
            </>
          ) : (
            <>
              <CheckCircleIcon className="w-4 h-4" />
              Assign Device
            </>
          )}
        </Button>
      </DialogFooter>
    </Dialog>
  );
}

/**
 * UserAdStatusCard - Card component displaying user's AD status and linked asset
 */
export function UserAdStatusCard({ userId, username, adUsername, asset, onRefresh }) {
  const [loading, setLoading] = useState(false);
  const [adStatus, setAdStatus] = useState(null);
  const [statusError, setStatusError] = useState('');
  const { getAdStatus } = useUsers();

  const handleRefresh = async () => {
    setLoading(true);
    setStatusError('');
    try {
      const result = await getAdStatus(userId, username);
      if (result.success) {
        setAdStatus(result.data);
      } else {
        setStatusError(result.error || 'Failed to fetch status');
      }
    } catch (err) {
      setStatusError(err.message || 'Error fetching AD status');
    } finally {
      setLoading(false);
    }
  };

  return (
    <Card>
      <CardHeader floated={false} shadow={false} className="rounded-none bg-transparent p-0 m-0">
        <div className="flex items-center justify-between p-4 border-b border-gray-200 dark:border-gray-700">
          <Typography variant="h6">
            {username} - AD Status
          </Typography>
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

        {statusError && (
          <Alert color="red">
            {statusError}
          </Alert>
        )}

        {adStatus && (
          <div className="space-y-3">
            <div className="grid grid-cols-2 gap-4">
              <div>
                <Typography variant="small" color="gray" className="font-normal">
                  Account Status
                </Typography>
                <Chip
                  value={adStatus.enabled ? 'Active' : 'Disabled'}
                  variant="outlined"
                  color={adStatus.enabled ? 'green' : 'red'}
                  size="sm"
                />
              </div>
              <div>
                <Typography variant="small" color="gray" className="font-normal">
                  Last Login
                </Typography>
                <Typography variant="small">
                  {adStatus.lastLogin ? new Date(adStatus.lastLogin).toLocaleString() : 'Never'}
                </Typography>
              </div>
              {adStatus.passwordExpiry && (
                <div>
                  <Typography variant="small" color="gray" className="font-normal">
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
          <div className="mt-4 p-3 bg-gray-100 dark:bg-gray-800 rounded-lg border border-gray-200 dark:border-gray-700">
            <Typography variant="small" className="font-semibold mb-2">
              Assigned Device
            </Typography>
            <div className="space-y-2">
              <div>
                <Typography variant="small" color="gray" className="font-normal">
                  Device Name
                </Typography>
                <Typography variant="small">
                  {asset.computerName}
                </Typography>
              </div>
              {asset.bitLockerStatus && (
                <div>
                  <Typography variant="small" color="gray" className="font-normal">
                    BitLocker Status
                  </Typography>
                  <Chip
                    value={asset.bitLockerStatus.enabled ? 'Enabled' : 'Disabled'}
                    color={asset.bitLockerStatus.enabled ? 'green' : 'orange'}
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

export default {
  LinkAdDialog,
  UnlinkAdDialog,
  AssignAssetDialog,
  UserAdStatusCard,
};
