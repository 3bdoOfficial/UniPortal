import crypto from "crypto";
import path from "path";
import mongoose from "mongoose";
import Service from "../models/Service.js";
import ServiceRequest from "../models/ServiceRequest.js";
import {
  deleteCloudinaryAssets,
  deleteImageByUrl,
  uploadImageBufferToCloudinary,
} from "../services/cloudinary.service.js";

const STAFF_ALLOWED_STATUSES = [
  "Pending",
  "In Review",
  "Approved",
  "Rejected",
  "Completed",
];

const cleanupImageIfUnused = async (imageUrl, excludeRequestId) => {
  if (!imageUrl || typeof imageUrl !== "string") return;
  const stillReferenced = await ServiceRequest.exists({
    _id: { $ne: excludeRequestId },
    $or: [{ imageUrl }, { "formResponses.fileUrl": imageUrl }],
  });
  if (stillReferenced) return;

  await deleteImageByUrl(imageUrl);
};

const buildFileMap = (req) => {
  const fileMap = new Map();
  if (req.file?.fieldname) {
    fileMap.set(req.file.fieldname, req.file);
  }
  if (Array.isArray(req.files)) {
    for (const file of req.files) {
      if (file?.fieldname && !fileMap.has(file.fieldname)) {
        fileMap.set(file.fieldname, file);
      }
    }
  }
  return fileMap;
};

const normalizeExt = (ext) => {
  const clean = String(ext || "").toLowerCase().replace(/^\./, "");
  return clean === "jpeg" ? "jpg" : clean;
};

const isFileMatchingAcceptedTypes = (file, acceptedFileTypes = []) => {
  if (!Array.isArray(acceptedFileTypes) || acceptedFileTypes.length === 0) {
    return true;
  }
  const cleanAllowed = acceptedFileTypes
    .map(normalizeExt)
    .filter((ext) => ["jpg", "png", "webp"].includes(ext));
  if (cleanAllowed.length === 0) {
    return true;
  }
  const allowed = new Set(cleanAllowed);
  const extFromName = normalizeExt(path.extname(file.originalname || ""));
  const extFromMime = normalizeExt((file.mimetype || "").split("/")[1]);
  return allowed.has(extFromName) || allowed.has(extFromMime);
};

const validateAndBuildFormResponses = (
  serviceTitle,
  formFields = [],
  submittedResponses = [],
  fileMap,
) => {
  if (!Array.isArray(formFields) || formFields.length === 0) {
    return { formResponses: [], pendingUploads: [], error: null };
  }

  const submittedMap = new Map();
  if (Array.isArray(submittedResponses)) {
    for (const entry of submittedResponses) {
      if (entry?.fieldId) {
        submittedMap.set(String(entry.fieldId).trim(), entry);
      }
    }
  }

  const formResponses = [];
  const pendingUploads = [];

  for (const field of formFields) {
    const sub = submittedMap.get(field.fieldId) || {};

    if (field.type === "file") {
      const fileKey = typeof sub.fileKey === "string" ? sub.fileKey.trim() : "";
      const uploadedFile = fileKey ? fileMap.get(fileKey) : null;

      if (field.required && !uploadedFile) {
        return {
          formResponses: [],
          pendingUploads: [],
          error: `"${field.label}" is required for "${serviceTitle}".`,
        };
      }

      if (
        uploadedFile &&
        !isFileMatchingAcceptedTypes(uploadedFile, field.acceptedFileTypes)
      ) {
        const expected = field.acceptedFileTypes
          .map((e) => e.toUpperCase())
          .join(", ");
        return {
          formResponses: [],
          pendingUploads: [],
          error: `"${field.label}" for "${serviceTitle}" only accepts: ${expected}.`,
        };
      }

      const responseIndex = formResponses.length;
      formResponses.push({
        fieldId: field.fieldId,
        label: field.label,
        type: field.type,
        value: "",
        fileUrl: "",
        fileName: uploadedFile ? uploadedFile.originalname || "" : "",
      });

      if (uploadedFile) {
        pendingUploads.push({ responseIndex, file: uploadedFile });
      }
    } else {
      const value = typeof sub.value === "string" ? sub.value.trim() : "";

      if (field.required && !value) {
        return {
          formResponses: [],
          pendingUploads: [],
          error: `"${field.label}" is required for "${serviceTitle}".`,
        };
      }

      if (
        field.type === "select" &&
        value &&
        Array.isArray(field.options) &&
        field.options.length > 0 &&
        !field.options.includes(value)
      ) {
        return {
          formResponses: [],
          pendingUploads: [],
          error: `Invalid selection for "${field.label}" in "${serviceTitle}".`,
        };
      }

      formResponses.push({
        fieldId: field.fieldId,
        label: field.label,
        type: field.type,
        value,
        fileUrl: "",
        fileName: "",
      });
    }
  }

  return { formResponses, pendingUploads, error: null };
};

const buildRequestNumber = () => {
  const timePart = Date.now().toString().slice(-6);
  const randPart = crypto.randomBytes(2).toString("hex").toUpperCase();
  return `UNI-${timePart}-${randPart}`;
};

const findOwnedRequest = async (id, userId) => {
  if (!mongoose.Types.ObjectId.isValid(id)) return null;
  return ServiceRequest.findOne({ _id: id, user: userId });
};

// POST /api/requests - Create one ServiceRequest per selected service
export const createRequest = async (req, res, next) => {
  const createdDocs = [];
  const uploadedAssets = [];

  try {
    let { services, serviceName, description } = req.body || {};
    const fileMap = buildFileMap(req);

    if (typeof services === "string") {
      try {
        services = JSON.parse(services);
      } catch {
        return res.status(400).json({
          success: false,
          message: "Invalid services data.",
        });
      }
    }

    if (Array.isArray(services) && services.length > 0) {
      const seenIds = new Set();
      const uniqueItems = [];

      for (const item of services) {
        const serviceId = String(
          item?._id || item?.id || item?.serviceId || "",
        ).trim();
        const title = String(item?.title || item?.name || "").trim();

        if (!serviceId || !title) {
          return res.status(400).json({
            success: false,
            message: "Each selected service must include an id and a title.",
          });
        }

        if (seenIds.has(serviceId)) continue;
        seenIds.add(serviceId);
        uniqueItems.push({ item, serviceId, title });
      }

      const validObjectIds = uniqueItems
        .map((entry) => entry.serviceId)
        .filter((sid) => mongoose.Types.ObjectId.isValid(sid));

      const dbServices =
        validObjectIds.length > 0
          ? await Service.find({
              _id: { $in: validObjectIds },
              status: "active",
            }).lean()
          : [];

      const dbServiceMap = new Map(
        dbServices.map((srv) => [String(srv._id), srv]),
      );

      const preparedRequests = [];

      for (const { item, serviceId, title } of uniqueItems) {
        const isObjectId = mongoose.Types.ObjectId.isValid(serviceId);
        const dbService = isObjectId ? dbServiceMap.get(serviceId) : null;

        if (isObjectId && !dbService) {
          return res.status(400).json({
            success: false,
            message: `Service "${title}" is unavailable or no longer active.`,
          });
        }

        const resolvedTitle = dbService?.title || title;
        const resolvedCategory = String(
          dbService?.category ?? item?.category ?? "",
        ).trim();
        const resolvedDescription = String(
          dbService?.description ?? item?.description ?? "",
        ).trim();
        const resolvedProcessingTime = String(
          dbService?.processingTime ?? item?.processingTime ?? "",
        ).trim();
        const resolvedFee = Math.max(
          0,
          Number(dbService?.fee ?? item?.fee ?? item?.price) || 0,
        );
        const formFields = dbService?.formFields || [];

        const {
          formResponses,
          pendingUploads,
          error: formError,
        } = validateAndBuildFormResponses(
          resolvedTitle,
          formFields,
          item?.formResponses,
          fileMap,
        );

        if (formError) {
          return res.status(400).json({
            success: false,
            message: formError,
          });
        }

        const snapshot = {
          ...(isObjectId && { service: serviceId }),
          serviceId,
          title: resolvedTitle,
          category: resolvedCategory,
          description: resolvedDescription,
          processingTime: resolvedProcessingTime,
          fee: resolvedFee,
          requirements: Array.isArray(item?.requirements)
            ? item.requirements.map((r) => String(r).trim()).filter(Boolean)
            : [],
          requiredDocuments: Array.isArray(item?.requiredDocuments)
            ? item.requiredDocuments.map((d) => String(d).trim()).filter(Boolean)
            : [],
        };

        const safeDescription =
          resolvedDescription.length >= 10
            ? resolvedDescription.slice(0, 1000)
            : `Requested service: ${resolvedTitle}`.slice(0, 1000);

        preparedRequests.push({
          service: isObjectId ? serviceId : undefined,
          serviceName: resolvedTitle.slice(0, 200),
          description: safeDescription,
          snapshot,
          formResponses,
          pendingUploads,
          fee: resolvedFee,
        });
      }

      const totalCartFee = preparedRequests.reduce(
        (sum, entry) => sum + entry.fee,
        0,
      );
      const paymentReceiptFile = fileMap.get("image") || null;

      if (totalCartFee > 0 && !paymentReceiptFile) {
        return res.status(400).json({
          success: false,
          message:
            "Payment receipt image is required for paid service requests.",
        });
      }

      // Upload validated service attachments and receipt to Cloudinary
      await Promise.all(
        preparedRequests.flatMap((entry) =>
          entry.pendingUploads.map(async ({ responseIndex, file }) => {
            const uploaded = await uploadImageBufferToCloudinary(
              file,
              "requests/attachments",
            );
            uploadedAssets.push(uploaded);
            entry.formResponses[responseIndex].fileUrl = uploaded.url;
          }),
        ),
      );

      let paymentImageUrl = "";
      if (paymentReceiptFile) {
        const uploadedReceipt = await uploadImageBufferToCloudinary(
          paymentReceiptFile,
          "requests/receipts",
        );
        uploadedAssets.push(uploadedReceipt);
        paymentImageUrl = uploadedReceipt.url;
      }

      const studentName = `${req.user.firstName || ""} ${
        req.user.lastName || ""
      }`.trim();

      for (const entry of preparedRequests) {
        const created = await ServiceRequest.create({
          user: req.user._id,
          userEmail: req.user.email || "",
          studentId: req.user.studentId || "",
          studentName,
          requestNumber: buildRequestNumber(),
          ...(entry.service && { service: entry.service }),
          serviceName: entry.serviceName,
          description: entry.description,
          services: [entry.snapshot],
          formResponses: entry.formResponses,
          imageUrl: paymentImageUrl,
          totalFee: entry.fee,
          status: "Pending",
        });
        createdDocs.push(created);
      }

      return res.status(201).json({
        success: true,
        message:
          createdDocs.length === 1
            ? "Request submitted successfully"
            : `${createdDocs.length} service requests submitted successfully`,
        count: createdDocs.length,
        data: createdDocs,
      });
    }

    if (!serviceName?.trim() || !description?.trim()) {
      return res.status(400).json({
        success: false,
        message: "Please select at least one service before submitting.",
      });
    }

    const paymentReceiptFile = fileMap.get("image") || null;
    let paymentImageUrl = "";
    if (paymentReceiptFile) {
      const uploadedReceipt = await uploadImageBufferToCloudinary(
        paymentReceiptFile,
        "requests/receipts",
      );
      uploadedAssets.push(uploadedReceipt);
      paymentImageUrl = uploadedReceipt.url;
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
      formResponses: [],
      imageUrl: paymentImageUrl,
      totalFee: 0,
      status: "Pending",
    });

    return res.status(201).json({
      success: true,
      message: "Request submitted successfully",
      count: 1,
      data: [created],
    });
  } catch (error) {
    if (createdDocs.length > 0) {
      await ServiceRequest.deleteMany({
        _id: { $in: createdDocs.map((d) => d._id) },
      }).catch(() => {});
    }
    await deleteCloudinaryAssets(uploadedAssets);

    if (error.name === "ValidationError") {
      return res.status(400).json({
        success: false,
        message: error.message,
      });
    }

    next(error);
  }
};

// GET /api/requests - Get my requests (Student)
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

// GET /api/requests/:id - Get one request (Student)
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

// PUT /api/requests/:id - Update request (Pending only, Student)
export const updateRequest = async (req, res, next) => {
  const uploadedAssets = [];

  try {
    const fileMap = buildFileMap(req);
    let { serviceName, description, formResponses } = req.body || {};

    if (typeof formResponses === "string") {
      try {
        formResponses = JSON.parse(formResponses);
      } catch {
        return res.status(400).json({
          success: false,
          message: "Invalid form responses data.",
        });
      }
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

    const hasServiceRef =
      Boolean(request.service) ||
      (Array.isArray(request.services) && request.services.length > 0);
    const hasPaymentFile = fileMap.has("image");

    if (
      serviceName === undefined &&
      description === undefined &&
      formResponses === undefined &&
      !hasPaymentFile
    ) {
      return res.status(400).json({
        success: false,
        message: "Please provide at least one field to update",
      });
    }

    if (!hasServiceRef && serviceName !== undefined) {
      if (typeof serviceName !== "string" || serviceName.trim().length < 3) {
        return res.status(400).json({
          success: false,
          message: "Service name must be at least 3 characters.",
        });
      }
      request.serviceName = serviceName.trim();
    }

    if (description !== undefined) {
      if (typeof description !== "string" || description.trim().length < 10) {
        return res.status(400).json({
          success: false,
          message: "Description must be at least 10 characters.",
        });
      }
      request.description = description.trim();
    }

    const filesToRemoveAfterSave = [];
    let pendingFieldUploads = [];
    let nextResponses = null;

    if (formResponses !== undefined) {
      if (!Array.isArray(formResponses)) {
        return res.status(400).json({
          success: false,
          message: "Form responses must be an array.",
        });
      }

      const dbService = request.service
        ? await Service.findById(request.service).lean()
        : null;

      const existingMap = new Map(
        (request.formResponses || []).map((r) => [r.fieldId, r]),
      );
      const submittedMap = new Map();
      for (const entry of formResponses) {
        if (entry?.fieldId) {
          submittedMap.set(String(entry.fieldId).trim(), entry);
        }
      }

      const fieldDefs =
        Array.isArray(dbService?.formFields) && dbService.formFields.length > 0
          ? dbService.formFields
          : (request.formResponses || []).map((r) => ({
              fieldId: r.fieldId,
              label: r.label,
              type: r.type,
              required: r.type === "file" ? Boolean(r.fileUrl) : Boolean(r.value),
              options: [],
              acceptedFileTypes: [],
            }));

      nextResponses = [];
      pendingFieldUploads = [];

      for (const field of fieldDefs) {
        const prev = existingMap.get(field.fieldId);
        const sub = submittedMap.get(field.fieldId) || {};

        if (field.type === "file") {
          const fileKey =
            typeof sub.fileKey === "string" ? sub.fileKey.trim() : "";
          const uploadedFile = fileKey ? fileMap.get(fileKey) : null;
          const removeExisting = Boolean(sub.removeFile);

          if (
            uploadedFile &&
            !isFileMatchingAcceptedTypes(uploadedFile, field.acceptedFileTypes)
          ) {
            const expected = (field.acceptedFileTypes || [])
              .filter((e) => e.toLowerCase() !== "pdf")
              .map((e) => e.toUpperCase())
              .join(", ");
            return res.status(400).json({
              success: false,
              message: `"${field.label}" only accepts: ${expected || "JPG, PNG, WEBP"}.`,
            });
          }

          let fileUrl = prev?.fileUrl || "";
          let fileName = prev?.fileName || "";
          const responseIndex = nextResponses.length;

          if (uploadedFile) {
            if (fileUrl) filesToRemoveAfterSave.push(fileUrl);
            fileName = uploadedFile.originalname || "";
            pendingFieldUploads.push({ responseIndex, file: uploadedFile });
          } else if (removeExisting) {
            if (fileUrl) filesToRemoveAfterSave.push(fileUrl);
            fileUrl = "";
            fileName = "";
          }

          if (field.required && !fileUrl && !uploadedFile) {
            return res.status(400).json({
              success: false,
              message: `"${field.label}" is required.`,
            });
          }

          nextResponses.push({
            fieldId: field.fieldId,
            label: field.label,
            type: field.type,
            value: "",
            fileUrl,
            fileName,
          });
        } else {
          const value =
            sub.value !== undefined
              ? String(sub.value || "").trim()
              : prev?.value || "";

          if (field.required && !value) {
            return res.status(400).json({
              success: false,
              message: `"${field.label}" is required.`,
            });
          }

          if (
            field.type === "select" &&
            value &&
            Array.isArray(field.options) &&
            field.options.length > 0 &&
            !field.options.includes(value)
          ) {
            return res.status(400).json({
              success: false,
              message: `Invalid selection for "${field.label}".`,
            });
          }

          nextResponses.push({
            fieldId: field.fieldId,
            label: field.label,
            type: field.type,
            value,
            fileUrl: "",
            fileName: "",
          });
        }
      }
    }

    // Upload replacement files to Cloudinary only after all validations succeed
    if (nextResponses) {
      await Promise.all(
        pendingFieldUploads.map(async ({ responseIndex, file }) => {
          const uploaded = await uploadImageBufferToCloudinary(
            file,
            "requests/attachments",
          );
          uploadedAssets.push(uploaded);
          nextResponses[responseIndex].fileUrl = uploaded.url;
        }),
      );
      request.formResponses = nextResponses;
    }

    if (hasPaymentFile) {
      const nextReceipt = fileMap.get("image");
      const uploadedReceipt = await uploadImageBufferToCloudinary(
        nextReceipt,
        "requests/receipts",
      );
      uploadedAssets.push(uploadedReceipt);
      if (request.imageUrl) {
        filesToRemoveAfterSave.push(request.imageUrl);
      }
      request.imageUrl = uploadedReceipt.url;
    }

    await request.save();

    await Promise.all(
      filesToRemoveAfterSave.map((url) => cleanupImageIfUnused(url, request._id)),
    );

    res.status(200).json({
      success: true,
      message: "Request updated successfully",
      data: request,
    });
  } catch (error) {
    await deleteCloudinaryAssets(uploadedAssets);

    if (error.name === "ValidationError") {
      return res.status(400).json({
        success: false,
        message: error.message,
      });
    }

    next(error);
  }
};

// PATCH /api/requests/:id/cancel - Cancel request (Student)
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

// DELETE /api/requests/:id - Delete request (Pending only, Student)
export const deleteRequest = async (req, res, next) => {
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
        message: "Only pending requests can be deleted",
      });
    }

    const requestId = request._id;
    const filesToCheck = [
      request.imageUrl,
      ...(request.formResponses || []).map((r) => r.fileUrl),
    ].filter(Boolean);

    await request.deleteOne();

    await Promise.all(
      filesToCheck.map((url) => cleanupImageIfUnused(url, requestId)),
    );

    res.status(200).json({
      success: true,
      message: "Request deleted successfully",
    });
  } catch (error) {
    next(error);
  }
};

// GET /api/requests/manage - Staff gets all student requests
export const getManageRequests = async (req, res, next) => {
  try {
    const filter = {};
    if (typeof req.query.status === "string" && req.query.status.trim() && req.query.status !== "All") {
      filter.status = req.query.status.trim();
    }

    const requests = await ServiceRequest.find(filter)
      .populate("reviewedBy", "firstName lastName email")
      .sort({ createdAt: -1 });

    res.status(200).json({
      success: true,
      count: requests.length,
      data: requests,
    });
  } catch (error) {
    next(error);
  }
};

// GET /api/requests/manage/:id - Staff gets a single student request
export const getManageRequestById = async (req, res, next) => {
  try {
    if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
      return res.status(404).json({
        success: false,
        message: "Request not found",
      });
    }

    const request = await ServiceRequest.findById(req.params.id).populate(
      "reviewedBy",
      "firstName lastName email",
    );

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

// PATCH /api/requests/manage/:id/status - Staff updates request status & optional note
export const updateRequestStatusByStaff = async (req, res, next) => {
  try {
    if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
      return res.status(404).json({
        success: false,
        message: "Request not found",
      });
    }

    const request = await ServiceRequest.findById(req.params.id);
    if (!request) {
      return res.status(404).json({
        success: false,
        message: "Request not found",
      });
    }

    if (request.status === "Cancelled") {
      return res.status(400).json({
        success: false,
        message: "Cancelled requests cannot be updated by staff.",
      });
    }

    const nextStatus =
      typeof req.body?.status === "string" ? req.body.status.trim() : "";

    if (!STAFF_ALLOWED_STATUSES.includes(nextStatus)) {
      return res.status(400).json({
        success: false,
        message: `Status must be one of: ${STAFF_ALLOWED_STATUSES.join(", ")}.`,
      });
    }

    if (req.body?.staffNote !== undefined) {
      const cleanNote = String(req.body.staffNote || "").trim();
      if (cleanNote.length > 500) {
        return res.status(400).json({
          success: false,
          message: "Staff note cannot exceed 500 characters.",
        });
      }
      request.staffNote = cleanNote;
    }

    request.status = nextStatus;
    request.reviewedBy = req.user._id;
    request.reviewedAt = new Date();
    await request.save();

    await request.populate("reviewedBy", "firstName lastName email");

    res.status(200).json({
      success: true,
      message: `Request status updated to ${nextStatus}.`,
      data: request,
    });
  } catch (error) {
    next(error);
  }
};
