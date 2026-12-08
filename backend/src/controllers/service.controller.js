import mongoose from "mongoose";
import Service from "../models/Service.js";

const ALLOWED_STATUSES = ["active", "draft"];
const ALLOWED_FIELD_TYPES = ["text", "textarea", "file", "select"];
const ALLOWED_FILE_EXTENSIONS = ["jpg", "jpeg", "png", "webp"];
const ALLOWED_SORTS = ["relevance", "name-asc", "fee-asc", "fee-desc"];

const normalizeSearchText = (value) =>
  String(value || "")
    .toLowerCase()
    .trim()
    .replace(/\s+/g, " ");

const tokenizeSearch = (query) => {
  const clean = normalizeSearchText(query);
  if (!clean) return [];
  return Array.from(new Set(clean.split(" ").filter(Boolean)));
};

const levenshteinWithinOne = (a, b) => {
  if (a === b) return true;
  if (Math.abs(a.length - b.length) > 1) return false;

  let i = 0;
  let j = 0;
  let edits = 0;

  while (i < a.length && j < b.length) {
    if (a[i] === b[j]) {
      i += 1;
      j += 1;
    } else {
      edits += 1;
      if (edits > 1) return false;
      if (a.length > b.length) {
        i += 1;
      } else if (b.length > a.length) {
        j += 1;
      } else {
        i += 1;
        j += 1;
      }
    }
  }

  if (i < a.length || j < b.length) {
    edits += 1;
  }

  return edits <= 1;
};

const hasFuzzyWordMatch = (token, text) => {
  if (token.length < 3 || !text) return false;
  const words = text.split(/[^a-z0-9\u0600-\u06ff]+/i).filter(Boolean);
  return words.some(
    (word) => word.startsWith(token) || levenshteinWithinOne(token, word),
  );
};

/**
 * Scores a service against a search query (exact, prefix, token, and close fuzzy matches).
 * Mirrors the announcement search scoring logic so both pages behave consistently.
 */
const scoreServiceMatch = (service, rawQuery, titleOnly = false) => {
  const normalizedQuery = normalizeSearchText(rawQuery);
  if (!normalizedQuery) return 1;

  const tokens = tokenizeSearch(normalizedQuery);
  const title = normalizeSearchText(service.title);
  const category = normalizeSearchText(service.category);
  const department = titleOnly ? "" : normalizeSearchText(service.department);
  const description = titleOnly ? "" : normalizeSearchText(service.description);
  const keywords = (service.keywords || []).map(normalizeSearchText);

  let score = 0;

  if (title === normalizedQuery) {
    score += 300;
  } else if (title.startsWith(normalizedQuery)) {
    score += 180;
  } else if (title.includes(normalizedQuery)) {
    score += 120;
  }

  for (const kw of keywords) {
    if (kw === normalizedQuery) {
      score += titleOnly ? 60 : 110;
    } else if (kw.includes(normalizedQuery)) {
      score += titleOnly ? 35 : 65;
    }
  }

  let matchedTokenCount = 0;

  for (const token of tokens) {
    let tokenScore = 0;
    const titleWords = title.split(/\s+/).filter(Boolean);

    if (title === token) {
      tokenScore += 110;
    } else if (titleWords.some((w) => w === token)) {
      tokenScore += 85;
    } else if (titleWords.some((w) => w.startsWith(token))) {
      tokenScore += 65;
    } else if (title.includes(token)) {
      tokenScore += 50;
    } else if (hasFuzzyWordMatch(token, title)) {
      tokenScore += 30;
    }

    for (const kw of keywords) {
      if (kw === token) {
        tokenScore += titleOnly ? 38 : 75;
      } else if (kw.startsWith(token) || kw.includes(token)) {
        tokenScore += titleOnly ? 24 : 45;
      } else if (hasFuzzyWordMatch(token, kw)) {
        tokenScore += titleOnly ? 12 : 22;
      }
    }

    if (!titleOnly) {
      if (category.includes(token)) {
        tokenScore += 28;
      }
      if (department.includes(token)) {
        tokenScore += 22;
      }
      if (description.includes(token)) {
        tokenScore += 18;
      } else if (hasFuzzyWordMatch(token, description)) {
        tokenScore += 8;
      }
    } else if (category.includes(token)) {
      tokenScore += 15;
    }

    if (tokenScore > 0) {
      matchedTokenCount += 1;
      score += tokenScore;
    }
  }

  if (matchedTokenCount === 0) {
    return 0;
  }

  // Require all (or >= 60% for multi-word) tokens to match when running full search
  if (!titleOnly && tokens.length > 1 && matchedTokenCount < tokens.length) {
    if (matchedTokenCount < Math.ceil(tokens.length * 0.6)) {
      return 0;
    }
  }

  if (service.popular) {
    score += 5;
  }

  return score;
};

const buildServiceQueryFilter = (baseFilter = {}, queryParams = {}, allowStatusFilter = false) => {
  const filter = { ...baseFilter };

  if (
    allowStatusFilter &&
    typeof queryParams.status === "string" &&
    ALLOWED_STATUSES.includes(queryParams.status.trim().toLowerCase())
  ) {
    filter.status = queryParams.status.trim().toLowerCase();
  }

  if (
    typeof queryParams.category === "string" &&
    queryParams.category.trim() &&
    queryParams.category.trim() !== "All"
  ) {
    filter.category = queryParams.category.trim();
  }

  const feeType =
    typeof queryParams.feeType === "string"
      ? queryParams.feeType.trim().toLowerCase()
      : "all";
  if (feeType === "free") {
    filter.fee = { $lte: 0 };
  } else if (feeType === "paid") {
    filter.fee = { $gt: 0 };
  }

  return filter;
};

const getDefaultSortOrder = (isManage) =>
  isManage ? { updatedAt: -1, createdAt: -1 } : { popular: -1, createdAt: -1 };

const getMongoSortSpec = (sortBy, isManage) => {
  switch (sortBy) {
    case "name-asc":
      return { title: 1 };
    case "fee-asc":
      return { fee: 1, title: 1 };
    case "fee-desc":
      return { fee: -1, title: 1 };
    default:
      return getDefaultSortOrder(isManage);
  }
};

const buildSuggestionsResponse = async ({
  baseFilter = {},
  queryParams = {},
  allowStatusFilter = false,
  isManage = false,
}) => {
  const q = typeof queryParams.q === "string" ? queryParams.q.trim() : "";
  if (!q) {
    return [];
  }

  const filter = buildServiceQueryFilter(
    baseFilter,
    queryParams,
    allowStatusFilter,
  );
  const parsedLimit = Number(queryParams.limit);
  const limit =
    Number.isInteger(parsedLimit) && parsedLimit > 0
      ? Math.min(parsedLimit, 12)
      : 8;

  const candidates = await Service.find(filter)
    .select("_id title category keywords status popular fee createdAt")
    .sort(getDefaultSortOrder(isManage))
    .lean();

  return candidates
    .map((item) => ({
      item,
      score: scoreServiceMatch(item, q, true),
    }))
    .filter((entry) => entry.score > 0)
    .sort(
      (a, b) =>
        b.score - a.score ||
        Number(Boolean(b.item.popular)) - Number(Boolean(a.item.popular)) ||
        new Date(b.item.createdAt) - new Date(a.item.createdAt),
    )
    .slice(0, limit)
    .map(({ item }) => ({
      _id: item._id,
      title: item.title,
      category: item.category,
      status: item.status,
      popular: Boolean(item.popular),
      fee: Number(item.fee) || 0,
    }));
};

const queryCatalogServices = async ({
  baseFilter = {},
  queryParams = {},
  allowStatusFilter = false,
  isManage = false,
}) => {
  const filter = buildServiceQueryFilter(
    baseFilter,
    queryParams,
    allowStatusFilter,
  );
  const q = typeof queryParams.q === "string" ? queryParams.q.trim() : "";
  const rawSortBy =
    typeof queryParams.sortBy === "string" ? queryParams.sortBy.trim() : "";
  const sortBy = ALLOWED_SORTS.includes(rawSortBy) ? rawSortBy : "relevance";

  const hasPageParam = queryParams.page !== undefined;
  const parsedPage = Number(queryParams.page);
  const parsedLimit = Number(queryParams.limit);
  const requestedPage =
    Number.isInteger(parsedPage) && parsedPage > 0 ? parsedPage : 1;
  const limit =
    Number.isInteger(parsedLimit) && parsedLimit > 0
      ? Math.min(parsedLimit, 50)
      : hasPageParam
        ? 6
        : 0;

  const categories = (await Service.distinct("category", baseFilter))
    .filter(Boolean)
    .sort((a, b) => String(a).localeCompare(String(b)));

  if (q) {
    const candidates = await Service.find(filter).sort(
      getDefaultSortOrder(isManage),
    );

    const ranked = candidates
      .map((doc) => ({
        doc,
        score: scoreServiceMatch(doc, q, false),
      }))
      .filter((entry) => entry.score > 0)
      .sort((a, b) => {
        if (sortBy === "name-asc") {
          return (
            String(a.doc.title).localeCompare(String(b.doc.title)) ||
            b.score - a.score
          );
        }
        if (sortBy === "fee-asc") {
          return (
            (Number(a.doc.fee) || 0) - (Number(b.doc.fee) || 0) ||
            b.score - a.score
          );
        }
        if (sortBy === "fee-desc") {
          return (
            (Number(b.doc.fee) || 0) - (Number(a.doc.fee) || 0) ||
            b.score - a.score
          );
        }
        return (
          b.score - a.score ||
          Number(Boolean(b.doc.popular)) - Number(Boolean(a.doc.popular)) ||
          new Date(b.doc.createdAt) - new Date(a.doc.createdAt)
        );
      })
      .map((entry) => entry.doc);

    const total = ranked.length;
    const totalPages = limit > 0 ? Math.max(1, Math.ceil(total / limit)) : 1;
    const safePage = Math.min(requestedPage, totalPages);
    const skip = limit > 0 ? (safePage - 1) * limit : 0;
    const data = limit > 0 ? ranked.slice(skip, skip + limit) : ranked;

    return {
      data,
      total,
      page: safePage,
      limit,
      totalPages,
      hasPrevPage: limit > 0 ? safePage > 1 : false,
      hasNextPage: limit > 0 ? safePage < totalPages : false,
      categories,
    };
  }

  const total = await Service.countDocuments(filter);
  const totalPages = limit > 0 ? Math.max(1, Math.ceil(total / limit)) : 1;
  const safePage = Math.min(requestedPage, totalPages);
  const skip = limit > 0 ? (safePage - 1) * limit : 0;

  let query = Service.find(filter).sort(getMongoSortSpec(sortBy, isManage));
  if (sortBy === "name-asc") {
    query = query.collation({ locale: "en", strength: 2 });
  }
  if (limit > 0) {
    query = query.skip(skip).limit(limit);
  }

  const data = await query;

  return {
    data,
    total,
    page: safePage,
    limit,
    totalPages,
    hasPrevPage: limit > 0 ? safePage > 1 : false,
    hasNextPage: limit > 0 ? safePage < totalPages : false,
    categories,
  };
};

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

// GET /api/services/suggestions - YouTube-style title & close-title suggestions (active)
export const getServiceSuggestions = async (req, res, next) => {
  try {
    const suggestions = await buildSuggestionsResponse({
      baseFilter: { status: "active" },
      queryParams: req.query,
      allowStatusFilter: false,
      isManage: false,
    });

    return res.status(200).json({
      success: true,
      suggestions,
    });
  } catch (error) {
    next(error);
  }
};

// GET /api/services/manage/suggestions - Staff YouTube-style title suggestions (all/filtered)
export const getManageServiceSuggestions = async (req, res, next) => {
  try {
    const suggestions = await buildSuggestionsResponse({
      baseFilter: {},
      queryParams: req.query,
      allowStatusFilter: true,
      isManage: true,
    });

    return res.status(200).json({
      success: true,
      suggestions,
    });
  } catch (error) {
    next(error);
  }
};

// GET /api/services - Public list of available (active) services (supports search & pagination)
export const getPublicServices = async (req, res, next) => {
  try {
    const result = await queryCatalogServices({
      baseFilter: { status: "active" },
      queryParams: req.query,
      allowStatusFilter: false,
      isManage: false,
    });

    return res.status(200).json({
      success: true,
      count: result.data.length,
      total: result.total,
      page: result.page,
      limit: result.limit,
      totalPages: result.totalPages,
      hasPrevPage: result.hasPrevPage,
      hasNextPage: result.hasNextPage,
      categories: result.categories,
      data: result.data,
    });
  } catch (error) {
    next(error);
  }
};

// GET /api/services/manage - Shared list of services (active + draft) for Staff (supports search & pagination)
export const getManageServices = async (req, res, next) => {
  try {
    const [result, totalAll, totalActive, totalDraft] = await Promise.all([
      queryCatalogServices({
        baseFilter: {},
        queryParams: req.query,
        allowStatusFilter: true,
        isManage: true,
      }),
      Service.countDocuments({}),
      Service.countDocuments({ status: "active" }),
      Service.countDocuments({ status: "draft" }),
    ]);

    return res.status(200).json({
      success: true,
      count: result.data.length,
      total: result.total,
      page: result.page,
      limit: result.limit,
      totalPages: result.totalPages,
      hasPrevPage: result.hasPrevPage,
      hasNextPage: result.hasNextPage,
      categories: result.categories,
      stats: {
        total: totalAll,
        active: totalActive,
        draft: totalDraft,
      },
      data: result.data,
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
