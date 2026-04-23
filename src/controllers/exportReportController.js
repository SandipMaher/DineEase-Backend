const ExcelJS = require("exceljs");
const Order = require("../models/orderModel"); // your model

exports.exportReport = async (req, res) => {
  try {
    const orders = await Order.find();

    const workbook = new ExcelJS.Workbook();
    const worksheet = workbook.addWorksheet("Report");

    // Columns
    worksheet.columns = [
      { header: "Order ID", key: "_id", width: 25 },
      { header: "Table", key: "tableNumber", width: 10 },
      { header: "Amount", key: "totalAmount", width: 15 },
      { header: "Payment", key: "paymentMethod", width: 15 },
      { header: "Status", key: "status", width: 15 },
      { header: "Date", key: "createdAt", width: 20 },
    ];

    // Add rows
    orders.forEach(order => {
      worksheet.addRow({
        _id: order._id.toString(),
        tableNumber: order.tableNumber,
        totalAmount: order.totalAmount,
        paymentMethod: order.paymentMethod,
        status: order.status,
        createdAt: order.createdAt.toLocaleString(),
      });
    });

    // Response headers
    res.setHeader(
      "Content-Type",
      "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"
    );

    res.setHeader(
      "Content-Disposition",
      "attachment; filename=report.xlsx"
    );

    await workbook.xlsx.write(res);
    res.end();

  } catch (error) {
    res.status(500).json({ message: "Export failed", error });
  }
};