// End-to-end check of the whole API. Run on a FRESH database with the server already running:
//   npm run db:init && npm run db:seed && npm run dev      (terminal 1)
//   npm run test:e2e                                        (terminal 2)
// It creates test students and sessions, so do not run it twice on the same database.
import "dotenv/config";
import fs from "node:fs";

const BASE = `http://localhost:${process.env.PORT || 5000}`;
const PNG = Buffer.from("iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNkYPhfDwAChwGA60e6kgAAAABJRU5ErkJggg==", "base64");

let passed = 0;
let failed = 0;
function check(name, ok, extra = "") {
  if (ok) passed += 1;
  else failed += 1;
  console.log(`${ok ? "PASS" : "FAIL"}  ${name} ${ok ? "" : extra}`);
}

const json = (token) => ({ "Content-Type": "application/json", ...(token && { Authorization: `Bearer ${token}` }) });
async function call(path, { method = "GET", token, body } = {}) {
  const response = await fetch(BASE + path, {
    method,
    headers: json(token),
    body: body === undefined ? undefined : JSON.stringify(body),
  });
  return { status: response.status, body: await response.json().catch(() => ({})) };
}
async function login(identifier, password) {
  return (await call("/api/auth/login", { method: "POST", body: { identifier, password } })).body.token;
}

function registration(overrides = {}, { skip = [], type = "image/png" } = {}) {
  const fields = {
    student_id: "1234-00001", last_name: "Alpha", first_name: "Test",
    email: "t1@school.edu", year_level: "2", password: "password123", ...overrides,
  };
  const form = new FormData();
  for (const [key, value] of Object.entries(fields)) if (!skip.includes(key)) form.append(key, value);
  if (!skip.includes("id_photo")) form.append("id_photo", new Blob([PNG], { type }), "id.png");
  if (!skip.includes("selfie")) form.append("selfie", new Blob([PNG], { type }), "me.png");
  return form;
}
const register = (overrides, options) =>
  fetch(`${BASE}/api/auth/register`, { method: "POST", body: registration(overrides, options) }).then(async (r) => ({
    status: r.status,
    body: await r.json(),
  }));

const pendingFiles = () => fs.readdirSync("uploads/pending");
const avatarFiles = () => fs.readdirSync("uploads/avatars");

// ------------------------------------------------------------------ setup
let r = await call("/api/health");
check("health", r.status === 200);
r = await call("/api/sessions");
check("no token -> 401", r.status === 401);

// ------------------------------------------------------------------ registration
r = await register({}, { skip: ["selfie"] });
check("missing selfie -> 400", r.status === 400 && /Selfie/.test(r.body.message), JSON.stringify(r.body));
check("  no leftover files", pendingFiles().length === 0);

r = await register({ year_level: "7" });
check("bad year level -> 400", r.status === 400);
r = await register({ student_id: "2024-0001" });
check("bad student ID format -> 400", r.status === 400 && /ESU-PAGA/.test(r.body.message), JSON.stringify(r.body));
r = await register({ last_name: "" });
check("missing surname -> 400", r.status === 400 && /Surname/.test(r.body.message));
r = await register({}, { type: "application/pdf" });
check("wrong file type -> 400", r.status === 400 && /JPG|PNG/.test(r.body.message));
check("  no leftover files after rejected requests", pendingFiles().length === 0, pendingFiles().join());

r = await register({});
check("register student 1 (short ID format)", r.status === 201, JSON.stringify(r.body));
r = await register({ student_id: "ESU-PAGA-1234-00001", email: "other@school.edu" });
check("same ID with the ESU-PAGA prefix -> 409", r.status === 409, JSON.stringify(r.body));
r = await register({ email: "t1@school.edu", student_id: "1234-00009" });
check("duplicate email -> 409", r.status === 409);
check("  duplicates left no extra files", pendingFiles().length === 2);

// ------------------------------------------------------------------ passwords (no maximum length)
r = await register({ student_id: "1234-00006", email: "t6@school.edu", password: "short" });
check("password shorter than 8 -> 400", r.status === 400 && /at least 8/.test(r.body.message), JSON.stringify(r.body));

const longPassword = "A".repeat(72) + "-ending-one";
r = await register({ student_id: "1234-00006", email: "t6@school.edu", password: longPassword });
check("a 83-character password is accepted", r.status === 201, JSON.stringify(r.body));
r = await call("/api/auth/login", { method: "POST", body: { identifier: "1234-00006", password: longPassword } });
check("  the full long password is recognized (account just waits for approval)", r.status === 403);
r = await call("/api/auth/login", { method: "POST", body: { identifier: "1234-00006", password: "A".repeat(72) + "-ending-two" } });
check("  a different password with the same first 72 characters is refused", r.status === 401);
r = await call("/api/users?status=pending", { token: await login(process.env.ADMIN_USERNAME || "admin", process.env.ADMIN_PASSWORD) });
await call(`/api/users/${r.body.users.find((u) => u.student_id.endsWith("00006")).id}/reject`, {
  method: "POST", token: await login(process.env.ADMIN_USERNAME || "admin", process.env.ADMIN_PASSWORD), body: {},
});

// ------------------------------------------------------------------ login
r = await call("/api/auth/login", { method: "POST", body: { identifier: "ESU-PAGA-1234-00001", password: "password123" } });
check("pending student login (long ID format) -> 403", r.status === 403);
r = await call("/api/auth/login", { method: "POST", body: { identifier: "1234-00001", password: "wrongpass" } });
check("wrong password -> 401", r.status === 401);

const adminToken = await login(process.env.ADMIN_USERNAME || "admin", process.env.ADMIN_PASSWORD);
check("admin login", Boolean(adminToken));

// ------------------------------------------------------------------ approval
r = await call("/api/users?status=pending", { token: adminToken });
check("admin lists pending", r.status === 200 && r.body.users.length === 1 && r.body.users[0].has_id_photo === true);
const student1 = r.body.users[0].id;
check("  full name is built from given name + surname", r.body.users[0].full_name === "Test Alpha", r.body.users[0].full_name);

let raw = await fetch(`${BASE}/api/users/${student1}/photos/id`, { headers: { Authorization: `Bearer ${adminToken}` } });
check("admin views the pending ID photo", raw.status === 200 && (raw.headers.get("content-type") || "").includes("image"));
raw = await fetch(`${BASE}/api/users/${student1}/photos/id`);
check("ID photo without token -> 401", raw.status === 401);
raw = await fetch(`${BASE}/uploads/pending/${pendingFiles()[0]}`);
check("pending folder is NOT public", raw.status === 404);

r = await call(`/api/users/${student1}/approve`, { method: "POST", token: adminToken });
check("approve student 1", r.status === 200);
check("  ID photo deleted, selfie moved to avatars", pendingFiles().length === 0 && avatarFiles().length === 1);
r = await call(`/api/users/${student1}/approve`, { method: "POST", token: adminToken });
check("approve twice -> 400", r.status === 400);

const studentToken = await login("t1@school.edu", "password123");
r = await call("/api/auth/me", { token: studentToken });
check("approved student can log in (email) and has an avatar", r.status === 200 && r.body.user.avatar_url?.startsWith("/uploads/avatars/"));
check("login with the short ID format also works", Boolean(await login("1234-00001", "password123")));
raw = await fetch(BASE + r.body.user.avatar_url);
check("avatar is served", raw.status === 200 && raw.headers.get("cross-origin-resource-policy") === "cross-origin");
r = await call("/api/sessions", { token: studentToken });
check("student blocked from admin routes -> 403", r.status === 403);

// ------------------------------------------------------------------ reject
await register({ student_id: "1234-00002", last_name: "Reject", first_name: "Me", email: "t2@school.edu" });
r = await call("/api/users?status=pending", { token: adminToken });
const rejected = r.body.users[0].id;
r = await call(`/api/users/${rejected}/reject`, { method: "POST", token: adminToken, body: { reason: "Blurry ID" } });
check("reject student", r.status === 200);
check("  photos deleted", pendingFiles().length === 0);
r = await call("/api/users", { token: adminToken });
check("  rejected row removed", !r.body.users.some((u) => u.id === rejected));

// ------------------------------------------------------------------ more students (to test the sorting)
async function addApproved(fields) {
  await register(fields);
  const list = await call("/api/users?status=pending", { token: adminToken });
  const id = list.body.users[0].id;
  await call(`/api/users/${id}/approve`, { method: "POST", token: adminToken });
  return id;
}
const student3 = await addApproved({ student_id: "1234-00003", last_name: "Zulu", first_name: "No Phone", email: "t3@school.edu", year_level: "3" });
await addApproved({ student_id: "1234-00004", last_name: "Beta", first_name: "Bea", email: "t4@school.edu", year_level: "2" });
await addApproved({ student_id: "1234-00005", last_name: "Gamma", first_name: "Gem", email: "t5@school.edu", year_level: "1" });

// ------------------------------------------------------------------ sessions
const manila = new Intl.DateTimeFormat("en-CA", {
  timeZone: "Asia/Manila", year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit", hourCycle: "h23",
}).formatToParts(new Date());
const part = (type) => manila.find((p) => p.type === type).value;
const today = `${part("year")}-${part("month")}-${part("day")}`;
const nowMinutes = Number(part("hour")) * 60 + Number(part("minute"));
const hhmm = (minutes) => {
  const clamped = Math.max(0, Math.min(23 * 60 + 59, minutes));
  return `${String(Math.floor(clamped / 60)).padStart(2, "0")}:${String(clamped % 60).padStart(2, "0")}`;
};
const makeSession = (title, start, late, end, date = today) =>
  call("/api/sessions", {
    method: "POST", token: adminToken,
    body: { title, session_date: date, start_time: start, late_after: late, end_time: end },
  });

r = await makeSession("Bad times", "10:00", "09:00", "11:00");
check("session with out-of-order times -> 400", r.status === 400);
r = await makeSession("Bad date", "08:00", "08:10", "09:00", "2026-13-40");
check("session with impossible date -> 400", r.status === 400);

if (nowMinutes > 90 && nowMinutes < 23 * 60 + 30) {
  r = await makeSession("Open (present)", hhmm(nowMinutes - 30), hhmm(nowMinutes + 20), hhmm(nowMinutes + 60));
  check("create open session", r.status === 201, JSON.stringify(r.body));
  const open = r.body.session;
  check("  session code is 8 typeable characters", /^[A-HJ-NP-Z2-9]{8}$/.test(open.qr_token), open.qr_token);

  const scan = (token, who = studentToken) => call("/api/attendance/scan", { method: "POST", token: who, body: { token } });
  r = await scan(open.qr_token);
  check("scan the code -> present", r.status === 201 && r.body.attendance.status === "present", JSON.stringify(r.body));
  r = await scan(open.qr_token);
  check("scan twice -> 409", r.status === 409);

  const studentToken3 = await login("t3@school.edu", "password123");
  const typed = `${open.qr_token.slice(0, 4)}-${open.qr_token.slice(4)}`.toLowerCase();
  r = await scan(typed, studentToken3);
  check("typed code (lowercase, with a dash) works", r.status === 201, JSON.stringify(r.body));
  r = await call(`/api/attendance/session/${open.id}/student/${student3}`, { method: "DELETE", token: adminToken });
  check("  (clear that record again for the override test)", r.status === 200);

  r = await scan("ZZZZZZZZ");
  check("wrong code -> 404", r.status === 404);
  r = await scan(open.qr_token, adminToken);
  check("admin cannot scan -> 403", r.status === 403);

  r = await makeSession("Late one", hhmm(nowMinutes - 40), hhmm(nowMinutes - 10), hhmm(nowMinutes + 40));
  r = await scan(r.body.session.qr_token);
  check("scan after late-after -> late", r.status === 201 && r.body.attendance.status === "late", JSON.stringify(r.body));

  r = await makeSession("Ended", hhmm(nowMinutes - 90), hhmm(nowMinutes - 80), hhmm(nowMinutes - 30));
  r = await scan(r.body.session.qr_token);
  check("scan after the session ended -> 400", r.status === 400 && /ended/.test(r.body.message));

  r = await makeSession("Another day", "08:00", "08:10", "09:00", "2099-01-01");
  r = await scan(r.body.session.qr_token);
  check("scan on another day -> 400", r.status === 400);

  r = await call(`/api/attendance/session/${open.id}`, { token: adminToken });
  const byId = (id) => r.body.records.find((x) => x.user_id === id);
  check("attendance list: student 1 present, student 3 absent", byId(student1)?.status === "present" && byId(student3)?.status === "absent");
  const order = r.body.records.map((x) => x.last_name || x.full_name);
  check("  sorted by year level, then surname", JSON.stringify(order) === JSON.stringify(["Gamma", "Alpha", "Beta", "Zulu"]), order.join(","));

  r = await call(`/api/attendance/session/${open.id}/student/${student3}`, {
    method: "PUT", token: adminToken, body: { status: "present", remarks: "no phone" },
  });
  check("manual override absent -> present", r.status === 200);
  r = await call(`/api/attendance/session/${open.id}`, { token: adminToken });
  check("  shows method=manual and the remark", byId(student3)?.method === "manual" && byId(student3)?.remarks === "no phone");
  r = await call(`/api/attendance/session/${open.id}/student/${student3}`, { method: "PUT", token: adminToken, body: { status: "nonsense" } });
  check("manual bad status -> 400", r.status === 400);

  raw = await fetch(`${BASE}/api/attendance/session/${open.id}/export`, { headers: { Authorization: `Bearer ${adminToken}` } });
  const bytes = Buffer.from(await raw.arrayBuffer());
  check("docx export downloads a Word file", raw.status === 200 && (raw.headers.get("content-type") || "").includes("wordprocessingml") && bytes.subarray(0, 2).toString() === "PK");
  raw = await fetch(`${BASE}/api/attendance/session/${open.id}/export`, { headers: { Authorization: `Bearer ${studentToken}` } });
  check("docx export is admin only -> 403", raw.status === 403);

  r = await call("/api/attendance/me", { token: studentToken });
  check("student history lists both check-ins", r.status === 200 && r.body.records.length === 2);

  r = await call(`/api/sessions/${open.id}/regenerate-token`, { method: "POST", token: adminToken });
  check("regenerate code", r.status === 200 && r.body.session.qr_token !== open.qr_token && r.body.session.qr_token.length === 8);
  r = await call(`/api/sessions/${open.id}`, {
    method: "PUT", token: adminToken,
    body: { title: "Renamed", session_date: today, start_time: "00:01", late_after: "00:02", end_time: "23:59" },
  });
  check("update session", r.status === 200 && r.body.session.title === "Renamed");
  r = await call(`/api/attendance/session/${open.id}/student/${student3}`, { method: "DELETE", token: adminToken });
  check("clear an attendance record", r.status === 200);
  r = await call(`/api/sessions/${open.id}`, { method: "DELETE", token: adminToken });
  check("delete session", r.status === 200);
} else {
  console.log("(skipping the time-window tests: too close to midnight in Manila)");
}

r = await call("/api/users/stats", { token: adminToken });
check("dashboard stats", r.status === 200 && r.body.stats.students === 4, JSON.stringify(r.body));
r = await call(`/api/users/${student3}`, { method: "DELETE", token: adminToken });
check("remove an approved student", r.status === 200 && avatarFiles().length === 3, `${r.status} ${avatarFiles().length}`);

console.log(`\n${passed} passed, ${failed} failed`);
process.exitCode = failed > 0 ? 1 : 0;
