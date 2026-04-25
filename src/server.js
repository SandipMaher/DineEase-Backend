const fs = require("fs");
const path = require("path");
const express = require("express");
const cors = require("cors");
require("dotenv").config();

const connectDB = require("./config/db");
const compression = require("compression");

const adminAuthRoutes = require("./routes/adminAuthRoute");
const tableRoutes = require("./routes/tableRoute");
const orderRoutes = require("./routes/orderRoute");
const menuRoutes = require("./routes/menuRoute");
const billRoutes = require("./routes/billRoute");
const reviewRoutes = require("./routes/reviewRoute");
const exportReportRoutes = require("./routes/exportReportRoute");
const exportReportRoutes = require("./routes/exportReportRoute");

const { errorHandler } = require("./middleware/errorMiddleware");

const superAdminRoute = require("./routes/superAdminRoute");

const app = express();

// ✅ Ensure uploads folder exists
const uploadPath = path.join(__dirname, "uploads");

if (!fs.existsSync(uploadPath)) {
  fs.mkdirSync(uploadPath, { recursive: true });
}

// Middleware
app.use(
  cors({
    origin: true,
    credentials: true,
  })
);

app.use(express.json());
app.use(compression());



// Serve uploads
app.use("/uploads", express.static(uploadPath));

app.get("/", (req, res) => res.send("API Running ✅"));

// Routes
app.use("/api/admin", adminAuthRoutes);
app.use("/api/tables", tableRoutes);
app.use("/api/orders", orderRoutes);
app.use("/api/menu", menuRoutes);
app.use("/api/sendbill", billRoutes);
app.use("/api/reviews", reviewRoutes);
app.use("/api", exportReportRoutes);

app.use("/api/superadmin", superAdminRoute);

// Error middleware
app.use(errorHandler);

const PORT = process.env.PORT || 5001;
const PORT = process.env.PORT || 5001;

connectDB().then(() => {
  app.listen(PORT, () =>
    console.log(`✅ Server running on http://localhost:${PORT}`)
  );
});