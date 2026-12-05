import api from "./api";

const buildAnnouncementFormData = ({
  title,
  content,
  category,
  pinned,
  image,
  removeImage,
}) => {
  const formData = new FormData();
  formData.append("title", title);
  formData.append("content", content);
  formData.append("category", category);
  formData.append("pinned", String(Boolean(pinned)));

  if (typeof File !== "undefined" && image instanceof File) {
    formData.append("image", image);
  } else if (removeImage) {
    formData.append("removeImage", "true");
  }

  return formData;
};

export const announcementService = {
  getAnnouncements: async (params = {}) => {
    const query = {};
    if (params.page) query.page = params.page;
    if (params.limit) query.limit = params.limit;
    if (params.q && String(params.q).trim()) {
      query.q = String(params.q).trim();
    }
    if (params.category && params.category !== "All") {
      query.category = params.category;
    }

    const response = await api.get("/announcements", {
      params: Object.keys(query).length > 0 ? query : undefined,
    });
    return response.data;
  },

  getSuggestions: async (q, category = "All", limit = 8) => {
    const clean = typeof q === "string" ? q.trim() : "";
    if (!clean) return { success: true, suggestions: [] };

    const params = { q: clean, limit };
    if (category && category !== "All") {
      params.category = category;
    }

    const response = await api.get("/announcements/suggestions", { params });
    return response.data;
  },

  getAnnouncementById: async (id) => {
    const response = await api.get(`/announcements/${id}`);
    return response.data;
  },

  createAnnouncement: async (payload) => {
    const formData = buildAnnouncementFormData(payload);
    const response = await api.post("/announcements", formData, {
      headers: { "Content-Type": undefined },
    });
    return response.data;
  },

  updateAnnouncement: async (id, payload) => {
    const formData = buildAnnouncementFormData(payload);
    const response = await api.put(`/announcements/${id}`, formData, {
      headers: { "Content-Type": undefined },
    });
    return response.data;
  },

  deleteAnnouncement: async (id) => {
    const response = await api.delete(`/announcements/${id}`);
    return response.data;
  },
};
