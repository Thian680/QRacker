// Student IDs look like ESU-PAGA-1234-12345. Students may leave out the "ESU-PAGA-" part.
// (The backend checks this again. This copy only gives instant feedback on the form.)
export const STUDENT_ID_EXAMPLE = "e.g. ESU-PAGA-xxxx-xxxxx";

export function isValidStudentId(text) {
  return /^(ESU-PAGA-)?\d{4}-\d{5}$/i.test(text.trim());
}
