// const nodemailer = require("nodemailer");

// const sendBillController = async (req, res) => {
//   try {
//     const { email, billHtml } = req.body;

//     const transporter = nodemailer.createTransport({
//       service: "gmail",
//       auth: {
//         user: process.env.EMAIL_USER,
//         pass: process.env.EMAIL_PASS,
//       },
//     });

//     await transporter.sendMail({
//       from: process.env.EMAIL_USER,
//       to: email,
//       subject: "Your Restaurant Bill",
//       html: billHtml,
//     });

//     res.json({
//       success: true,
//       message: "Email sent successfully ✅",
//     });
//   } catch (error) {
//     console.error("Email Error:", error);

//     res.status(500).json({
//       success: false,
//       message: "Failed to send email ❌",
//     });
//   }
// };

// module.exports = { sendBillController };


// const sendBillController = async (req, res) => {
//   try {
//     const { email, pdf } = req.body; // ✅ FIXED

//     if (!email || !pdf) {
//       return res.status(400).json({
//         success: false,
//         message: "Missing email or pdf",
//       });
//     }

//     const transporter = nodemailer.createTransport({
//       service: "gmail",
//       auth: {
//         user: process.env.EMAIL_USER,
//         pass: process.env.EMAIL_PASS,
//       },
//     });

//     await transporter.sendMail({
//       from: process.env.EMAIL_USER,
//       to: email,
//       subject: "Your Restaurant Bill 🧾",

//       // ✅ message
//       text: "Please find your bill attached.",

//       // 🔥 ATTACH PDF
//       attachments: [
//         {
//           filename: "bill.pdf",
//           content: Buffer.from(pdf, "base64"), // ✅ VERY IMPORTANT
//           contentType: "application/pdf",
//         },
//       ],
//     });

//     res.json({
//       success: true,
//       message: "Email with PDF sent successfully ✅",
//     });
//   } catch (error) {
//     console.error("Email Error:", error);

//     res.status(500).json({
//       success: false,
//       message: "Failed to send email ❌",
//     });
//   }
// };

// module.exports = { sendBillController };

const SibApiV3Sdk = require("sib-api-v3-sdk");
const jwt = require("jsonwebtoken");
const Order = require("../models/orderModel");
const Review = require("../models/reviewModel");

/* ================= SEND BILL ================= */
exports.sendBillController = async (req, res) => {
  try {
    const { email, billHtml } = req.body;

    const client = SibApiV3Sdk.ApiClient.instance;
    client.authentications["api-key"].apiKey = process.env.BREVO_API_KEY;

    const tranEmailApi = new SibApiV3Sdk.TransactionalEmailsApi();

    await tranEmailApi.sendTransacEmail({
      sender: {
        email: "officialsandipp09@gmail.com",
        name: "Sandip Restaurant",
      },
      to: [{ email }],
      subject: "Your Restaurant Bill",
      htmlContent: billHtml,
    });

    res.json({
      success: true,
      message: "Email sent successfully ✅",
    });
  } catch (error) {
    console.error("FULL ERROR:", error);

    res.status(500).json({
      success: false,
      message: "Failed to send email ❌",
    });
  }
};

/* ================= VALIDATE REVIEW ================= */
exports.validateReviewToken = async (req, res) => {
  try {
    const { token } = req.query;

    const decoded = jwt.verify(token, process.env.JWT_SECRET);

    const order = await Order.findById(decoded.orderId).lean();

    if (!order || order.status !== "completed") {
      return res.status(400).json({
        success: false,
        message: "Invalid or expired link",
      });
    }

    // Prevent duplicate review
    const existing = await Review.findOne({ orderId: order._id });

    if (existing) {
      return res.status(400).json({
        success: false,
        message: "Review already submitted",
      });
    }

    return res.json({
      success: true,
      data: order,
    });
  } catch (err) {
    return res.status(400).json({
      success: false,
      message: "Invalid token",
    });
  }
};