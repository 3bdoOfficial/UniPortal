import fs from "fs/promises";
import path from "path";
import mongoose from "mongoose";
import Announcement from "../models/Announcement.js";
import { uploadDir } from "../middlewares/upload.middleware.js";

const cleanupUploadedFile = async (file) => {
  if (!file?.path) return;
  try {
    await fs.unlink(file.path);
  } catch {
    // Ignore cleanup errors if the file was already removed
  }
};

const cleanupImageByUrl = async (imageUrl) => {
  if (!imageUrl || typeof imageUrl !== "string") return;
  const filename = path.basename(imageUrl);
  if (!filename) return;
  try {
    await fs.unlink(path.join(uploadDir, filename));
  } catch {
    // Ignore cleanup errors if the file was already removed
  }
};

const parseBoolean = (val) => {
  if (typeof val === "boolean") return val;
  if (typeof val === "string") {
    return val.trim().toLowerCase() === "true";
  }
  return Boolean(val);
};

const normalizeText = (value) =>
  String(value || "")
    .toLowerCase()
    .trim()
    .replace(/\s+/g, " ");

const tokenize = (query) => {
  const clean = normalizeText(query);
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
  if (token.length < 3) return false;
  const words = text.split(/[^a-z0-9\u0600-\u06ff]+/i).filter(Boolean);
  return words.some(
    (word) => word.startsWith(token) || levenshteinWithinOne(token, word),
  );
};

/**
 * Scores an announcement against a search query (exact, prefix, token, and close fuzzy title matches).
 */
const scoreAnnouncementMatch = (announcement, rawQuery, titleOnly = false) => {
  const normalizedQuery = normalizeText(rawQuery);
  if (!normalizedQuery) return 1;

  const tokens = tokenize(normalizedQuery);
  const title = normalizeText(announcement.title);
  const category = normalizeText(announcement.category);
  const content = titleOnly ? "" : normalizeText(announcement.content);

  let score = 0;

  if (title === normalizedQuery) {
    score += 300;
  } else if (title.startsWith(normalizedQuery)) {
    score += 180;
  } else if (title.includes(normalizedQuery)) {
    score += 120;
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

    if (!titleOnly) {
      if (category.includes(token)) {
        tokenScore += 25;
      }
      if (content.includes(token)) {
        tokenScore += 18;
      } else if (hasFuzzyWordMatch(token, content)) {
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

  // Require all tokens to match when searching full results, or majority for close-title suggestions
  if (!titleOnly && tokens.length > 1 && matchedTokenCount < tokens.length) {
    // Still allow close multi-word matches if title strongly matches multiple tokens
    if (matchedTokenCount < Math.ceil(tokens.length * 0.6)) {
      return 0;
    }
  }

  if (announcement.pinned) {
    score += 5;
  }

  return score;
};

const validateAnnouncementPayload = (body = {}) => {
  const errors = {};
  const title = typeof body.title === "string" ? body.title.trim() : "";
  const content = typeof body.content === "string" ? body.content.trim() : "";
  const category =
    typeof body.category === "string" ? body.category.trim() : "";
  const pinned = parseBoolean(body.pinned);

  if (!title || title.length < 3) {
    errors.title = "Announcement title must be at least 3 characters.";
  } else if (title.length > 150) {
    errors.title = "Announcement title cannot exceed 150 characters.";
  }

  if (!content || content.length < 10) {
    errors.content = "Announcement content must be at least 10 characters.";
  } else if (content.length > 3000) {
    errors.content = "Announcement content cannot exceed 3000 characters.";
  }

  if (!category) {
    errors.category = "Category is required.";
  } else if (category.length > 80) {
    errors.category = "Category cannot exceed 80 characters.";
  }

  return {
    errors,
    data: { title, content, category, pinned },
  };
};

// GET /api/announcements/suggestions - YouTube-style title & close-title suggestions
export const getAnnouncementSuggestions = async (req, res, next) => {
  try {
    const q = typeof req.query.q === "string" ? req.query.q.trim() : "";
    if (!q) {
      return res.status(200).json({
        success: true,
        suggestions: [],
      });
    }

    const filter = {};
    if (
      typeof req.query.category === "string" &&
      req.query.category.trim() &&
      req.query.category.trim() !== "All"
    ) {
      filter.category = req.query.category.trim();
    }

    const parsedLimit = Number(req.query.limit);
    const limit =
      Number.isInteger(parsedLimit) && parsedLimit > 0
        ? Math.min(parsedLimit, 12)
        : 8;

    const candidates = await Announcement.find(filter)
      .select("_id title category pinned createdAt")
      .sort({ pinned: -1, createdAt: -1 })
      .lean();

    const ranked = candidates
      .map((item) => ({
        item,
        score: scoreAnnouncementMatch(item, q, true),
      }))
      .filter((entry) => entry.score > 0)
      .sort(
        (a, b) =>
          b.score - a.score ||
          new Date(b.item.createdAt) - new Date(a.item.createdAt),
      )
      .slice(0, limit)
      .map(({ item }) => ({
        _id: item._id,
        title: item.title,
        category: item.category,
        pinned: Boolean(item.pinned),
      }));

    return res.status(200).json({
      success: true,
      suggestions: ranked,
    });
  } catch (error) {
    next(error);
  }
};

// GET /api/announcements - Public paginated/searchable list of announcements
export const getAnnouncements = async (req, res, next) => {
  try {
    const filter = {};
    if (
      typeof req.query.category === "string" &&
      req.query.category.trim() &&
      req.query.category.trim() !== "All"
    ) {
      filter.category = req.query.category.trim();
    }

    const q = typeof req.query.q === "string" ? req.query.q.trim() : "";

    const hasPageParam = req.query.page !== undefined;
    const hasLimitParam = req.query.limit !== undefined;
    const parsedPage = Number(req.query.page);
    const parsedLimit = Number(req.query.limit);
    const page =
      Number.isInteger(parsedPage) && parsedPage > 0 ? parsedPage : 1;
    const limit =
      Number.isInteger(parsedLimit) && parsedLimit > 0
        ? Math.min(parsedLimit, 50)
        : hasPageParam
          ? 5
          : 0;

    // Also return available categories for filter pills when paginated
    const categories = await Announcement.distinct("category");

    if (q) {
      const candidates = await Announcement.find(filter)
        .populate("createdBy", "firstName lastName")
        .sort({ pinned: -1, createdAt: -1 });

      const ranked = candidates
        .map((doc) => ({
          doc,
          score: scoreAnnouncementMatch(doc, q, false),
        }))
        .filter((entry) => entry.score > 0)
        .sort(
          (a, b) =>
            b.score - a.score ||
            new Date(b.doc.createdAt) - new Date(a.doc.createdAt),
        )
        .map((entry) => entry.doc);

      const total = ranked.length;
      const skip = limit > 0 ? (page - 1) * limit : 0;
      const data = limit > 0 ? ranked.slice(skip, skip + limit) : ranked;
      const hasMore = limit > 0 ? skip + data.length < total : false;

      return res.status(200).json({
        success: true,
        count: data.length,
        total,
        page,
        limit: limit || total,
        hasMore,
        categories: categories.filter(Boolean).sort(),
        data,
      });
    }

    const total = await Announcement.countDocuments(filter);
    const skip = limit > 0 ? (page - 1) * limit : 0;

    let query = Announcement.find(filter)
      .populate("createdBy", "firstName lastName")
      .sort({ pinned: -1, createdAt: -1 });

    if (limit > 0) {
      query = query.skip(skip).limit(limit);
    }

    const announcements = await query;
    const hasMore =
      hasPageParam || hasLimitParam
        ? limit > 0 && skip + announcements.length < total
        : false;

    return res.status(200).json({
      success: true,
      count: announcements.length,
      total,
      page,
      limit: limit || total,
      hasMore,
      categories: categories.filter(Boolean).sort(),
      data: announcements,
    });
  } catch (error) {
    next(error);
  }
};

// GET /api/announcements/:id - Public single announcement
export const getAnnouncementById = async (req, res, next) => {
  try {
    if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
      return res.status(404).json({
        success: false,
        message: "Announcement not found",
      });
    }

    const announcement = await Announcement.findById(req.params.id).populate(
      "createdBy",
      "firstName lastName",
    );

    if (!announcement) {
      return res.status(404).json({
        success: false,
        message: "Announcement not found",
      });
    }

    return res.status(200).json({
      success: true,
      data: announcement,
    });
  } catch (error) {
    next(error);
  }
};

// POST /api/announcements - Staff creates an announcement (with optional image)
export const createAnnouncement = async (req, res, next) => {
  try {
    const { errors, data } = validateAnnouncementPayload(req.body);
    if (Object.keys(errors).length > 0) {
      await cleanupUploadedFile(req.file);
      return res.status(400).json({
        success: false,
        message: Object.values(errors)[0] || "Validation failed",
        errors,
      });
    }

    const created = await Announcement.create({
      ...data,
      imageUrl: req.file ? `/uploads/${req.file.filename}` : "",
      createdBy: req.user._id,
      updatedBy: req.user._id,
    });

    await created.populate("createdBy", "firstName lastName");

    return res.status(201).json({
      success: true,
      message: "Announcement published successfully",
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

// PUT /api/announcements/:id - Staff updates an announcement (and optionally replaces/removes image)
export const updateAnnouncement = async (req, res, next) => {
  try {
    if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
      await cleanupUploadedFile(req.file);
      return res.status(404).json({
        success: false,
        message: "Announcement not found",
      });
    }

    const announcement = await Announcement.findById(req.params.id);
    if (!announcement) {
      await cleanupUploadedFile(req.file);
      return res.status(404).json({
        success: false,
        message: "Announcement not found",
      });
    }

    const { errors, data } = validateAnnouncementPayload(req.body);
    if (Object.keys(errors).length > 0) {
      await cleanupUploadedFile(req.file);
      return res.status(400).json({
        success: false,
        message: Object.values(errors)[0] || "Validation failed",
        errors,
      });
    }

    const oldImageUrl = announcement.imageUrl;
    let shouldDeleteOldImage = false;

    if (req.file) {
      announcement.imageUrl = `/uploads/${req.file.filename}`;
      shouldDeleteOldImage = Boolean(oldImageUrl);
    } else if (parseBoolean(req.body?.removeImage)) {
      announcement.imageUrl = "";
      shouldDeleteOldImage = Boolean(oldImageUrl);
    }

    announcement.title = data.title;
    announcement.content = data.content;
    announcement.category = data.category;
    announcement.pinned = data.pinned;
    announcement.updatedBy = req.user._id;

    await announcement.save();

    if (shouldDeleteOldImage) {
      await cleanupImageByUrl(oldImageUrl);
    }

    await announcement.populate("createdBy", "firstName lastName");

    return res.status(200).json({
      success: true,
      message: "Announcement updated successfully",
      data: announcement,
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

// DELETE /api/announcements/:id - Staff deletes an announcement and its uploaded image
export const deleteAnnouncement = async (req, res, next) => {
  try {
    if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
      return res.status(404).json({
        success: false,
        message: "Announcement not found",
      });
    }

    const announcement = await Announcement.findById(req.params.id);
    if (!announcement) {
      return res.status(404).json({
        success: false,
        message: "Announcement not found",
      });
    }

    const imageUrl = announcement.imageUrl;
    await announcement.deleteOne();
    await cleanupImageByUrl(imageUrl);

    return res.status(200).json({
      success: true,
      message: "Announcement deleted successfully",
    });
  } catch (error) {
    next(error);
  }
};
