import mongoose from "mongoose";
import Review from "../models/Reviews.js";
import ServiceRequest from "../models/ServiceRequest.js";

const ELIGIBLE_REVIEW_STATUSES = ["Approved", "Completed"];

const formatReview = (review) => ({
  id: review._id,
  userId: review.user,
  reviewerName: review.reviewerName,
  serviceRequestId: review.serviceRequest || null,
  serviceId: review.service || null,
  serviceName: review.serviceName || "University Service",
  requestNumber: review.requestNumber || "",
  rating: review.rating,
  comment: review.comment,
  createdAt: review.createdAt,
  updatedAt: review.updatedAt,
});

const validateReviewBody = (body = {}) => {
  const rating = Number(body.rating);
  const comment = typeof body.comment === "string" ? body.comment.trim() : "";

  if (!Number.isInteger(rating) || rating < 1 || rating > 5) {
    return { error: "Please select a rating between 1 and 5." };
  }
  if (!comment) {
    return { error: "Please write a comment before submitting." };
  }
  if (comment.length > 500) {
    return { error: "Comment cannot exceed 500 characters." };
  }
  return { rating, comment };
};

// GET /api/reviews - Public list of reviews (supports optional ?serviceId= or ?serviceRequestId=)
export const getReviews = async (req, res, next) => {
  try {
    const filter = {};

    if (typeof req.query.serviceId === "string" && req.query.serviceId.trim()) {
      const sid = req.query.serviceId.trim();
      if (!mongoose.isValidObjectId(sid)) {
        return res.json({
          success: true,
          count: 0,
          averageRating: 0,
          reviews: [],
        });
      }
      filter.service = sid;
    }

    if (
      typeof req.query.serviceRequestId === "string" &&
      req.query.serviceRequestId.trim()
    ) {
      const rid = req.query.serviceRequestId.trim();
      if (!mongoose.isValidObjectId(rid)) {
        return res.json({
          success: true,
          count: 0,
          averageRating: 0,
          reviews: [],
        });
      }
      filter.serviceRequest = rid;
    }

    const reviews = await Review.find(filter).sort({ createdAt: -1 });
    const totalStars = reviews.reduce((sum, r) => sum + (r.rating || 0), 0);
    const averageRating =
      reviews.length > 0
        ? Number((totalStars / reviews.length).toFixed(1))
        : 0;

    return res.json({
      success: true,
      count: reviews.length,
      averageRating,
      reviews: reviews.map(formatReview),
    });
  } catch (error) {
    next(error);
  }
};

// GET /api/reviews/eligible - Student's Approved/Completed requests not yet reviewed
export const getEligibleReviewRequests = async (req, res, next) => {
  try {
    const [eligibleRequests, existingReviews] = await Promise.all([
      ServiceRequest.find({
        user: req.user._id,
        status: { $in: ELIGIBLE_REVIEW_STATUSES },
      })
        .select(
          "_id requestNumber service serviceName services status createdAt updatedAt",
        )
        .sort({ updatedAt: -1, createdAt: -1 })
        .lean(),
      Review.find({ user: req.user._id }).select("serviceRequest").lean(),
    ]);

    const reviewedRequestIds = new Set(
      existingReviews.map((r) => String(r.serviceRequest)),
    );

    const unreviewed = eligibleRequests
      .filter((reqDoc) => !reviewedRequestIds.has(String(reqDoc._id)))
      .map((reqDoc) => ({
        _id: reqDoc._id,
        requestNumber: reqDoc.requestNumber || "",
        serviceId: reqDoc.service || reqDoc.services?.[0]?.service || null,
        serviceName: reqDoc.services?.[0]?.title || reqDoc.serviceName,
        status: reqDoc.status,
        createdAt: reqDoc.createdAt,
        updatedAt: reqDoc.updatedAt,
      }));

    return res.json({
      success: true,
      count: unreviewed.length,
      data: unreviewed,
    });
  } catch (error) {
    next(error);
  }
};

// POST /api/reviews - Student creates a review for an Approved/Completed ServiceRequest
export const createReview = async (req, res, next) => {
  try {
    const serviceRequestId =
      typeof req.body?.serviceRequestId === "string"
        ? req.body.serviceRequestId.trim()
        : "";

    if (!serviceRequestId || !mongoose.isValidObjectId(serviceRequestId)) {
      return res.status(400).json({
        success: false,
        message: "Please select a valid completed or approved service request.",
      });
    }

    const result = validateReviewBody(req.body);
    if (result.error) {
      return res.status(400).json({ success: false, message: result.error });
    }

    const serviceRequest = await ServiceRequest.findOne({
      _id: serviceRequestId,
      user: req.user._id,
    });

    if (!serviceRequest) {
      return res.status(404).json({
        success: false,
        message: "Service request not found.",
      });
    }

    if (!ELIGIBLE_REVIEW_STATUSES.includes(serviceRequest.status)) {
      return res.status(400).json({
        success: false,
        message:
          "You can only review a service after your request is Approved or Completed.",
      });
    }

    const alreadyReviewed = await Review.findOne({
      serviceRequest: serviceRequest._id,
    });
    if (alreadyReviewed) {
      return res.status(409).json({
        success: false,
        message: "You have already reviewed this service request.",
      });
    }

    const resolvedServiceId =
      serviceRequest.service || serviceRequest.services?.[0]?.service || undefined;
    const resolvedServiceName =
      serviceRequest.services?.[0]?.title || serviceRequest.serviceName;

    const review = await Review.create({
      user: req.user._id,
      reviewerName: `${req.user.firstName} ${req.user.lastName}`.trim(),
      serviceRequest: serviceRequest._id,
      ...(resolvedServiceId && { service: resolvedServiceId }),
      serviceName: resolvedServiceName,
      requestNumber: serviceRequest.requestNumber || "",
      rating: result.rating,
      comment: result.comment,
    });

    return res.status(201).json({
      success: true,
      message: "Review submitted successfully",
      review: formatReview(review),
    });
  } catch (error) {
    next(error);
  }
};

// PUT /api/reviews/:id - Student edits own review
export const updateReview = async (req, res, next) => {
  try {
    if (!mongoose.isValidObjectId(req.params.id)) {
      return res
        .status(404)
        .json({ success: false, message: "Review not found" });
    }

    const review = await Review.findById(req.params.id);
    if (!review) {
      return res
        .status(404)
        .json({ success: false, message: "Review not found" });
    }

    if (review.user.toString() !== req.user._id.toString()) {
      return res.status(403).json({
        success: false,
        message: "You can only edit your own reviews",
      });
    }

    const result = validateReviewBody(req.body);
    if (result.error) {
      return res.status(400).json({ success: false, message: result.error });
    }

    review.rating = result.rating;
    review.comment = result.comment;
    await review.save();

    return res.json({
      success: true,
      message: "Review updated successfully",
      review: formatReview(review),
    });
  } catch (error) {
    next(error);
  }
};

// DELETE /api/reviews/:id - Student deletes own review
export const deleteReview = async (req, res, next) => {
  try {
    if (!mongoose.isValidObjectId(req.params.id)) {
      return res
        .status(404)
        .json({ success: false, message: "Review not found" });
    }

    const review = await Review.findById(req.params.id);
    if (!review) {
      return res
        .status(404)
        .json({ success: false, message: "Review not found" });
    }

    if (review.user.toString() !== req.user._id.toString()) {
      return res.status(403).json({
        success: false,
        message: "You can only delete your own reviews",
      });
    }

    await review.deleteOne();

    return res.json({
      success: true,
      message: "Review deleted successfully",
    });
  } catch (error) {
    next(error);
  }
};
