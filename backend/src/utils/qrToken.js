import { randomInt } from "node:crypto";

// No 0/O or 1/I/L, so the code is easy to read out loud and type by hand.
const ALPHABET = "ABCDEFGHJKMNPQRSTUVWXYZ23456789";

// The session code is what the QR code contains AND what students can type if they have no camera.
export function generateSessionCode() {
  let code = "";
  for (let i = 0; i < 8; i += 1) code += ALPHABET[randomInt(ALPHABET.length)];
  return code;
}

// Students may type "k7m2 9qxa" or "K7M2-9QXA": drop spaces and dashes.
export function cleanCode(input) {
  return String(input ?? "").replace(/[\s-]/g, "");
}
