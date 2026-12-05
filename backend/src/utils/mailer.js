import { config } from "../config/env.js";

// Never throws: a failed email must not break approving or rejecting a student.
async function send(to, subject, text) {
  if (!config.mail.webhookUrl) {
    console.log(`[email not configured] To: ${to} | ${subject}\n${text}\n`);
    return;
  }

  try {
    const res = await fetch(config.mail.webhookUrl, {
      method: "POST",
      headers: { "Content-Type": "text/plain" },
      body: JSON.stringify({ secret: config.mail.secret, to, subject, text }),
      redirect: "follow",
    });

    const result = await res.text();
    if (result !== "ok") console.error("Email failed:", result.slice(0, 200));
  } catch (error) {
    console.error("Email failed:", error.message);
  }
}

export function sendApprovedEmail(user) {
  return send(
    user.email,
    "Your QRacker account was approved",
    `Hi ${user.full_name},\n\nYour QRacker account has been approved. You can now log in and scan attendance QR codes.\n\n- QRacker`,
  );
}

export function sendRejectedEmail(user, reason) {
  const extra = reason ? `\n\nReason: ${reason}` : "";
  return send(
    user.email,
    "Your QRacker registration was not approved",
    `Hi ${user.full_name},\n\nYour QRacker registration was not approved.${extra}\n\nYou can register again with clear photos of your student ID and your face.\n\n- QRacker`,
  );
}
