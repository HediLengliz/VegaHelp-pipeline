import { useState, useEffect, useCallback, useRef } from 'react';
import { assetService } from '../services/assetService';

// Custom hook for real-time asset monitoring with auto-refresh
export const useAssetMonitor = (assetId, refreshInterval = 5000) => {
    const [data, setData] = useState({
        dashboard: null,
        software: null,
        loading: true,
        error: null,
    });
    const mountedRef = useRef(true);
    const softwareFetchedRef = useRef(false);

    const fetchDashboard = useCallback(async () => {
        if (!assetId) return;

        try {
            const dashboard = await assetService.getAssetDashboard(assetId);

            if (!mountedRef.current) return;

            setData(prev => ({
                ...prev,
                dashboard,
                loading: false,
                error: null,
            }));
        } catch (error) {
            if (!mountedRef.current) return;
            console.warn('Failed to fetch asset dashboard:', error);
            setData(prev => ({
                ...prev,
                loading: false,
                error: prev.dashboard ? null : (error.message || 'Failed to fetch asset data'),
            }));
        }
    }, [assetId]);

    const fetchSoftware = useCallback(async () => {
        if (!assetId || softwareFetchedRef.current) return;

        try {
            const softwareResponse = await assetService.getSuperOpsAssetSoftware(assetId, 1, 200);
            if (!mountedRef.current) return;

            softwareFetchedRef.current = true;
            setData(prev => ({
                ...prev,
                software: softwareResponse,
            }));
        } catch (error) {
            if (!mountedRef.current) return;
            console.warn('Failed to fetch software list:', error);
        }
    }, [assetId]);

    const refresh = useCallback(() => {
        softwareFetchedRef.current = false;
        fetchDashboard();
        fetchSoftware();
    }, [fetchDashboard, fetchSoftware]);

    useEffect(() => {
        mountedRef.current = true;
        softwareFetchedRef.current = false;

        if (!assetId) {
            setData({ dashboard: null, software: null, loading: false, error: 'No asset ID' });
            return;
        }

        // Initial fetch
        fetchDashboard();
        fetchSoftware();

        // Auto-refresh dashboard data
        let intervalId;
        if (refreshInterval > 0) {
            intervalId = setInterval(fetchDashboard, refreshInterval);
        }

        return () => {
            mountedRef.current = false;
            if (intervalId) clearInterval(intervalId);
        };
    }, [assetId, refreshInterval, fetchDashboard, fetchSoftware]);

    const { dashboard, software, loading, error } = data;

    return {
        asset: dashboard?.asset || null,
        summary: dashboard?.summary || null,
        diskDetails: dashboard?.diskDetails || [],
        liveMetrics: dashboard?.liveMetrics || null,
        software: software?.software || [],
        softwareCount: software?.totalCount || 0,
        lastUpdated: dashboard?.lastUpdated || null,
        loading,
        error,
        refresh,
    };
};

export default useAssetMonitor;
