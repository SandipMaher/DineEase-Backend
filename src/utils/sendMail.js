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
      from: `"DineEase" <officialsandipp09@gmail.com>`, 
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
