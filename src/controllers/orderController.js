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
    const { tableId, items, customerName, customerPhone } = req.body;

    if (!tableId) {
      return res.status(400).json({
        success: false,
        message: "tableId is required",
      });
    }

    if (!Array.isArray(items) || items.length === 0) {
      return res.status(400).json({
        success: false,
        message: "items are required",
      });
    }

    // 🔥 Find table to get ownerId
    const table = await Table.findById(tableId);

    if (!table) {
      return res.status(404).json({
        success: false,
        message: "Table not found",
      });
    }

    const ownerId = table.ownerId;

    // check active order for table
    let order = await Order.findOne({
      ownerId,
      tableId,
      status: "active",
    });

    if (!order) {
      const orderNumber = await generateOrderNumber(ownerId);
      order = await Order.create({
        orderNumber,
        ownerId,
        tableId,
        items,
        customerName,
        customerPhone,
        status: "active",
      });
    } else {
      order.items.push(...items);

      if (customerName) order.customerName = customerName;
      if (customerPhone) order.customerPhone = customerPhone;

      await order.save();
    }

    return res.json({
      success: true,
      data: order,
    });

  } catch (err) {
    return res.status(500).json({
      success: false,
      message: err.message,
    });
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