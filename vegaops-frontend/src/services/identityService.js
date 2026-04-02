import api from "./api";

const BASE_PATH = "/identity";

export const identityService = {
  // Get user status (Live from AD)
  getUserStatus: async (userIdentifier) => {
    const response = await api.get(
      `${BASE_PATH}/users/${userIdentifier}/status/live`,
    );
    return response.data;
  },

  // Unlock AD account
  unlockAccount: async (request) => {
    const response = await api.post(`${BASE_PATH}/users/unlock`, request);
    return response.data;
  },

  // Lock AD account
  lockAccount: async (userIdentifier) => {
    const response = await api.post(
      `${BASE_PATH}/users/${userIdentifier}/lock`,
    );
    return response.data;
  },

  // Reset password (generates temporary password)
  resetPassword: async (request) => {
    // Backend expects: userIdentifier, generateTemporaryPassword, forceChangeOnNextLogin, reason, ticketNumber
    const payload = {
      userIdentifier: request.userIdentifier || request.userId,
      generateTemporaryPassword: true,
      forceChangeOnNextLogin: request.requireChange !== false,
      reason: request.reason || "Password reset via management console",
      ticketNumber: request.ticketNumber || null,
    };
    const response = await api.post(
      `${BASE_PATH}/users/password/reset`,
      payload,
    );
    return response.data;
  },

  // Reset MFA
  resetMfa: async (request) => {
    const response = await api.post(`${BASE_PATH}/users/mfa/reset`, request);
    return response.data;
  },

  // Get active sessions
  getActiveSessions: async (userIdentifier) => {
    const response = await api.get(
      `${BASE_PATH}/users/${userIdentifier}/sessions`,
    );
    return response.data;
  },

  // Terminate all sessions
  terminateAllSessions: async (userIdentifier) => {
    const response = await api.post(
      `${BASE_PATH}/users/${userIdentifier}/sessions/terminate`,
    );
    return response.data;
  },

  // Restore session — notifies user their access has been restored
  restoreSession: async (userIdentifier) => {
    const response = await api.post(
      `${BASE_PATH}/users/${userIdentifier}/sessions/restore`,
    );
    return response.data;
  },

  // Create user in Active Directory via SuperOps PowerShell on Win Server 2022 DC
  createAdUser: async (userData) => {
    const response = await api.post(`${BASE_PATH}/users/create-ad`, userData);
    return response.data;
  },

  // Link web user to AD account
  linkAdAccount: async (userId, adUsername) => {
    const response = await api.post(`${BASE_PATH}/users/${userId}/link-ad`, {
      adUsername,
    });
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

  // Verify the current lock/unlock state of an account directly from Azure AD
  // Returns: { username, adObjectId, linkedToAzureAd, azureAdStatus, isLocked, message }
  verifyLockStatus: async (userIdentifier) => {
    const response = await api.get(
      `${BASE_PATH}/users/${userIdentifier}/verify-lock-status`,
    );
    return response.data;
  },

  // Sync AD info (department, title, display name) from AD
  syncAdInfo: async (userId) => {
    const response = await api.post(`${BASE_PATH}/users/${userId}/sync-ad`);
    return response.data;
  },

  syncUsersFromUserService: async () => {
    const response = await api.post(
      `${BASE_PATH}/users/sync-from-users-service`,
    );
    return response.data;
  },

  // Sync users from Active Directory
  syncUsersFromAD: async () => {
    const response = await api.post(`${BASE_PATH}/users/sync-from-ad`);
    return response.data;
  },

  // Register an existing Azure AD user as a VegaOps staff member (identity + user service)
  // Optionally pass companyId to also assign them to a company
  addAzureAdUserToStaff: async (dto, companyId) => {
    const params = companyId ? { companyId } : {};
    const response = await api.post(`${BASE_PATH}/users/add-to-staff`, dto, {
      params,
    });
    return response.data;
  },

  // Create user (delegates to User Service)
  createUser: async (userData) => {
    // This calls the User Service to create a user in VegaOps
    const response = await api.post("/users", userData);
    return response.data;
  },

  // Create user with AD account
  createUserWithAD: async (userData) => {
    // This creates user in both VegaOps and Active Directory
    const response = await api.post(`${BASE_PATH}/users/create-ad`, userData);
    return response.data;
  },

  // Provision a new user into Azure AD and register them under a specific company
  provisionCompanyUser: async (companyId, data) => {
    const response = await api.post(
      `${BASE_PATH}/companies/${companyId}/provision-user`,
      data,
    );
    return response.data;
  },

  // Create user in Azure AD only (full flow: AD + VegaOps app)
  createFullAzureAdUser: async (data) => {
    const response = await api.post(`${BASE_PATH}/ad-users/create-full`, data);
    return response.data;
  },

  // Get the Azure AD tenant domain configured on the backend (used for UPN construction)
  getTenantDomain: async () => {
    const response = await api.get(`${BASE_PATH}/tenant-domain`);
    return response.data?.tenantDomain;
  },

  // Update identity user profile fields (displayName, department, jobTitle)
  updateIdentityUser: async (userId, data) => {
    const response = await api.patch(`${BASE_PATH}/users/${userId}`, data);
    return response.data;
  },

  // Delete a user from the identity service store
  deleteIdentityUser: async (userId) => {
    await api.delete(`${BASE_PATH}/users/${userId}`);
  },
};

export default identityService;
