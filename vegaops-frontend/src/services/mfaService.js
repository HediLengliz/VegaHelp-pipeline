import api from './api';

const MFA_API = '/mfa';

// MFA Service - handles multi-factor authentication API calls
export const mfaService = {
    // Get current MFA status
    getMfaStatus: async () => {
        try {
            const response = await api.get(`${MFA_API}/status`);
            return response.data;
        } catch (error) {
            // Handle 404 - MFA endpoint not available
            if (error.response?.status === 404) {
                console.log('MFA service not available (404)');
                return { data: { enabled: false, available: false } };
            }
            // Handle 401 - Not authenticated
            if (error.response?.status === 401) {
                console.log('User not authenticated for MFA check');
                return { data: { enabled: false, available: true } };
            }
            // Return default disabled state on error
            console.log('MFA status check failed, assuming disabled:', error.message);
            return { data: { enabled: false, available: true } };
        }
    },

    // Initiate MFA setup - generates secret and QR code
    setupMfa: async () => {
        const response = await api.post(`${MFA_API}/setup`);
        return response.data;
    },

    // Verify MFA setup code and enable MFA
    verifyMfaSetup: async (code) => {
        const response = await api.post(`${MFA_API}/verify-setup`, { code });
        return response.data;
    },

    // Disable MFA for the current user
    disableMfa: async (password) => {
        const response = await api.post(`${MFA_API}/disable`, { password });
        return response.data;
    },

    // Regenerate backup codes
    regenerateBackupCodes: async () => {
        const response = await api.post(`${MFA_API}/regenerate-backup-codes`);
        return response.data;
    },
};

// Extended Auth Service with MFA login support
export const authMfaService = {
    // Verify MFA code during login
    verifyMfaLogin: async (tempToken, code) => {
        const response = await api.post('/auth/mfa/verify', {
            tempToken,
            code,
        });
        return response.data;
    },
};

export default { mfaService, authMfaService };
