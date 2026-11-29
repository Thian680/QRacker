import jwt from "jsonwebtoken";
import { config } from "../config/env.js";
import { db } from "../config/db.js";

function unauthorized(res, message = "Unauthorized. Please log in.") {
  return res.status(401).json({ success: false, message });
}

export async function requireAuth(req, res, next) {
  const [scheme, token] = (req.headers.authorization || "").split(" ");
  if (scheme !== "Bearer" || !token) return unauthorized(res);

  let payload;
  try {
    payload = jwt.verify(token, config.jwt.secret, { algorithms: ["HS256"] });
  } catch {
    return unauthorized(res, "Session expired. Please log in again.");
  }

  // Look the user up every time so deleted or unapproved accounts lose access immediately.
  const [rows] = await db.query(
    `SELECT id, student_id, full_name, email, year_level, role, status, selfie_path
     FROM users WHERE id = ?`,
    [payload.sub]
  );
  const user = rows[0];
  if (!user || user.status !== "approved") return unauthorized(res);

  req.user = user;
  next();
}

export function requireRole(...roles) {
  return (req, res, next) => {
    if (!req.user || !roles.includes(req.user.role)) {
      return res.status(403).json({ success: false, message: "You do not have access to this." });
    }
    next();
  };
}
