const Order = require("../models/orderModel");
const Table = require("../models/tableModel");
const getDeviceKey = require("../utils/getDeviceKey");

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
  const parts = lastOrder.orderNumber.split("-");
const lastNum = parseInt(parts[1], 10);

if (!isNaN(lastNum)) {
  next = lastNum + 1;
}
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
    const { tableId, items, customerName, customerPhone, source, customerMail } = req.body;

    // ✅ NEW: extract device key from request
    const deviceKey = getDeviceKey(req);

    if (!tableId) {
      return res
        .status(400)
        .json({ success: false, message: "tableId is required" });
    }

    if (!Array.isArray(items) || items.length === 0) {
      return res
        .status(400)
        .json({ success: false, message: "items are required" });
    }

    const orderSource = source === "POS" ? "POS" : "online";

    const table = await Table.findById(tableId)
      .select("ownerId isActive")
      .lean();
    if (!table || !table.isActive) {
      return res
        .status(404)
        .json({ success: false, message: "Invalid or inactive table" });
    }

    const ownerId = table.ownerId;

    let order = null;

    if (orderSource === "online") {
      // ✅ KEY CHANGE: also match deviceKey so two phones never share a cart
      order = await Order.findOne({
        ownerId,
        tableId,
        deviceKey, // <-- isolates per device
        status: { $in: ["pending", "active"] },
      }).sort({ createdAt: -1 });
    } else {
      // Counter: no deviceKey filter (admin places for whole table)
      order = await Order.findOne({
        ownerId,
        tableId,
        status: "active",
      }).sort({ createdAt: -1 });
    }

    if (!order) {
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
            deviceKey, // ✅ save deviceKey on create
            items,
            customerName,
            customerPhone,
            customerMail,
            status: orderSource === "POS" ? "active" : "pending",
            source: orderSource,
            rejectReason: "",
            ...totals,
          });

          break;
        } catch (err) {
          lastError = err;
          if (err.code === 11000 && err.message.includes("orderNumber")) {
            retries--;
            await new Promise((resolve) => setTimeout(resolve, 100));
          } else {
            throw err;
          }
        }
      }

      if (retries === 0 && !order) {
        throw lastError || new Error("Failed to create order after retries");
      }
    } else {
      // Merge items (existing logic unchanged)
      order.items = mergeOrderItems(order.items, items);

      const totals = calculateGST(order.items);
      order.gstRate = totals.gstRate;
      order.gstAmount = totals.gstAmount;
      order.totalAmount = totals.totalAmount;

      if (customerName) order.customerName = customerName;
      if (customerPhone) order.customerPhone = customerPhone;
      if (customerMail) order.customerMail = customerMail;


      if (["rejected", "cancelled", "completed"].includes(order.status)) {
        order.status = orderSource === "POS" ? "active" : "pending";
      }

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
    if (!order)
      return res
        .status(404)
        .json({ success: false, message: "Order not found" });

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
    if (!order)
      return res
        .status(404)
        .json({ success: false, message: "Order not found" });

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
      return res
        .status(404)
        .json({ success: false, message: "Order not found" });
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
 * Marks order completed -> table becomes free
 */
exports.payOrder = async (req, res) => {
  try {
    const ownerId = req.user._id;
    const { id } = req.params;
    const { paymentMode } = req.body;
const order = await Order.findOneAndUpdate(
  { _id: id, ownerId, status: { $ne: "completed" } },
  { status: "completed", paymentMode: paymentMode || "cash" },
  { new: true }
);

    if (!order) {
      return res
        .status(404)
        .json({ success: false, message: "Order not found" });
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
      return res
        .status(404)
        .json({ success: false, message: "Order not found" });
    }

    return res.json({ success: true, data: order });
  } catch (err) {
    return res.status(500).json({ success: false, message: err.message });
  }
};

/**
 * GET /api/orders
 * Returns all orders for logged-in admin (latest first)
 *  * Returns filtered orders for logged-in admin

 */
exports.getOrders = async (req, res) => {
  try {
    const ownerId = req.user._id;
    const { period, from, to, source, status } = req.query;

    const query = { ownerId };

    if (status) {
      query.status = status;
    }

    if (source) {
      query.source = source;
    }

    let startDate = null;
    let endDate = null;
    const now = new Date();

    // ✅ Custom range should take priority
    if (from && to) {
      const fromDate = new Date(from);
      const toDate = new Date(to);

      startDate = new Date(
        fromDate.getFullYear(),
        fromDate.getMonth(),
        fromDate.getDate(),
        0, 0, 0, 0
      );

      endDate = new Date(
        toDate.getFullYear(),
        toDate.getMonth(),
        toDate.getDate(),
        23, 59, 59, 999
      );
    } else if (period === "today") {
      startDate = new Date(now);
      startDate.setHours(0, 0, 0, 0);

      endDate = new Date(now);
      endDate.setHours(23, 59, 59, 999);
    } else if (period === "week") {
      startDate = new Date(now);
      startDate.setDate(now.getDate() - now.getDay());
      startDate.setHours(0, 0, 0, 0);

      endDate = new Date(now);
      endDate.setHours(23, 59, 59, 999);
    } else if (period === "month") {
      startDate = new Date(now.getFullYear(), now.getMonth(), 1, 0, 0, 0, 0);
      endDate = new Date(now);
      endDate.setHours(23, 59, 59, 999);
    } else if (period === "year") {
      startDate = new Date(now.getFullYear(), 0, 1, 0, 0, 0, 0);
      endDate = new Date(now);
      endDate.setHours(23, 59, 59, 999);
    }

    if (startDate && endDate) {
      query.createdAt = {
        $gte: startDate,
        $lte: endDate,
      };
    }

    const orders = await Order.find(query).sort({ createdAt: -1 }).lean();

    console.log("req.query =", req.query);
console.log("startDate =", startDate);
console.log("endDate =", endDate);
console.log("query =", query);

    return res.json({ success: true, data: orders });
  } catch (err) {
    return res.status(500).json({ success: false, message: err.message });
  }
};

exports.updateActiveOrderCustomer = async (req, res) => {
  try {
    const ownerId = req.user._id;
    const { tableId } = req.params;
    const { customerName, customerPhone, customerMail } = req.body;

    if (!/^[A-Za-z\s]+$/.test(customerName)) {
      return res.status(400).json({
        success: false,
        message: "Customer name must contain only characters",
      });
    }

    if (!/^[6-9]\d{9}$/.test(customerPhone)) {
      return res.status(400).json({
        success: false,
        message: "Invalid phone number",
      });
    }

if (customerMail && !/^\S+@\S+\.\S+$/.test(customerMail)) {
  return res.status(400).json({
    success: false,
    message: "Invalid E-mail",
  });
}

    const order = await Order.findOneAndUpdate(
      { ownerId, tableId, status: "active" },
      {
        customerName: customerName.trim(),
        customerPhone: customerPhone.trim(),
        customerMail: customerMail.trim(),

      },
      { new: true },
    );

    if (!order) {
      return res
        .status(404)
        .json({ success: false, message: "No active order for this table" });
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
  const subtotal = items.reduce((sum, item) => sum + item.price * item.qty, 0);
  const gstAmount = Math.round(subtotal * (gstRate / 100));
  const totalAmount = subtotal + gstAmount;
  return { gstRate, gstAmount, totalAmount };
}
