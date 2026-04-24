const ExcelJS = require("exceljs");
const Order = require("../models/orderModel");

exports.exportReport = async (req, res) => {
  try {
    const orders = await Order.find();

    const workbook = new ExcelJS.Workbook();

    /* =====================================================
       🎨 COMMON STYLES
    ===================================================== */
    const headerStyle = {
      font: { bold: true, color: { argb: "FFFFFFFF" }, size: 12 },
      fill: { type: "pattern", pattern: "solid", fgColor: { argb: "FF2F5597" } },
      alignment: { horizontal: "center", vertical: "middle" },
      border: {
        top: { style: "thin" },
        left: { style: "thin" },
        bottom: { style: "thin" },
        right: { style: "thin" },
      },
    };

    const cellBorder = {
      top: { style: "thin" },
      left: { style: "thin" },
      bottom: { style: "thin" },
      right: { style: "thin" },
    };

    /* =====================================================
       🧾 PROCESS DATA
    ===================================================== */
    let totalRevenue = 0;
    let dineInRevenue = 0;
    let onlineRevenue = 0;

    const paymentSummary = {};
    const orderTypeSummary = { dineIn: 0, online: 0 };
    const itemSummary = {};
    const dailySales = {};
    const statusSummary = {};

    orders.forEach((order) => {
      const amount = order.totalAmount || 0;
      totalRevenue += amount;

      // Order Type
      if (order.orderType === "Dine-in") {
        dineInRevenue += amount;
        orderTypeSummary.dineIn++;
      } else {
        onlineRevenue += amount;
        orderTypeSummary.online++;
      }

      // Payment
      const payment = order.paymentMethod || "Other";
      paymentSummary[payment] = (paymentSummary[payment] || 0) + amount;

      // Items
      order.items?.forEach((item) => {
        const name = item.name;
        if (!itemSummary[name]) {
          itemSummary[name] = { qty: 0, revenue: 0 };
        }
        itemSummary[name].qty += item.quantity;
        itemSummary[name].revenue += item.price * item.quantity;
      });

      // Daily Sales
      const date = new Date(order.createdAt).toLocaleDateString();
      dailySales[date] = (dailySales[date] || 0) + amount;

      // Status
      const status = order.status || "Unknown";
      statusSummary[status] = (statusSummary[status] || 0) + 1;
    });

    const avgOrderValue = orders.length
      ? Math.round(totalRevenue / orders.length)
      : 0;

    const topPayment = Object.keys(paymentSummary).reduce((a, b) =>
      paymentSummary[a] > paymentSummary[b] ? a : b
    );

    /* =====================================================
       🧾 SHEET 1: SUMMARY
    ===================================================== */
    const summarySheet = workbook.addWorksheet("Summary");

    summarySheet.addRow(["Sandip Restaurant"]);
    summarySheet.addRow(["Report Date", new Date().toDateString()]);
    summarySheet.addRow([]);

    const summaryData = [
      ["Total Revenue", totalRevenue],
      ["Total Orders", orders.length],
      ["Dine-in Revenue", dineInRevenue],
      ["Online Revenue", onlineRevenue],
      ["Avg Order Value", avgOrderValue],
      ["Top Payment Method", topPayment],
    ];

    summaryData.forEach((row) => {
      const r = summarySheet.addRow(row);
      r.eachCell((cell) => {
        cell.border = cellBorder;
      });
    });

    summarySheet.getColumn(1).width = 25;
    summarySheet.getColumn(2).width = 20;

    /* =====================================================
       💰 SHEET 2: SALES REPORT
    ===================================================== */
    const salesSheet = workbook.addWorksheet("Sales Report");

    const salesHeaders = [
      "Date",
      "Order No",
      // "Table No",
      "Order Type",
      "Payment",
      "Amount",
    ];

    const headerRow = salesSheet.addRow(salesHeaders);
    headerRow.eachCell((cell) => Object.assign(cell, headerStyle));

    orders.forEach((order) => {
      const row = salesSheet.addRow([
        new Date(order.createdAt).toLocaleDateString(),
        order.orderNumber,
        order.source,
        order.paymentMode,
        order.totalAmount,
      ]);

      row.eachCell((cell) => (cell.border = cellBorder));
    });

    salesSheet.addRow([]);
    salesSheet.addRow(["TOTAL", "", "", "", totalRevenue]);
 
    totalRow.eachCell((cell) => {
  cell.font = { bold: true };
  cell.border = cellBorder;
});

    salesSheet.columns.forEach((col) => (col.width = 18));

    /* =====================================================
       📊 SHEET 3: PAYMENT SUMMARY
    ===================================================== */
    const paymentSheet = workbook.addWorksheet("Payment Summary");

    const paymentHeader = paymentSheet.addRow([
      "Method",
      "Amount",
      "Contribution %",
    ]);
    paymentHeader.eachCell((cell) => Object.assign(cell, headerStyle));

    Object.entries(paymentSummary).forEach(([method, amount]) => {
      const percent = ((amount / totalRevenue) * 100).toFixed(2);
      const row = paymentSheet.addRow([method, amount, percent + "%"]);
      row.eachCell((cell) => (cell.border = cellBorder));
    });

    paymentSheet.columns.forEach((col) => (col.width = 20));

    /* =====================================================
       🍽️ SHEET 4: ORDER TYPE
    ===================================================== */
    const typeSheet = workbook.addWorksheet("Order Type");

    const typeHeader = typeSheet.addRow([
      "Type",
      "Orders",
      "Revenue",
    ]);
    typeHeader.eachCell((cell) => Object.assign(cell, headerStyle));

    typeSheet.addRow([
      "Dine-in",
      orderTypeSummary.dineIn,
      dineInRevenue,
    ]);
    typeSheet.addRow([
      "Online",
      orderTypeSummary.online,
      onlineRevenue,
    ]);

    typeSheet.columns.forEach((col) => (col.width = 20));

    /* =====================================================
       📦 SHEET 5: ITEM SALES
    ===================================================== */
    const itemSheet = workbook.addWorksheet("Item Sales");

    const itemHeader = itemSheet.addRow([
      "Item",
      "Quantity",
      "Revenue",
    ]);
    itemHeader.eachCell((cell) => Object.assign(cell, headerStyle));

    Object.entries(itemSummary).forEach(([item, data]) => {
      const row = itemSheet.addRow([item, data.qty, data.revenue]);
      row.eachCell((cell) => (cell.border = cellBorder));
    });

    itemSheet.columns.forEach((col) => (col.width = 25));

    /* =====================================================
       📅 SHEET 6: DAILY SALES
    ===================================================== */
    const trendSheet = workbook.addWorksheet("Daily Trends");

    const trendHeader = trendSheet.addRow(["Date", "Sales"]);
    trendHeader.eachCell((cell) => Object.assign(cell, headerStyle));

    Object.entries(dailySales).forEach(([date, amount]) => {
      const row = trendSheet.addRow([date, amount]);
      row.eachCell((cell) => (cell.border = cellBorder));
    });

    trendSheet.columns.forEach((col) => (col.width = 20));

    /* =====================================================
       📌 SHEET 7: ORDER STATUS
    ===================================================== */
    const statusSheet = workbook.addWorksheet("Order Status");

    const statusHeader = statusSheet.addRow(["Status", "Count"]);
    statusHeader.eachCell((cell) => Object.assign(cell, headerStyle));

    Object.entries(statusSummary).forEach(([status, count]) => {
      const row = statusSheet.addRow([status, count]);
      row.eachCell((cell) => (cell.border = cellBorder));
    });

    statusSheet.columns.forEach((col) => (col.width = 20));

    /* =====================================================
       📤 DOWNLOAD
    ===================================================== */
    res.setHeader(
      "Content-Type",
      "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"
    );

    res.setHeader(
      "Content-Disposition",
      "attachment; filename=restaurant_report.xlsx"
    );

    await workbook.xlsx.write(res);
    res.end();

  } catch (error) {
    console.error("Export Error:", error);
    res.status(500).json({ message: "Failed to export report" });
  }
};


