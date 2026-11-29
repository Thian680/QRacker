import multer from "multer";
import { randomUUID } from "node:crypto";
import { PENDING_DIR } from "../utils/files.js";

const EXTENSIONS = {
  "image/jpeg": ".jpg",
  "image/png": ".png",
  "image/webp": ".webp",
};

const storage = multer.diskStorage({
  destination: (req, file, cb) => cb(null, PENDING_DIR),
  // Random name + extension chosen by us, never the user's original filename.
  filename: (req, file, cb) => cb(null, `${randomUUID()}${EXTENSIONS[file.mimetype]}`),
});

function fileFilter(req, file, cb) {
  if (!EXTENSIONS[file.mimetype]) {
    const error = new Error("Only JPG, PNG, or WEBP images are allowed.");
    error.status = 400;
    return cb(error);
  }
  cb(null, true);
}

export const registrationUploads = multer({
  storage,
  fileFilter,
  limits: { fileSize: 5 * 1024 * 1024, files: 2 },
}).fields([
  { name: "id_photo", maxCount: 1 },
  { name: "selfie", maxCount: 1 },
]);
