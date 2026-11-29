// Student IDs look like ESU-PAGA-1234-12345, but students may leave out the "ESU-PAGA-" part.
const PATTERN = /^(?:ESU-PAGA-)?(\d{4})-(\d{5})$/;

// Returns the full form ("ESU-PAGA-1234-12345"), or null if the text is not a student ID.
export function normalizeStudentId(input) {
  const text = String(input ?? "").toUpperCase().replace(/\s+/g, "");
  const match = PATTERN.exec(text);
  return match ? `ESU-PAGA-${match[1]}-${match[2]}` : null;
}
