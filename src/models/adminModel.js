const mongoose = require("mongoose");

const adminSchema = new mongoose.Schema(
  {
    name:      { type: String, required: true, trim: true },
    email:     { type: String, required: true, unique: true, lowercase: true, trim: true },
    password:  { type: String, required: true, minlength: 6, select: false },

    restroname: { type: String, required: true, trim: true },
    phone:      { type: String, required: true, trim: true },
    city:       { type: String, required: true, trim: true },
    address:    { type: String, required: true, trim: true },

    logo:       { type: String, default: "" },   // ← NEW: stores path like "/uploads/logo-abc.jpg"

    upiId:      { type: String, default: "" },

<<<<<<< HEAD
    typeofrole: { type: String, enum: ["user", "admin", "superadmin"], default: "admin" },
=======
    typeofrole: { type: String, enum: ["user", "admin"], default: "admin" },
>>>>>>> sandip
    
    /* ================= FORGOT PASSWORD (OTP) ================= */
    forgotPasswordOTP: {
      type: String,
    },
    forgotPasswordOTPExpire: {
      type: Date,
    },
  },
  { timestamps: true }
);

module.exports = mongoose.model("Admin", adminSchema);