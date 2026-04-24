// const ExcelJS = require("exceljs");
// const Order = require("../models/orderModel");

// exports.exportReport = async (req, res) => {
//   try {
//     const orders = await Order.find();

//     console.log("Orders count:", orders.length);

//     const workbook = new ExcelJS.Workbook();
//     const worksheet = workbook.addWorksheet("Report");

//     // Columns
//     worksheet.columns = [
//       { header: "Order ID", key: "id", width: 25 },
//       { header: "Table", key: "table", width: 10 },
//       { header: "Amount (₹)", key: "amount", width: 15 },
//       { header: "Payment", key: "payment", width: 15 },
//       { header: "Status", key: "status", width: 15 },
//       { header: "Date", key: "date", width: 20 },
//     ];

//     // Style header
//     worksheet.getRow(1).font = { bold: true };

//     // Add rows safely
//     orders.forEach(order => {
//       worksheet.addRow({
//         id: order._id?.toString() || "N/A",
//         table: order.tableId || order.tableNumber || "N/A",
//         amount: order.totalAmount || 0,
//         payment: order.paymentMode || "N/A", // ✅ FIXED
//         status: order.status || "N/A",
//         date: order.createdAt
//           ? new Date(order.createdAt).toLocaleString()
//           : "N/A",
//       });
//     });
//     // If no data
//     if (orders.length === 0) {
//       worksheet.addRow({
//         id: "No data",
//         table: "-",
//         amount: "-",
//         payment: "-",
//         status: "-",
//         date: "-",
//       });
//     }
//     // Headers
//     res.setHeader(
//       "Content-Type",
//       "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"
//     );

//     res.setHeader(
//       "Content-Disposition",
//       "attachment; filename=DineEase_Report.xlsx"
//     );

//     // Send file
//     await workbook.xlsx.write(res);
//     res.end();

//   } catch (error) {
//     console.error("Export Error:", error);
//     res.status(500).json({ message: "Export failed" });
//   }
// };


const ExcelJS = require("exceljs");
const Order = require("../models/orderModel");

exports.exportReport = async (req, res) => {
  try {
    const orders = await Order.find();

    const workbook = new ExcelJS.Workbook();

    // =====================================================
    // 🧾 1. SUMMARY SHEET
    // =====================================================
    const summarySheet = workbook.addWorksheet("Summary");

    const completedOrders = orders.filter(o => o.status === "completed");

    const totalRevenue = completedOrders.reduce(
      (sum, o) => sum + (o.totalAmount || 0),
      0
    );

    const dineInRevenue = completedOrders
      .filter(o => o.source === "POS")
      .reduce((sum, o) => sum + (o.totalAmount || 0), 0);

    const onlineRevenue = completedOrders
      .filter(o => o.source === "online")
      .reduce((sum, o) => sum + (o.totalAmount || 0), 0);

    // 🎨 HEADER (Restaurant Name)
    summarySheet.mergeCells("A1:D1");
    summarySheet.getCell("A1").value = "🍽️ DineEase Restaurant Report";
    summarySheet.getCell("A1").font = {
      size: 18,
      bold: true,
      color: { argb: "FFFFFFFF" },
    };
    summarySheet.getCell("A1").alignment = { horizontal: "center" };
    summarySheet.getCell("A1").fill = {
      type: "pattern",
      pattern: "solid",
      fgColor: { argb: "FF4CAF50" },
    };

    summarySheet.addRows([
      [],
      ["Total Earnings (₹)", totalRevenue],
      ["Dine-In Sales (₹)", dineInRevenue],
      ["Online Sales (₹)", onlineRevenue],
      ["Total Orders", orders.length],
    ]);

    summarySheet.getColumn(1).width = 25;
    summarySheet.getColumn(2).width = 20;

    // =====================================================
    // 💳 2. PAYMENT SUMMARY
    // =====================================================
    const paymentSheet = workbook.addWorksheet("Payment Summary");

    const payments = { cash: 0, upi: 0, card: 0, other: 0 };

    completedOrders.forEach(o => {
      const mode = o.paymentMode || "cash";
      payments[mode] += o.totalAmount || 0;
    });

    paymentSheet.addRow(["Payment Method", "Amount (₹)"]);

    Object.entries(payments).forEach(([method, amount]) => {
      paymentSheet.addRow([method.toUpperCase(), amount]);
    });

    paymentSheet.getRow(1).font = { bold: true };

    // =====================================================
    // 📅 3. DATE-WISE ORDERS
    // =====================================================
    const ordersSheet = workbook.addWorksheet("Orders");

    ordersSheet.columns = [
      { header: "Order ID", key: "id", width: 25 },
      { header: "Table ID", key: "table", width: 15 },
      { header: "Amount (₹)", key: "amount", width: 15 },
      { header: "Status", key: "status", width: 15 },
      { header: "Date", key: "date", width: 20 },
    ];

    orders.forEach(o => {
      ordersSheet.addRow({
        id: o._id.toString(),
        table: o.tableId || "N/A",
        amount: o.totalAmount || 0,
        status: o.status,
        date: new Date(o.createdAt).toLocaleString(),
      });
    });

    ordersSheet.getRow(1).font = { bold: true };

    // =====================================================
    // 🍽️ 4. TABLE-WISE EARNINGS
    // =====================================================
    const tableSheet = workbook.addWorksheet("Table Earnings");

    const tableMap = {};

    completedOrders.forEach(o => {
      const table = o.tableId || "Unknown";

      if (!tableMap[table]) {
        tableMap[table] = { orders: 0, revenue: 0 };
      }

      tableMap[table].orders += 1;
      tableMap[table].revenue += o.totalAmount || 0;
    });

    tableSheet.addRow(["Table ID", "Total Orders", "Total Revenue (₹)"]);

    Object.entries(tableMap).forEach(([table, data]) => {
      tableSheet.addRow([table, data.orders, data.revenue]);
    });

    tableSheet.getRow(1).font = { bold: true };

    // =====================================================
    // 🎨 COMMON STYLING
    // =====================================================
    workbook.eachSheet(sheet => {
      sheet.eachRow(row => {
        row.eachCell(cell => {
          cell.border = {
            top: { style: "thin" },
            left: { style: "thin" },
            bottom: { style: "thin" },
            right: { style: "thin" },
          };
        });
      });
    });

    // =====================================================
    // 📤 SEND FILE
    // =====================================================
    res.setHeader(
      "Content-Type",
      "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"
    );

    res.setHeader(
      "Content-Disposition",
      "attachment; filename=DineEase_Professional_Report.xlsx"
    );

    await workbook.xlsx.write(res);
    res.end();

  } catch (error) {
    console.error(error);
    res.status(500).json({ message: "Export failed" });
  }
};