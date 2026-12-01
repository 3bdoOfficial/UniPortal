
import api from "./api";

export const requestService = {
  // Submit selected services from Cart
  createRequest: async (services, image) => {
    const formData = new FormData();

    formData.append("services", JSON.stringify(services));

    if (image) {
      formData.append("image", image);
    }

    const response = await api.post("/requests", formData, {
      headers: {
        "Content-Type": undefined,
      },
    });

    return response.data;
  },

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

  // Cancel a pending request
  cancelRequest: async (id) => {
    const response = await api.patch(`/requests/${id}/cancel`);
    return response.data;
  },

  // Delete a pending request
  deleteRequest: async (id) => {
    const response = await api.delete(`/requests/${id}`);
    return response.data;
  },
};
