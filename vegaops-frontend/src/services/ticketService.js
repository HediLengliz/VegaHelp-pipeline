import api from './api';

const TICKETS_API = '/tickets';

export const createTicket = async (ticketData) => {
  const response = await api.post(`${TICKETS_API}/createticket`, ticketData);
  return response.data;
};

export const getAllTickets = async (page = 0, size = 20, sortBy = 'createdAt', sortDir = 'DESC') => {
  const response = await api.get(`${TICKETS_API}/getalltickets`, {
    params: { page, size, sortBy, sortDir }
  });
  return response.data;
};

export const getMyTickets = async (page = 0, size = 20) => {
  const response = await api.get(`${TICKETS_API}/getmytickets`, {
    params: { page, size }
  });
  return response.data;
};

export const getMySubmittedTickets = async (page = 0, size = 20) => {
  const response = await api.get(`${TICKETS_API}/getmysubmittedtickets`, {
    params: { page, size }
  });
  return response.data;
};

export const getOpenTickets = async (page = 0, size = 20) => {
  const response = await api.get(`${TICKETS_API}/getopentickets`, {
    params: { page, size }
  });
  return response.data;
};

export const getTicketById = async (ticketId) => {
  const response = await api.get(`${TICKETS_API}/getticket/${ticketId}`);
  return response.data;
};

export const getTicketByNumber = async (ticketNumber) => {
  const response = await api.get(`${TICKETS_API}/getticketbynumber/${ticketNumber}`);
  return response.data;
};

export const getTicketDetail = async (ticketId) => {
  const response = await api.get(`${TICKETS_API}/getticketdetail/${ticketId}`);
  return response.data;
};

export const getTicketDetailByNumber = async (ticketNumber) => {
  const response = await api.get(`${TICKETS_API}/getticketdetailbynumber/${ticketNumber}`);
  return response.data;
};

export const updateTicket = async (ticketId, ticketData) => {
  const response = await api.put(`${TICKETS_API}/updateticket/${ticketId}`, ticketData);
  return response.data;
};

export const assignTicket = async (ticketId, assignData) => {
  const response = await api.post(`${TICKETS_API}/assignticket/${ticketId}`, assignData);
  return response.data;
};

export const escalateTicket = async (ticketId, escalateData) => {
  const response = await api.post(`${TICKETS_API}/escalateticket/${ticketId}`, escalateData);
  return response.data;
};

export const resolveTicket = async (ticketId, resolution, resolutionCode = null) => {
  const response = await api.post(`${TICKETS_API}/resolveticket/${ticketId}`, null, {
    params: { resolution, resolutionCode }
  });
  return response.data;
};

export const closeTicket = async (ticketId) => {
  const response = await api.post(`${TICKETS_API}/${ticketId}/close`);
  return response.data;
};

export const reopenTicket = async (ticketId) => {
  const response = await api.post(`${TICKETS_API}/${ticketId}/reopen`);
  return response.data;
};

export const fileComplianceViolation = async (ticketId, reason, violationType) => {
  const response = await api.post(`${TICKETS_API}/${ticketId}/compliance`, null, {
    params: { reason, violationType }
  });
  return response.data;
};

export const getComplianceTickets = async (page = 0, size = 20, mine = false) => {
  const response = await api.get(`${TICKETS_API}/compliance`, {
    params: { page, size, mine }
  });
  return response.data;
};

export const updateComplianceViolation = async (ticketId, reason, violationType) => {
  const response = await api.put(`${TICKETS_API}/${ticketId}/compliance`, null, {
    params: { reason, violationType }
  });
  return response.data;
};

export const clearComplianceViolation = async (ticketId) => {
  const response = await api.delete(`${TICKETS_API}/${ticketId}/compliance`);
  return response.data;
};

export const deleteTicket = async (ticketId) => {
  const response = await api.delete(`${TICKETS_API}/deleteticket/${ticketId}`);
  return response.data;
};

export const getTicketsByStatus = async (status, page = 0, size = 20) => {
  const response = await api.get(`${TICKETS_API}/getticketsbystatus/${status}`, {
    params: { page, size }
  });
  return response.data;
};

export const getUnassignedTickets = async (page = 0, size = 20) => {
  const response = await api.get(`${TICKETS_API}/getunassignedtickets`, {
    params: { page, size }
  });
  return response.data;
};

export const getOverdueTickets = async (page = 0, size = 20) => {
  const response = await api.get(`${TICKETS_API}/getoverduetickets`, {
    params: { page, size }
  });
  return response.data;
};

export const searchTickets = async (query, page = 0, size = 20) => {
  const response = await api.get(`${TICKETS_API}/search`, {
    params: { q: query, page, size }
  });
  return response.data;
};

export const getTicketStats = async () => {
  const response = await api.get(`${TICKETS_API}/getstats`);
  return response.data;
};

export const TICKET_PRIORITIES = ['LOW', 'MEDIUM', 'HIGH', 'CRITICAL'];
export const TICKET_CATEGORIES = [
  'HARDWARE', 'SOFTWARE', 'NETWORK', 'EMAIL', 'ACCOUNT_ACCESS',
  'PASSWORD_RESET', 'MFA', 'VPN', 'PRINTER', 'SECURITY',
  'DATA_RECOVERY', 'NEW_REQUEST', 'CHANGE_REQUEST', 'OTHER'
];
export const TICKET_STATUSES = [
  'NEW', 'OPEN', 'IN_PROGRESS', 'PENDING_USER', 'PENDING_VENDOR',
  'ON_HOLD', 'RESOLVED', 'CLOSED', 'CANCELLED'
];

export const ticketService = {
  createTicket,
  getAllTickets,
  getMyTickets,
  getMySubmittedTickets,
  getOpenTickets,
  getTicketById,
  getTicketByNumber,
  getTicketDetail,
  getTicketDetailByNumber,
  updateTicket,
  assignTicket,
  escalateTicket,
  resolveTicket,
  closeTicket,
  reopenTicket,
  fileComplianceViolation,
  getComplianceTickets,
  updateComplianceViolation,
  clearComplianceViolation,
  deleteTicket,
  getTicketsByStatus,
  getUnassignedTickets,
  getOverdueTickets,
  searchTickets,
  getTicketStats,
  syncSuperOpsTickets: async () => {
    const response = await api.post('/superops/tickets/sync');
    return response.data;
  },
  getSuperOpsStatus: async () => {
    const response = await api.get('/superops/tickets/status');
    return response.data;
  }
};

export default ticketService;

