import { body, param } from "express-validator";
import { normalizeTime } from "../utils/time.js";
import { cleanCode } from "../utils/qrToken.js";

const TIME = /^([01]\d|2[0-3]):[0-5]\d(:[0-5]\d)?$/;

export const idParam = [param("id").isInt({ min: 1 }).withMessage("Invalid id.")];
export const sessionIdParam = [param("sessionId").isInt({ min: 1 }).withMessage("Invalid session.")];

export const sessionRules = [
  body("title")
    .trim()
    .notEmpty().withMessage("Title is required.")
    .isLength({ max: 150 }).withMessage("Title is too long."),
  body("session_date")
    .matches(/^\d{4}-\d{2}-\d{2}$/).withMessage("Date must be YYYY-MM-DD.")
    .isISO8601({ strict: true }).withMessage("Enter a real date."),
  body("start_time").matches(TIME).withMessage("Start time must be HH:MM."),
  body("late_after").matches(TIME).withMessage("Late-after time must be HH:MM."),
  body("end_time")
    .matches(TIME).withMessage("End time must be HH:MM.")
    .bail()
    .custom((end, { req }) => {
      const start = normalizeTime(req.body.start_time || "");
      const late = normalizeTime(req.body.late_after || "");
      if (!(start < late && late <= normalizeTime(end))) {
        throw new Error("Times must follow: start < late after <= end.");
      }
      return true;
    }),
];

export const scanRules = [
  body("token")
    .isString().withMessage("Enter the session code.")
    .customSanitizer(cleanCode)
    .isLength({ min: 4, max: 64 }).withMessage("That session code does not look right."),
];

export const manualAttendanceRules = [
  param("sessionId").isInt({ min: 1 }).withMessage("Invalid session."),
  param("userId").isInt({ min: 1 }).withMessage("Invalid student."),
  body("status")
    .isIn(["present", "late", "absent"]).withMessage("Status must be present, late, or absent."),
  body("remarks")
    .optional({ values: "falsy" })
    .isString()
    .trim()
    .isLength({ max: 255 }).withMessage("Remarks must be 255 characters or fewer."),
];
