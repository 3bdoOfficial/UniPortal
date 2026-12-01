import api from "./api";

export const requestService = {
  // Submit selected services from Cart (one ServiceRequest created per service)
  createRequest: async (cartItems, formDrafts = {}, paymentImage = null) => {
    const formData = new FormData();

    const serializedServices = cartItems.map((service) => {
      const serviceId = service._id || service.id || service.serviceId;
      const draft = formDrafts?.[serviceId] || {};
      const fields = Array.isArray(service.formFields) ? service.formFields : [];

      const formResponses = fields.map((field) => {
        const val = draft[field.fieldId];

        if (field.type === "file") {
          const hasFile = typeof File !== "undefined" && val instanceof File;
          const fileKey = hasFile ? `file_${serviceId}__${field.fieldId}` : "";
          if (hasFile) {
            formData.append(fileKey, val);
          }
          return {
            fieldId: field.fieldId,
            label: field.label,
            type: field.type,
            fileKey,
          };
        }

        return {
          fieldId: field.fieldId,
          label: field.label,
          type: field.type,
          value: typeof val === "string" ? val : "",
        };
      });

      return {
        _id: service._id,
        id: service.id,
        serviceId,
        title: service.title || service.name,
        category: service.category || "",
        description: service.description || "",
        processingTime: service.processingTime || "",
        fee: Number(service.fee ?? service.price) || 0,
        formResponses,
      };
    });

    formData.append("services", JSON.stringify(serializedServices));

    if (paymentImage) {
      formData.append("image", paymentImage);
    }

    const response = await api.post("/requests", formData, {
      headers: {
        "Content-Type": undefined,
      },
    });

    return response.data;
  },

  // Get all requests of the logged-in student
  getMyRequests: async () => {
    const response = await api.get("/requests");
    return response.data;
  },

  // Get one request by ID (Student)
  getRequestById: async (id) => {
    const response = await api.get(`/requests/${id}`);
    return response.data;
  },

  // Update an existing pending request (Student)
  updateRequest: async (id, requestData) => {
    if (requestData instanceof FormData) {
      const response = await api.put(`/requests/${id}`, requestData, {
        headers: { "Content-Type": undefined },
      });
      return response.data;
    }

    const { description, serviceName, formResponses, filesByFieldId, paymentImage } =
      requestData || {};
    const formData = new FormData();

    if (serviceName !== undefined) {
      formData.append("serviceName", serviceName);
    }
    if (description !== undefined) {
      formData.append("description", description);
    }
    if (Array.isArray(formResponses)) {
      const serialized = formResponses.map((resp) => {
        const newFile = filesByFieldId?.[resp.fieldId];
        if (resp.type === "file" && typeof File !== "undefined" && newFile instanceof File) {
          const fileKey = `edit_file__${resp.fieldId}`;
          formData.append(fileKey, newFile);
          return { ...resp, fileKey };
        }
        return resp;
      });
      formData.append("formResponses", JSON.stringify(serialized));
    }
    if (typeof File !== "undefined" && paymentImage instanceof File) {
      formData.append("image", paymentImage);
    }

    const response = await api.put(`/requests/${id}`, formData, {
      headers: { "Content-Type": undefined },
    });
    return response.data;
  },

  // Cancel a pending request (Student)
  cancelRequest: async (id) => {
    const response = await api.patch(`/requests/${id}/cancel`);
    return response.data;
  },

  // Delete a pending request (Student)
  deleteRequest: async (id) => {
    const response = await api.delete(`/requests/${id}`);
    return response.data;
  },

  // Staff: get all submitted student requests
  getManageRequests: async (status) => {
    const params = status && status !== "All" ? { status } : undefined;
    const response = await api.get("/requests/manage", { params });
    return response.data;
  },

  // Staff: get one student request
  getManageRequestById: async (id) => {
    const response = await api.get(`/requests/manage/${id}`);
    return response.data;
  },

  // Staff: update request status & optional staff note
  updateRequestStatus: async (id, payload) => {
    const response = await api.patch(`/requests/manage/${id}/status`, payload);
    return response.data;
  },
};
