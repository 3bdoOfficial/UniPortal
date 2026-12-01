
import fs from "fs/promises";
import mongoose from "mongoose";
import ServiceRequest from "../models/ServiceRequest.js";

const cleanupUploadedFile = async (file) => {
  if (!file?.path) return;
  try {
    await fs.unlink(file.path);
  } catch {
    // Ignore cleanup errors if the file was already removed
  }
};

const buildRequestNumber = () => {
  const timePart = Date.now().toString().slice(-6);
  const randPart = Math.floor(100 + Math.random() * 900);
  return `UNI-${timePart}-${randPart}`;
};

const findOwnedRequest = async (id, userId) => {
  if (!mongoose.Types.ObjectId.isValid(id)) return null;
  return ServiceRequest.findOne({ _id: id, user: userId });
};

// POST /api/requests - Create request
export const createRequest = async (req, res, next) => {
  try {
    let { services, serviceName, description } = req.body || {};

    if (typeof services === "string") {
      try {
        services = JSON.parse(services);
      } catch {
        await cleanupUploadedFile(req.file);
        return res.status(400).json({
          success: false,
          message: "Invalid services data.",
        });
      }
    }

    if (Array.isArray(services) && services.length > 0) {
      const seenIds = new Set();
      const normalizedServices = [];

      for (const item of services) {
        const serviceId = String(
          item?._id || item?.id || item?.serviceId || ""
        ).trim();

        const title = String(item?.title || item?.name || "").trim();

        if (!serviceId || !title) {
          await cleanupUploadedFile(req.file);
          return res.status(400).json({
            success: false,
            message: "Each selected service must include an id and a title.",
          });
        }

        if (seenIds.has(serviceId)) continue;
        seenIds.add(serviceId);

        const fee = Math.max(0, Number(item?.fee ?? item?.price) || 0);

        normalizedServices.push({
          ...(mongoose.Types.ObjectId.isValid(serviceId) && {
            service: serviceId,
          }),
          serviceId,
          title,
          category: String(item?.category || "").trim(),
          description: String(item?.description || "").trim(),
          processingTime: String(item?.processingTime || "").trim(),
          fee,
          requirements: Array.isArray(item?.requirements)
            ? item.requirements.map((r) => String(r).trim()).filter(Boolean)
            : [],
          requiredDocuments: Array.isArray(item?.requiredDocuments)
            ? item.requiredDocuments.map((d) => String(d).trim()).filter(Boolean)
            : [],
        });
      }

      const totalFee = normalizedServices.reduce(
        (sum, s) => sum + s.fee,
        0
      );

      const generatedServiceName =
        serviceName?.trim() ||
        (normalizedServices.length === 1
          ? normalizedServices[0].title
          : `${normalizedServices[0].title} (+${normalizedServices.length - 1} more)`);

      const titlesList = normalizedServices.map((s) => s.title).join(", ");

      const generatedDescription =
        description?.trim() && description.trim().length >= 10
          ? description.trim()
          : `Requested services: ${titlesList}`;

      const created = await ServiceRequest.create({
        user: req.user._id,
        userEmail: req.user.email || "",
        studentId: req.user.studentId || "",
        studentName: `${req.user.firstName || ""} ${req.user.lastName || ""}`.trim(),
        requestNumber: buildRequestNumber(),
        serviceName: generatedServiceName.slice(0, 200),
        description: generatedDescription.slice(0, 1000),
        services: normalizedServices,
        imageUrl: req.file ? `/uploads/${req.file.filename}` : "",
        totalFee,
        status: "Pending",
      });

      return res.status(201).json({
        success: true,
        message: "Request submitted successfully",
        data: created,
      });
    }

    if (!serviceName?.trim() || !description?.trim()) {
      await cleanupUploadedFile(req.file);
      return res.status(400).json({
        success: false,
        message: "Please select at least one service before submitting.",
      });
    }

    const created = await ServiceRequest.create({
      user: req.user._id,
      userEmail: req.user.email || "",
      studentId: req.user.studentId || "",
      studentName: `${req.user.firstName || ""} ${req.user.lastName || ""}`.trim(),
      requestNumber: buildRequestNumber(),
      serviceName: serviceName.trim(),
      description: description.trim(),
      services: [],
      imageUrl: req.file ? `/uploads/${req.file.filename}` : "",
      totalFee: 0,
      status: "Pending",
    });

    return res.status(201).json({
      success: true,
      message: "Request submitted successfully",
      data: created,
    });
  } catch (error) {
    await cleanupUploadedFile(req.file);

    if (error.name === "ValidationError") {
      return res.status(400).json({
        success: false,
        message: error.message,
      });
    }

    next(error);
  }
};

// GET /api/requests - Get my requests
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

// GET /api/requests/:id - Get one request
export const getRequestById = async (req, res, next) => {
  try {
    const request = await findOwnedRequest(req.params.id, req.user._id);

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

// PUT /api/requests/:id - Update request (Pending only)
export const updateRequest = async (req, res, next) => {
  try {
    const { serviceName, description } = req.body;

    if (serviceName === undefined && description === undefined) {
      return res.status(400).json({
        success: false,
        message: "Please provide at least one field to update",
      });
    }

    if (
      (serviceName !== undefined &&
        (typeof serviceName !== "string" || serviceName.trim() === "")) ||
      (description !== undefined &&
        (typeof description !== "string" || description.trim() === ""))
    ) {
      return res.status(400).json({
        success: false,
        message: "Fields must contain valid text",
      });
    }

    const request = await findOwnedRequest(req.params.id, req.user._id);

    if (!request) {
      return res.status(404).json({
        success: false,
        message: "Request not found",
      });
    }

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

// PATCH /api/requests/:id/cancel - Cancel request
export const cancelRequest = async (req, res, next) => {
  try {
    const request = await findOwnedRequest(req.params.id, req.user._id);

    if (!request) {
      return res.status(404).json({
        success: false,
        message: "Request not found",
      });
    }

    if (request.status !== "Pending") {
      return res.status(400).json({
        success: false,
        message: "Only pending requests can be cancelled",
      });
    }

    request.status = "Cancelled";
    await request.save();

    res.status(200).json({
      success: true,
      message: "Request cancelled successfully",
      data: request,
    });
  } catch (error) {
    next(error);
  }
};

// DELETE /api/requests/:id - Delete request (Pending only)
export const deleteRequest = async (req, res, next) => {
  try {
    const request = await findOwnedRequest(req.params.id, req.user._id);

    if (!request) {
      return res.status(404).json({
        success: false,
        message: "Request not found",
      });
    }

    // Only Pending requests can be deleted
    if (request.status !== "Pending") {
      return res.status(400).json({
        success: false,
        message: "Only pending requests can be deleted",
      });
    }

    await request.deleteOne();

    res.status(200).json({
      success: true,
      message: "Request deleted successfully",
    });
  } catch (error) {
    next(error);
  }
};
