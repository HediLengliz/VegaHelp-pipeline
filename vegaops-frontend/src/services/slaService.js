import api from "./api";

const SLA_API = "/ticketservice/sla";

export const getSlaStatus = async (ticketId) => {
  const response = await api.get(`${SLA_API}/getstatus/${ticketId}`);
  return response.data;
};

export const getSlaStatusByNumber = async (ticketNumber) => {
  const response = await api.get(
    `${SLA_API}/getstatusbynumber/${ticketNumber}`,
  );
  return response.data;
};

export const getAllPolicies = async () => {
  const response = await api.get(`${SLA_API}/getpolicies`);
  return response.data;
};

export const getEnabledPolicies = async () => {
  const response = await api.get(`${SLA_API}/getenabledpolicies`);
  return response.data;
};

export const getPolicyByPriority = async (priority) => {
  const response = await api.get(`${SLA_API}/getpolicybypriority/${priority}`);
  return response.data;
};

export const createPolicy = async (policyData) => {
  const response = await api.post(`${SLA_API}/createpolicy`, policyData);
  return response.data;
};

export const updatePolicy = async (policyId, policyData) => {
  const response = await api.put(
    `${SLA_API}/updatepolicy/${policyId}`,
    policyData,
  );
  return response.data;
};

export const deletePolicy = async (policyId) => {
  const response = await api.delete(`${SLA_API}/deletepolicy/${policyId}`);
  return response.data;
};

export const slaService = {
  getSlaStatus,
  getSlaStatusByNumber,
  getAllPolicies,
  getEnabledPolicies,
  getPolicyByPriority,
  createPolicy,
  updatePolicy,
  deletePolicy,
};

export default slaService;
