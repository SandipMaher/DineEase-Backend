const express = require("express");
const router = express.Router();

const { sendBillController } = require("../controllers/billController");

router.post("/sendbill", sendBillController);

module.exports = router;