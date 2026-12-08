import api from "./api";

export const authService = {
  register: async (userData) => {
    const response = await api.post("/auth/register", userData);
    return response.data;
  },

  login: async (credentials) => {
    const response = await api.post("/auth/login", credentials);
    return response.data;
  },

  logout: async (token) => {
    const config = token
      ? { headers: { Authorization: `Bearer ${token}` } }
      : undefined;
    const response = await api.post("/auth/logout", null, config);
    return response.data;
  },

  getProfile: async () => {
    const response = await api.get("/auth/profile");
    return response.data;
  },

  updateProfile: async (profileData) => {
    const response = await api.put("/auth/profile", profileData);
    return response.data;
  },

  uploadProfileAvatar: async (file) => {
    const formData = new FormData();
    formData.append("image", file);
    const response = await api.put("/auth/profile/avatar", formData, {
      headers: { "Content-Type": undefined },
    });
    return response.data;
  },

  deleteProfileAvatar: async () => {
    const response = await api.delete("/auth/profile/avatar");
    return response.data;
  },
};
