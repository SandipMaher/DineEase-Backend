const express = require("express");
const router = express.Router();

const { sendBillController } = require("../controllers/billController");

router.post("/", sendBillController);

module.exports = router;