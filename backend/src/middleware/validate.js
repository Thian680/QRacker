import { validationResult } from "express-validator";
import { deleteUploadedFiles } from "../utils/files.js";

export function validate(req, res, next) {
  const errors = validationResult(req);
  if (errors.isEmpty()) return next();

  // If photos were already saved by multer, remove them: the request is being rejected.
  deleteUploadedFiles(req.files).catch(() => {});

  const list = errors.array().map((e) => ({ field: e.path, message: e.msg }));
  return res.status(400).json({ success: false, message: list[0].message, errors: list });
}
