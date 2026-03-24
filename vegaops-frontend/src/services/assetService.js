import api from './api';

const ASSETS_API = '/assets';

export const assetService = {
    // CREATE
    createAsset: async (assetData) => {
        const response = await api.post(`${ASSETS_API}`, assetData);
        return response.data;
    },

    // READ
    getAssetById: async (id) => {
        const response = await api.get(`${ASSETS_API}/${id}`);
        return response.data;
    },

    getAssetByTag: async (assetTag) => {
        const response = await api.get(`${ASSETS_API}/tag/${assetTag}`);
        return response.data;
    },

    getAssetByHostname: async (hostname) => {
        const response = await api.get(`${ASSETS_API}/hostname/${hostname}`);
        return response.data;
    },

    getAllAssets: async (page = 0, size = 20, sort = 'createdAt,desc') => {
        const response = await api.get(`${ASSETS_API}`, {
            params: { page, size, sort }
        });
        return response.data;
    },

    // Fetch ALL assets — served from Redis cache (fast), falls back to DB on miss
    fetchAllAssets: async () => {
        const response = await api.get(`${ASSETS_API}/all`);
        return response.data || [];
    },

    // Paginated fetch (used for filtered / paginated views)
    fetchAssetsPaged: async (pageSize = 500, sort = 'createdAt,desc') => {
        let page = 0;
        let allAssets = [];
        let totalPages = 1;
        do {
            const response = await api.get(`${ASSETS_API}`, {
                params: { page, size: pageSize, sort }
            });
            const data = response.data;
            const content = data.content || data || [];
            allAssets = allAssets.concat(content);
            totalPages = data.totalPages ?? 1;
            page++;
        } while (page < totalPages);
        return allAssets;
    },

    searchAssets: async (query, page = 0, size = 20) => {
        const response = await api.get(`${ASSETS_API}/search`, {
            params: { query, page, size }
        });
        return response.data;
    },

    getAssetsByType: async (type, page = 0, size = 20) => {
        const response = await api.get(`${ASSETS_API}/type/${type}`, {
            params: { page, size }
        });
        return response.data;
    },

    getAssetsByStatus: async (status, page = 0, size = 20) => {
        const response = await api.get(`${ASSETS_API}/status/${status}`, {
            params: { page, size }
        });
        return response.data;
    },

    getAssetsByUser: async (userId, page = 0, size = 20) => {
        const response = await api.get(`${ASSETS_API}/user/${userId}`, {
            params: { page, size }
        });
        return response.data;
    },

    // UPDATE
    updateAsset: async (id, assetData) => {
        const response = await api.put(`${ASSETS_API}/${id}`, assetData);
        return response.data;
    },

    // ASSIGNMENT
    assignAsset: async (id, assignData) => {
        const response = await api.post(`${ASSETS_API}/${id}/assign`, assignData);
        return response.data;
    },

    unassignAsset: async (id) => {
        const response = await api.post(`${ASSETS_API}/${id}/unassign`);
        return response.data;
    },

    // DELETE
    deleteAsset: async (id) => {
        const response = await api.delete(`${ASSETS_API}/${id}`);
        return response.data;
    },

    // STATS & HISTORY
    getStats: async () => {
        const response = await api.get(`${ASSETS_API}/stats`);
        return response.data;
    },

    getAssetHistory: async (id) => {
        const response = await api.get(`${ASSETS_API}/${id}/history`);
        return response.data;
    },

    // Dashboard Statistics APIs
    getAssetStats: async () => {
        const response = await api.get(`${ASSETS_API}/stats`);
        return response.data;
    },

    getAssetsByStatusStats: async () => {
        const response = await api.get(`${ASSETS_API}/stats/by-status`);
        return response.data;
    },

    getAssetsByTypeStats: async () => {
        const response = await api.get(`${ASSETS_API}/stats/by-type`);
        return response.data;
    },

    getRecentAssets: async (limit = 10) => {
        const response = await api.get(`${ASSETS_API}/recent?limit=${limit}`);
        return response.data;
    },

    getAssetTrends: async (days = 30) => {
        const response = await api.get(`${ASSETS_API}/stats/trends?days=${days}`);
        return response.data;
    },

    syncSuperOpsAssets: async () => {
        const response = await api.post('/superops/sync/assets');
        return response.data;
    },

    // Sync assets from Active Directory
    syncAssetsFromAD: async () => {
        const response = await api.post(`${ASSETS_API}/sync-from-ad`);
        return response.data;
    },

    getSuperOpsStatus: async () => {
        const response = await api.get('/superops/status');
        return response.data;
    },

    // BITLOCKER
    getBitlockerKeyByAssetId: async (assetId, reason) => {
        const response = await api.get(`${ASSETS_API}/bitlocker/keys/asset/${assetId}`, {
            params: { reason }
        });
        return response.data;
    },

    getBitlockerKeyByTag: async (assetTag, reason) => {
        const response = await api.get(`${ASSETS_API}/bitlocker/keys/tag/${assetTag}`, {
            params: { reason }
        });
        return response.data;
    },

    getBitlockerKeyByHostname: async (hostname, reason) => {
        const response = await api.get(`${ASSETS_API}/bitlocker/keys/hostname/${hostname}`, {
            params: { reason }
        });
        return response.data;
    },

    // SUPEROPS INTEGRATION
    getSuperOpsAssetDetail: async (assetId) => {
        const response = await api.get(`/superops/assets/${assetId}/full`);
        return response.data;
    },

    getSuperOpsAssetSummary: async (assetId) => {
        const response = await api.get(`/superops/assets/${assetId}/summary`);
        return response.data;
    },

    getSuperOpsAssetDisks: async (assetId) => {
        const response = await api.get(`/superops/assets/${assetId}/disks`);
        return response.data;
    },

    getSuperOpsAssetSoftware: async (assetId, page = 1, pageSize = 100) => {
        const response = await api.get(`/superops/assets/${assetId}/software`, {
            params: { page, pageSize }
        });
        return response.data;
    },

    // Live hardware data from portal via Puppeteer proxy (portal-hardware.js must be running)
    getPortalHardware: async (superOpsId, section = 'all', windows = false) => {
        const response = await api.get(`/superops/assets/${superOpsId}/hardware`, {
            params: { section, windows }
        });
        return response.data;
    },

    getPortalHardwareHealth: async () => {
        const response = await api.get('/superops/assets/hardware/health');
        return response.data;
    },

    getAssetLiveMetrics: async (assetId) => {
        const response = await api.get(`/superops/assets/${assetId}/live-metrics`);
        return response.data;
    },

    getAssetDashboard: async (assetId) => {
        const response = await api.get(`/superops/assets/${assetId}/dashboard`);
        return response.data;
    },

    lookupAssetByUser: async (username) => {
        try {
            const response = await api.get(`/superops/assets/lookup/user/${username}`);
            return response.data;
        } catch (error) {
            // Handle common errors for asset lookup
            if (error.response?.status === 404) {
                return {
                    success: false,
                    message: `No asset assigned for user ${username}`,
                    asset: null,
                    error: 'NOT_ASSIGNED'
                };
            }
            throw error;
        }
    },
    
    lookupAssetByName: async (deviceName) => {
        try {
            const response = await api.get(`/superops/assets/lookup/name/${deviceName}`);
            return response.data;
        } catch (error) {
            if (error.response?.status === 404) {
                return {
                    success: false,
                    message: `Device not found: ${deviceName}`,
                    data: null,
                    error: 'NOT_FOUND'
                };
            }
            throw error;
        }
    },

    getAsset: async (assetIdOrName) => {
        try {
            // Try to get by ID first
            return await assetService.getAssetById(assetIdOrName);
        } catch (error) {
            if (error.response?.status === 404) {
                // Try by hostname/name
                try {
                    return await assetService.getAssetByHostname(assetIdOrName);
                } catch (err) {
                    return null;
                }
            }
            return null;
        }
    },

    assignAssetToUser: async (userId, assetId) => {
        try {
            const response = await api.post(`/assets/${assetId}/assign-user`, { userId });
            return response.data;
        } catch (error) {
            // If endpoint doesn't exist, use alternative
            if (error.response?.status === 404) {
                // Try alternative endpoint
                const response = await api.put(`/assets/${assetId}`, { assignedUserId: userId });
                return response.data;
            }
            throw error;
        }
    },
    
    // Get asset details with fallback handling
    getAssetDetailsWithFallback: async (assetId) => {
        try {
            // Try SuperOps first for full details
            const response = await api.get(`/superops/assets/${assetId}/full`);
            return response.data;
        } catch (error) {
            if (error.response?.status === 404) {
                // Fall back to local asset database
                return await assetService.getAssetById(assetId);
            }
            throw error;
        }
    },

    getSuperOpsAssetById: async (assetId) => {
        const response = await api.get(`/superops/assets/${assetId}`);
        return response.data;
    },

    // ── Company → SuperOps mapping (via Ticket Service) ──
    getCompanyMapping: async (vegaOpsCompanyId) => {
        const response = await api.get(`/superops/company-mapping/${vegaOpsCompanyId}`);
        return response.data;
    },

    saveCompanyMapping: async ({ vegaOpsCompanyId, vegaOpsCompanyName, superOpsClientId, superOpsClientName }) => {
        const response = await api.post('/superops/company-mapping', {
            vegaOpsCompanyId, vegaOpsCompanyName, superOpsClientId, superOpsClientName
        });
        return response.data;
    },

    // ── Pull assets from SuperOps for a specific client ──
    getSuperOpsAssetsByClient: async (superOpsClientId) => {
        const response = await api.get(`/superops/assets/by-client/${superOpsClientId}`);
        return response.data;
    },

    // ── SuperOps client list (for the "Link" picker) ──
    getSuperOpsClients: async () => {
        const response = await api.get('/superops/cache/clients');
        return response.data;
    },

    runSuperOpsScript: async (assetId, scriptId, args = {}) => {
        const response = await api.post(`/superops/assets/${assetId}/run-script/${scriptId}`, args);
        return response.data;
    },

    // ── Local Device Agent ──────────────────────────────────────────────────
    /** POST hardware snapshot collected by the local agent to the backend. */
    syncLocalHardware: async (snapshot) => {
        const response = await api.post('/api/local-assets/sync', snapshot);
        return response.data;
    },

    /** GET the stored hardware record for the currently authenticated user. */
    getMyHardware: async () => {
        const response = await api.get('/api/local-assets/my-hardware');
        return response.data;
    },
};

export default assetService;
