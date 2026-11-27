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