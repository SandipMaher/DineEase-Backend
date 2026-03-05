const express = require("express");
const router = express.Router();

const {protect} = require("../middleware/authMiddleware");
const {authorizeRoles} = require("../middleware/roleMiddleware");

const menuController = require("../controllers/menuController");
const upload = require("../middleware/upload");

// =================================================
// 📂 CATEGORY MANAGEMENT
// =================================================

// PUBLIC ROUTES
router.get("/public/menu/:tableId", menuController.getPublicMenu);
router.get("/dish", menuController.getPublicDishes);
router.get("/category", menuController.getPublicCategories);


// ➕ Create Category
router.post(
    "/category",
    protect,
    authorizeRoles("admin"),
    menuController.createCategory
);

// Get All Categories
router.get(
    "/category/admin",
    protect,
    authorizeRoles("admin"),
    menuController.getCategories
);

// Delete Category
router.delete(
    "/category/:id",
    protect,
    authorizeRoles("admin"),
    menuController.deleteCategory
);


// =================================================
// 🍽 DISH MANAGEMENT (Next Step Ready)
// =================================================

// ➕ Create Dish
router.post(
  "/dish",
  protect,
  authorizeRoles("admin"),
  upload.fields([
    { name: "image", maxCount: 1 },
    { name: "video", maxCount: 1 },
  ]),
  menuController.createDish
);

// 📄 Get All Dishes
router.get(
  "/dish/admin",
  protect,
  authorizeRoles("admin"),
  menuController.getDishes
);

// ✏️ Update Dish
router.put(
  "/dish/:id",
  protect,
  authorizeRoles("admin"),
  upload.fields([
    {name : "image", maxCount:1},
    {name : "video", maxCount:1},
  ]),
  menuController.updateDish
);

// ❌ Delete Dish
router.delete(
  "/dish/:id",
  protect,
  authorizeRoles("admin"),
  menuController.deleteDish
);

//  Toggle Dish Availability
router.patch(
  "/dish/:id/toggle",
  protect,
  authorizeRoles("admin"),
  menuController.toggleDishAvailability
);




module.exports = router;
