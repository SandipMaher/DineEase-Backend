// // utils/sendMail.js
// import nodemailer from "nodemailer";

// export const sendMail = async (to, html) => {
//   // const transporter = nodemailer.createTransport({
//   //   service: "gmail",
//   //   auth: {
//   //     user: process.env.EMAIL_USER,
//   //     pass: process.env.EMAIL_PASS,
//   //   },
//   // });

//   const transporter = nodemailer.createTransport({
//   host: "smtp-relay.brevo.com",
//   port: 587,
//   secure: false,
//   auth: {
//     user: process.env.BREVO_USER,
//     pass: process.env.BREVO_PASS,
//   },
// });

//   await transporter.sendMail({
//     from: process.env.EMAIL_USER,
//     to,
//     subject: "Your Bill",
//     html,
//   });
// };

// utils/sendMail.js
import nodemailer from "nodemailer";

export const sendMail = async ({ to, subject, html, attachments = [] }) => {
  try {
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
      from: `"DineEase" <officialsandipp09@gmail.com>`, // ✅ correct sender
      to,
      subject,
      html,
      attachments, // optional (for PDF)
    });

    console.log("📧 Email sent successfully");
    console.log("➡️ Sending mail to:", to);
    console.log("➡️ From:", process.env.BREVO_USER);
    console.log("➡️ Subject:", subject);
  } catch (error) {
    console.error("❌ MAIL ERROR:", error.message);
    throw error;
  }
};
