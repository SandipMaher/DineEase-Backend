const Admin = require("../models/adminModel");

exports.getAllRestaurants = async (req, res, next) => {
  try {
    const restaurants = await Admin.find({ typeofrole: "admin" }).select(
      "-password -forgotPasswordOTP -forgotPasswordOTPExpire"
    );

    res.json({
      success: true,
      count: restaurants.length,
      restaurants,
    });
  } catch (error) {
    next(error);
  }
};

exports.getSuperAdminDashboard = async (req, res, next) => {
  try {
    const totalRestaurants = await Admin.countDocuments({
      typeofrole: "admin",
    });

    res.json({
      success: true,
      stats: {
        totalRestaurants,
      },
    });
  } catch (error) {
    next(error);
  }
};

exports.deleteRestaurant = async (req, res, next) => {
  try {
    const restaurant = await Admin.findOneAndDelete({
      _id: req.params.id,
      typeofrole: "admin",
    });

    if (!restaurant) {
      return res.status(404).json({
        success: false,
        message: "Restaurant not found",
      });
    }

    res.json({
      success: true,
      message: "Restaurant deleted successfully",
    });
  } catch (error) {
    next(error);
  }
};

exports.updateRestaurant = async (req, res, next) => {
  try {
    const { name, email, restroname, phone, city, address, upiId } = req.body;

    const updates = {};

    if (name !== undefined) updates.name = name.trim();
    if (email !== undefined) updates.email = email.toLowerCase().trim();
    if (restroname !== undefined) updates.restroname = restroname.trim();
    if (phone !== undefined) updates.phone = phone.trim();
    if (city !== undefined) updates.city = city.trim();
    if (address !== undefined) updates.address = address.trim();
    if (upiId !== undefined) updates.upiId = upiId.trim();

    const restaurant = await Admin.findOneAndUpdate(
      {
        _id: req.params.id,
        typeofrole: "admin",
      },
      { $set: updates },
      {
        new: true,
        runValidators: true,
      }
    ).select("-password -forgotPasswordOTP -forgotPasswordOTPExpire");

    if (!restaurant) {
      return res.status(404).json({
        success: false,
        message: "Restaurant not found",
      });
    }

    res.json({
      success: true,
      message: "Restaurant updated successfully",
      restaurant,
    });
  } catch (error) {
    next(error);
  }
};