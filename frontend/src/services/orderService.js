import api from "./api";

export const orderService = {
  createOrder: async (services) => {
    const response = await api.post("/orders", { services });
    return response.data;
  },

  getMyOrders: async () => {
    const response = await api.get("/orders/my");
    return response.data;
  },
};
