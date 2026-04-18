import api from "./api";

const BASE = "/identity/companies";

export const companyService = {
  /** List all companies with user counts. Returns CompanyDto[]. */
  listCompanies: () => api.get(BASE),

  /** Get a single company by UUID. */
  getCompany: (id) => api.get(`${BASE}/${id}`),

  /** List users belonging to a company. Returns UserSummaryDto[]. */
  getCompanyUsers: (id) => api.get(`${BASE}/${id}/users`),

  /** Create a new company. Payload: { name, displayName, domain?, description? } */
  createCompany: (data) => api.post(BASE, data),

  /** Partially update a company. Payload: { displayName?, domain?, description?, status? } */
  updateCompany: (id, data) => api.put(`${BASE}/${id}`, data),

  /** Delete a company (only when it has no users). */
  deleteCompany: (id) => api.delete(`${BASE}/${id}`),

  /** Get user summary by UUID — used by the User Detail page header. */
  getUserSummary: (userId) => api.get(`/identity/users/${userId}/summary`),

  /** Create a new Azure AD security group for a company (requires Group.ReadWrite.All). */
  createAdGroup: (id) => api.post(`${BASE}/${id}/ad-group`),

  /** Link an existing Azure AD group to a company by its object ID. */
  linkAdGroup: (id, adGroupId) =>
    api.put(`${BASE}/${id}/ad-group`, { adGroupId }),

  /** Remove the Azure AD group link from a company (does not delete the group in Azure AD). */
  unlinkAdGroup: (id) => api.delete(`${BASE}/${id}/ad-group`),

  /** List all registered users not assigned to any company. */
  getUnassignedUsers: () => api.get(`${BASE}/unassigned-users`),

  /** Assign an existing registered user to a company. */
  assignUser: (companyId, userId) =>
    api.put(`${BASE}/${companyId}/users/${userId}`),

  /** Remove a user from a company (unlinks — does NOT delete the user). */
  removeUser: (companyId, userId) =>
    api.delete(`${BASE}/${companyId}/users/${userId}`),

  /** Test Azure AD connection before saving (wizard step 2). */
  testAzureConnection: (tenantId, clientId, clientSecret) =>
    api.post(`${BASE}/test-azure-connection`, {
      tenantId,
      clientId,
      clientSecret,
    }),

  /** Fetch users from a company's own Azure AD tenant (wizard step 3). */
  fetchAzureUsers: (companyId) => api.get(`${BASE}/${companyId}/azure-users`),

  /** Import selected Azure AD users into VegaOps. */
  importAzureUsers: (companyId, azureUserIds) =>
    api.post(`${BASE}/${companyId}/import-azure-users`, { azureUserIds }),
};

export default companyService;
