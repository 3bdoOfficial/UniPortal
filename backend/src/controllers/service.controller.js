import mongoose from "mongoose";
import Service from "../models/Service.js";

const ALLOWED_STATUSES = ["active", "draft"];
const ALLOWED_FIELD_TYPES = ["text", "textarea", "file", "select"];
const ALLOWED_FILE_EXTENSIONS = ["pdf", "jpg", "jpeg", "png", "webp"];

const normalizeStringList = (rawList) => {
  const list = Array.isArray(rawList)
    ? rawList
    : typeof rawList === "string"
      ? rawList.split(",")
      : [];

  const seen = new Set();
  const normalized = [];

  for (const item of list) {
    const clean = String(item || "").trim();
    if (!clean) continue;
    const key = clean.toLowerCase();
    if (seen.has(key)) continue;
    seen.add(key);
    normalized.push(clean);
  }

  return normalized;
};

const validateFormFields = (rawFields) => {
  if (rawFields === undefined) {
    return { provided: false, formFields: undefined, error: null };
  }

  if (!Array.isArray(rawFields)) {
    return {
      provided: true,
      formFields: [],
      error: "Form fields must be an array.",
    };
  }

  const normalizedFields = [];
  const seenIds = new Set();

  for (let idx = 0; idx < rawFields.length; idx += 1) {
    const item = rawFields[idx] || {};
    const label = typeof item.label === "string" ? item.label.trim() : "";
    const type = typeof item.type === "string" ? item.type.trim() : "";
    const placeholder =
      typeof item.placeholder === "string" ? item.placeholder.trim() : "";
    const helpText =
      typeof item.helpText === "string" ? item.helpText.trim() : "";
    const required = item.required !== undefined ? Boolean(item.required) : true;

    if (!label) {
      return {
        provided: true,
        formFields: [],
        error: `Field #${idx + 1} must have a label.`,
      };
    }

    if (label.length > 120) {
      return {
        provided: true,
        formFields: [],
        error: `Field "${label}" label cannot exceed 120 characters.`,
      };
    }

    if (!ALLOWED_FIELD_TYPES.includes(type)) {
      return {
        provided: true,
        formFields: [],
        error: `Field "${label}" has an invalid type.`,
      };
    }

    const options =
      type === "select" ? normalizeStringList(item.options) : [];
    if (type === "select" && options.length === 0) {
      return {
        provided: true,
        formFields: [],
        error: `Selection field "${label}" must include at least one option.`,
      };
    }

    const acceptedFileTypes =
      type === "file"
        ? normalizeStringList(item.acceptedFileTypes)
            .map((ext) => ext.toLowerCase().replace(/^\./, ""))
            .filter((ext) => ALLOWED_FILE_EXTENSIONS.includes(ext))
        : [];

    let fieldId =
      typeof item.fieldId === "string" && item.fieldId.trim()
        ? item.fieldId.trim()
        : `fld_${idx + 1}_${Date.now()}`;

    while (seenIds.has(fieldId)) {
      fieldId = `${fieldId}_${idx + 1}`;
    }
    seenIds.add(fieldId);

    normalizedFields.push({
      fieldId,
      label,
      type,
      required,
      placeholder: placeholder.slice(0, 200),
      helpText: helpText.slice(0, 300),
      options,
      acceptedFileTypes,
    });
  }

  return { provided: true, formFields: normalizedFields, error: null };
};

const validateServicePayload = (body = {}) => {
  const errors = {};

  const title = typeof body.title === "string" ? body.title.trim() : "";
  const category =
    typeof body.category === "string" ? body.category.trim() : "";
  const department =
    typeof body.department === "string" ? body.department.trim() : "";
  const description =
    typeof body.description === "string" ? body.description.trim() : "";
  const processingTime =
    typeof body.processingTime === "string" ? body.processingTime.trim() : "";
  const feeValue =
    body.fee === "" || body.fee === undefined ? 0 : Number(body.fee);
  const status =
    typeof body.status === "string" ? body.status.trim().toLowerCase() : "active";
  const popular = Boolean(body.popular);
  const keywords = normalizeStringList(body.keywords);
  const fieldsValidation = validateFormFields(body.formFields);

  if (!title || title.length < 3) {
    errors.title = "Service title must be at least 3 characters.";
  } else if (title.length > 120) {
    errors.title = "Service title cannot exceed 120 characters.";
  }

  if (!category) {
    errors.category = "Category is required.";
  } else if (category.length > 80) {
    errors.category = "Category cannot exceed 80 characters.";
  }

  if (!description || description.length < 10) {
    errors.description = "Description must be at least 10 characters.";
  } else if (description.length > 1000) {
    errors.description = "Description cannot exceed 1000 characters.";
  }

  if (Number.isNaN(feeValue) || feeValue < 0) {
    errors.fee = "Fee must be a non-negative number.";
  }

  if (!ALLOWED_STATUSES.includes(status)) {
    errors.status = "Status must be either active or draft.";
  }

  if (fieldsValidation.error) {
    errors.formFields = fieldsValidation.error;
  }

  return {
    errors,
    data: {
      title,
      category,
      department,
      description,
      processingTime,
      fee: feeValue,
      keywords,
      popular,
      status,
      ...(fieldsValidation.provided && {
        formFields: fieldsValidation.formFields,
      }),
    },
  };
};

// GET /api/services - Public list of available (active) services
export const getPublicServices = async (req, res, next) => {
  try {
    const services = await Service.find({ status: "active" }).sort({
      popular: -1,
      createdAt: -1,
    });

    return res.status(200).json({
      success: true,
      count: services.length,
      data: services,
    });
  } catch (error) {
    next(error);
  }
};

// GET /api/services/manage - Shared list of all services (active + draft) for all Staff
export const getManageServices = async (req, res, next) => {
  try {
    const services = await Service.find().sort({
      updatedAt: -1,
      createdAt: -1,
    });

    return res.status(200).json({
      success: true,
      count: services.length,
      data: services,
    });
  } catch (error) {
    next(error);
  }
};

// GET /api/services/manage/:id - Staff retrieves a single service (active or draft) with its formFields
export const getManageServiceById = async (req, res, next) => {
  try {
    if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
      return res.status(404).json({
        success: false,
        message: "Service not found",
      });
    }

    const service = await Service.findById(req.params.id);
    if (!service) {
      return res.status(404).json({
        success: false,
        message: "Service not found",
      });
    }

    return res.status(200).json({
      success: true,
      data: service,
    });
  } catch (error) {
    next(error);
  }
};

// GET /api/services/:id - Public endpoint to get a single active service (useful for Service Details integration)
export const getPublicServiceById = async (req, res, next) => {
  try {
    if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
      return res.status(404).json({
        success: false,
        message: "Service not found",
      });
    }

    const service = await Service.findOne({
      _id: req.params.id,
      status: "active",
    });

    if (!service) {
      return res.status(404).json({
        success: false,
        message: "Service not found",
      });
    }

    return res.status(200).json({
      success: true,
      data: service,
    });
  } catch (error) {
    next(error);
  }
};

// POST /api/services - Staff creates a new service (with optional formFields)
export const createService = async (req, res, next) => {
  try {
    const { errors, data } = validateServicePayload(req.body);
    if (Object.keys(errors).length > 0) {
      return res.status(400).json({
        success: false,
        message: errors.formFields || "Validation failed",
        errors,
      });
    }

    const fieldsCount = Array.isArray(data.formFields)
      ? data.formFields.length
      : 0;

    // Services without any form fields are automatically saved as draft
    const resolvedStatus = fieldsCount === 0 ? "draft" : data.status;

    const created = await Service.create({
      ...data,
      status: resolvedStatus,
      createdBy: req.user._id,
      updatedBy: req.user._id,
    });

    return res.status(201).json({
      success: true,
      message:
        fieldsCount === 0
          ? "Service created as Draft (add at least one field to publish)"
          : "Service created successfully",
      data: created,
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

// PUT /api/services/:id - Staff updates any service
export const updateService = async (req, res, next) => {
  try {
    if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
      return res.status(404).json({
        success: false,
        message: "Service not found",
      });
    }

    const service = await Service.findById(req.params.id);
    if (!service) {
      return res.status(404).json({
        success: false,
        message: "Service not found",
      });
    }

    const { errors, data } = validateServicePayload(req.body);
    if (Object.keys(errors).length > 0) {
      return res.status(400).json({
        success: false,
        message: errors.formFields || "Validation failed",
        errors,
      });
    }

    const effectiveFields =
      data.formFields !== undefined
        ? data.formFields
        : service.formFields || [];

    if (effectiveFields.length === 0) {
      if (
        typeof req.body?.status === "string" &&
        req.body.status.trim().toLowerCase() === "active"
      ) {
        return res.status(400).json({
          success: false,
          message:
            "Cannot publish a service without form fields. Please add at least one field first.",
          errors: {
            status: "Add at least one form field before publishing.",
          },
        });
      }
      data.status = "draft";
    }

    Object.assign(service, data, { updatedBy: req.user._id });
    await service.save();

    return res.status(200).json({
      success: true,
      message: "Service updated successfully",
      data: service,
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

// PUT /api/services/:id/fields - Staff updates formFields (and optionally status) of a service
export const updateServiceFields = async (req, res, next) => {
  try {
    if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
      return res.status(404).json({
        success: false,
        message: "Service not found",
      });
    }

    const service = await Service.findById(req.params.id);
    if (!service) {
      return res.status(404).json({
        success: false,
        message: "Service not found",
      });
    }

    const rawFields = req.body?.formFields ?? [];
    const { formFields, error } = validateFormFields(rawFields);
    if (error) {
      return res.status(400).json({
        success: false,
        message: error,
        errors: { formFields: error },
      });
    }

    const requestedStatus =
      typeof req.body?.status === "string"
        ? req.body.status.trim().toLowerCase()
        : undefined;

    if (requestedStatus !== undefined && !ALLOWED_STATUSES.includes(requestedStatus)) {
      return res.status(400).json({
        success: false,
        message: "Status must be either active or draft.",
      });
    }

    if (formFields.length === 0) {
      if (requestedStatus === "active") {
        return res.status(400).json({
          success: false,
          message:
            "Cannot publish a service without form fields. Please add at least one field first.",
        });
      }
      service.status = "draft";
    } else if (requestedStatus !== undefined) {
      service.status = requestedStatus;
    }

    service.formFields = formFields;
    service.updatedBy = req.user._id;
    await service.save();

    return res.status(200).json({
      success: true,
      message:
        service.status === "active"
          ? "Service fields saved and published (Active)"
          : "Service fields saved as Draft",
      data: service,
    });
  } catch (error) {
    next(error);
  }
};

// PATCH /api/services/:id/status - Staff switches service between active and draft
export const updateServiceStatus = async (req, res, next) => {
  try {
    if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
      return res.status(404).json({
        success: false,
        message: "Service not found",
      });
    }

    const service = await Service.findById(req.params.id);
    if (!service) {
      return res.status(404).json({
        success: false,
        message: "Service not found",
      });
    }

    const requestedStatus =
      typeof req.body?.status === "string"
        ? req.body.status.trim().toLowerCase()
        : service.status === "active"
          ? "draft"
          : "active";

    if (!ALLOWED_STATUSES.includes(requestedStatus)) {
      return res.status(400).json({
        success: false,
        message: "Status must be either active or draft.",
      });
    }

    if (
      requestedStatus === "active" &&
      (!Array.isArray(service.formFields) || service.formFields.length === 0)
    ) {
      return res.status(400).json({
        success: false,
        message:
          "Cannot publish a service without form fields. Please add at least one field first.",
      });
    }

    service.status = requestedStatus;
    service.updatedBy = req.user._id;
    await service.save();

    return res.status(200).json({
      success: true,
      message:
        requestedStatus === "draft"
          ? "Service moved to draft (unavailable to students)"
          : "Service is now active and available to students",
      data: service,
    });
  } catch (error) {
    next(error);
  }
};

// DELETE /api/services/:id - Staff deletes any service
export const deleteService = async (req, res, next) => {
  try {
    if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
      return res.status(404).json({
        success: false,
        message: "Service not found",
      });
    }

    const service = await Service.findById(req.params.id);
    if (!service) {
      return res.status(404).json({
        success: false,
        message: "Service not found",
      });
    }

    await service.deleteOne();

    return res.status(200).json({
      success: true,
      message: "Service deleted successfully",
    });
  } catch (error) {
    next(error);
  }
};
