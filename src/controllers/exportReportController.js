const ExcelJS = require("exceljs");
const Order = require("../models/orderModel");

exports.exportReport = async (req, res) => {
  try {
<<<<<<< HEAD
    const orders = await Order.find({
      ownerId: req.user._id,
    });
=======
    const { startDate, endDate } = req.query;

    let filter = {
      ownerId: req.user._id,
    };

    if (startDate || endDate) {
      filter.createdAt = {};

      if (startDate) {
        filter.createdAt.$gte = new Date(startDate + "T00:00:00");
      }

      if (endDate) {
        filter.createdAt.$lte = new Date(endDate + "T23:59:59");
      }
    }
    console.log("Query params:", startDate, endDate);
    console.log("Mongo filter:", filter);
    // const orders = await Order.find({
    //   ownerId: req.user._id,it 
    // });

    const formatDate = (date) =>
      new Date(date).toLocaleDateString("en-IN", {
        day: "2-digit",
        month: "short",
        year: "numeric",
      });

    let reportRange = "All Time";

    if (startDate || endDate) {
      const from = startDate ? formatDate(startDate) : "Beginning";
      const to = endDate ? formatDate(endDate) : formatDate(new Date());

      reportRange = `${from} To ${to}`;
    }

    const orders = await Order.find(filter);
>>>>>>> sandip

    const workbook = new ExcelJS.Workbook();

    /* =====================================================
       🎨 COMMON STYLES
    ===================================================== */
    const headerStyle = {
      font: { bold: true, color: { argb: "FFFFFFFF" }, size: 12 },
      fill: {
        type: "pattern",
        pattern: "solid",
        fgColor: { argb: "FF2F5597" },
      },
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
    const orderTypeSummary = { POS: 0, online: 0 };
    const itemSummary = {};
    const dailySales = {};
    const statusSummary = {};

    orders.forEach((order) => {
      const amount = order.totalAmount || 0;
      totalRevenue += amount;

      // Order Type

      const type = order.source ? order.source.toUpperCase() : "ONLINE";

      if (type === "POS") {
        dineInRevenue += amount;
        orderTypeSummary.POS++;
      } else {
        onlineRevenue += amount;
        orderTypeSummary.online++;
      }

      // Payment
      const payment = order.paymentMode || "Other";
      paymentSummary[payment] = (paymentSummary[payment] || 0) + amount;

      // Items
      order.items?.forEach((item) => {
        const name = item.name;
        if (!itemSummary[name]) {
          itemSummary[name] = { qty: 0, revenue: 0 };
        }
        const quantity = item.qty || 0;
        const price = item.price || 0;

        itemSummary[name].qty += quantity;
        itemSummary[name].revenue += price * quantity;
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
      paymentSummary[a] > paymentSummary[b] ? a : b,
    );
<<<<<<< HEAD
/* =====================================================
   🧾 SHEET 1: SUMMARY (UPGRADED)
===================================================== */
const summarySheet = workbook.addWorksheet("Summary");

// ✅ Title with background
const titleRow = summarySheet.addRow([
  req.user.restroname || "Restaurant",
]);

titleRow.font = {
  size: 20,
  bold: true,
};

titleRow.alignment = { horizontal: "center"};

// Merge across 2 columns
summarySheet.mergeCells("A1:B1");

// ✅ Report Date
summarySheet.addRow(["Report Date", new Date().toDateString()]);
summarySheet.addRow([]);

// ✅ Header Row (like others)
const summaryHeader = summarySheet.addRow(["Metric", "Value"]);
summaryHeader.eachCell((cell) => Object.assign(cell, headerStyle));

// ✅ Data
const summaryData = [
  ["Total Revenue", totalRevenue],
  ["Total Orders", orders.length],
  ["Dine-in Revenue", dineInRevenue],
  ["Online Revenue", onlineRevenue],
  ["Avg Order Value", avgOrderValue],
  ["Top Payment Method", topPayment?.toUpperCase()],
];

summaryData.forEach((rowData) => {
  const row = summarySheet.addRow(rowData);

  row.eachCell((cell, colNumber) => {
    cell.border = cellBorder;

    // Align values right
    if (colNumber === 2) {
      cell.alignment = { horizontal: "right" };
    }
  });
});

// ✅ Column widths
summarySheet.getColumn(1).width = 30;
summarySheet.getColumn(2).width = 20;
=======
    /* =====================================================
   🧾 SHEET 1: SUMMARY (UPGRADED)
===================================================== */
    const summarySheet = workbook.addWorksheet("Summary");

    // ✅ Title with background
    const titleRow = summarySheet.addRow([req.user.restroname || "Restaurant"]);

    titleRow.font = {
      size: 20,
      bold: true,
    };

    titleRow.alignment = { horizontal: "center" };

    // Merge across 2 columns
    summarySheet.mergeCells("A1:B1");

    // ✅ Report Date
    summarySheet.addRow([reportRange]);
    summarySheet.addRow([]);

    // ✅ Header Row (like others)
    const summaryHeader = summarySheet.addRow(["Metric", "Value"]);
    summaryHeader.eachCell((cell) => Object.assign(cell, headerStyle));

    // ✅ Data
    const summaryData = [
      ["Total Orders", orders.length],
      ["Total Revenue", totalRevenue],
      ["Dine-in Revenue", dineInRevenue],
      ["Online Revenue", onlineRevenue],
      ["Avg Order Value", avgOrderValue],
      ["Top Payment Method", topPayment?.toUpperCase()],
    ];

    summaryData.forEach((rowData) => {
      const row = summarySheet.addRow(rowData);

      row.eachCell((cell, colNumber) => {
        cell.border = cellBorder;

        // Align values right
        if (colNumber === 2) {
          cell.alignment = { horizontal: "right" };
        }
      });
    });

    // ✅ Column widths
    summarySheet.getColumn(1).width = 30;
    summarySheet.getColumn(2).width = 20;
>>>>>>> sandip

    /* =====================================================
       💰 SHEET 2: SALES REPORT
    ===================================================== */
    const salesSheet = workbook.addWorksheet("Sales Report");

    const salesTitleRow = salesSheet.addRow([
      req.user.restroname || "Restaurant",
    ]);

    salesTitleRow.font = { size: 20, bold: true };
    salesTitleRow.alignment = { horizontal: "center" };
    salesSheet.mergeCells("A1:E1");

    salesSheet.addRow([]);

<<<<<<< HEAD
=======
    // Report date
    salesSheet.addRow([reportRange]);
    salesSheet.alignment = { horizontal: "center" };
    salesSheet.mergeCells("A3:E3");
    salesSheet.addRow([]);

>>>>>>> sandip
    const salesHeaders = [
      "Date",
      "Order No",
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
        order.source?.toUpperCase(),
        order.paymentMode?.toUpperCase(),
        order.totalAmount,
      ]);

      row.eachCell((cell) => (cell.border = cellBorder));
    });

    salesSheet.addRow([]);
    const totalRow = salesSheet.addRow(["TOTAL", "", "", "", totalRevenue]);

    totalRow.eachCell((cell) => {
      cell.font = { bold: true };
      cell.border = cellBorder;
    });

    salesSheet.columns.forEach((col) => (col.width = 18));

<<<<<<< HEAD
     /* =====================================================
=======
    /* =====================================================
>>>>>>> sandip
    SHEET 3: DAILY SALES
===================================================== */
    const trendSheet = workbook.addWorksheet("Daily Trends");
    const trendTitleRow = trendSheet.addRow([
      req.user.restroname || "Restaurant",
    ]);

    trendTitleRow.font = { size: 20, bold: true };
    trendTitleRow.alignment = { horizontal: "center" };

<<<<<<< HEAD
    trendSheet.addRow(["Report Date", new Date().toDateString()]);
=======
    trendSheet.addRow([reportRange]);
>>>>>>> sandip
    trendSheet.addRow([]);

    const trendHeader = trendSheet.addRow(["Date", "Sales"]);
    trendHeader.eachCell((cell) => Object.assign(cell, headerStyle));

    Object.entries(dailySales).forEach(([date, amount]) => {
      const row = trendSheet.addRow([date, amount]);
      row.eachCell((cell) => (cell.border = cellBorder));
    });

    trendSheet.addRow([]);
    const totalTrendRow = trendSheet.addRow(["TOTAL", totalRevenue]);

    totalTrendRow.eachCell((cell, colNumber) => {
      cell.font = { bold: true };

      cell.fill = {
        type: "pattern",
        pattern: "solid",
        fgColor: { argb: "FFEFEFEF" },
      };

      cell.border = cellBorder;

      if (colNumber === 2) {
        cell.alignment = { horizontal: "right" };
      }
    });

    trendSheet.mergeCells("A1:B1");
    trendSheet.getColumn(1).width = 20;
    trendSheet.getColumn(2).width = 20;

<<<<<<< HEAD


=======
>>>>>>> sandip
    /* =====================================================
    SHEET 4: PAYMENT SUMMARY
===================================================== */
    const paymentSheet = workbook.addWorksheet("Payment Summary");

    //  Title
    const paymentTitleRow = paymentSheet.addRow([
      req.user.restroname || "Restaurant",
    ]);

    paymentTitleRow.font = { size: 20, bold: true };
    paymentTitleRow.alignment = { horizontal: "center" };

    // Merge across 3 columns
    paymentSheet.mergeCells("A1:C1");

    // Report date
<<<<<<< HEAD
    paymentSheet.addRow(["Report Date", new Date().toDateString()]);
=======
    paymentSheet.addRow([reportRange]);
>>>>>>> sandip
    paymentSheet.addRow([]);

    //  Header
    const paymentHeader = paymentSheet.addRow([
      "Method",
      "Amount",
      "Contribution %",
    ]);
    paymentHeader.eachCell((cell) => Object.assign(cell, headerStyle));

    //  Sort by highest payment first (important)
    Object.entries(paymentSummary)
      .sort((a, b) => b[1] - a[1])
      .forEach(([method, amount]) => {
        const percent = totalRevenue
          ? ((amount / totalRevenue) * 100).toFixed(2)
          : 0;

        const row = paymentSheet.addRow([method, amount, percent + "%"]);

        row.eachCell((cell, colNumber) => {
          cell.border = cellBorder;

          // Align numbers right
          if (colNumber === 2 || colNumber === 3) {
            cell.alignment = { horizontal: "right" };
          }
        });
      });

    const totalPaymentRow = paymentSheet.addRow([
      "TOTAL",
      totalRevenue,
      "100%",
    ]);

    totalPaymentRow.eachCell((cell, colNumber) => {
      cell.font = { bold: true };

      cell.fill = {
        type: "pattern",
        pattern: "solid",
        fgColor: { argb: "FFEFEFEF" },
      };

      cell.border = cellBorder;

      if (colNumber === 2 || colNumber === 3) {
        cell.alignment = { horizontal: "right" };
      }
    });

    paymentSheet.getColumn(1).width = 20;
    paymentSheet.getColumn(2).width = 18;
    paymentSheet.getColumn(3).width = 18;

    /* =====================================================
   🍽️ SHEET 5: ORDER TYPE
===================================================== */
    const typeSheet = workbook.addWorksheet("Order Type");

    // ✅ Title
    const typeTitleRow = typeSheet.addRow([
      req.user.restroname || "Restaurant",
    ]);

    typeTitleRow.font = { size: 20, bold: true };
    typeTitleRow.alignment = { horizontal: "center" };

    // Merge across 3 columns
    typeSheet.mergeCells("A1:C1");

    // Report date
<<<<<<< HEAD
    typeSheet.addRow(["Report Date", new Date().toDateString()]);
=======
    typeSheet.addRow([reportRange]);
>>>>>>> sandip
    typeSheet.addRow([]);

    // ✅ Header
    const typeHeader = typeSheet.addRow(["Type", "Orders", "Revenue"]);
    typeHeader.eachCell((cell) => Object.assign(cell, headerStyle));

    // ✅ Data rows
    const dineRow = typeSheet.addRow([
      "POS",
      orderTypeSummary.POS,
      dineInRevenue,
    ]);

    const onlineRow = typeSheet.addRow([
      "Online",
      orderTypeSummary.online,
      onlineRevenue,
    ]);

    [dineRow, onlineRow].forEach((row) => {
      row.eachCell((cell, colNumber) => {
        cell.border = cellBorder;

        if (colNumber === 2 || colNumber === 3) {
          cell.alignment = { horizontal: "right" };
        }
      });
    });

    // ✅ TOTAL ROW
    const totalOrders = orderTypeSummary.POS + orderTypeSummary.online;

    const totalTypeRow = typeSheet.addRow(["TOTAL", totalOrders, totalRevenue]);

    totalTypeRow.eachCell((cell, colNumber) => {
      cell.font = { bold: true };

      cell.fill = {
        type: "pattern",
        pattern: "solid",
        fgColor: { argb: "FFEFEFEF" },
      };

      cell.border = cellBorder;

      if (colNumber === 2 || colNumber === 3) {
        cell.alignment = { horizontal: "right" };
      }
    });

    // ✅ Column widths
    typeSheet.getColumn(1).width = 20;
    typeSheet.getColumn(2).width = 15;
    typeSheet.getColumn(3).width = 20;

    /* =====================================================
   📦 SHEET 6: ITEM SALES
===================================================== */
    const itemSheet = workbook.addWorksheet("Item Sales");

    // ✅ Title
    const itemTitleRow = itemSheet.addRow([
      req.user.restroname || "Restaurant",
    ]);

    itemTitleRow.font = { size: 20, bold: true };
    itemTitleRow.alignment = { horizontal: "center" };

    // Merge across 3 columns
    itemSheet.mergeCells("A1:C1");

    // Report date
<<<<<<< HEAD
    itemSheet.addRow(["Report Date", new Date().toDateString()]);
=======
    itemSheet.addRow([reportRange]);
>>>>>>> sandip
    itemSheet.addRow([]);

    // ✅ Header
    const itemHeader = itemSheet.addRow(["Item", "Quantity", "Revenue"]);
    itemHeader.eachCell((cell) => Object.assign(cell, headerStyle));

    // ✅ Sort items by revenue (top first)
    Object.entries(itemSummary)
      .sort((a, b) => b[1].revenue - a[1].revenue)
      .forEach(([item, data]) => {
        const row = itemSheet.addRow([item, data.qty, data.revenue]);

        row.eachCell((cell, colNumber) => {
          cell.border = cellBorder;

          // Align numbers right
          if (colNumber === 2 || colNumber === 3) {
            cell.alignment = { horizontal: "right" };
          }
        });
      });

    // ✅ TOTAL ROW
    const totalItemRevenue = Object.values(itemSummary).reduce(
      (sum, item) => sum + item.revenue,
      0,
    );

    const ItemTotalRow = itemSheet.addRow(["TOTAL", "", totalItemRevenue]);

    ItemTotalRow.eachCell((cell, colNumber) => {
      cell.font = { bold: true };

      cell.fill = {
        type: "pattern",
        pattern: "solid",
        fgColor: { argb: "FFEFEFEF" },
      };

      cell.border = cellBorder;

      if (colNumber === 3) {
        cell.alignment = { horizontal: "right" };
      }
    });

    // ✅ Column widths
    itemSheet.getColumn(1).width = 25;
    itemSheet.getColumn(2).width = 15;
    itemSheet.getColumn(3).width = 20;

<<<<<<< HEAD
   
=======
>>>>>>> sandip
    /* =====================================================
       📤 DOWNLOAD
    ===================================================== */
    res.setHeader(
      "Content-Type",
      "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
    );

    const restaurantName = req.user.restroname || "Restaurant";

    const safeName = restaurantName.replace(/\s+/g, "_");

    res.setHeader(
      "Content-Disposition",
      `attachment; filename="${safeName}_report.xlsx"`,
    );

    res.setHeader("Access-Control-Expose-Headers", "Content-Disposition");

    await workbook.xlsx.write(res);
    res.end();
  } catch (error) {
    console.error("Export Error:", error);
    res.status(500).json({ message: "Failed to export report" });
  }
};
