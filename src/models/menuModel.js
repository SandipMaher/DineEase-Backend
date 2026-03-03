const mongoose = require("mongoose");

/* =================================================
   📂 CATEGORY SCHEMA
================================================= */
const categorySchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: true,
      trim: true,
    },

    // Which restaurant/owner this category belongs to
    ownerId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Admin",
      required: true,
      index: true,
    },

    isActive: {
      type: Boolean,
      default: true,
    },
  },
  { timestamps: true },
);

// ✅ Unique only per owner (NOT globally)
categorySchema.index({ ownerId: 1, name: 1 }, { unique: true });

const Category = mongoose.model("Category", categorySchema);

/* =================================================
   🍽 DISH SCHEMA
================================================= */

const dishSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: true,
      trim: true,
    },

    description: {
      type: String,
    },

    price: {
      type: Number,
      required: true,
    },

    isVeg: {
      type: Boolean,
      required: true,
    },

    image: {
      type: String,
    },

    video: {                 
    type: String,
    default: "",
  },

    categoryId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Category",
      required: true,
    },

    ownerId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Admin",
      required: true,
      index: true,
    },

    isAvailable: {
      type: Boolean,
      default: true,
    },

    isDeleted: {
      type: Boolean,
      default: false,
    },
  },
  { timestamps: true },
);

dishSchema.index({ ownerId: 1, isDeleted: 1 });
const Dish = mongoose.model("Dish", dishSchema);

module.exports = {
  Category,
  Dish,
};
