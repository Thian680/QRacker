import express from "express";
import rateLimit from "express-rate-limit";
import { config } from "../config/env.js";
import { db } from "../config/db.js";
import { requireAuth, requireRole } from "../middleware/authMiddleware.js";
import { validate } from "../middleware/validate.js";
import { manualAttendanceRules, scanRules, sessionIdParam } from "../validators/sessionValidators.js";
import { buildAttendanceDocx } from "../utils/attendanceDocx.js";
import { compareStudents } from "../utils/names.js";
import { nowInTimezone } from "../utils/time.js";

const router = express.Router();

const scanLimiter = rateLimit({
  windowMs: 60 * 1000,
  limit: 30,
  standardHeaders: true,
  legacyHeaders: false,
  message: { success: false, message: "Too many scan attempts. Slow down." },
});

const student = [requireAuth, requireRole("student")];
const admin = [requireAuth, requireRole("admin")];

// ssssssssssssssssssssssssssssssssssssssssssssssssssssssstudent routes

// GET /api/attendance/today-sessions
// Today's sessions for the "a session is ongoing / starting soon" banner. Never includes qr_token:
// showing that to every student would let them check in without being there.
router.get("/today-sessions", ...student, async (req, res) => {
  const now = nowInTimezone(config.timezone);

  const [sessions] = await db.query(
    `SELECT id, title, session_date, start_time, late_after, end_time
     FROM sessions WHERE session_date = ? ORDER BY start_time ASC`,
    [now.date]
  );

  res.json({
    success: true,
    sessions,
    // The client's clock may be wrong, so it syncs its countdown against this instead of trusting itself.
    server_epoch_ms: Date.now(),
  });
});

// POST /api/attendance/scan  { token }   (the token is the QR content, or the code the student typed)
router.post("/scan", ...student, scanLimiter, scanRules, validate, async (req, res) => {
  const [sessions] = await db.query("SELECT * FROM sessions WHERE qr_token = ? LIMIT 1", [req.body.token]);
  const session = sessions[0];
  if (!session) {
    return res.status(404).json({ success: false, message: "Invalid or expired code." });
  }

  // Is the session open right now? (compared in the school's time zone)
  const now = nowInTimezone(config.timezone);
  if (session.session_date !== now.date) {
    return res.status(400).json({ success: false, message: "This session is not happening today." });
  }
  if (now.time < session.start_time) {
    return res.status(400).json({ success: false, message: "This session has not started yet." });
  }
  if (now.time > session.end_time) {
    return res.status(400).json({ success: false, message: "This session has already ended." });
  }

  const status = now.time <= session.late_after ? "present" : "late";

  try {
    await db.query(
      "INSERT INTO attendance (session_id, user_id, status, method, scanned_at) VALUES (?, ?, ?, 'qr', ?)",
      [session.id, req.user.id, status, now.datetime]
    );
  } catch (error) {
    if (error.code === "ER_DUP_ENTRY") {
      return res.status(409).json({ success: false, message: "You already checked in for this session." });
    }
    throw error;
  }

  res.status(201).json({
    success: true,
    message: status === "present" ? "You are marked present." : "You are marked late.",
    attendance: { session_title: session.title, status, scanned_at: now.datetime },
  });
});

// GET /api/attendance/me   (the student's own history)
router.get("/me", ...student, async (req, res) => {
  const [rows] = await db.query(
    `SELECT a.id, a.status, a.method, a.remarks, a.scanned_at,
            s.id AS session_id, s.title, s.session_date, s.start_time, s.end_time
     FROM attendance a JOIN sessions s ON s.id = a.session_id
     WHERE a.user_id = ?
     ORDER BY s.session_date DESC, s.start_time DESC`,
    [req.user.id]
  );
  res.json({ success: true, records: rows });
});

// ---------------------------------------------------------------- admin routes

// Every approved student with their status in one session. Students without a record count as absent.
// Sorted by year level, then surname, which is also the order of the downloaded sheet.
async function loadSessionAttendance(sessionId) {
  const [sessions] = await db.query("SELECT * FROM sessions WHERE id = ?", [sessionId]);
  if (!sessions[0]) return null;

  const [rows] = await db.query(
    `SELECT u.id AS user_id, u.student_id, u.full_name, u.first_name, u.last_name, u.year_level, u.selfie_path,
            a.status, a.method, a.remarks, a.scanned_at
     FROM users u
     LEFT JOIN attendance a ON a.user_id = u.id AND a.session_id = ?
     WHERE u.role = 'student' AND u.status = 'approved'`,
    [sessionId]
  );

  const records = rows
    .map((row) => ({
      ...row,
      avatar_url: row.selfie_path ? `/uploads/${row.selfie_path}` : null,
      status: row.status ?? "absent",
      recorded: row.status !== null,
    }))
    .sort(compareStudents);

  const summary = { present: 0, late: 0, absent: 0 };
  for (const record of records) summary[record.status] += 1;

  return { session: sessions[0], summary, records };
}

// GET /api/attendance/session/:sessionId
router.get("/session/:sessionId", ...admin, sessionIdParam, validate, async (req, res) => {
  const data = await loadSessionAttendance(req.params.sessionId);
  if (!data) return res.status(404).json({ success: false, message: "Session not found." });
  res.json({ success: true, ...data });
});

// GET /api/attendance/session/:sessionId/export   (downloads a Word document)
router.get("/session/:sessionId/export", ...admin, sessionIdParam, validate, async (req, res) => {
  const data = await loadSessionAttendance(req.params.sessionId);
  if (!data) return res.status(404).json({ success: false, message: "Session not found." });

  res.set({
    "Content-Type": "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
    "Content-Disposition": 'attachment; filename="attendance.docx"',
  });
  res.send(await buildAttendanceDocx(data));
});

// PUT /api/attendance/session/:sessionId/student/:userId  { status, remarks? }
// The admin sets a status by hand, for example when a student has no phone. Creates the record if needed.
router.put("/session/:sessionId/student/:userId", ...admin, manualAttendanceRules, validate, async (req, res) => {
  const { sessionId, userId } = req.params;

  const [sessions] = await db.query("SELECT id FROM sessions WHERE id = ?", [sessionId]);
  if (!sessions[0]) return res.status(404).json({ success: false, message: "Session not found." });

  const [students] = await db.query(
    "SELECT id FROM users WHERE id = ? AND role = 'student' AND status = 'approved'",
    [userId]
  );
  if (!students[0]) return res.status(404).json({ success: false, message: "Student not found." });

  await db.query(
    `INSERT INTO attendance (session_id, user_id, status, method, marked_by, remarks, scanned_at)
     VALUES (?, ?, ?, 'manual', ?, ?, ?)
     ON DUPLICATE KEY UPDATE
       status = VALUES(status), method = 'manual', marked_by = VALUES(marked_by), remarks = VALUES(remarks)`,
    [sessionId, userId, req.body.status, req.user.id, req.body.remarks || null, nowInTimezone(config.timezone).datetime]
  );

  res.json({ success: true, message: `Marked ${req.body.status}.` });
});

// DELETE /api/attendance/session/:sessionId/student/:userId   (clears the record: the student shows as absent)
router.delete("/session/:sessionId/student/:userId", ...admin, async (req, res) => {
  const [result] = await db.query("DELETE FROM attendance WHERE session_id = ? AND user_id = ?", [
    req.params.sessionId,
    req.params.userId,
  ]);
  if (result.affectedRows === 0) {
    return res.status(404).json({ success: false, message: "No attendance record found." });
  }
  res.json({ success: true, message: "Attendance record cleared." });
});

export default router;
