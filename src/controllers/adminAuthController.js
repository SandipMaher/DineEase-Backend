const bcrypt = require("bcryptjs");
const jwt = require("jsonwebtoken");
const fs = require("fs");
const path = require("path");
const Admin = require("../models/adminModel");
const supabase = require("../config/supabase");
const { sendMail } = require("../utils/sendMail");

function signToken(adminId) {
  return jwt.sign({ id: adminId, role: "admin" }, process.env.JWT_SECRET, {
    expiresIn: "7d",
  });
}

// POST /api/admin/register
exports.registerAdmin = async (req, res, next) => {
  try {
    const { name, email, password, restroname, phone, city, address } =
      req.body;

    if (
      !name ||
      !email ||
      !password ||
      !restroname ||
      !phone ||
      !city ||
      !address
    ) {
      return res
        .status(400)
        .json({ success: false, message: "All fields are required" });
    }

    if (password.length < 6) {
      return res.status(400).json({
        success: false,
        message: "Password must be at least 6 characters",
      });
    }

    const existing = await Admin.findOne({ email });
    if (existing) {
      return res
        .status(409)
        .json({ success: false, message: "Email already registered" });
    }

    const salt = await bcrypt.genSalt(10);
    const hashed = await bcrypt.hash(password, salt);

    const admin = await Admin.create({
      name,
      email,
      password: hashed,
      restroname,
      phone,
      city,
      address,
      typeofrole: "admin",
    });

    const token = signToken(admin._id);

    return res.status(201).json({
      success: true,
      message: "Admin registered successfully",
      token,
      admin: {
        id: admin._id,
        name: admin.name,
        email: admin.email,
        restroname: admin.restroname,
        phone: admin.phone,
        city: admin.city,
        address: admin.address,
        typeofrole: admin.typeofrole,
      },
    });
  } catch (err) {
    next(err);
  }
};

// POST /api/admin/login
exports.loginAdmin = async (req, res, next) => {
  try {
    const { email, password } = req.body;

    if (!email || !password) {
      return res
        .status(400)
        .json({ success: false, message: "Email and password are required" });
    }

    const admin = await Admin.findOne({ email }).select("+password");
    if (!admin) {
      return res
        .status(401)
        .json({ success: false, message: "Invalid credentials" });
    }

    const isMatch = await bcrypt.compare(password, admin.password);
    if (!isMatch) {
      return res
        .status(401)
        .json({ success: false, message: "Invalid credentials" });
    }

    const token = signToken(admin._id);

    return res.json({
      success: true,
      message: "Admin login successful",
      token,
      admin: {
        id: admin._id,
        name: admin.name,
        email: admin.email,
        restroname: admin.restroname,
        phone: admin.phone,
        city: admin.city,
        address: admin.address,
        typeofrole: admin.typeofrole,
      },
    });
  } catch (err) {
    next(err);
  }
};

// GET /api/admin/profile
exports.getAdminProfile = async (req, res, next) => {
  try {
    const admin = await Admin.findById(req.user.id).select(
      "name email restroname phone city address logo upiId typeofrole",
    );

    if (!admin) {
      return res.status(404).json({
        success: false,
        message: "Admin not found",
      });
    }

    res.set("Cache-Control", "no-store");
    res.set("Pragma", "no-cache");

    return res.json({
      success: true,
      admin: {
        id: admin._id,
        name: admin.name,
        email: admin.email,
        restroname: admin.restroname,
        phone: admin.phone,
        city: admin.city,
        address: admin.address,
        typeofrole: admin.typeofrole,
        logo: admin.logo || "",
        upiId: admin.upiId || "",
      },
    });
  } catch (err) {
    next(err);
  }
};

// PUT /api/admin/profile
exports.updateAdminProfile = async (req, res, next) => {
  try {
    console.log("BODY:", req.body);
    console.log("FILE:", req.file);
    console.log("USER:", req.user);

    const { name, restroname, phone, city, address } = req.body;

    const updates = {};
    if (name) updates.name = name.trim();
    if (restroname) updates.restroname = restroname.trim();
    if (phone) updates.phone = phone.trim();
    if (city) updates.city = city.trim();
    if (address) updates.address = address.trim();

    if (req.body.upiId !== undefined) updates.upiId = req.body.upiId.trim();

    console.log("=== DEBUG ===");
    console.log("req.body:", req.body);
    console.log("upiId from body:", req.body.upiId);
    console.log("updates object:", updates);
    console.log("=============");

    if (req.body.logo) {
      console.log("Incoming logo:", req.body.logo);
      updates.logo = req.body.logo;

      try {
        const existing = await Admin.findById(req.user.id).select("logo");

        if (existing?.logo) {
          const oldFileName = existing.logo.split("/").pop();

          const { error } = await supabase.storage
            .from("logos")
            .remove([oldFileName]);

          if (error) {
            console.warn("Old logo delete failed:", error.message);
          }
        }
      } catch (err) {
        console.log("Delete old logo error:", err.message);
      }
    }

    const admin = await Admin.findByIdAndUpdate(
      req.user.id,
      { $set: updates },
      { new: true, runValidators: true },
    ).select("name email restroname phone city address logo upiId  typeofrole");

    if (!admin) {
      return res.status(404).json({
        success: false,
        message: "Admin not found",
      });
    }

    return res.json({
      success: true,
      message: "Profile updated successfully",
      admin,
    });
  } catch (err) {
    console.error("updateAdminProfile error:", err);
    next(err);
  }
};

// PUT /api/admin/change-password
exports.changePassword = async (req, res, next) => {
  try {
    const { currentPassword, newPassword } = req.body;

    if (!currentPassword || !newPassword) {
      return res
        .status(400)
        .json({ success: false, message: "Both fields are required" });
    }

    if (newPassword.length < 6) {
      return res.status(400).json({
        success: false,
        message: "Password must be at least 6 characters",
      });
    }

    // Fetch admin WITH password (select: false by default)
    const admin = await Admin.findById(req.user.id).select("+password");
    if (!admin) {
      return res
        .status(404)
        .json({ success: false, message: "Admin not found" });
    }

    const isMatch = await bcrypt.compare(currentPassword, admin.password);
    if (!isMatch) {
      return res
        .status(401)
        .json({ success: false, message: "Current password is incorrect" });
    }

    const salt = await bcrypt.genSalt(10);
    admin.password = await bcrypt.hash(newPassword, salt);
    await admin.save();

    return res.json({
      success: true,
      message: "Password changed successfully",
    });
  } catch (err) {
    next(err);
  }
};

// ============================================
// FORGOT PASSWORD FLOW (REQUIRED)
// ============================================

exports.forgotPasswordNew = async (req, res) => {
  try {
    const { email } = req.body;

    const user = await Admin.findOne({ email });
    if (!user) {
      return res.status(404).json({
        success: false,
        message: "User not found",
      });
    }

    const otp = Math.floor(100000 + Math.random() * 900000).toString();

    user.forgotPasswordOTP = otp;
    user.forgotPasswordOTPExpire = Date.now() + 10 * 60 * 1000;
    // 10 min
    await user.save({ validateBeforeSave: false });

    await sendMail({
      to: user.email,
      subject: "DineEase Password Reset OTP",
      html: `
  <div style="font-family:Arial; padding:20px">
    <h2>DineEase Password Reset</h2>
    <p>Your OTP is:</p>
    <h1 style="color:#ff6600">${otp}</h1>
    <p>This OTP is valid for 10 minutes.</p>
  </div>
`,
    });
    console.log("✅ OTP GENERATED:", otp);
    console.log("✅ Email sended to:", email);

    res.json({
      success: true,
      message: "OTP sent to email",
    });
  } catch (error) {
    // catch (error) {
    //   console.error("❌ Forgot password error:", error);
    //   res.status(500).json({
    //     success: false,
    //     message: "Unable to send reset code",
    //   });
    // }
    console.error("❌ EMAIL ERROR:", error.message);
    res.status(500).json({
      success: false,
      message: "Unable to send reset code",
    });
  }
};

exports.verifyResetCode = async (req, res) => {
  try {
    const { email, otp } = req.body;

    const user = await Admin.findOne({
      email:email.toLowerCase().trim(),
      forgotPasswordOTP: String(otp),
      forgotPasswordOTPExpire: { $gt: Date.now() },
    });

    if (!user) {
      return res.status(400).json({
        success: false,
        message: "Invalid or expired code",
      });
    }

    user.forgotPasswordOTP = undefined;
    user.forgotPasswordOTPExpire = undefined;
    await user.save({ validateBeforeSave: false });

    res.status(200).json({
      success: true,
      message: "OTP verified successfully",
    });
  } catch (error) {
    console.error("VERIFY RESET ERROR:", error);
    res.status(500).json({
      success: false,
      message: "OTP verification failed",
    });
  }
};

exports.resetPasswordNew = async (req, res) => {
  const { email, password } = req.body;

  const user = await Admin.findOne({ email });
  if (!user) {
    return res.status(404).json({ message: "User not found" });
  }

  const salt = await bcrypt.genSalt(10);
  user.password = await bcrypt.hash(password, salt);
  user.forgotPasswordOTP = undefined;
  user.forgotPasswordOTPExpire = undefined;

  await user.save();

  res.json({ success: true, message: "Password reset successful" });
};
