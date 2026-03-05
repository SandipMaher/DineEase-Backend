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

// router.post(
//   "/place",
//   protect,
//   authorizeRoles("admin"),
//   orderController.placeOrder
// );
router.post("/place", orderController.placeOrder);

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

module.exports = router;
