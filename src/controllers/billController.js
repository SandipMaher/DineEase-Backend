const nodemailer = require("nodemailer");

const sendBillController = async (req, res) => {
  try {
    const { email, billHtml } = req.body;

    const transporter = nodemailer.createTransport({
      service: "gmail",
      auth: {
        user: process.env.EMAIL_USER,
        pass: process.env.EMAIL_PASS,
      },
    });

    await transporter.sendMail({
      from: process.env.EMAIL_USER,
      to: email,
      subject: "Your Restaurant Bill",
      html: billHtml,
    });

    res.json({
      success: true,
      message: "Email sent successfully ✅",
    });
  } catch (error) {
    console.error("Email Error:", error);

    res.status(500).json({
      success: false,
      message: "Failed to send email ❌",
    });
  }
};

module.exports = { sendBillController };