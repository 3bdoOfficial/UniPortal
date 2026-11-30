import Order from "../models/Order.js";

const buildOrderNumber = () => {
  const timePart = Date.now().toString().slice(-6);
  const randPart = Math.floor(100 + Math.random() * 900);
  return `UNI-${timePart}-${randPart}`;
};

// POST /api/orders
export const createOrder = async (req, res, next) => {
  try {
    const { services } = req.body;

    if (!Array.isArray(services) || services.length === 0) {
      return res.status(400).json({
        success: false,
        message: "Please select at least one service before submitting.",
      });
    }

    // Normalize and prevent duplicate services within the same order
    const seenIds = new Set();
    const normalizedServices = [];

    for (const item of services) {
      const serviceId = String(item?._id || item?.id || item?.serviceId || "").trim();
      const title = String(item?.title || item?.name || "").trim();

      if (!serviceId || !title) {
        return res.status(400).json({
          success: false,
          message: "Each selected service must include an id and a title.",
        });
      }

      if (seenIds.has(serviceId)) continue;
      seenIds.add(serviceId);

      const fee = Math.max(0, Number(item?.fee ?? item?.price) || 0);

      normalizedServices.push({
        serviceId,
        title,
        category: String(item?.category || "").trim(),
        description: String(item?.description || "").trim(),
        processingTime: String(item?.processingTime || "").trim(),
        fee,
      });
    }

    const totalFee = normalizedServices.reduce((sum, s) => sum + s.fee, 0);

    const order = await Order.create({
      user: req.user._id,
      userEmail: req.user.email,
      studentId: req.user.studentId || "",
      studentName: `${req.user.firstName || ""} ${req.user.lastName || ""}`.trim(),
      orderNumber: buildOrderNumber(),
      services: normalizedServices,
      totalFee,
      status: "Pending",
    });

    return res.status(201).json({
      success: true,
      message: "Order submitted successfully",
      order,
    });
  } catch (error) {
    next(error);
  }
};

// GET /api/orders/my
export const getMyOrders = async (req, res, next) => {
  try {
    const orders = await Order.find({ user: req.user._id }).sort({
      createdAt: -1,
    });

    return res.json({
      success: true,
      count: orders.length,
      orders,
    });
  } catch (error) {
    next(error);
  }
};
