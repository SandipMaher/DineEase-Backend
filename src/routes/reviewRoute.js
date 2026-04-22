// const express = require("express");
// const router = express.Router();

// const { protect } = require("../middleware/authMiddleware");
// const { authorizeRoles } = require("../middleware/roleMiddleware");
// const reviewController = require("../controllers/reviewController");
// const { validateReviewToken } = require("../controllers/billController");

// // Public routes (no auth required)
// router.get("/validate", validateReviewToken);
// router.post("/submit", reviewController.submitReview);

// // Admin routes (require auth)
// router.get("/", protect, authorizeRoles("admin"), reviewController.getReviews);
// router.delete("/:id", protect, authorizeRoles("admin"), reviewController.deleteReview);

// module.exports = router;

const express = require("express");
const router = express.Router();

const { protect } = require("../middleware/authMiddleware");
const { authorizeRoles } = require("../middleware/roleMiddleware");

const reviewController = require("../controllers/reviewController");


// PUBLIC
router.post("/submit", reviewController.createReview);


/**
 * ADMIN ONLY: Create review (internally or verified flow)
 */
router.post(
  "/",
  protect,
  authorizeRoles("admin"),
  reviewController.createReview
);

/**
 * ADMIN: Get all reviews
 */
router.get(
  "/",
  protect,
  authorizeRoles("admin"),
  reviewController.getReviews
);

/**
 * ADMIN: Get single review
 */
router.get(
  "/:id",
  protect,
  authorizeRoles("admin"),
  reviewController.getReviewById
);

/**
 * ADMIN: Update review
 */
router.put(
  "/:id",
  protect,
  authorizeRoles("admin"),
  reviewController.updateReview
);

/**
 * ADMIN: Delete review
 */
router.delete(
  "/:id",
  protect,
  authorizeRoles("admin"),
  reviewController.deleteReview
);

module.exports = router;