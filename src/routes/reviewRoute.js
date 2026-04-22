// const express = require("express");
// const router = express.Router();

// const { protect } = require("../middleware/authMiddleware");
// const { authorizeRoles } = require("../middleware/roleMiddleware");
// const ctrl = require("../controllers/reviewController");



// // router.post("/submit",  ctrl.submitReview);           // public
// // router.get("/",         protect, ctrl.getReviews);    // admin
// // router.delete("/:id",   protect, ctrl.deleteReview);  // admin

// router.get("/validate", ctrl.validateReviewToken);
// router.post("/submit", ctrl.submitReview);

// module.exports = router;

const express = require("express");
const router = express.Router();

const ctrl = require("../controllers/reviewController");
const { validateReviewToken } = require("../controllers/billController"); // ✅ ADD THIS

router.get("/validate", validateReviewToken); // ✅ FIXED
router.post("/submit", ctrl.submitReview);

module.exports = router;