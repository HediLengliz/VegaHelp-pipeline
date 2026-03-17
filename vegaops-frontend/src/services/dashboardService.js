import api from './api';

// Dashboard Service - fetches aggregated statistics
const dashboardService = {
    // Get complete dashboard statistics
    async getDashboardStats() {
        try {
            const response = await api.get('/dashboard/stats');
            return response.data;
        } catch (error) {
            console.error('Error fetching dashboard stats:', error);
            throw error;
        }
    },

    // Get ticket timeline data
    async getTicketTimeline(days = 7) {
        try {
            const response = await api.get(`/dashboard/tickets/timeline?days=${days}`);
            return response.data;
        } catch (error) {
            console.error('Error fetching ticket timeline:', error);
            throw error;
        }
    },

    // Get ticket chart data
    async getTicketCharts() {
        try {
            const response = await api.get('/dashboard/tickets/charts');
            return response.data;
        } catch (error) {
            console.error('Error fetching ticket charts:', error);
            throw error;
        }
    },

    // Get asset statistics
    async getAssetStats() {
        try {
            const response = await api.get('/dashboard/assets');
            return response.data;
        } catch (error) {
            console.error('Error fetching asset stats:', error);
            throw error;
        }
    },

    // Get audit statistics
    async getAuditStats() {
        try {
            const response = await api.get('/dashboard/audits');
            return response.data;
        } catch (error) {
            console.error('Error fetching audit stats:', error);
            throw error;
        }
    },

    // Get BitLocker statistics
    async getBitLockerStats() {
        try {
            const response = await api.get('/dashboard/bitlocker');
            return response.data;
        } catch (error) {
            console.error('Error fetching BitLocker stats:', error);
            throw error;
        }
    },

    // Get user activity statistics
    async getUserActivity() {
        try {
            const response = await api.get('/dashboard/user-activity');
            return response.data;
        } catch (error) {
            console.error('Error fetching user activity:', error);
            throw error;
        }
    }
};

export default dashboardService;
