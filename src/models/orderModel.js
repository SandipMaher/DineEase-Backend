const mongoose = require("mongoose");

const orderSchema = new mongoose.Schema(
  {
    orderNumber: {
      type: String,
      index: true,
    },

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

    customerName: {
      type: String,
      trim: true,
    },

    customerPhone: {
      type: String,
      trim: true,
    },

      customerMail: {
      type: String,
      trim: true,
    },

    items: [
      {
        dishId: {
          type: mongoose.Schema.Types.ObjectId,
          ref: "Dish",
          required: true,
        },
        name: String,
        price: Number,
        qty: {
          type: Number,
          required: true,
        },
      },
    ],

    status: {
      type: String,
      enum: ["pending", "active", "completed", "rejected", "cancelled"],
      default: "active",
      index: true,
    },
    rejectReason: { type: String, default: "" },

    paymentMode: {
  type: String,
  enum: ["cash", "upi", "card"],
  default: "cash",
},

source: {
  type: String,
  enum: ["online", "POS"],
  default: "online",
  index: true,
},

  gstRate:     { type: Number, default: 5 },
  gstAmount:   { type: Number, default: 0 },
  totalAmount: { type: Number, default: 0 },
  deviceKey:   { type: String, default: "" },   

  },
  
  { timestamps: true },
);

// This ensures order numbers are unique PER RESTAURANT, not globally
orderSchema.index({ ownerId: 1, orderNumber: 1 }, { unique: true });


module.exports = mongoose.model("Order", orderSchema);
