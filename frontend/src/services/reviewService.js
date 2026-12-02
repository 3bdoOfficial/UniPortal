import api from "./api";

export const reviewService = {
  getReviews: async (filters = {}) => {
    const params = {};
    if (filters.serviceId) params.serviceId = filters.serviceId;
    if (filters.serviceRequestId) {
      params.serviceRequestId = filters.serviceRequestId;
    }

    const response = await api.get("/reviews", {
      params: Object.keys(params).length > 0 ? params : undefined,
    });
    return response.data;
  },

  getEligibleRequests: async () => {
    const response = await api.get("/reviews/eligible");
    return response.data;
  },

  createReview: async (reviewData) => {
    const response = await api.post("/reviews", reviewData);
    return response.data;
  },

  updateReview: async (id, reviewData) => {
    const response = await api.put(`/reviews/${id}`, reviewData);
    return response.data;
  },

  deleteReview: async (id) => {
    const response = await api.delete(`/reviews/${id}`);
    return response.data;
  },
};
