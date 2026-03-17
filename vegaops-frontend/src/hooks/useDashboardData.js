import { useState, useEffect, useCallback } from 'react';
import dashboardService from '../services/dashboardService';

// Custom hook for fetching dashboard data with auto-refresh
export const useDashboardData = (refreshInterval = 30000, { skip = false } = {}) => {
    const [data, setData] = useState({
        stats: null,
        timeline: null,
        charts: null,
        loading: true,
        error: null
    });

    const fetchDashboardData = useCallback(async () => {
        if (typeof document !== 'undefined' && document.visibilityState === 'hidden') {
            return;
        }
        try {
            // Fetch all dashboard data in parallel
            const [stats, timeline, charts] = await Promise.all([
                dashboardService.getDashboardStats().catch(err => {
                    console.warn('Failed to fetch dashboard stats:', err);
                    return null;
                }),
                dashboardService.getTicketTimeline(7).catch(err => {
                    console.warn('Failed to fetch timeline:', err);
                    return null;
                }),
                dashboardService.getTicketCharts().catch(err => {
                    console.warn('Failed to fetch charts:', err);
                    return null;
                })
            ]);

            setData({
                stats,
                timeline,
                charts,
                loading: false,
                error: null
            });
        } catch (error) {
            console.error('Error fetching dashboard data:', error);
            setData(prev => ({
                ...prev,
                loading: false,
                error: error.message || 'Failed to fetch dashboard data'
            }));
        }
    }, []);

    useEffect(() => {
        if (skip) return;

        // Initial fetch
        fetchDashboardData();

        // Set up polling if refreshInterval is provided
        if (refreshInterval > 0) {
            const intervalId = setInterval(fetchDashboardData, refreshInterval);
            return () => clearInterval(intervalId);
        }
    }, [fetchDashboardData, refreshInterval, skip]);

    return {
        ...data,
        refresh: fetchDashboardData
    };
};

export default useDashboardData;
