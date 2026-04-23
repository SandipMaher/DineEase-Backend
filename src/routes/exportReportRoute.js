const express = require("express");
const router = express.Router();
const { exportReport } = require("../controllers/exportReportController");

router.get("/export-report", exportReport);

module.exports = router;