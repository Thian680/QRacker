import { config } from "../config/env.js";

// Same grid and colors as frontend/src/components/PixelCracker.jsx. If you redraw the logo there, copy it here too.
const PIXELS = [
  "..EEEEEEEEEEEE..",
  ".EDDDDDDBDDDDDE.",
  ".EDBBBDBBDBBBDE.",
  ".EDBDBDDBDBDBDE.",
  ".EDBBBDBBDBBBDE.",
  ".EDDDDDDBDDDDDE.",
  ".EDBDBDBBBBBBBE.",
  ".EDDDDDBDBDBDBE.",
  ".EDBBBDBBDBDBEE.",
  ".EDBDBDBDBDBE...",
  ".EDBBBDBBDBE....",
  ".EDDDDDBDBE.....",
  "..EEEEEEEE......",
  "................",
  "........B...E.B.",
  "......B...E..B..",
];
const COLORS = { E: "#B9792B", B: "#F2C879", D: "#3A2312" };
const CELL = 5; // size of one logo pixel in the email (5 x 16 = an 80px logo)

const HEADER_BG = "#3A2312";
const ACCENT = "#B9792B";
const GOLD = "#F2C879";

// Email apps do not show SVGs, so the logo is drawn as a table: one colored cell per pixel.
// Neighbouring pixels of the same color are merged into one cell to keep the email small.
function buildLogoHtml() {
  const rows = PIXELS.map((row) => {
    const cells = [];
    let start = 0;
    while (start < row.length) {
      let end = start;
      while (end < row.length && row[end] === row[start]) end += 1;

      const color = COLORS[row[start]];
      const span = end - start;
      const size = `width:${span * CELL}px;height:${CELL}px;font-size:0;line-height:0;`;
      cells.push(
        `<td colspan="${span}" width="${span * CELL}" height="${CELL}"${color ? ` bgcolor="${color}"` : ""} style="${size}${color ? `background:${color};` : ""}">&nbsp;</td>`,
      );
      start = end;
    }
    return `<tr>${cells.join("")}</tr>`;
  });

  return `<table role="presentation" cellpadding="0" cellspacing="0" border="0" style="border-collapse:collapse;margin:0 auto;">${rows.join("")}</table>`;
}

const LOGO_HTML = buildLogoHtml();

// Student names and rejection reasons are user text, so escape them before putting them in HTML.
const escapeHtml = (value) =>
  String(value ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");

const loginUrl = () => config.frontendUrl.split(",")[0].trim();

// Email clients ignore most CSS, so this uses tables and inline styles on purpose.
function layout({ title, bodyHtml, button }) {
  const buttonHtml = button
    ? `<tr><td align="center" style="padding:8px 0 28px;">
         <a href="${button.url}" style="background:${ACCENT};color:#ffffff;text-decoration:none;font-weight:bold;font-size:15px;padding:14px 32px;border-radius:8px;display:inline-block;">${button.label}</a>
       </td></tr>`
    : "";

  return `<!DOCTYPE html>
<html>
<body style="margin:0;padding:0;background:#f6f1e9;font-family:Arial,Helvetica,sans-serif;">
  <table width="100%" cellpadding="0" cellspacing="0" style="background:#f6f1e9;padding:32px 12px;">
    <tr><td align="center">
      <table width="100%" cellpadding="0" cellspacing="0" style="max-width:520px;background:#ffffff;border-radius:12px;overflow:hidden;">
        <tr><td align="center" style="background:${HEADER_BG};padding:28px 24px 24px;">
          ${LOGO_HTML}
          <div style="margin-top:14px;color:${GOLD};font-size:26px;font-weight:bold;letter-spacing:2px;">QRacker</div>
        </td></tr>
        <tr><td style="padding:32px 32px 8px;">
          <h1 style="margin:0 0 16px;font-size:20px;color:#3A2312;">${title}</h1>
          <div style="font-size:15px;line-height:1.6;color:#444444;">${bodyHtml}</div>
        </td></tr>
        ${buttonHtml}
        <tr><td style="padding:16px 32px 28px;border-top:1px solid #eee5d6;font-size:12px;color:#9a8c78;text-align:center;">
          QRacker &middot; QR code attendance tracker<br>
          This is an automated message. Please do not reply.
        </td></tr>
      </table>
    </td></tr>
  </table>
</body>
</html>`;
}

// Never throws: a failed email must not break approving or rejecting a student.
async function send(to, subject, text, html) {
  if (!config.mail.webhookUrl) {
    console.log(`[email not configured] To: ${to} | ${subject}\n${text}\n`);
    return;
  }

  try {
    const res = await fetch(config.mail.webhookUrl, {
      method: "POST",
      headers: { "Content-Type": "text/plain" },
      body: JSON.stringify({
        secret: config.mail.secret,
        to,
        subject,
        text,
        html,
      }),
      redirect: "follow",
    });

    const result = await res.text();
    if (result !== "ok") console.error("Email failed:", result.slice(0, 200));
  } catch (error) {
    console.error("Email failed:", error.message);
  }
}

export function sendApprovedEmail(user) {
  const name = escapeHtml(user.full_name);

  const html = layout({
    title: "You're approved! 🎉",
    bodyHtml: `<p style="margin:0 0 12px;">Hi ${name},</p>
      <p style="margin:0 0 12px;">Your QRacker account has been approved. You can now log in and scan attendance QR codes during your sessions.</p>
      <p style="margin:0 0 20px;font-size:13px;color:#888888;">Tip: if this email landed in spam, mark it as "Not spam" so future messages reach your inbox.</p>`,
    button: { label: "Log in to QRacker", url: loginUrl() },
  });

  return send(
    user.email,
    "Your QRacker account was approved",
    `Hi ${user.full_name},\n\nYour QRacker account has been approved. You can now log in and scan attendance QR codes.\n\nLog in: ${loginUrl()}\n\n- QRacker`,
    html,
  );
}

export function sendRejectedEmail(user, reason) {
  const name = escapeHtml(user.full_name);

  const reasonBlock = reason
    ? `<div style="margin:0 0 16px;padding:12px 16px;background:#fdf3f2;border-left:4px solid #c0392b;border-radius:4px;color:#7b241c;">
         <strong>Reason:</strong> ${escapeHtml(reason)}
       </div>`
    : "";

  const html = layout({
    title: "Registration not approved",
    bodyHtml: `<p style="margin:0 0 12px;">Hi ${name},</p>
      <p style="margin:0 0 16px;">Unfortunately, your QRacker registration was not approved.</p>
      ${reasonBlock}
      <p style="margin:0 0 20px;">You can register again with a clear photo of your student ID and a clear photo of your face.</p>`,
    button: { label: "Register again", url: loginUrl() },
  });

  const extra = reason ? `\n\nReason: ${reason}` : "";
  return send(
    user.email,
    "Your QRacker registration was not approved",
    `Hi ${user.full_name},\n\nYour QRacker registration was not approved.${extra}\n\nYou can register again with clear photos of your student ID and your face.\n\n- QRacker`,
    html,
  );
}
