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

const sendBillController = async (req, res) => {
  try {
    const { email, billHtml, orderId } = req.body;

    // ✅ get order (important for token)
    const order = await Order.findById(orderId);
    if (!order) {
      return res.status(404).json({
        success: false,
        message: "Order not found",
      });
    }

    // ✅ create token
    const token = jwt.sign(
      { orderId: order._id },
      process.env.JWT_SECRET,
      { expiresIn: "2d" }
    );

    // ✅ create review link (CHANGE URL)
    const reviewLink = `http://localhost:3000/review?token=${token}`;
    // 👉 for production:
    // const reviewLink = `https://your-frontend-url.com/review?token=${token}`;

    // ✅ replace in HTML
    const finalHtml = billHtml.replace("{{REVIEW_LINK}}", reviewLink);

    // ✅ setup Brevo
    const client = SibApiV3Sdk.ApiClient.instance;
    const apiKey = client.authentications["api-key"];
    apiKey.apiKey = process.env.BREVO_API_KEY;

    const tranEmailApi = new SibApiV3Sdk.TransactionalEmailsApi();

    await tranEmailApi.sendTransacEmail({
      sender: {
        email: "officialsandipp09@gmail.com",
        name: "Sandip Restaurant",
      },
      to: [{ email }],
      subject: "Your Restaurant Bill",
      htmlContent: finalHtml, // ✅ IMPORTANT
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

module.exports = { sendBillController };