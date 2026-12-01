import api from "./api";

export const serviceCatalogService = {
  // Public: get all active (published) services from MongoDB
  getPublicServices: async () => {
    const response = await api.get("/services");
    return response.data;
  },

  // Public: get a single active service by ID
  getPublicServiceById: async (id) => {
    const response = await api.get(`/services/${id}`);
    return response.data;
  },

  // Staff only: get shared list of all services (active + draft)
  getManageServices: async () => {
    const response = await api.get("/services/manage");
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
