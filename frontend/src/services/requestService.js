import api from "./api";

export const requestService = {
  // Get all requests of the logged-in user
  getMyRequests: async () => {
    const response = await api.get("/requests");
    return response.data;
  },

  // Get one request by ID
  getRequestById: async (id) => {
    const response = await api.get(`/requests/${id}`);
    return response.data;
  },

  // Update an existing request
  updateRequest: async (id, requestData) => {
    const response = await api.put(`/requests/${id}`, requestData);
    return response.data;
  },
};