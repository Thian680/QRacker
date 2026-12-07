const API_URL = (import.meta.env.VITE_API_URL || "http://localhost:5000").replace(/\/$/, "");
const TOKEN_KEY = "qracker_token";
const SERVER_ERROR = "Server error. Please try again later.";

export const tokenStore = {
  get() {
    try {
      return localStorage.getItem(TOKEN_KEY);
    } catch {
      return null;
    }
  },
  set(token) {
    try {
      localStorage.setItem(TOKEN_KEY, token);
    } catch {
      /* storage unavailable: the user will just have to log in again */
    }
  },
  clear() {
    try {
      localStorage.removeItem(TOKEN_KEY);
    } catch {
      /* ignoreeeeeeeeeeeee */
    }
  },
};

let onUnauthorized = null;
export function setUnauthorizedHandler(handler) {
  onUnauthorized = handler;
}

// Avatar paths from the API look like "/uploads/avatars/abc.jpg".
export function assetUrl(path) {
  return path ? `${API_URL}${path}` : null;
}

function query(params = {}) {
  const search = new URLSearchParams();
  for (const [key, value] of Object.entries(params)) {
    if (value !== undefined && value !== null && value !== "") search.set(key, value);
  }
  const text = search.toString();
  return text ? `?${text}` : "";
}

async function request(endpoint, { method = "GET", body, auth = true } = {}) {
  const headers = {};
  const token = tokenStore.get();
  if (auth && token) headers.Authorization = `Bearer ${token}`;

  let payload;
  if (body instanceof FormData) {
    payload = body; // the browser sets the multipart Content-Type itself
  } else if (body !== undefined) {
    headers["Content-Type"] = "application/json";
    payload = JSON.stringify(body);
  }

  let response;
  try {
    response = await fetch(`${API_URL}${endpoint}`, { method, headers, body: payload });
  } catch {
    throw new Error(SERVER_ERROR);
  }

  const data = await response.json().catch(() => ({}));

  if (!response.ok) {
    if (response.status === 401 && auth && token && onUnauthorized) onUnauthorized();
    const error = new Error(data.message || SERVER_ERROR);
    error.status = response.status;
    throw error;
  }
  return data;
}


async function requestBlob(endpoint) {
  const response = await fetch(`${API_URL}${endpoint}`, {
    headers: { Authorization: `Bearer ${tokenStore.get()}` },
  });
  if (!response.ok) throw new Error("Could not download the file.");
  return response.blob();
}

export const api = {
  // Auth
  login: (identifier, password) =>
    request("/api/auth/login", { method: "POST", body: { identifier, password }, auth: false }),
  register: (formData) => request("/api/auth/register", { method: "POST", body: formData, auth: false }),
  me: () => request("/api/auth/me"),

  // Account (any logged-in user)
  changePassword: (current_password, new_password) =>
    request("/api/auth/change-password", { method: "POST", body: { current_password, new_password } }),
  changeEmail: (email, current_password) =>
    request("/api/auth/email", { method: "PUT", body: { email, current_password } }),

  // Students (admin)
  stats: () => request("/api/users/stats"),
  listUsers: (params) => request(`/api/users${query(params)}`),
  userPhotoUrl: async (id, type) => URL.createObjectURL(await requestBlob(`/api/users/${id}/photos/${type}`)),
  updateUser: (id, fields) => request(`/api/users/${id}`, { method: "PUT", body: fields }),
  approveUser: (id) => request(`/api/users/${id}/approve`, { method: "POST" }),
  rejectUser: (id, reason) => request(`/api/users/${id}/reject`, { method: "POST", body: { reason } }),
  removeUser: (id) => request(`/api/users/${id}`, { method: "DELETE" }),

  // Sessions (admin)
  listSessions: () => request("/api/sessions"),
  createSession: (session) => request("/api/sessions", { method: "POST", body: session }),
  updateSession: (id, session) => request(`/api/sessions/${id}`, { method: "PUT", body: session }),
  regenerateToken: (id) => request(`/api/sessions/${id}/regenerate-token`, { method: "POST" }),
  deleteSession: (id) => request(`/api/sessions/${id}`, { method: "DELETE" }),

  // Attendance
  scan: (token) => request("/api/attendance/scan", { method: "POST", body: { token } }),
  myAttendance: () => request("/api/attendance/me"),
  todaySessions: () => request("/api/attendance/today-sessions"),
  sessionAttendance: (sessionId) => request(`/api/attendance/session/${sessionId}`),
  downloadAttendance: (sessionId) => requestBlob(`/api/attendance/session/${sessionId}/export`),
  setAttendance: (sessionId, userId, status, remarks) =>
    request(`/api/attendance/session/${sessionId}/student/${userId}`, {
      method: "PUT",
      body: { status, remarks },
    }),
  clearAttendance: (sessionId, userId) =>
    request(`/api/attendance/session/${sessionId}/student/${userId}`, { method: "DELETE" }),
};
