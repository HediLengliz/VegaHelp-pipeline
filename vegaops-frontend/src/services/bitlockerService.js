import api from './api';

const BITLOCKER_API = '/assets/bitlocker';

export const bitlockerService = {
    // Get BitLocker recovery key by hostname (checks local DB first, then AD via SuperOps)
    getBitLockerKeyByHostname: async (hostname, reason = 'Key recovery request') => {
        const response = await api.get(`${BITLOCKER_API}/keys/hostname/${hostname}`, {
            params: { reason }
        });
        return response.data;
    },

    // Get BitLocker recovery key by asset tag
    getBitLockerKeyByTag: async (assetTag, reason = 'Key recovery request') => {
        const response = await api.get(`${BITLOCKER_API}/keys/tag/${assetTag}`, {
            params: { reason }
        });
        return response.data;
    },

    // Get BitLocker recovery key by asset ID
    getBitLockerKeyByAssetId: async (assetId, reason = 'Key recovery request') => {
        const response = await api.get(`${BITLOCKER_API}/keys/asset/${assetId}`, {
            params: { reason }
        });
        return response.data;
    },

    // Get BitLocker keys from Active Directory (via SuperOps PowerShell on Win Server 2022 VM)
    getBitLockerKeysFromAD: async (computerName, reason = 'AD Recovery lookup') => {
        const response = await api.get(`${BITLOCKER_API}/computers/${computerName}/keys`, {
            params: { reason }
        });
        return response.data;
    },

    // List all keys for an asset (without revealing actual recovery key)
    listKeysByAssetId: async (assetId) => {
        const response = await api.get(`${BITLOCKER_API}/keys/asset/${assetId}/list`);
        return response.data;
    },

    // Check if asset has a BitLocker key stored
    hasKey: async (assetId) => {
        const response = await api.get(`${BITLOCKER_API}/keys/asset/${assetId}/exists`);
        return response.data;
    },

    // Get audit logs for a specific computer
    getAuditLogsByComputer: async (computerName) => {
        const response = await api.get(`${BITLOCKER_API}/audit/computer/${computerName}`);
        return response.data;
    },

    // Get recent audit logs
    getRecentAuditLogs: async () => {
        const response = await api.get(`${BITLOCKER_API}/audit/recent`);
        return response.data;
    },

    // Get BitLocker stats (total keys, encryption methods, access counts)
    getStats: async () => {
        const response = await api.get(`${BITLOCKER_API}/stats`);
        return response.data;
    },

    // Enable BitLocker on a remote computer via SuperOps
    enableBitLocker: async (computerName, driveLetter = 'C:') => {
        const response = await api.post(`${BITLOCKER_API}/computers/${computerName}/enable`, null, {
            params: { driveLetter }
        });
        return response.data;
    },

    // Get encryption status distribution for dashboard charts
    getEncryptionStatus: async () => {
        const response = await api.get(`${BITLOCKER_API}/stats/encryption-status`);
        return response.data;
    },

    // Get recent BitLocker activity (key retrievals, encryption events)
    getRecentActivity: async (days = 7) => {
        const response = await api.get(`${BITLOCKER_API}/stats/activity?days=${days}`);
        return response.data;
    },

    // Disable BitLocker on a remote computer via SuperOps
    disableBitLocker: async (computerName, driveLetter = 'C:') => {
        const response = await api.post(`${BITLOCKER_API}/computers/${computerName}/disable`, null, {
            params: { driveLetter }
        });
        return response.data;
    },

    // Get live BitLocker status from machine via SuperOps
    getBitLockerStatus: async (computerName) => {
        const response = await api.get(`${BITLOCKER_API}/machines/${computerName}/live-status`);
        return response.data;
    }
};

export default bitlockerService;
