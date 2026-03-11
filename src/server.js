const express = require("express");
const cors = require("cors");
require("dotenv").config();

const connectDB = require("./config/db");
const compression = require("compression");

const adminAuthRoutes = require("./routes/adminAuthRoute"); 
const tableRoutes = require("./routes/tableRoute");
const orderRoutes = require("./routes/orderRoute");
const menuRoutes = require ("./routes/menuRoute")


const { errorHandler } = require("./middleware/errorMiddleware");


const app = express();

app.use(
  cors({
    origin: true,
    credentials: true,
  })
);
app.use(express.json());
// app.use(express.json({ limit: "50mb" }));
// app.use(express.urlencoded({ limit: "50mb", extended: true }));
app.use("/uploads", express.static("uploads"));

app.get("/", (req, res) => res.send("API Running ✅"));

app.use(compression());

// 👇 Admin routes
app.use("/api/admin", adminAuthRoutes); // ✅ ADD THIS
app.use("/api/tables", tableRoutes);
app.use("/api/orders", orderRoutes);
app.use("/api/menu", menuRoutes)

const path = require("path");
app.use("/uploads", express.static(path.join(__dirname, "uploads")));

app.use(errorHandler);


const PORT = process.env.PORT || 5000;

connectDB().then(() => {
  app.listen(PORT, () =>
    console.log(`✅ Server running on http://localhost:${PORT}`)
  );
});