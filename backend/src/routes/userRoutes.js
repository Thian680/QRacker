import express from "express";
import { db } from "../config/db.js";
import { requireAuth, requireRole } from "../middleware/authMiddleware.js";
import { validate } from "../middleware/validate.js";
import { idParam } from "../validators/sessionValidators.js";
import { updateStudentRules } from "../validators/authValidators.js";
import { deleteUpload, moveToAvatars, moveToPending, resolveUpload } from "../utils/files.js";
import { sendApprovedEmail, sendRejectedEmail } from "../utils/mailer.js";
import { nameParts } from "../utils/names.js";
import { publicUser } from "./authRoutes.js";

const router = express.Router();

router.use(requireAuth, requireRole("admin"));

async function findStudent(id, res) {
  const [rows] = await db.query("SELECT * FROM users WHERE id = ? AND role = 'student'", [id]);
  if (!rows[0]) res.status(404).json({ success: false, message: "Student not found." });
  return rows[0];
}

// GET /api/users/stats  (dashboard numbers)
router.get("/stats", async (req, res) => {
  const [rows] = await db.query(
    `SELECT
       (SELECT COUNT(*) FROM users WHERE role = 'student' AND status = 'pending')  AS pending,
       (SELECT COUNT(*) FROM users WHERE role = 'student' AND status = 'approved') AS students,
       (SELECT COUNT(*) FROM sessions) AS sessions`
  );
  res.json({ success: true, stats: rows[0] });
});

// GET /api/users?status=pending|approved&year_level=&search=
router.get("/", async (req, res) => {
  const where = ["role = 'student'"];
  const params = [];

  if (["pending", "approved"].includes(req.query.status)) {
    where.push("status = ?");
    params.push(req.query.status);
  }
  if (req.query.year_level) {
    where.push("year_level = ?");
    params.push(Number(req.query.year_level));
  }
  if (req.query.search) {
    where.push("(full_name LIKE ? OR student_id LIKE ?)");
    const like = `%${String(req.query.search)}%`;
    params.push(like, like);
  }

  const [rows] = await db.query(
    `SELECT id, student_id, full_name, last_name, first_name, email, year_level, role, status,
            selfie_path, (id_photo_path IS NOT NULL) AS has_id_photo, created_at
     FROM users WHERE ${where.join(" AND ")}
     ORDER BY created_at DESC`,
    params
  );

  res.json({
    success: true,
    users: rows.map((u) => {
      const { last, first } = nameParts(u);
      return {
        ...publicUser(u),
        last_name: last,
        first_name: first,
        has_id_photo: Boolean(u.has_id_photo),
        created_at: u.created_at,
      };
    }),
  });
});

// GET /api/users/:id/photos/id|selfie  (only for photos still waiting for review)
router.get("/:id/photos/:type", idParam, validate, async (req, res) => {
  const column = { id: "id_photo_path", selfie: "selfie_path" }[req.params.type];
  if (!column) return res.status(400).json({ success: false, message: "Photo type must be id or selfie." });

  const [rows] = await db.query(`SELECT status, ${column} AS photo FROM users WHERE id = ?`, [req.params.id]);
  const row = rows[0];
  if (!row || !row.photo) return res.status(404).json({ success: false, message: "Photo not found." });

  res.set("Cache-Control", "no-store");
  res.sendFile(resolveUpload(row.photo));
});

// PUT /api/users/:id  { student_id, last_name, first_name, email, year_level }
router.put("/:id", idParam, updateStudentRules, validate, async (req, res) => {
  const user = await findStudent(req.params.id, res);
  if (!user) return;

  const { student_id, last_name, first_name, email, year_level } = req.body;
  const clash = "Another account already uses that student ID or email.";

  const [taken] = await db.query(
    "SELECT id FROM users WHERE (student_id = ? OR email = ?) AND id <> ? LIMIT 1",
    [student_id, email, user.id]
  );
  if (taken.length > 0) return res.status(409).json({ success: false, message: clash });

  try {
    await db.query(
      `UPDATE users
       SET student_id = ?, full_name = ?, last_name = ?, first_name = ?, email = ?, year_level = ?
       WHERE id = ?`,
      [student_id, `${first_name} ${last_name}`, last_name, first_name, email, year_level, user.id]
    );
  } catch (error) {
    if (error.code === "ER_DUP_ENTRY") return res.status(409).json({ success: false, message: clash });
    throw error;
  }

  res.json({ success: true, message: `${first_name} ${last_name} was updated.` });
});

// POST /api/users/:id/approve
router.post("/:id/approve", idParam, validate, async (req, res) => {
  const user = await findStudent(req.params.id, res);
  if (!user) return;
  if (user.status !== "pending") {
    return res.status(400).json({ success: false, message: "This account is already approved." });
  }

  // Selfie becomes the profile picture; the ID photo is deleted.
  const newSelfiePath = await moveToAvatars(user.selfie_path);
  try {
    await db.query(
      "UPDATE users SET status = 'approved', selfie_path = ?, id_photo_path = NULL WHERE id = ?",
      [newSelfiePath, user.id]
    );
  } catch (error) {
    await moveToPending(newSelfiePath).catch(() => {}); // undo the move so nothing is half-done
    throw error;
  }
  await deleteUpload(user.id_photo_path);

  sendApprovedEmail(user); // not awaited on purpose: the admin should not wait for the email
  res.json({ success: true, message: `${user.full_name} was approved.` });
});

// POST /api/users/:id/reject  { reason? }
router.post("/:id/reject", idParam, validate, async (req, res) => {
  const user = await findStudent(req.params.id, res);
  if (!user) return;
  if (user.status !== "pending") {
    return res.status(400).json({ success: false, message: "Only pending accounts can be rejected." });
  }

  const reason = typeof req.body?.reason === "string" ? req.body.reason.trim().slice(0, 200) : "";

  // The row is removed so the student can register again with better photos.
  await db.query("DELETE FROM users WHERE id = ?", [user.id]);
  await deleteUpload(user.id_photo_path);
  await deleteUpload(user.selfie_path);

  sendRejectedEmail(user, reason);
  res.json({ success: true, message: `${user.full_name} was rejected and their photos were deleted.` });
});

// DELETE /api/users/:id  (remove an approved student; attendance records go with them)
router.delete("/:id", idParam, validate, async (req, res) => {
  const user = await findStudent(req.params.id, res);
  if (!user) return;

  await db.query("DELETE FROM users WHERE id = ?", [user.id]);
  await deleteUpload(user.id_photo_path);
  await deleteUpload(user.selfie_path);

  res.json({ success: true, message: "Student removed." });
});

export default router;
