import express from "express";
import { db } from "../config/db.js";
import { requireAuth, requireRole } from "../middleware/authMiddleware.js";
import { validate } from "../middleware/validate.js";
import { idParam, sessionRules } from "../validators/sessionValidators.js";
import { generateSessionCode } from "../utils/qrToken.js";
import { normalizeTime } from "../utils/time.js";

const router = express.Router();

router.use(requireAuth, requireRole("admin"));

// A session plus how many attendance records it has.
const SESSION_QUERY = `
  SELECT s.*, (SELECT COUNT(*) FROM attendance a WHERE a.session_id = s.id) AS record_count
  FROM sessions s`;

async function findSession(id) {
  const [rows] = await db.query(`${SESSION_QUERY} WHERE s.id = ?`, [id]);
  return rows[0];
}

// Makes a session code that no other session is using.
async function newUniqueCode() {
  for (let attempt = 0; attempt < 5; attempt += 1) {
    const code = generateSessionCode();
    const [taken] = await db.query("SELECT id FROM sessions WHERE qr_token = ?", [code]);
    if (taken.length === 0) return code;
  }
  throw new Error("Could not make a unique session code.");
}

const notFound = (res) => res.status(404).json({ success: false, message: "Session not found." });

// The form sends HH:MM, the database wants HH:MM:SS.
const timesOf = (body) => [normalizeTime(body.start_time), normalizeTime(body.late_after), normalizeTime(body.end_time)];

// GET /api/sessions
router.get("/", async (req, res) => {
  const [rows] = await db.query(`${SESSION_QUERY} ORDER BY s.session_date DESC, s.start_time DESC`);
  res.json({ success: true, sessions: rows });
});

// GET /api/sessions/:id
router.get("/:id", idParam, validate, async (req, res) => {
  const session = await findSession(req.params.id);
  if (!session) return notFound(res);
  res.json({ success: true, session });
});

// POST /api/sessions
router.post("/", sessionRules, validate, async (req, res) => {
  const { title, session_date } = req.body;

  const [result] = await db.query(
    `INSERT INTO sessions (title, session_date, start_time, late_after, end_time, qr_token, created_by)
     VALUES (?, ?, ?, ?, ?, ?, ?)`,
    [title, session_date, ...timesOf(req.body), await newUniqueCode(), req.user.id]
  );

  res.status(201).json({ success: true, message: "Session created.", session: await findSession(result.insertId) });
});

// PUT /api/sessions/:id
router.put("/:id", idParam, sessionRules, validate, async (req, res) => {
  const { title, session_date } = req.body;

  const [result] = await db.query(
    "UPDATE sessions SET title = ?, session_date = ?, start_time = ?, late_after = ?, end_time = ? WHERE id = ?",
    [title, session_date, ...timesOf(req.body), req.params.id]
  );
  if (result.affectedRows === 0) return notFound(res);

  res.json({ success: true, message: "Session updated.", session: await findSession(req.params.id) });
});

// POST /api/sessions/:id/regenerate-token  (the old code and QR stop working)
router.post("/:id/regenerate-token", idParam, validate, async (req, res) => {
  const [result] = await db.query("UPDATE sessions SET qr_token = ? WHERE id = ?", [
    await newUniqueCode(),
    req.params.id,
  ]);
  if (result.affectedRows === 0) return notFound(res);

  res.json({ success: true, message: "New code created.", session: await findSession(req.params.id) });
});

// DELETE /api/sessions/:id
router.delete("/:id", idParam, validate, async (req, res) => {
  const [result] = await db.query("DELETE FROM sessions WHERE id = ?", [req.params.id]);
  if (result.affectedRows === 0) return notFound(res);
  res.json({ success: true, message: "Session deleted." });
});

export default router;
