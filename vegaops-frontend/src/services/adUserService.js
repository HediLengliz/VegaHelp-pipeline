import api from "./api";

export const adUserService = {
  /**
   * Fetch all Azure AD users merged with VegaOps app user data.
   * Returns AzureAdUserDto[] from GET /identity/ad-users/list
   */
  listAdUsers: () => api.get("/identity/ad-users/list"),

  /**
   * Create a user in Azure AD + register them in VegaOps app.
   * @param {Object} data - CreateAzureAdUserRequest payload (may include companyId)
   */
  createFullUser: (data) => api.post("/identity/ad-users/create-full", data),

  /**
   * Update an Azure AD user's profile fields (displayName, department, jobTitle).
   * @param {string} adObjectId - Azure AD object ID
   * @param {Object} updates - fields to update
   */
  updateAdUser: (adObjectId, updates) =>
    api.patch(`/identity/ad-users/${adObjectId}`, updates),

  /**
   * Delete an Azure AD user and remove the local identity record.
   * @param {string} adObjectId - Azure AD object ID
   */
  deleteAdUser: (adObjectId) => api.delete(`/identity/ad-users/${adObjectId}`),
};

export default adUserService;
