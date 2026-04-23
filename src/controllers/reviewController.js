// const jwt = require("jsonwebtoken");
// const Order = require("../models/orderModel");
// const Review = require("../models/reviewModel");

// /* ================= SUBMIT REVIEW ================= */
// exports.submitReview = async (req, res) => {
//   try {
//     const { token, rating, comment } = req.body;

//     if (!token) {
//       return res.status(400).json({
//         success: false,
//         message: "Token required",
//       });
//     }

//     if (!rating || rating < 1 || rating > 5) {
//       return res.status(400).json({
//         success: false,
//         message: "Valid rating (1-5) required",
//       });
//     }

//     // Verify JWT token
//     let decoded;
//     try {
//       decoded = jwt.verify(token, process.env.JWT_SECRET);
//     } catch (err) {
//       return res.status(400).json({
//         success: false,
//         message: "Invalid or expired link",
//       });
//     }

//     // Find the review record by token
//     const review = await Review.findOne({ 
//       reviewToken: token,
//       isVerified: false
//     });

//     if (!review) {
//       return res.status(400).json({
//         success: false,
//         message: "Invalid or already used review link",
//       });
//     }

//     // Check if token expired
//     if (review.tokenExpiresAt && new Date() > review.tokenExpiresAt) {
//       return res.status(400).json({
//         success: false,
//         message: "Review link has expired",
//       });
//     }

//     // Update review with rating and comment
//     review.rating = rating;
//     review.comment = comment || "";
//     review.isVerified = true;
//     review.reviewToken = null; // Clear token after use
//     review.tokenExpiresAt = null;

//     await review.save();

//     return res.json({
//       success: true,
//       message: "Thank you for your feedback! ✅"
//     });
//   } catch (err) {
//     console.error("Submit review error:", err);
//     return res.status(500).json({
//       success: false,
//       message: err.message,
//     });
//   }
// };

// /* ================= GET REVIEWS (ADMIN) ================= */
// exports.getReviews = async (req, res) => {
//   try {
//     const ownerId = req.user._id;

//     const reviews = await Review.find({ 
//       ownerId, 
//       isVerified: true,
//       rating: { $ne: null }
//     })
//       .sort({ createdAt: -1 })
//       .populate("orderId", "orderNumber")
//       .lean();

//     return res.json({ success: true, data: reviews });
//   } catch (err) {
//     return res.status(500).json({
//       success: false,
//       message: err.message,
//     });
//   }
// };

// /* ================= DELETE REVIEW (ADMIN) ================= */
// exports.deleteReview = async (req, res) => {
//   try {
//     const ownerId = req.user._id;
//     const { id } = req.params;

//     const deleted = await Review.findOneAndDelete({ _id: id, ownerId });

//     if (!deleted) {
//       return res.status(404).json({
//         success: false,
//         message: "Review not found",
//       });
//     }

//     return res.json({
//       success: true,
//       message: "Review deleted successfully",
//     });
//   } catch (err) {
//     return res.status(500).json({
//       success: false,
//       message: err.message,
//     });
//   }
// };


const Review = require("../models/reviewModel");
const Order = require("../models/orderModel");

/**
 * POST /api/reviews
 * Create a review
 */
exports.createReview = async (req, res) => {
  try {
    const {
      orderId,
      tableId,
      customerName,
      customerPhone,
      customerEmail,
      rating,
      comment,
    } = req.body;

    if (!orderId || !rating) {
      return res.status(400).json({
        success: false,
        message: "orderId and rating are required",
      });
    }

    if (rating < 1 || rating > 5) {
      return res.status(400).json({
        success: false,
        message: "Rating must be between 1 and 5",
      });
    }

    // Get order to extract ownerId
    const order = await Order.findById(orderId).select("ownerId tableId");
    if (!order) {
      return res.status(404).json({
        success: false,
        message: "Invalid order",
      });
    }

    // Prevent duplicate review
    const existing = await Review.findOne({ orderId });
    if (existing) {
      return res.status(400).json({
        success: false,
        message: "Review already submitted for this order",
      });
    }

    const review = await Review.create({
      ownerId: order.ownerId,
      tableId: tableId || order.tableId,
      orderId,
      customerName: order.customerName || "Anonymous",
      customerPhone: order.customerPhone,
      customerEmail: order.customerEmail,
      rating,
      comment,
    });

    return res.json({ success: true, data: review });
  } catch (err) {
    return res.status(500).json({ success: false, message: err.message });
  }
};

/**
 * GET /api/reviews (ADMIN)
 * Get all reviews for logged-in owner
 */
exports.getReviews = async (req, res) => {
  try {
    const ownerId = req.user._id;

    const reviews = await Review.find({ ownerId })
      .sort({ createdAt: -1 })
      .lean();

    return res.json({ success: true, data: reviews });
  } catch (err) {
    return res.status(500).json({ success: false, message: err.message });
  }
};

/**
 * GET /api/reviews/:id
 * Get single review
 */
exports.getReviewById = async (req, res) => {
  try {
    const ownerId = req.user._id;
    const { id } = req.params;

    const review = await Review.findOne({ _id: id, ownerId }).lean();

    if (!review) {
      return res.status(404).json({
        success: false,
        message: "Review not found",
      });
    }

    return res.json({ success: true, data: review });
  } catch (err) {
    return res.status(500).json({ success: false, message: err.message });
  }
};

/**
 * PUT /api/reviews/:id
 * Update review (optional - if you allow edits)
 */
exports.updateReview = async (req, res) => {
  try {
    const ownerId = req.user._id;
    const { id } = req.params;
    const { rating, comment } = req.body;

    if (rating && (rating < 1 || rating > 5)) {
      return res.status(400).json({
        success: false,
        message: "Rating must be between 1 and 5",
      });
    }

    const review = await Review.findOneAndUpdate(
      { _id: id, ownerId },
      {
        ...(rating && { rating }),
        ...(comment && { comment }),
      },
      { new: true }
    );

    if (!review) {
      return res.status(404).json({
        success: false,
        message: "Review not found",
      });
    }

    return res.json({ success: true, data: review });
  } catch (err) {
    return res.status(500).json({ success: false, message: err.message });
  }
};

/**
 * DELETE /api/reviews/:id
 * Delete review
 */
exports.deleteReview = async (req, res) => {
  try {
    const ownerId = req.user._id;
    const { id } = req.params;

    const deleted = await Review.findOneAndDelete({ _id: id, ownerId });

    if (!deleted) {
      return res.status(404).json({
        success: false,
        message: "Review not found",
      });
    }

    return res.json({
      success: true,
      message: "Review deleted ✅",
    });
  } catch (err) {
    return res.status(500).json({ success: false, message: err.message });
  }
};