import express from "express";
import bcrypt from "bcrypt";
import jwt from "jsonwebtoken";
import rateLimit from "express-rate-limit";
import { config } from "../config/env.js";
import { db } from "../config/db.js";
import { requireAuth } from "../middleware/authMiddleware.js";
import { registrationUploads } from "../middleware/upload.js";
import { validate } from "../middleware/validate.js";
import { registerRules, loginRules, changePasswordRules, changeEmailRules } from "../validators/authValidators.js";
import { deleteUploadedFiles } from "../utils/files.js";
import { checkPassword, hashPassword } from "../utils/password.js";
import { normalizeStudentId } from "../utils/studentId.js";
import { nowInTimezone } from "../utils/time.js";

const router = express.Router();

// Compared against when the account does not exist, so a wrong ID and a wrong password take equally long.
const DUMMY_HASH = bcrypt.hashSync("not-a-real-password", 10);

const limiter = (max) =>
  rateLimit({
    windowMs: 15 * 60 * 1000,
    limit: max,
    standardHeaders: true,
    legacyHeaders: false,
    message: { success: false, message: "Too many attempts. Try again in a few minutes." },
  });

// For routes behind requireAuth: counts per account instead of per IP,
// so a classroom sharing one wifi address does not block each other.
const accountLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 10,
  keyGenerator: (req) => String(req.user.id),
  standardHeaders: true,
  legacyHeaders: false,
  message: { success: false, message: "Too many attempts. Try again in a few minutes." },
});

// The part of a user that is safe to send to the browser.
export function publicUser(user) {
  return {
    id: user.id,
    student_id: user.student_id,
    full_name: user.full_name,
    email: user.email,
    year_level: user.year_level,
    role: user.role,
    status: user.status,
    avatar_url: user.status === "approved" && user.selfie_path ? `/uploads/${user.selfie_path}` : null,
  };
}

const ALREADY_REGISTERED = "That student ID or email is already registered.";

// POST /api/auth/register  (multipart/form-data, because of the photos)
router.post("/register", limiter(20), registrationUploads, registerRules, validate, async (req, res) => {
  const { student_id, last_name, first_name, email, year_level, password } = req.body;
  const { id_photo, selfie } = req.files;

  try {
    const [existing] = await db.query("SELECT id FROM users WHERE student_id = ? OR email = ? LIMIT 1", [
      student_id,
      email,
    ]);
    if (existing.length > 0) {
      await deleteUploadedFiles(req.files);
      return res.status(409).json({ success: false, message: ALREADY_REGISTERED });
    }

    await db.query(
      `INSERT INTO users
         (student_id, full_name, last_name, first_name, email, year_level, password_hash,
          role, status, id_photo_path, selfie_path, privacy_consent_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, 'student', 'pending', ?, ?, ?)`,
      [
        student_id,
        `${first_name} ${last_name}`,
        last_name,
        first_name,
        email,
        year_level,
        await hashPassword(password),
        `pending/${id_photo[0].filename}`,
        `pending/${selfie[0].filename}`,
        nowInTimezone(config.timezone).datetime,
      ]
    );

    res.status(201).json({
      success: true,
      message: "Registration submitted. Please wait for the admin to approve your account.",
    });
  } catch (error) {
    await deleteUploadedFiles(req.files); // do not leave photos behind if anything failed
    if (error.code === "ER_DUP_ENTRY") {
      return res.status(409).json({ success: false, message: ALREADY_REGISTERED });
    }
    throw error;
  }
});

// POST /api/auth/login  { identifier: student ID or email, password }
router.post("/login", limiter(30), loginRules, validate, async (req, res) => {
  const { identifier, password } = req.body;

  // "1234-12345" and "ESU-PAGA-1234-12345" are the same student. The admin logs in as "admin".
  const studentId = normalizeStudentId(identifier) ?? identifier;

  const [rows] = await db.query("SELECT * FROM users WHERE student_id = ? OR email = ? LIMIT 1", [
    studentId,
    identifier.toLowerCase(),
  ]);
  const user = rows[0];

  const check = await checkPassword(password, user ? user.password_hash : DUMMY_HASH);
  if (!user || !check.ok) {
    return res.status(401).json({ success: false, message: "Invalid student ID/email or password." });
  }
  if (user.status !== "approved") {
    return res.status(403).json({ success: false, message: "Your account is still waiting for admin approval." });
  }

  // An account made before the password helper existed: save a new-style hash now that we know the password.
  if (check.needsUpgrade) {
    await db.query("UPDATE users SET password_hash = ? WHERE id = ?", [await hashPassword(password), user.id]);
  }

  const token = jwt.sign({ role: user.role }, config.jwt.secret, {
    subject: String(user.id),
    expiresIn: config.jwt.expiresIn,
    algorithm: "HS256",
  });

  res.json({ success: true, message: "Login successful.", token, user: publicUser(user) });
});

// GET /api/auth/me
router.get("/me", requireAuth, (req, res) => {
  res.json({ success: true, user: publicUser(req.user) });
});

// POST /api/auth/change-password  { current_password, new_password }   (students and the admin)
router.post("/change-password", requireAuth, accountLimiter, changePasswordRules, validate, async (req, res) => {
  const { current_password, new_password } = req.body;

  const [rows] = await db.query("SELECT password_hash FROM users WHERE id = ?", [req.user.id]);
  const check = await checkPassword(current_password, rows[0].password_hash);
  // 400 on purpose: a 401 would make the frontend log the person out.
  if (!check.ok) {
    return res.status(400).json({ success: false, message: "Your current password is incorrect." });
  }

  await db.query("UPDATE users SET password_hash = ? WHERE id = ?", [await hashPassword(new_password), req.user.id]);
  res.json({ success: true, message: "Password changed." });
});

// PUT /api/auth/email  { email, current_password }
router.put("/email", requireAuth, accountLimiter, changeEmailRules, validate, async (req, res) => {
  const { email, current_password } = req.body;

  const [rows] = await db.query("SELECT password_hash FROM users WHERE id = ?", [req.user.id]);
  const check = await checkPassword(current_password, rows[0].password_hash);
  if (!check.ok) {
    return res.status(400).json({ success: false, message: "Your current password is incorrect." });
  }

  const [taken] = await db.query("SELECT id FROM users WHERE email = ? AND id <> ? LIMIT 1", [email, req.user.id]);
  if (taken.length > 0) {
    return res.status(409).json({ success: false, message: "That email is already registered." });
  }

  try {
    await db.query("UPDATE users SET email = ? WHERE id = ?", [email, req.user.id]);
  } catch (error) {
    if (error.code === "ER_DUP_ENTRY") {
      return res.status(409).json({ success: false, message: "That email is already registered." });
    }
    throw error;
  }
  res.json({ success: true, message: "Email updated.", email });
});

export default router;
