const ExcelJS = require("exceljs");
const Order = require("../models/orderModel");

exports.exportReport = async (req, res) => {
  try {
    const orders = await Order.find();

    console.log("Orders count:", orders.length);

    const workbook = new ExcelJS.Workbook();
    const worksheet = workbook.addWorksheet("Report");

    // Columns
    worksheet.columns = [
      { header: "Order ID", key: "id", width: 25 },
      { header: "Table", key: "table", width: 10 },
      { header: "Amount (₹)", key: "amount", width: 15 },
      { header: "Payment", key: "payment", width: 15 },
      { header: "Status", key: "status", width: 15 },
      { header: "Date", key: "date", width: 20 },
    ];

    // Style header
    worksheet.getRow(1).font = { bold: true };

    // Add rows safely
    orders.forEach(order => {
      worksheet.addRow({
        id: order._id?.toString() || "N/A",
        table: order.tableId || order.tableNumber || "N/A",
        amount: order.totalAmount || 0,
        payment: order.paymentMode || "N/A", // ✅ FIXED
        status: order.status || "N/A",
        date: order.createdAt
          ? new Date(order.createdAt).toLocaleString()
          : "N/A",
      });
    });

    // If no data
    if (orders.length === 0) {
      worksheet.addRow({
        id: "No data",
        table: "-",
        amount: "-",
        payment: "-",
        status: "-",
        date: "-",
      });
    }

    // Headers
    res.setHeader(
      "Content-Type",
      "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"
    );

    res.setHeader(
      "Content-Disposition",
      "attachment; filename=DineEase_Report.xlsx"
    );

    // Send file
    await workbook.xlsx.write(res);
    res.end();

  } catch (error) {
    console.error("Export Error:", error);
    res.status(500).json({ message: "Export failed" });
  }
};