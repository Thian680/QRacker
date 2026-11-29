// Dates arrive from the API as plain strings: "2026-11-28", "08:30:00", "2026-11-28 13:23:00".

export function formatDate(value) {
  if (!value) return "";
  const [y, m, d] = value.slice(0, 10).split("-").map(Number);
  return new Date(y, m - 1, d).toLocaleDateString("en-PH", { month: "short", day: "numeric", year: "numeric" });
}

export function formatTime(value) {
  if (!value) return "";
  const [h, m] = value.slice(0, 5).split(":").map(Number);
  return `${h % 12 || 12}:${String(m).padStart(2, "0")} ${h >= 12 ? "PM" : "AM"}`;
}

export function formatDateTime(value) {
  if (!value) return "";
  const [date, time] = value.split(" ");
  return `${formatDate(date)}, ${formatTime(time)}`;
}

export function todayISO() {
  const now = new Date();
  const month = String(now.getMonth() + 1).padStart(2, "0");
  const day = String(now.getDate()).padStart(2, "0");
  return `${now.getFullYear()}-${month}-${day}`;
}

export function yearLabel(level) {
  return { 1: "1st year", 2: "2nd year", 3: "3rd year", 4: "4th year" }[level] || "";
}

export function initials(name = "") {
  return name
    .split(" ")
    .filter(Boolean)
    .slice(0, 2)
    .map((word) => word[0].toUpperCase())
    .join("");
}

// "K7M2QXA9" -> "K7M2-QXA9" (easier to read and type)
export function formatCode(code) {
  return code.length === 8 ? `${code.slice(0, 4)}-${code.slice(4)}` : code;
}
