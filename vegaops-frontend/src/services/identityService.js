import api from './api';

const BASE_PATH = '/identity';

export const identityService = {
  // Get user status
  getUserStatus: async (userIdentifier) => {
    const response = await api.get(`${BASE_PATH}/users/${userIdentifier}/status`);
    return response.data;
  },

  // Unlock AD account
  unlockAccount: async (request) => {
    const response = await api.post(`${BASE_PATH}/users/unlock`, request);
    return response.data;
  },

  // Reset password
  resetPassword: async (request) => {
    const response = await api.post(`${BASE_PATH}/users/password/reset`, request);
    return response.data;
  },

  // Reset MFA
  resetMfa: async (request) => {
    const response = await api.post(`${BASE_PATH}/users/mfa/reset`, request);
    return response.data;
  },

  // Get active sessions
  getActiveSessions: async (userIdentifier) => {
    const response = await api.get(`${BASE_PATH}/users/${userIdentifier}/sessions`);
    return response.data;
  },

  // Terminate all sessions
  terminateAllSessions: async (userIdentifier) => {
    const response = await api.post(`${BASE_PATH}/users/${userIdentifier}/sessions/terminate`);
    return response.data;
  }
};

export default identityService;