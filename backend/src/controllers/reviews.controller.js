import mongoose from "mongoose";
import Review from "../models/Reviews.js";


const formatReview = (review) => ({
  id: review._id,
  userId: review.user,
  reviewerName: review.reviewerName,
  rating: review.rating,
  comment: review.comment,
  createdAt: review.createdAt,
  updatedAt: review.updatedAt,
});


const validateReviewBody = (body) => {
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

// GET /api/reviews  
export const getReviews = async (req, res, next) => {
  try {
    const reviews = await Review.find().sort({ createdAt: 1 });
    return res.json({
      success: true,
      count: reviews.length,
      reviews: reviews.map(formatReview),
    });
  } catch (error) {
    next(error);
  }
};

// POST /api/reviews  
export const createReview = async (req, res, next) => {
  try {
    const result = validateReviewBody(req.body);
    if (result.error) {
      return res.status(400).json({ success: false, message: result.error });
    }

    const review = await Review.create({
      user: req.user._id,
      reviewerName: `${req.user.firstName} ${req.user.lastName}`,
      rating: result.rating,
      comment: result.comment,
    });

    return res.status(201).json({
      success: true,
      message: "Review created successfully",
      review: formatReview(review),
    });
  } catch (error) {
    next(error);
  }
};

// PUT /api/reviews/:id  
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

    // Authorization: 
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

// DELETE /api/reviews/:id  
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