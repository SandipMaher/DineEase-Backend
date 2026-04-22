const Order = require("../models/orderModel");
const Review = require("../models/reviewModel");

// PUBLIC — customer submits (order optional)
exports.submitReview = async (req, res) => {
  try {
    const { token, rating, comment, customerName } = req.body;

    const decoded = jwt.verify(token, process.env.JWT_SECRET);

    const order = await Order.findById(decoded.orderId);

    if (!order) {
      return res.status(400).json({
        success: false,
        message: "Invalid order",
      });
    }

    // ❗ Prevent duplicate
    const existing = await Review.findOne({ orderId: order._id });
    if (existing) {
      return res.status(400).json({
        success: false,
        message: "Already reviewed",
      });
    }

    const review = await Review.create({
      ownerId: order.ownerId,
      orderId: order._id,
      tableId: order.tableId,
      customerName: customerName || order.customerName,
      customerPhone: order.customerPhone,
      rating,
      comment,
      isVerified: true, // ✅ KEY
    });

    return res.json({ success: true, data: review });

  } catch (err) {
    return res.status(500).json({
      success: false,
      message: "Invalid or expired link",
    });
  }
};