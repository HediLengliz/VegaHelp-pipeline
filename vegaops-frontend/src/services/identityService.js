import api from './api';

const BASE_PATH = '/identity';

export const identityService = {
  // Get user status (Live from AD)
  getUserStatus: async (userIdentifier) => {
    const response = await api.get(`${BASE_PATH}/users/${userIdentifier}/status/live`);
    return response.data;
  },

  // Unlock AD account
  unlockAccount: async (request) => {
    const response = await api.post(`${BASE_PATH}/users/unlock`, request);
    return response.data;
  },

  // Lock AD account
  lockAccount: async (userIdentifier) => {
    const response = await api.post(`${BASE_PATH}/users/${userIdentifier}/lock`);
    return response.data;
  },

  // Reset password (generates temporary password)
  resetPassword: async (request) => {
    // Backend expects: userIdentifier, generateTemporaryPassword, forceChangeOnNextLogin, reason, ticketNumber
    const payload = {
      userIdentifier: request.userIdentifier || request.userId,
      generateTemporaryPassword: true,
      forceChangeOnNextLogin: request.requireChange !== false,
      reason: request.reason || 'Password reset via management console',
      ticketNumber: request.ticketNumber || null
    };
    const response = await api.post(`${BASE_PATH}/users/password/reset`, payload);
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
  },

  // Create user in Active Directory via SuperOps PowerShell on Win Server 2022 DC
  createAdUser: async (userData) => {
    const response = await api.post(`${BASE_PATH}/users/create-ad`, userData);
    return response.data;
  },

  // Link web user to AD account
  linkAdAccount: async (userId, adUsername) => {
    const response = await api.post(`${BASE_PATH}/users/${userId}/link-ad`, { adUsername });
    return response.data;
  },

  // Unlink AD account from web user
  unlinkAdAccount: async (userId) => {
    const response = await api.delete(`${BASE_PATH}/users/${userId}/link-ad`);
    return response.data;
  },

  // Get live AD status for a linked user
  getAdStatus: async (userId) => {
    const response = await api.get(`${BASE_PATH}/users/${userId}/ad-status`);
    return response.data;
  },

  // Sync AD info (department, title, display name) from AD
  syncAdInfo: async (userId) => {
    const response = await api.post(`${BASE_PATH}/users/${userId}/sync-ad`);
    return response.data;
  }
};

export default identityService;