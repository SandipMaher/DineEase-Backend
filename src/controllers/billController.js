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


const nodemailer = require("nodemailer");

const sendBillController = async (req, res) => {
  try {
    const { email, billHtml } = req.body;

    const transporter = nodemailer.createTransport({
      host: "smtp-relay.brevo.com",
      port: 587,
      secure: false,
      auth: {
        user: process.env.BREVO_USER,
        pass: process.env.BREVO_PASS,
      },
    });

    await transporter.sendMail({
      from: `"Sandip Restaurant" <officialsandipp09@gmail.com>`, 
      to: email,
      subject: "Your Restaurant Bill",
      html: billHtml,
    });

    res.json({
      success: true,
      message: "Email sent successfully ✅",
    });
  } catch (error) {
    console.error("FULL ERROR:", error); // 👈 keep this

    res.status(500).json({
      success: false,
      message: "Failed to send email ❌",
    });
  }
};

module.exports = { sendBillController };