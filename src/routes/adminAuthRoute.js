const express = require("express");
const router = express.Router();
const upload  = require("../middleware/upload");

const {
   registerAdmin,
   loginAdmin,
   getAdminProfile,
   updateAdminProfile,
   changePassword,
   forgotPasswordNew,
   resetPasswordNew,
   verifyResetCode
} = require("../controllers/adminAuthController");

const { protect } = require("../middleware/authMiddleware");

// Auth routes
router.post("/register", registerAdmin);
router.post("/login", loginAdmin);

// Forgot Password
router.post("/forgot-password", forgotPasswordNew);
router.post("/verify-otp", verifyResetCode);
router.post("/reset-password", resetPasswordNew);

// Protected routes
router.get("/profile", protect, getAdminProfile);
router.put("/profile", upload.single("logo"), protect, updateAdminProfile);
router.put("/change-password", protect, changePassword);

module.exports = router;