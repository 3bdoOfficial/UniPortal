import api from "./api";

const buildServiceQueryParams = (params = {}, includeStatus = false) => {
  const query = {};
  if (params.page) query.page = params.page;
  if (params.limit) query.limit = params.limit;
  if (params.q && String(params.q).trim()) {
    query.q = String(params.q).trim();
  }
  if (params.category && params.category !== "All") {
    query.category = params.category;
  }
  if (params.feeType && params.feeType !== "all") {
    query.feeType = params.feeType;
  }
  if (params.sortBy && params.sortBy !== "relevance") {
    query.sortBy = params.sortBy;
  }
  if (includeStatus && params.status && params.status !== "all") {
    query.status = params.status;
  }
  return Object.keys(query).length > 0 ? query : undefined;
};

export const serviceCatalogService = {
  // Public: get active (published) services from MongoDB (paginated when page/limit provided)
  getPublicServices: async (params = {}) => {
    const query = buildServiceQueryParams(params, false);
    const response = await api.get("/services", { params: query });
    return response.data;
  },

  // Public: YouTube-style backend title & close-title suggestions for active services
  getServiceSuggestions: async ({ q, category = "All", feeType = "all", limit = 8 } = {}) => {
    const clean = typeof q === "string" ? q.trim() : "";
    if (!clean) return { success: true, suggestions: [] };

    const params = { q: clean, limit };
    if (category && category !== "All") params.category = category;
    if (feeType && feeType !== "all") params.feeType = feeType;

    const response = await api.get("/services/suggestions", { params });
    return response.data;
  },

  // Public: get a single active service by ID
  getPublicServiceById: async (id) => {
    const response = await api.get(`/services/${id}`);
    return response.data;
  },

  // Staff only: get shared list of services (active + draft; paginated when page/limit provided)
  getManageServices: async (params = {}) => {
    const query = buildServiceQueryParams(params, true);
    const response = await api.get("/services/manage", { params: query });
    return response.data;
  },

  // Staff only: YouTube-style backend title suggestions across all/filtered services
  getManageServiceSuggestions: async ({
    q,
    category = "All",
    feeType = "all",
    status = "all",
    limit = 8,
  } = {}) => {
    const clean = typeof q === "string" ? q.trim() : "";
    if (!clean) return { success: true, suggestions: [] };

    const params = { q: clean, limit };
    if (category && category !== "All") params.category = category;
    if (feeType && feeType !== "all") params.feeType = feeType;
    if (status && status !== "all") params.status = status;

    const response = await api.get("/services/manage/suggestions", { params });
    return response.data;
  },

  // Staff only: get a single service (active or draft) with its formFields
  getManageServiceById: async (id) => {
    const response = await api.get(`/services/manage/${id}`);
    return response.data;
  },

  // Staff only: create a new service (with optional formFields)
  createService: async (serviceData) => {
    const response = await api.post("/services", serviceData);
    return response.data;
  },

  // Staff only: update an existing service
  updateService: async (id, serviceData) => {
    const response = await api.put(`/services/${id}`, serviceData);
    return response.data;
  },

  // Staff only: update only the custom form fields (and optional status) of a service
  updateServiceFields: async (id, formFields, status) => {
    const payload = status ? { formFields, status } : { formFields };
    const response = await api.put(`/services/${id}/fields`, payload);
    return response.data;
  },

  // Staff only: toggle/set active or draft status
  updateServiceStatus: async (id, status) => {
    const response = await api.patch(`/services/${id}/status`, { status });
    return response.data;
  },

  // Staff only: delete a service
  deleteService: async (id) => {
    const response = await api.delete(`/services/${id}`);
    return response.data;
  },
};
