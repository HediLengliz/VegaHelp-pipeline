import api from './api';

const AUTH_API = '/auth';
const USERS_API = '/users';

// Authentication endpoints
export const authService = {
    // POST endpoints
    login: async (credentials) => {
        const response = await api.post(`${AUTH_API}/login`, credentials);
        return response.data;
    },

    register: async (userData) => {
        const response = await api.post(`${AUTH_API}/register`, userData);
        return response.data;
    },

    socialLogin: async (provider, token) => {
        const response = await api.post(`${AUTH_API}/social-login`, { provider, token });
        return response.data;
    },

    logout: async () => {
        const refreshToken = localStorage.getItem('refreshToken') || sessionStorage.getItem('refreshToken');
        const response = await api.post(`${AUTH_API}/logout`, null, {
            params: { refreshToken }
        });
        return response.data;
    },

    refreshToken: async () => {
        const refreshToken = localStorage.getItem('refreshToken') || sessionStorage.getItem('refreshToken');
        const response = await api.post(`${AUTH_API}/refresh`, null, {
            params: { refreshToken }
        });
        return response.data;
    },

    forgotPassword: async (email) => {
        const response = await api.post(`${AUTH_API}/forgot-password`, null, {
            params: { email }
        });
        return response.data;
    },

    resetPassword: async (token, newPassword) => {
        const response = await api.post(`${AUTH_API}/reset-password`, {
            token,
            newPassword
        });
        return response.data;
    },

    resendVerification: async (email) => {
        const response = await api.post(`${AUTH_API}/resend-verification`, null, {
            params: { email }
        });
        return response.data;
    },

    sendOtp: async (phoneNumber) => {
        const response = await api.post(`${AUTH_API}/send-otp`, { phoneNumber });
        return response.data;
    },

    verifyEmail: async (token) => {
        const response = await api.post(`${AUTH_API}/verify-email`, null, {
            params: { token }
        });
        return response.data;
    },

    verifyPhone: async (phoneNumber, otp) => {
        const response = await api.post(`${AUTH_API}/verify-phone`, {
            phoneNumber,
            otp
        });
        return response.data;
    },

    // GET endpoints
    verifyEmailLink: async (token) => {
        const response = await api.get(`${AUTH_API}/verify-email`, {
            params: { token }
        });
        return response.data;
    },

    validateResetToken: async (token) => {
        const response = await api.get(`${AUTH_API}/validate-reset-token`, {
            params: { token }
        });
        return response.data;
    },

    getResetPasswordPage: async (token) => {
        const response = await api.get(`${AUTH_API}/reset-password`, {
            params: { token }
        });
        return response.data;
    },
};

// User Management endpoints
export const userService = {
    // GET endpoints
    getAllUsers: async (page = 0, size = 10) => {
        const response = await api.get(`${USERS_API}`, {
            params: { page, size }
        });
        return response.data;
    },

    getCurrentUser: async () => {
        const response = await api.get(`${USERS_API}/me`);
        return response.data;
    },

    getUserById: async (id) => {
        const response = await api.get(`${USERS_API}/${id}`);
        return response.data;
    },

    searchUsers: async (query, page = 0, size = 10) => {
        const response = await api.get(`${USERS_API}/search`, {
            params: { q: query, page, size }
        });
        return response.data;
    },

    getUsersByRole: async (role, page = 0, size = 10) => {
        const response = await api.get(`${USERS_API}/role/${role}`, {
            params: { page, size }
        });
        return response.data;
    },

    // PUT endpoints
    updateUser: async (id, userData) => {
        const response = await api.put(`${USERS_API}/${id}`, userData);
        return response.data;
    },

    updateCurrentUser: async (userData) => {
        const response = await api.put(`${USERS_API}/me`, userData);
        return response.data;
    },

    // PATCH endpoints
    updateUserStatus: async (id, enabled) => {
        const response = await api.patch(`${USERS_API}/${id}/status`, null, {
            params: { enabled }
        });
        return response.data;
    },

    changeUserRole: async (id, role) => {
        const response = await api.patch(`${USERS_API}/${id}/role`, null, {
            params: { role }
        });
        return response.data;
    },

    // Approval management
    getPendingUsers: async (page = 0, size = 20) => {
        const response = await api.get(`${USERS_API}/pending`, {
            params: { page, size }
        });
        return response.data;
    },

    approveUser: async (id) => {
        const response = await api.patch(`${USERS_API}/${id}/approve`);
        return response.data;
    },

    rejectUser: async (id) => {
        const response = await api.patch(`${USERS_API}/${id}/reject`);
        return response.data;
    },

    getPendingCount: async () => {
        const response = await api.get(`${USERS_API}/pending/count`);
        return response.data?.data ?? 0;
    },

    getAllUsersWithStatus: async (page = 0, size = 50) => {
        const response = await api.get(`${USERS_API}`, { params: { page, size } });
        return response.data;
    },

    // DELETE endpoints
    deleteUser: async (id) => {
        const response = await api.delete(`${USERS_API}/${id}`);
        return response.data;
    },

    // Upload endpoints
    uploadProfilePicture: async (file) => {
        const formData = new FormData();
        formData.append('file', file);
        const response = await api.post(`${USERS_API}/me/profile-picture`, formData, {
            headers: {
                'Content-Type': 'multipart/form-data'
            }
        });
        return response.data;
    },

    // Statistics endpoints
    getUserStats: async () => {
        const response = await api.get(`${USERS_API}/stats`);
        return response.data;
    },

    getUsersByRoleStats: async () => {
        const response = await api.get(`${USERS_API}/stats/by-role`);
        return response.data;
    },

    getUserActivityTimeline: async (days = 30) => {
        const response = await api.get(`${USERS_API}/stats/activity?days=${days}`);
        return response.data;
    },

    getRecentLogins: async (limit = 10) => {
        const response = await api.get(`${USERS_API}/recent-logins?limit=${limit}`);
        return response.data;
    },
};

export default { authService, userService };
