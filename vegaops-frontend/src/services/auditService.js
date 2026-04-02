import api from "./api";

// API endpoints - using the centralized Audit Service
const AUDIT_API = "/auditservice";
// Legacy ticket audits (still available on ticket-service)
const TICKET_AUDITS_API = "/ticketservice/audits";

// Get audit history for a specific ticket (from centralized audit service)
export const getTicketAudits = async (ticketId, page = 0, size = 20) => {
  const response = await api.get(`${AUDIT_API}/ticket/${ticketId}`, {
    params: { page, size },
  });
  return response.data;
};

// Get ticket history (legacy - from ticket service)
export const getTicketHistory = async (ticketId) => {
  try {
    const response = await api.get(`${TICKET_AUDITS_API}/ticket/${ticketId}`);
    return response.data;
  } catch (error) {
    // Fallback to centralized audit service
    const response = await api.get(`${AUDIT_API}/ticket/${ticketId}`);
    return response.data?.content || [];
  }
};

// Get all audits with pagination
export const getAllAudits = async (
  page = 0,
  size = 20,
  sortBy = "timestamp",
  sortDir = "DESC",
) => {
  const response = await api.get(`${AUDIT_API}/all`, {
    params: { page, size, sortBy, sortDir },
  });
  return response.data;
};

// Delete an audit entry
export const deleteAudit = async (id) => {
  await api.delete(`${AUDIT_API}/deleteaudit/${id}`);
};

// Bulk delete multiple audit entries
export const deleteAudits = async (ids) => {
  await api.delete(`${AUDIT_API}/deleteaudits`, { data: ids });
};

// Get audits by entity type and ID
export const getAuditsByEntity = async (
  entityType,
  entityId,
  page = 0,
  size = 20,
) => {
  const response = await api.get(
    `${AUDIT_API}/getauditsbyentity/${entityType}/${entityId}`,
    {
      params: { page, size },
    },
  );
  return response.data;
};

// Get audits by user ID
export const getAuditsByUser = async (userId, page = 0, size = 20) => {
  const response = await api.get(`${AUDIT_API}/getauditsbyuser/${userId}`, {
    params: { page, size },
  });
  return response.data;
};

// Get audit statistics
export const getAuditStats = async (start, end) => {
  const response = await api.get(`${AUDIT_API}/getstats`, {
    params: { start, end },
  });
  return response.data;
};

// Get compliance violations
export const getComplianceViolations = async (start, end) => {
  const response = await api.get(`${AUDIT_API}/getcomplianceviolations`, {
    params: { start, end },
  });
  return response.data;
};

// File compliance report for a ticket
export const fileCompliance = async (ticketId, data) => {
  const response = await api.post(
    `${AUDIT_API}/ticket/${ticketId}/compliance`,
    {
      userId: data.userId,
      userName: data.userName,
      userEmail: data.userEmail,
      description: data.reason || data.description,
      severity: "HIGH",
      correlationId: ticketId,
    },
  );
  return response.data;
};

// Search audits using Elasticsearch
export const searchAudits = async (searchRequest) => {
  const response = await api.post(`${AUDIT_API}/search`, searchRequest);
  return response.data;
};

export const auditService = {
  getTicketAudits,
  getTicketHistory,
  getAllAudits,
  getAuditsByEntity,
  getAuditsByUser,
  getAuditStats,
  getComplianceViolations,
  fileCompliance,
  searchAudits,
  deleteAudit,
  deleteAudits,
};

export default auditService;
