import nodemailer from "nodemailer";
import { config } from "../config/env.js";

const transporter = config.smtp.host
  ? nodemailer.createTransport({
      host: config.smtp.host,
      port: config.smtp.port,
      secure: config.smtp.port === 465,
      auth: config.smtp.user ? { user: config.smtp.user, pass: config.smtp.pass } : undefined,
    })
  : null;

// Never throws: a failed email must not break approving or rejecting a student.
async function send(to, subject, text) {
  if (!transporter) {
    console.log(`[email not configured] To: ${to} | ${subject}\n${text}\n`);
    return;
  }
  try {
    await transporter.sendMail({ from: config.smtp.from, to, subject, text });
  } catch (error) {
    console.error("Email failed:", error.message);
  }
}

export function sendApprovedEmail(user) {
  return send(
    user.email,
    "Your QRacker account was approved",
    `Hi ${user.full_name},\n\nYour QRacker account has been approved. You can now log in and scan attendance QR codes.\n\n- QRacker`
  );
}

export function sendRejectedEmail(user, reason) {
  const extra = reason ? `\n\nReason: ${reason}` : "";
  return send(
    user.email,
    "Your QRacker registration was not approved",
    `Hi ${user.full_name},\n\nYour QRacker registration was not approved.${extra}\n\nYou can register again with clear photos of your student ID and your face.\n\n- QRacker`
  );
}
