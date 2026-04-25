const express = require("express");
const router = express.Router();

const {
  getAllRestaurants,
  getSuperAdminDashboard,
  deleteRestaurant,
  updateRestaurant,
} = require("../controllers/superAdminController");

const { protect } = require("../middleware/authMiddleware");
const { authorizeRoles } = require("../middleware/roleMiddleware");

router.get(
  "/dashboard",
  protect,
  authorizeRoles("superadmin"),
  getSuperAdminDashboard
);

router.get(
  "/restaurants",
  protect,
  authorizeRoles("superadmin"),
  getAllRestaurants
);

router.delete(
  "/restaurants/:id",
  protect,
  authorizeRoles("superadmin"),
  deleteRestaurant
);

router.put(
  "/restaurants/:id",
  protect,
  authorizeRoles("superadmin"),
  updateRestaurant
);

module.exports = router;