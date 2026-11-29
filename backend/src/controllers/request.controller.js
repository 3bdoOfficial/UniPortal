

import ServiceRequest from "../models/ServiceRequest.js";

// 1. Get all requests belonging to the logged-in user
export const getMyRequests = async (req, res, next) => {
  try {
    const requests = await ServiceRequest.find({
      user: req.user._id,
    }).sort({ createdAt: -1 });

    res.status(200).json({
      success: true,
      count: requests.length,
      data: requests,
    });
  } catch (error) {
    next(error);
  }
};

// 2. Get one request by ID
export const getRequestById = async (req, res, next) => {
  try {
    const request = await ServiceRequest.findOne({
      _id: req.params.id,
      user: req.user._id,
    });

    if (!request) {
      return res.status(404).json({
        success: false,
        message: "Request not found",
      });
    }

    res.status(200).json({
      success: true,
      data: request,
    });
  } catch (error) {
    next(error);
  }
};

// 3. Update an existing request
export const updateRequest = async (req, res, next) => {
  try {
    const { serviceName, description } = req.body;

    // Validate that at least one field is provided
    if (
      serviceName === undefined &&
      description === undefined
    ) {
      return res.status(400).json({
        success: false,
        message: "Please provide at least one field to update",
      });
    }

    // Validate field types and empty values
    if (
      (serviceName !== undefined &&
        (typeof serviceName !== "string" ||
          serviceName.trim() === "")) ||
      (description !== undefined &&
        (typeof description !== "string" ||
          description.trim() === ""))
    ) {
      return res.status(400).json({
        success: false,
        message: "Fields must contain valid text",
      });
    }

    const request = await ServiceRequest.findOne({
      _id: req.params.id,
      user: req.user._id,
    });

    if (!request) {
      return res.status(404).json({
        success: false,
        message: "Request not found",
      });
    }

    // Only pending requests can be updated
    if (request.status !== "Pending") {
      return res.status(400).json({
        success: false,
        message: "Only pending requests can be updated",
      });
    }

    if (serviceName !== undefined) {
      request.serviceName = serviceName.trim();
    }

    if (description !== undefined) {
      request.description = description.trim();
    }

    await request.save();

    res.status(200).json({
      success: true,
      message: "Request updated successfully",
      data: request,
    });
  } catch (error) {
    if (error.name === "ValidationError") {
      return res.status(400).json({
        success: false,
        message: error.message,
      });
    }

    next(error);
  }
};
