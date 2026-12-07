// Creates (or resets) one approved test student for local testing, skipping the
// register + approve flow and the photo requirement. Edit the values below, or
// override them with environment variables. Run with: node src/scripts/seedTestStudent.js
import { hashPassword } from "../utils/password.js";
import { db } from "../config/db.js";

const studentId = process.env.TEST_STUDENT_ID || "ESU-PAGA-2026-00001";
const fullName = process.env.TEST_STUDENT_NAME || "Juan Dela Cruz";
const [firstName, ...rest] = fullName.split(" ");
const lastName = rest.join(" ") || firstName;
const email = process.env.TEST_STUDENT_EMAIL || "teststudent@example.com";
const yearLevel = Number(process.env.TEST_STUDENT_YEAR || 1);
const password = process.env.TEST_STUDENT_PASSWORD || "test1234";

if (password.length < 8) {
  console.error("TEST_STUDENT_PASSWORD must be at least 8 characters.");
  process.exit(1);
}

const hash = await hashPassword(password);

const [existing] = await db.query(
  "SELECT id FROM users WHERE student_id = ? OR email = ?",
  [studentId, email],
);

if (existing.length > 0) {
  await db.query(
    `UPDATE users SET password_hash = ?, status = 'approved', full_name = ?, last_name = ?, first_name = ?,
     email = ?, year_level = ? WHERE id = ?`,
    [hash, fullName, lastName, firstName, email, yearLevel, existing[0].id],
  );
  console.log(
    `Existing test student updated. Log in with "${studentId}" and your password.`,
  );
} else {
  await db.query(
    `INSERT INTO users (student_id, full_name, last_name, first_name, email, year_level, password_hash, role, status)
     VALUES (?, ?, ?, ?, ?, ?, ?, 'student', 'approved')`,
    [studentId, fullName, lastName, firstName, email, yearLevel, hash],
  );
  console.log(
    `Test student created. Log in with "${studentId}" and your password.`,
  );
}

await db.end();
