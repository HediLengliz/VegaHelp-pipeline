import { useState, useCallback } from 'react';
import { toast } from 'react-hot-toast';
import assetService from '@/services/assetService';

export function useAssets() {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);

  /**
   * Assign an asset/device to a user
   * @param {string} userId - User ID
   * @param {string} assetIdentifier - Asset ID or Device Name
   */
  const assignAsset = useCallback(async (userId, assetIdentifier) => {
    if (!userId || !assetIdentifier) {
      const err = new Error('User ID and asset identifier are required');
      toast.error(err.message);
      return { success: false, error: err.message };
    }

    setLoading(true);
    setError(null);
    try {
      // Try to lookup asset by device name first, then by ID
      let asset = null;
      
      // Try asset service lookup
      const lookupResult = await assetService.lookupAssetByName(assetIdentifier);
      if (lookupResult.success) {
        asset = lookupResult.data;
      }

      if (!asset) {
        // If not found by name, try by ID
        const idLookupResult = await assetService.getAsset(assetIdentifier);
        if (idLookupResult && idLookupResult.id) {
          asset = idLookupResult;
        }
      }

      if (!asset) {
        throw new Error(`Asset not found: ${assetIdentifier}`);
      }

      // Assign asset to user (this endpoint should exist in backend)
      const result = await assetService.assignAssetToUser(userId, asset.id);
      
      if (result) {
        toast.success(`Device ${asset.computerName} assigned to user`);
        return { success: true, data: result };
      } else {
        throw new Error('Failed to assign asset');
      }
    } catch (err) {
      console.error('Failed to assign asset:', err);
      setError(err.message);
      toast.error(err.message || 'Failed to assign asset');
      return { success: false, error: err.message };
    } finally {
      setLoading(false);
    }
  }, []);

  /**
   * Get asset details with fallback
   * @param {string} assetId - Asset ID
   */
  const getAssetDetails = useCallback(async (assetId) => {
    setLoading(true);
    setError(null);
    try {
      const result = await assetService.getAssetDetailsWithFallback(assetId);
      
      if (result.success) {
        return result;
      } else {
        setError(result.error);
        return { success: false, error: result.error };
      }
    } catch (err) {
      console.error('Failed to get asset details:', err);
      setError(err.message);
      return { success: false, error: err.message };
    } finally {
      setLoading(false);
    }
  }, []);

  /**
   * Lookup asset by user ID
   * @param {string} userId - User ID
   */
  const lookupAssetByUser = useCallback(async (userId) => {
    setLoading(true);
    setError(null);
    try {
      const result = await assetService.lookupAssetByUser(userId);
      
      if (result.success) {
        return result;
      } else if (result.error === 'NOT_ASSIGNED') {
        return { success: false, error: 'No asset assigned to this user' };
      } else {
        setError(result.error);
        return { success: false, error: result.error };
      }
    } catch (err) {
      console.error('Failed to lookup asset:', err);
      setError(err.message);
      return { success: false, error: err.message };
    } finally {
      setLoading(false);
    }
  }, []);

  const removeAsset = useCallback(async (assetId) => {
    if (!assetId) {
      const err = new Error('Asset ID is required');
      toast.error(err.message);
      return { success: false, error: err.message };
    }

    setLoading(true);
    setError(null);
    try {
      const result = await assetService.unassignAsset(assetId);
      toast.success('Asset unassigned successfully');
      return { success: true, data: result };
    } catch (err) {
      console.error('Failed to unassign asset:', err);
      setError(err.message);
      toast.error(err.message || 'Failed to unassign asset');
      return { success: false, error: err.message };
    } finally {
      setLoading(false);
    }
  }, []);

  return {
    loading,
    error,
    assignAsset,
    getAssetDetails,
    lookupAssetByUser,
    removeAsset,
  };
}

export default useAssets;
