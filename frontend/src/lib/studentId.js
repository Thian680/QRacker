export const STUDENT_ID_EXAMPLE = "e.g. ESU-PAGA-xxxx-xxxxx";

export function isValidStudentId(text) {
  return /^(ESU-PAGA-)?\d{4}-\d{5}$/i.test(text.trim());
}
