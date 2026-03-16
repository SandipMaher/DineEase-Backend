const Order = require("../models/orderModel");
const Table = require("../models/tableModel");

/* ===============================
   GENERATE ORDER NUMBER (PER RESTAURANT)
================================= */
async function generateOrderNumber(ownerId) {
  // Find the last order for THIS SPECIFIC owner/restaurant
  const lastOrder = await Order.findOne({ ownerId })
    .sort({ createdAt: -1 })
    .select("orderNumber");

  let next = 1;

  if (lastOrder && lastOrder.orderNumber) {
    // Extract the number part (e.g., from "ORD-0001" get 1)
    const lastNum = parseInt(lastOrder.orderNumber.split("-")[1]);
    next = lastNum + 1;
  }

  return `ORD-${String(next).padStart(4, "0")}`;  
}

/* ===============================
   MERGE ORDER ITEMS
================================= */
function mergeOrderItems(existingItems = [], newItems = []) {
  const map = new Map();

  for (const item of existingItems) {
    const key = String(item.dishId);
    map.set(key, {
      dishId: item.dishId,
      name: item.name,
      price: item.price,
      qty: item.qty || 0,
    });
  }

  for (const item of newItems) {
    const key = String(item.dishId);

    if (map.has(key)) {
      const oldItem = map.get(key);
      oldItem.qty += item.qty || 0;
      oldItem.name = item.name ?? oldItem.name;
      oldItem.price = item.price ?? oldItem.price;
      map.set(key, oldItem);
    } else {
      map.set(key, {
        dishId: item.dishId,
        name: item.name,
        price: item.price,
        qty: item.qty || 0,
      });
    }
  }

  return Array.from(map.values());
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
exports.placeOrder = async (req, res) => {
  try {
    const { tableId, items, customerName, customerPhone, source } = req.body;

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

    const orderSource = source === "counter" ? "counter" : "qr";

    const table = await Table.findById(tableId).select("ownerId isActive").lean();
    if (!table || !table.isActive) {
      return res.status(404).json({
        success: false,
        message: "Invalid or inactive table",
      });
    }

    const ownerId = table.ownerId;

    let order = null;

    if (orderSource === "qr") {
      // QR customer can update pending OR active order
      order = await Order.findOne({
        ownerId,
        tableId,
        status: { $in: ["pending", "active"] },
      }).sort({ createdAt: -1 });
    } else {
      // Counter updates active order only
      order = await Order.findOne({
        ownerId,
        tableId,
        status: "active",
      }).sort({ createdAt: -1 });
    }

    if (!order) {
      // TRY TO CREATE ORDER WITH RETRY LOGIC (for race conditions)
      let retries = 3;
      let lastError = null;
      
      while (retries > 0) {
        try {
          const orderNumber = await generateOrderNumber(ownerId);

          const totals = calculateGST(items);
          order = await Order.create({
            orderNumber,
            ownerId,
            tableId,
            items,
            customerName,
            customerPhone,
            status: orderSource === "counter" ? "active" : "pending",
            source: orderSource,
            rejectReason: "",
            ...totals,
          });
          
          // Success - break out of retry loop
          break;
        } catch (err) {
          lastError = err;
          
          // Check if it's a duplicate key error (E11000)
          if (err.code === 11000 && err.message.includes('orderNumber')) {
            retries--;
            // Wait a tiny bit before retrying
            await new Promise(resolve => setTimeout(resolve, 100));
          } else {
            // If it's not a duplicate key error, throw immediately
            throw err;
          }
        }
      }
      
      // If we exhausted retries, throw the last error
      if (retries === 0 && !order) {
        throw lastError || new Error("Failed to create order after retries");
      }
    } else {
      // Merge old + new items
      order.items = mergeOrderItems(order.items, items);

      const totals = calculateGST(order.items);
order.gstRate    = totals.gstRate;
order.gstAmount  = totals.gstAmount;
order.totalAmount = totals.totalAmount;

      if (customerName) order.customerName = customerName;
      if (customerPhone) order.customerPhone = customerPhone;

      // Keep current active order active, keep pending order pending
      if (order.status === "rejected" || order.status === "cancelled" || order.status === "paid") {
        order.status = orderSource === "counter" ? "active" : "pending";
      }

      order.source = orderSource;
      order.rejectReason = "";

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

/**
 *GST Calulation
 */
function calculateGST(items, gstRate = 5) {
  const subtotal  = items.reduce((sum, item) => sum + item.price * item.qty, 0);
  const gstAmount = Math.round(subtotal * (gstRate / 100));
  const totalAmount = subtotal + gstAmount;
  return { gstRate, gstAmount, totalAmount };
}