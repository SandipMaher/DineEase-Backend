const express = require("express");
const router = express.Router();
const { exportReport } = require("../controllers/exportReportController");
const { protect } = require("../middleware/authMiddleware");

router.get("/export-report",protect, exportReport);

module.exports = router;