import bcrypt from "bcrypt";
import { createHash } from "node:crypto";

// bcrypt only reads the first 72 characters of a password and silently ignores the rest, so two different
// long passwords could unlock the same account. To avoid that, the password is first turned into a short
// fixed-size fingerprint (SHA-256), and bcrypt hashes the fingerprint. Result: a password of ANY length
// is used in full, and there is no need for a maximum length.
const fingerprint = (password) => createHash("sha256").update(password).digest("base64");

// Every place that saves a password (register, admin seed, admin reset, future "change password") uses this.
export function hashPassword(password) {
  return bcrypt.hash(fingerprint(password), 10);
}

// Returns { ok, needsUpgrade }.
// needsUpgrade is true for accounts created before the fingerprint step existed: they still log in, and
// the login route then saves a new-style hash so the account is upgraded without anyone noticing.
export async function checkPassword(password, storedHash) {
  if (await bcrypt.compare(fingerprint(password), storedHash)) return { ok: true, needsUpgrade: false };
  if (await bcrypt.compare(password, storedHash)) return { ok: true, needsUpgrade: true };
  return { ok: false, needsUpgrade: false };
}
