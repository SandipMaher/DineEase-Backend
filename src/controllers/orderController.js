const Order = require("../models/orderModel");
const Table = require("../models/tableModel");


/* ===============================
   GENERATE ORDER NUMBER
================================= */
async function generateOrderNumber(ownerId) {
  const lastOrder = await Order.findOne({ ownerId })
    .sort({ createdAt: -1 })
    .select("orderNumber");

  let next = 1;

  if (lastOrder && lastOrder.orderNumber) {
    const lastNum = parseInt(lastOrder.orderNumber.split("-")[1]);
    next = lastNum + 1;
  }

  return `ORD-${String(next).padStart(4, "0")}`;
}

/**
 * GET /api/orders/active/:tableId
 * Returns active order for selected table (if exists)
 */
exports.getActiveOrderByTable = async (req, res) => {
  try {
    const ownerId = req.user._id;
    const { tableId } = req.params;

    const order = await Order.findOne({
      ownerId,
      tableId,
      status: "active",
    }).lean();

    return res.json({ success: true, data: order || null });
  } catch (err) {
    return res.status(500).json({ success: false, message: err.message });
  }
};

/**
 * POST /api/orders/place
 * Creates or updates active order for table
 */
// exports.placeOrder = async (req, res) => {
//   try {
//     const ownerId = req.user?._id || "customer";
//     const { tableId, items, customerName, customerPhone } = req.body;

//     if (!tableId) {
//       return res.status(400).json({ success: false, message: "tableId is required" });
//     }

//     if (!Array.isArray(items) || items.length === 0) {
//       return res.status(400).json({ success: false, message: "items are required" });
//     }

//     let order = await Order.findOne({ tableId, status: "active" });

//     if (!order) {
//       order = await Order.create({
//         // ownerId,
//         tableId,
//         items,
//         customerName,
//         customerPhone,
//         status: "active",
//       });
//     } else {
//       order.items = items;

//       // ✅ update customer details if provided
//       if (customerName) order.customerName = customerName;
//       if (customerPhone) order.customerPhone = customerPhone;

//       await order.save();
//     }

//     return res.status(200).json({ success: true, data: order });
//   } catch (err) {
//     return res.status(500).json({ success: false, message: err.message });
//   }
// };

exports.placeOrder = async (req, res) => {
  try {
    const { tableId, items, customerName, customerPhone, source } = req.body;

    if (!tableId) {
      return res.status(400).json({ success: false, message: "tableId is required" });
    }
    if (!Array.isArray(items) || items.length === 0) {
      return res.status(400).json({ success: false, message: "items are required" });
    }

    // qr or counter (default qr)
    const orderSource = source === "counter" ? "counter" : "qr";
    const nextStatus = orderSource === "counter" ? "active" : "pending";

    // find table for ownerId
    const table = await Table.findById(tableId).select("ownerId isActive").lean();
    if (!table || !table.isActive) {
      return res.status(404).json({ success: false, message: "Invalid or inactive table" });
    }

    const ownerId = table.ownerId;

    // If there's already an ACTIVE order and this is QR flow -> block or force update? (recommended block)
    const activeOrder = await Order.findOne({ ownerId, tableId, status: "active" }).lean();
    if (activeOrder && orderSource === "qr") {
      return res.status(409).json({
        success: false,
        message: "An active order already exists for this table.",
      });
    }

    // For QR: update existing pending order if any, else create new
    // For counter: create new active order always OR update existing active (your choice)
    let order = null;

    if (orderSource === "qr") {
      order = await Order.findOne({ ownerId, tableId, status: "pending" });
    } else {
      // counter: update active order if exists, else create one
      order = await Order.findOne({ ownerId, tableId, status: "active" });
    }

    if (!order) {
      const orderNumber = await generateOrderNumber(ownerId);
      order = await Order.create({
        orderNumber,
        ownerId,
        tableId,
        items,
        customerName,
        customerPhone,
        status: nextStatus,
        source: orderSource,
        rejectReason: "",
      });
    } else {
      order.items.push(...items);

      // order.items = items;
      if (customerName) order.customerName = customerName;
      if (customerPhone) order.customerPhone = customerPhone;

      order.status = nextStatus;
      order.source = orderSource;
      order.rejectReason = "";

      await order.save();
    }

    return res.json({ success: true, data: order });
  } catch (err) {
    return res.status(500).json({ success: false, message: err.message });
  }
};

// PATCH /api/orders/:id/approve (ADMIN)
exports.approveOrder = async (req, res) => {
  try {
    const ownerId = req.user._id;
    const { id } = req.params;

    const order = await Order.findOne({ _id: id, ownerId });
    if (!order) return res.status(404).json({ success: false, message: "Order not found" });

    if (order.status !== "pending") {
      return res.status(400).json({
        success: false,
        message: `Cannot approve. Current status: ${order.status}`,
      });
    }

    order.status = "active";
    order.rejectReason = "";
    await order.save();

    return res.json({ success: true, data: order });
  } catch (err) {
    return res.status(500).json({ success: false, message: err.message });
  }
};

// PATCH /api/orders/:id/reject (ADMIN)
exports.rejectOrder = async (req, res) => {
  try {
    const ownerId = req.user._id;
    const { id } = req.params;
    const { reason } = req.body;

    const order = await Order.findOne({ _id: id, ownerId });
    if (!order) return res.status(404).json({ success: false, message: "Order not found" });

    if (order.status !== "pending") {
      return res.status(400).json({
        success: false,
        message: `Cannot reject. Current status: ${order.status}`,
      });
    }

    order.status = "rejected";
    order.rejectReason = reason || "Rejected by restaurant";
    await order.save();

    return res.json({ success: true, data: order });
  } catch (err) {
    return res.status(500).json({ success: false, message: err.message });
  }
};

// ✅ PUBLIC: customer checks order status (polling)
exports.getPublicOrderStatus = async (req, res) => {
  try {
    const { id } = req.params;

    const order = await Order.findById(id)
      .select("status rejectReason tableId createdAt")
      .lean();

    if (!order) {
      return res.status(404).json({ success: false, message: "Order not found" });
    }

    return res.json({ success: true, data: order });
  } catch (err) {
    return res.status(500).json({ success: false, message: err.message });
  }
};

// ✅ ADMIN: get pending orders
exports.getPendingOrders = async (req, res) => {
  try {
    const ownerId = req.user._id;

    const orders = await Order.find({ ownerId, status: "pending" })
      .sort({ createdAt: -1 })
      .lean();

    return res.json({ success: true, data: orders });
  } catch (err) {
    return res.status(500).json({ success: false, message: err.message });
  }
};






/**
 * PATCH /api/orders/:id/pay
 * Marks order paid -> table becomes free
 */
exports.payOrder = async (req, res) => {
  try {
    const ownerId = req.user._id;
    const { id } = req.params;
    const { paymentMode } = req.body;


    const order = await Order.findOneAndUpdate(
      { _id: id, ownerId },
      { status: "paid", paymentMode: paymentMode || "cash" },
      { new: true }
    );

    if (!order) {
      return res.status(404).json({ success: false, message: "Order not found" });
    }

    return res.json({ success: true, data: order });
  } catch (err) {
    return res.status(500).json({ success: false, message: err.message });
  }
};

exports.getOrderById = async (req, res) => {
  try {
    const ownerId = req.user._id;
    const { id } = req.params;

    const order = await Order.findOne({ _id: id, ownerId }).lean();

    if (!order) {
      return res.status(404).json({ success: false, message: "Order not found" });
    }

    return res.json({ success: true, data: order });
  } catch (err) {
    return res.status(500).json({ success: false, message: err.message });
  }
};

/**
 * GET /api/orders
 * Returns all orders for logged-in admin (latest first)
 */
exports.getOrders = async (req, res) => {
  try {
    const ownerId = req.user._id;

    const orders = await Order.find({ ownerId })
      .sort({ createdAt: -1 })
      .lean();

    return res.json({ success: true, data: orders });
  } catch (err) {
    return res.status(500).json({ success: false, message: err.message });
  }
};

exports.updateActiveOrderCustomer = async (req, res) => {
  try {
    const ownerId = req.user._id;
    const { tableId } = req.params;
    const { customerName, customerPhone } = req.body;

    const order = await Order.findOneAndUpdate(
      { ownerId, tableId, status: "active" },
      { customerName: customerName || "", customerPhone: customerPhone || "" },
      { new: true }
    );

    if (!order) {
      return res.status(404).json({ success: false, message: "No active order for this table" });
    }

    return res.json({ success: true, data: order });
  } catch (err) {
    return res.status(500).json({ success: false, message: err.message });
  }
};

/**
 * DELETE /api/orders/:id
 * Admin deletes an order (only for own restaurant)
 */
exports.deleteOrder = async (req, res) => {
  try {
    const ownerId = req.user._id;
    const { id } = req.params;

    const deleted = await Order.findOneAndDelete({ _id: id, ownerId });

    if (!deleted) {
      return res.status(404).json({
        success: false,
        message: "Order not found (or you don't have access)",
      });
    }

    return res.json({
      success: true,
      message: "Order deleted ✅",
    });
  } catch (err) {
    return res.status(500).json({
      success: false,
      message: err.message,
    });
  }
};