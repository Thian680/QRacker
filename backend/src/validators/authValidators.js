import { body } from "express-validator";
import { normalizeStudentId } from "../utils/studentId.js";

// "juan   dela  cruz " -> "juan dela cruz"
const tidy = (value) => String(value ?? "").trim().replace(/\s+/g, " ");

export const registerRules = [
  body("student_id")
    .customSanitizer((value) => normalizeStudentId(value) ?? "")
    .notEmpty().withMessage("Student ID must look like ESU-PAGA-1234-12345 or 1234-12345."),
  body("last_name")
    .customSanitizer(tidy)
    .notEmpty().withMessage("Surname is required.")
    .isLength({ max: 60 }).withMessage("Surname is too long."),
  body("first_name")
    .customSanitizer(tidy)
    .notEmpty().withMessage("Given name is required.")
    .isLength({ max: 80 }).withMessage("Given name is too long."),
  body("email")
    .trim()
    .toLowerCase()
    .isEmail().withMessage("Enter a valid email address.")
    .isLength({ max: 100 }).withMessage("Email is too long."),
  body("year_level")
    .isInt({ min: 1, max: 4 }).withMessage("Year level must be 1 to 4.")
    .toInt(),
  body("password")
    .isLength({ min: 8, max: 72 }).withMessage("Password must be 8 to 72 characters."),
  body("id_photo").custom((value, { req }) => {
    if (!req.files?.id_photo?.[0]) throw new Error("ID photo is required.");
    return true;
  }),
  body("selfie").custom((value, { req }) => {
    if (!req.files?.selfie?.[0]) throw new Error("Selfie is required.");
    return true;
  }),
];

export const loginRules = [
  body("identifier")
    .trim()
    .notEmpty().withMessage("Enter your student ID or email.")
    .isLength({ max: 100 }).withMessage("Student ID or email is too long."),
  body("password")
    .isString().withMessage("Enter your password.")
    .isLength({ min: 1, max: 200 }).withMessage("Enter your password."),
];
