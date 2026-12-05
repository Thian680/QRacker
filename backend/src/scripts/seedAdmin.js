// Creates the first admin account from the ADMIN_* values in .env. Run with: npm run db:seed
import { hashPassword } from "../utils/password.js";
import { config } from "../config/env.js";
import { db } from "../config/db.js";

const { studentId, name, email, password } = config.admin;

if (password.length < 8) {
  console.error("Set ADMIN_PASSWORD (at least 8 characters) in your .env first.");
  process.exit(1);
}

const [existing] = await db.query("SELECT id FROM users WHERE student_id = ? OR email = ?", [studentId, email]);

if (existing.length > 0) {
  console.log("Admin account already exists. Nothing changed.");
} else {
  const hash = await hashPassword(password);
  await db.query(
    `INSERT INTO users (student_id, full_name, email, password_hash, role, status)
     VALUES (?, ?, ?, ?, 'admin', 'approved')`,
    [studentId, name, email, hash]
  );
  console.log(`Admin created. Log in with "${studentId}" and the ADMIN_PASSWORD from your .env.`);
}

await db.end();
