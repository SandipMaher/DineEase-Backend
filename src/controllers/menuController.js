const sharp = require("sharp");
const fs = require("fs");
const { Category, Dish } = require("../models/menuModel");
const Table = require("../models/tableModel");
const supabase = require("../config/supabase");
/* ===============================
   CREATE CATEGORY
================================= */
exports.createCategory = async (req, res) => {
  try {
    const { name } = req.body;

    if (!name || name.trim() === "") {
      return res.status(400).json({
        success: false,
        message: "Category name is required",
      });
    }

    // 🔥 Check duplicate per owner
    const existing = await Category.findOne({
      name: name.trim(),
      ownerId: req.user.id,
    });

    if (existing) {
      return res.status(400).json({
        success: false,
        message: "Category already exists",
      });
    }

    const category = await Category.create({
      name: name.trim(),
      ownerId: req.user.id, // 🔥 VERY IMPORTANT
    });

    res.status(201).json({
      success: true,
      message: "Category created successfully",
      data: category,
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: "Server error",
      error: error.message,
    });
  }
};

/* ===============================
   GET ALL CATEGORIES 
================================= */
exports.getCategories = async (req, res) => {
  try {
    const categories = await Category.find({
      ownerId: req.user.id, // 🔥 filter by owner
      isActive: true,
    }).sort({ createdAt: -1 });

    res.status(200).json({
      success: true,
      data: categories,
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: "Server error",
    });
  }
};

/* ===============================
   GET PUBLIC CATEGORIES
================================= */
// exports.getPublicCategories = async (req, res) => {
//   try {
//     const categories = await Category.find({
//       isActive: true,
//     }).sort({ createdAt: -1 });

//     res.status(200).json(categories);
//   } catch (error) {
//     console.error("PUBLIC CATEGORY ERROR:", error);
//     res.status(500).json({
//       success: false,
//       message: "Server error",
//     });
//   }
// };

exports.getPublicCategories = async (req, res) => {
  try {
    const { tableId } = req.query;

    if (!tableId) {
      return res.status(400).json({
        success: false,
        message: "tableId is required",
      });
    }

    const table = await Table.findById(tableId);

    if (!table) {
      return res.status(404).json({
        success: false,
        message: "Table not found",
      });
    }

    const categories = await Category.find({
      ownerId: table.ownerId,
      isActive: true,
    }).sort({ createdAt: -1 });

    res.status(200).json({
      success: true,
      data: categories,
    });
  } catch (error) {
    console.error("PUBLIC CATEGORY ERROR:", error);
    res.status(500).json({
      success: false,
      message: "Server error",
    });
  }
};
/* ===============================
   DELETE CATEGORY
================================= */
// exports.deleteCategory = async (req, res) => {
//   try {
//     const { id } = req.params;

//     const category = await Category.findOne({
//       _id: id,
//       ownerId: req.user.id,
//     });

//     if (!category) {
//       return res.status(404).json({
//         success: false,
//         message: "Category not found",
//       });
//     }
//     await Dish.updateMany(
//       {
//         categoryId: id,
//         ownerId: req.user.id,
//         isDeleted: false,
//       },
//       {
//         $set: { isDeleted: true },
//       },
//     );

//     await Category.findByIdAndDelete(id);

//     res.status(200).json({
//       success: true,
//       message: "Category and related dishes deleted successfully",
//     });
//   } catch (error) {
//     res.status(500).json({
//       success: false,
//       message: "Server error",
//     });
//   }
// };

exports.deleteCategory = async (req, res) => {
  try {
    const { id } = req.params;

    const category = await Category.findOne({
      _id: id,
      ownerId: req.user.id,
    });

    if (!category) {
      return res.status(404).json({
        success: false,
        message: "Category not found",
      });
    }

    /* ===============================
       FIND DISHES IN CATEGORY
    =============================== */

    const dishes = await Dish.find({
      categoryId: id,
      ownerId: req.user.id,
      isDeleted: false,
    });

    for (const dish of dishes) {
      if (dish.video) {
        try {
          const fileName = new URL(dish.video).pathname.split("/").pop();

          const { error } = await supabase.storage
            .from("models")
            .remove([fileName]);

          if (error) {
            console.warn("GLB delete failed:", error.message);
          }
        } catch (err) {
          console.log("GLB delete error:", err.message);
        }
      }

      if (dish.image) {
        const imagePath = `.${dish.image}`;
        if (fs.existsSync(imagePath)) {
          fs.unlinkSync(imagePath);
        }
      }
    }

    await Dish.updateMany(
      {
        categoryId: id,
        ownerId: req.user.id,
        isDeleted: false,
      },
      { $set: { isDeleted: true } }
    );

    await Category.findByIdAndDelete(id);

    res.status(200).json({
      success: true,
      message: "Category and related dishes deleted successfully",
    });

  } catch (error) {
    res.status(500).json({
      success: false,
      message: "Server error",
    });
  }
};


/* ===============================
   CREATE DISH
================================= */
exports.createDish = async (req, res) => {
  try {
    const { name, description, price, categoryId, isVeg } = req.body;

    if (!name || !price || !categoryId || isVeg === undefined) {
      return res.status(400).json({
        success: false,
        message: "Required fields missing",
      });
    }

    const category = await Category.findOne({
      _id: categoryId,
      ownerId: req.user.id,
    });

    if (!category) {
      return res.status(404).json({
        success: false,
        message: "Category not found",
      });
    }

    // 🔥 🔥 🔥 ADD SIZE VALIDATION HERE 🔥 🔥 🔥

    if (req.files?.image) {
      const imageFile = req.files.image[0];

      if (imageFile.size > 3 * 1024 * 1024) {
        await fs.promises.unlink(imageFile.path);
        return res.status(400).json({
          success: false,
          message: "Image must be under 3MB",
        });
      }
    }

    if (req.files?.video) {
      const videoFile = req.files.video[0];

      // Video limit → 5MB
      if (
        videoFile.mimetype.startsWith("video/") &&
        videoFile.size > 5 * 1024 * 1024
      ) {
        await fs.promises.unlink(videoFile.path);
        return res.status(400).json({
          success: false,
          message: "Video must be under 5MB",
        });
      }

      // GLB limit → 8MB
      if (
        (videoFile.mimetype === "model/gltf-binary" ||
          videoFile.mimetype === "application/octet-stream") &&
        videoFile.size > 40 * 1024 * 1024
      ) {
        await fs.promises.unlink(videoFile.path);
        return res.status(400).json({
          success: false,
          message: "3D model must be under 40MB",
        });
      }
    }

    // ===============================
    // IMAGE PROCESSING
    // ===============================

    let image = "";

    if (req.files?.image) {
      const imageFile = req.files.image[0];

      const optimizedName = `icon-${imageFile.filename}.webp`;
      const optimizedPath = `uploads/${optimizedName}`;

      const buffer = await sharp(imageFile.path)
        .resize(200, 200)
        .webp({ quality: 60 })
        .toBuffer();

      await fs.promises.writeFile(optimizedPath, buffer);
      await fs.promises.unlink(imageFile.path);

      image = `/uploads/${optimizedName}`;
    }

    // const video = req.files?.video
    //   ? `/uploads/${req.files.video[0].filename}`
    //   : "";

    let video = req.body.video || "";



    const dish = await Dish.create({
      name,
      description,
      price,
      categoryId,
      ownerId: req.user.id,
      isVeg,
      image,
      video,
    });

    res.status(201).json({
      success: true,
      data: dish,
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message,
    });
  }
};

/* ===============================
   GET ALL DISHES
================================= */
exports.getDishes = async (req, res) => {
  try {
    const page = parseInt(req.query.page) || 1;
    const limit = parseInt(req.query.limit) || 10;
    const skip = (page - 1) * limit;

    const { search, category, type, status } = req.query;

    let filter = {
      ownerId: req.user.id,
      isDeleted: false,
    };

    // 🔍 Search
    // 🔍 Search (Dish name OR Category name)
    if (search) {
      // Find matching categories first
      const matchedCategories = await Category.find({
        ownerId: req.user.id,
        name: { $regex: search, $options: "i" },
      }).select("_id");

      const categoryIds = matchedCategories.map((c) => c._id);

      filter.$or = [
        { name: { $regex: search, $options: "i" } },
        { categoryId: { $in: categoryIds } },
      ];
    }

    // 📂 Category
    if (category) {
      filter.categoryId = category;
    }

    // 🥦 Type
    if (type === "veg") {
      filter.isVeg = true;
    } else if (type === "nonveg") {
      filter.isVeg = false;
    }

    // ✅ Availability
    if (status === "available") {
      filter.isAvailable = true;
    } else if (status === "unavailable") {
      filter.isAvailable = false;
    }

    const total = await Dish.countDocuments(filter);

    const dishes = await Dish.find(
      filter,
      "name price image isVeg isAvailable categoryId",
    )
      .populate("categoryId", "name")
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limit);

    res.status(200).json({
      success: true,
      data: dishes,
      total,
      totalPages: Math.ceil(total / limit),
      page,
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: "Server error",
    });
  }
};

/* ===============================
   GET PUBLIC DISHES (CUSTOMER)
================================= */
// exports.getPublicDishes = async (req, res) => {
//   try {
//     const dishes = await Dish.find({
//       isDeleted: false,
//       isAvailable: true,
//     })
//       .populate("categoryId", "name")
//       .sort({ createdAt: -1 });

//     res.status(200).json(dishes);
//   } catch (error) {
//     console.error("PUBLIC DISH ERROR:", error);
//     res.status(500).json({
//       success: false,
//       message: "Server error",
//     });
//   }
// };

exports.getPublicDishes = async (req, res) => {
  try {
    const { tableId } = req.query;

    if (!tableId) {
      return res.status(400).json({
        success: false,
        message: "tableId is required",
      });
    }

    // 1️⃣ Find table
    const table = await Table.findById(tableId);

    if (!table) {
      return res.status(404).json({
        success: false,
        message: "Table not found",
      });
    }

    // 2️⃣ Fetch dishes only for this owner
    const dishes = await Dish.find({
      ownerId: table.ownerId,
      isDeleted: false,
      isAvailable: true,
    })
      .populate("categoryId", "name")
      .sort({ createdAt: -1 });

    res.status(200).json({
      success: true,
      data: dishes,
    });
  } catch (error) {
    console.error("PUBLIC DISH ERROR:", error);
    res.status(500).json({
      success: false,
      message: "Server error",
    });
  }
};

/* ===============================
   UPDATE DISH
================================= */
exports.updateDish = async (req, res) => {
  try {
    const { id } = req.params;

    const dish = await Dish.findOne({
      _id: id,
      ownerId: req.user.id,
    });

    if (!dish) {
      return res.status(404).json({
        success: false,
        message: "Dish not found",
      });
    }

    const { name, description, price, categoryId, isVeg } = req.body;

    dish.name = name;
    dish.description = description;
    dish.price = price;
    dish.categoryId = categoryId;
    dish.isVeg = isVeg;

    if (req.files?.image) {
      const imageFile = req.files.image[0];

      const optimizedName = `icon-${imageFile.filename}.webp`;
      const optimizedPath = `uploads/${optimizedName}`;

      const buffer = await sharp(imageFile.path)
        .resize(200, 200)
        .webp({ quality: 60 })
        .toBuffer();

      await fs.promises.writeFile(optimizedPath, buffer);
      await fs.promises.unlink(imageFile.path);

      dish.image = `/uploads/${optimizedName}`;
    }

    // 🔥 video now comes from frontend URL
  if (req.body.video) {
  try {
    // delete old GLB if exists
    if (dish.video) {
      const oldFileName = new URL(dish.video).pathname.split("/").pop();

      const { error } = await supabase.storage
        .from("models")
        .remove([oldFileName]);

      if (error) {
        console.warn("Old GLB delete failed:", error.message);
      }
    }

    // save new GLB URL
    dish.video = req.body.video;

  } catch (err) {
    console.log("GLB update error:", err.message);
  }
}

    await dish.save();

    res.status(200).json({
      success: true,
      data: dish,
    });

  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message,
    });
  }
};
/* ===============================
   DELETE DISH
================================= */
// exports.deleteDish = async (req, res) => {
//   try {
//     const { id } = req.params;

//     const dish = await Dish.findOne({
//       _id: id,
//       ownerId: req.user.id,
//     });

//     if (!dish) {
//       return res.status(404).json({
//         success: false,
//         message: "Dish not found",
//       });
//     }

//     await dish.deleteOne();

//     res.status(200).json({
//       success: true,
//       message: "Dish deleted successfully",
//     });
//   } catch (error) {
//     res.status(500).json({
//       success: false,
//       message: "Server error",
//     });
//   }
// };
exports.deleteDish = async (req, res) => {
  try {
    const { id } = req.params;

    const dish = await Dish.findOne({
      _id: id,
      ownerId: req.user.id,
    });

    if (!dish) {
      return res.status(404).json({
        success: false,
        message: "Dish not found",
      });
    }

    if (dish.video) {
      try {
        const fileName = dish.video.split("/").pop(); 

        const { error } = await supabase.storage
          .from("models") 
          .remove([fileName]);

        if (error) {
          console.warn("Supabase delete error:", error.message);
        }
      } catch (err) {
        console.log("File delete failed:", err.message);
      }
    }

    if (dish.image) {
      const imagePath = `.${dish.image}`;
      if (fs.existsSync(imagePath)) {
        fs.unlinkSync(imagePath);
      }
    }

    await dish.deleteOne();

    res.status(200).json({
      success: true,
      message: "Dish deleted successfully",
    });

  } catch (error) {
    res.status(500).json({
      success: false,
      message: "Server error",
    });
  }
};
/* ===============================
   TOGGLE DISH AVAILABILITY
================================= */
exports.toggleDishAvailability = async (req, res) => {
  try {
    const { id } = req.params;

    const dish = await Dish.findOne({
      _id: id,
      ownerId: req.user.id,
      isDeleted: false,
    });

    if (!dish) {
      return res.status(404).json({
        success: false,
        message: "Dish not found",
      });
    }

    // 🔥 Toggle value
    dish.isAvailable = !dish.isAvailable;

    await dish.save();

    res.status(200).json({
      success: true,
      message: "Dish availability updated",
      data: dish,
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: "Server error",
    });
  }
};

/* ===============================
   GET PUBLIC MENU (ALL DATA)
   restaurant + table + categories + dishes
================================= */

exports.getPublicMenu = async (req, res) => {
  try {
    const { tableId } = req.params;

    if (!tableId) {
      return res.status(400).json({
        success: false,
        message: "tableId is required",
      });
    }

    // 1️⃣ Find table
    const table = await Table.findById(tableId).populate("ownerId", "restroname logo city address");

    if (!table) {
      return res.status(404).json({
        success: false,
        message: "Table not found",
      });
    }

    const ownerId = table.ownerId._id;

    // 2️⃣ Get categories
    const categories = await Category.find({
      ownerId,
      isActive: true,
    }).sort({ createdAt: -1 });

    // 3️⃣ Get dishes
    const dishes = await Dish.find({
      ownerId,
      isDeleted: false,
      isAvailable: true,
    })
      .populate("categoryId", "name")
      .sort({ createdAt: -1 });

    return res.json({
      success: true,
      data: {
        restaurantName: table.ownerId.restroname,
        restaurantLogo: table.ownerId.logo || "",
        restaurantLocation: table.ownerId.city || "",

        tableNumber: table.tableNumber,
        categories,
        dishes,
      },
    });
  } catch (error) {
    console.error("PUBLIC MENU ERROR:", error);
    res.status(500).json({
      success: false,
      message: "Server error",
    });
  }
};
