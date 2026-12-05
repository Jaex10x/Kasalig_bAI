// Shared HTTP + validation helpers for the account feature (register / login).

const API_BASE_URL = import.meta.env.VITE_API_BASE_URL ?? 'http://localhost:8080';

// Account routes of the Spring backend (StudentController / TeacherController / AdminController).
// The server's address comes from VITE_API_BASE_URL; see .env.example.
export const AUTH_ENDPOINTS = {
  registerStudent: '/api/student/postStudent',
  studentLogin: '/api/student/login',
  teacherLogin: '/api/teacher/login',
  // There is no admin sign-up: the backend creates the first admin from ADMIN_EMAIL / ADMIN_PASSWORD.
  adminLogin: '/api/admin/login',
  // Needs the login token: who the token belongs to (used to check a saved session on page load).
  me: '/api/auth/me',
  // Needs the login token: sets or removes the signed-in account's profile photo.
  avatar: '/api/auth/avatar',
  updateStudent: (id) => `/api/student/updateStudent?studentId=${encodeURIComponent(id)}`,
  updateTeacher: (id) => `/api/teacher/updateTeacher?teacherId=${encodeURIComponent(id)}`,
};

export const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
export const STUDENT_ID_PATTERN = /^\d{2,4}-\d{3,6}(-\d{1,4})?$/;
export const MIN_PASSWORD_LENGTH = 8;
/** BCrypt on the backend reads only the first 72 bytes, so the server refuses anything longer. */
export const MAX_PASSWORD_BYTES = 72;

/**
 * What a new password needs. The backend (PasswordHasher.java) checks the same rules, so keep the
 * two in step. Logging in never checks them, so accounts made before a rule changed still work.
 */
export const PASSWORD_RULES = [
  { id: 'length', label: `At least ${MIN_PASSWORD_LENGTH} characters`, test: (p) => p.length >= MIN_PASSWORD_LENGTH },
  { id: 'upper', label: 'An uppercase letter (A–Z)', test: (p) => /[A-Z]/.test(p) },
  { id: 'lower', label: 'A lowercase letter (a–z)', test: (p) => /[a-z]/.test(p) },
  { id: 'number', label: 'A number (0–9)', test: (p) => /\d/.test(p) },
];

export const PASSWORD_HINT = `At least ${MIN_PASSWORD_LENGTH} characters, with an uppercase letter, a lowercase letter and a number.`;

/** The first thing wrong with a new password, or null when it meets every rule. */
export function passwordProblem(password) {
  if (!password) return 'Please create a password.';
  if (new TextEncoder().encode(password).length > MAX_PASSWORD_BYTES) {
    return `Password must be at most ${MAX_PASSWORD_BYTES} characters.`;
  }
  const missing = PASSWORD_RULES.filter((rule) => !rule.test(password));
  if (missing.length === 0) return null;
  if (missing.length === 1 && missing[0].id === 'length') {
    return `Password must be at least ${MIN_PASSWORD_LENGTH} characters.`;
  }
  return `Password needs: ${missing.map((rule) => rule.label.replace(/ \(.*\)$/, '').toLowerCase()).join(', ')}.`;
}

/**
 * A random starting password that always meets PASSWORD_RULES: at least one uppercase letter,
 * lowercase letter and number, and no look-alike characters (no 0/O, 1/l/I).
 */
export function generatePassword(length = 12) {
  const upper = 'ABCDEFGHJKLMNPQRSTUVWXYZ';
  const lower = 'abcdefghijkmnpqrstuvwxyz';
  const digits = '23456789';
  const all = upper + lower + digits;
  const size = Math.max(length, MIN_PASSWORD_LENGTH);
  const random = (n) => {
    // Rejection sampling, so every character is equally likely.
    const limit = Math.floor(0x100000000 / n) * n;
    const buf = new Uint32Array(1);
    do window.crypto.getRandomValues(buf); while (buf[0] >= limit);
    return buf[0] % n;
  };
  const pick = (set) => set[random(set.length)];

  const chars = [pick(upper), pick(lower), pick(digits)];
  while (chars.length < size) chars.push(pick(all));
  // Shuffle so the guaranteed characters are not always first.
  for (let i = chars.length - 1; i > 0; i -= 1) {
    const j = random(i + 1);
    [chars[i], chars[j]] = [chars[j], chars[i]];
  }
  return chars.join('');
}

export class ApiError extends Error {
  constructor(message, status) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
  }
}

async function readErrorMessage(response) {
  try {
    const data = await response.json();
    return data?.message || data?.error || null;
  } catch {
    return null;
  }
}

/**
 * Send a request and return the parsed JSON response (or null for empty bodies).
 * With a token, sends "Authorization: Bearer <token>" so the backend knows who is calling.
 * Throws ApiError with a user-friendly message on network or HTTP failure.
 */
export async function requestJson(method, path, { body, token } = {}) {
  const response = await send(method, path, { body, token });
  return response.json().catch(() => null);
}

/**
 * Downloads a file (e.g. a PDF from the resource library) with the login token and returns it as
 * a Blob. Same errors as requestJson.
 */
export async function requestBlob(path, { token } = {}) {
  const response = await send('GET', path, { token });
  return response.blob();
}

/**
 * The shared fetch: a FormData body (a file upload) is sent as multipart, letting the browser set
 * its boundary; anything else as JSON.
 */
async function send(method, path, { body, token } = {}) {
  const isForm = typeof FormData !== 'undefined' && body instanceof FormData;
  const headers = {};
  if (body !== undefined && !isForm) headers['Content-Type'] = 'application/json';
  if (token) headers.Authorization = `Bearer ${token}`;

  let response;
  try {
    response = await fetch(`${API_BASE_URL}${path}`, {
      method,
      headers,
      body: body === undefined ? undefined : isForm ? body : JSON.stringify(body),
    });
  } catch {
    throw new ApiError(
      'Unable to reach the server. Please check your connection and try again.',
      0
    );
  }

  if (!response.ok) {
    const message = await readErrorMessage(response);
    throw new ApiError(
      message || `Request failed (${response.status}). Please try again.`,
      response.status
    );
  }
  return response;
}

/** POST a JSON body. Sign-up and login need no token; pass one for anything else. */
export const postJson = (path, body, token) => requestJson('POST', path, { body, token });
