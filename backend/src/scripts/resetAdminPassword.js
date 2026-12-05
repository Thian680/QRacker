// Sets the admin's password to the ADMIN_PASSWORD in .env. Run with: npm run db:reset-admin
import { hashPassword } from "../utils/password.js";
import { config } from "../config/env.js";
import { db } from "../config/db.js";

const { studentId, password } = config.admin;

if (password.length < 8) {
  console.error("Set ADMIN_PASSWORD (at least 8 characters) in your .env first.");
  process.exit(1);
}

const hash = await hashPassword(password);
const [result] = await db.query(
  "UPDATE users SET password_hash = ? WHERE student_id = ? AND role = 'admin'",
  [hash, studentId]
);

if (result.affectedRows > 0) {
  console.log(`Password reset. Log in as "${studentId}" with the ADMIN_PASSWORD from your .env.`);
} else {
  console.log(`No admin with the username "${studentId}" exists. Run "npm run db:seed" first.`);
}

await db.end();
