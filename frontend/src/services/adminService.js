import api from "./api";

export const adminService = {
  createStaff: async (staffData) => {
    const response = await api.post("/admin/staff", staffData);
    return response.data;
  },
};
