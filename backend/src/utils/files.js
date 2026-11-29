import fs from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));

export const UPLOAD_ROOT = path.resolve(__dirname, "../../uploads");
export const PENDING_DIR = path.join(UPLOAD_ROOT, "pending");
export const AVATAR_DIR = path.join(UPLOAD_ROOT, "avatars");

export async function ensureUploadDirs() {
  await fs.mkdir(PENDING_DIR, { recursive: true });
  await fs.mkdir(AVATAR_DIR, { recursive: true });
}

// Turns "pending/abc.jpg" into an absolute path, refusing anything outside uploads/.
export function resolveUpload(relativePath) {
  const full = path.resolve(UPLOAD_ROOT, relativePath);
  if (!full.startsWith(UPLOAD_ROOT + path.sep)) {
    throw new Error("Invalid upload path.");
  }
  return full;
}

async function unlinkQuietly(absolutePath) {
  try {
    await fs.unlink(absolutePath);
  } catch (error) {
    if (error.code !== "ENOENT") console.error("Could not delete file:", error.message);
  }
}

// Delete a stored file by its path relative to uploads/ (does nothing for null).
export async function deleteUpload(relativePath) {
  if (!relativePath) return;
  await unlinkQuietly(resolveUpload(relativePath));
}

// Delete files that multer just saved (req.files from .fields()).
export async function deleteUploadedFiles(files) {
  if (!files) return;
  const all = Array.isArray(files) ? files : Object.values(files).flat();
  await Promise.all(all.map((file) => unlinkQuietly(file.path)));
}

// Move "pending/abc.jpg" to "avatars/abc.jpg" and return the new relative path.
export async function moveToAvatars(relativePath) {
  const name = path.basename(relativePath);
  await fs.rename(resolveUpload(relativePath), path.join(AVATAR_DIR, name));
  return `avatars/${name}`;
}

export async function moveToPending(relativePath) {
  const name = path.basename(relativePath);
  await fs.rename(resolveUpload(relativePath), path.join(PENDING_DIR, name));
  return `pending/${name}`;
}
