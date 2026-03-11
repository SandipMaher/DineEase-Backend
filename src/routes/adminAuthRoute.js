const express = require("express");
const router = express.Router();
const upload  = require("../middleware/upload");

const {
  registerAdmin,
  loginAdmin,
  getAdminProfile,
   updateAdminProfile,
   changePassword
} = require("../controllers/adminAuthController");

const { protect } = require("../middleware/authMiddleware");

router.post("/register", registerAdmin);
router.post("/login", loginAdmin);
router.get("/profile", protect, getAdminProfile);

router.put("/profile", upload.single("logo"), protect, updateAdminProfile);
router.put("/change-password", protect, changePassword);

module.exports = router;