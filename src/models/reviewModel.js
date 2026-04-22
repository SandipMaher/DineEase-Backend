// const mongoose = require("mongoose");

// const reviewSchema = new mongoose.Schema(
//   {
//     ownerId: { type: mongoose.Schema.Types.ObjectId, ref: "Admin", required: true, index: true },
//     tableId: { type: mongoose.Schema.Types.ObjectId, ref: "Table" },
//     orderId: { type: mongoose.Schema.Types.ObjectId, ref: "Order" },

//     customerName: { type: String, trim: true, default: "Anonymous" },
//     customerPhone: { type: String, trim: true },
//     customerEmail: { type: String, trim: true },

//     rating: { type: Number, required: true, min: 1, max: 5 },
//     comment: { type: String, trim: true, default: "" },

//     // ✅ NEW
//     isVerified: { type: Boolean, default: false },
//     reviewToken: { type: String, index: true },
//     tokenExpiresAt: { type: Date },

//   },
//   { timestamps: true }
// );

// module.exports = mongoose.model("Review", reviewSchema);

const mongoose = require("mongoose");

const reviewSchema = new mongoose.Schema(
  {
    ownerId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Admin",
      required: true,
      index: true,
    },

    tableId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Table",
      required: true,
      index: true,
    },

    orderId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Order",
      required: true,
      index: true,
    },

    customerName: {
      type: String,
      trim: true,
      default: "Anonymous"
    },

    customerPhone: {
      type: String,
      trim: true,
    },

    customerEmail: {
      type: String,
      trim: true,
    },

    rating: {
      type: Number,
      required: true,
      min: 1,
      max: 5,
    },

    comment: {
      type: String,
      trim: true,
      default: "",
    },
  },
  { timestamps: true }
);

// Optional: prevent duplicate review per order
reviewSchema.index({ orderId: 1 }, { unique: true });

module.exports = mongoose.model("Review", reviewSchema);
