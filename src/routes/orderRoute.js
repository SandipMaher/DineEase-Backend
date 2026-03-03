const express = require("express");
const router = express.Router();

const { protect } = require("../middleware/authMiddleware");
const { authorizeRoles } = require("../middleware/roleMiddleware");

const orderController = require("../controllers/orderController");

// admin only
router.get(
  "/active/:tableId",
  protect,
  authorizeRoles("admin"),
  orderController.getActiveOrderByTable,
);

router.post("/place", orderController.placeOrder);

router.get(
  "/pending",
  protect,
  authorizeRoles("admin"),
  orderController.getPendingOrders
);

// ✅ PUBLIC: customer polling
router.get("/public/:id", orderController.getPublicOrderStatus);

// ADMIN: approve/reject
router.patch("/:id/approve", protect, authorizeRoles("admin"), orderController.approveOrder);
router.patch("/:id/reject", protect, authorizeRoles("admin"), orderController.rejectOrder);

router.patch(
  "/:id/pay",
  protect,
  authorizeRoles("admin"),
  orderController.payOrder,
);

router.get(
  "/:id",
  protect,
  authorizeRoles("admin"),
  orderController.getOrderById,
);

router.get("/", protect, authorizeRoles("admin"), orderController.getOrders);

router.patch(
  "/active/:tableId/customer",
  protect,
  authorizeRoles("admin"),
  orderController.updateActiveOrderCustomer,
);

router.delete(
  "/:id",
  protect,
  authorizeRoles("admin"),
  orderController.deleteOrder
);

router.get(
  "/:id",
  protect,
  authorizeRoles("admin"),
  orderController.getOrderById
);

router.get(
  "/",
  protect,
  authorizeRoles("admin"),
  orderController.getOrders
);

module.exports = router;