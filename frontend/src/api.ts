import * as SecureStore from "expo-secure-store";
import { Platform } from "react-native";

const BASE = process.env.EXPO_PUBLIC_BACKEND_URL || "";

const TOKEN_KEY = "classhub_token";
const USER_KEY = "classhub_user";
const ROLE_KEY = "classhub_role";

async function storeGet(key: string): Promise<string | null> {
  if (Platform.OS === "web") {
    try {
      return typeof window !== "undefined" ? window.localStorage.getItem(key) : null;
    } catch {
      return null;
    }
  }
  return await SecureStore.getItemAsync(key);
}

async function storeSet(key: string, value: string): Promise<void> {
  if (Platform.OS === "web") {
    try {
      window.localStorage.setItem(key, value);
    } catch {}
    return;
  }
  await SecureStore.setItemAsync(key, value);
}

async function storeDel(key: string): Promise<void> {
  if (Platform.OS === "web") {
    try {
      window.localStorage.removeItem(key);
    } catch {}
    return;
  }
  await SecureStore.deleteItemAsync(key);
}

export async function getToken() {
  return await storeGet(TOKEN_KEY);
}
export async function getRole() {
  return await storeGet(ROLE_KEY);
}
export async function getStoredUser() {
  const raw = await storeGet(USER_KEY);
  return raw ? JSON.parse(raw) : null;
}

async function request<T = any>(
  path: string,
  opts: { method?: string; body?: any; auth?: boolean } = {}
): Promise<T> {
  const { method = "GET", body, auth = true } = opts;
  const headers: Record<string, string> = { "Content-Type": "application/json" };
  if (auth) {
    const t = await getToken();
    if (t) headers.Authorization = `Bearer ${t}`;
  }
  const res = await fetch(`${BASE}/api${path}`, {
    method,
    headers,
    body: body ? JSON.stringify(body) : undefined,
  });
  const text = await res.text();
  let data: any;
  try {
    data = text ? JSON.parse(text) : null;
  } catch {
    data = text;
  }
  if (!res.ok) {
    const msg = (data && (data.detail || data.message)) || `HTTP ${res.status}`;
    throw new Error(typeof msg === "string" ? msg : JSON.stringify(msg));
  }
  return data as T;
}

export const api = {
  loginStudent: (student_id: string, password: string) =>
    request("/auth/student/login", { method: "POST", body: { student_id, password }, auth: false }),
  loginAdmin: (username: string, password: string) =>
    request("/auth/admin/login", { method: "POST", body: { username, password }, auth: false }),
  me: () => request("/auth/me"),
  registerPush: (body: { user_id: string; platform: string; device_token: string }) =>
    request("/register-push", { method: "POST", body, auth: false }),

  // Students
  listStudents: (q?: string) => request(`/students${q ? `?q=${encodeURIComponent(q)}` : ""}`),
  createStudent: (body: any) => request("/students", { method: "POST", body }),
  updateStudent: (student_id: string, body: any) =>
    request(`/students/${student_id}`, { method: "PUT", body }),
  deleteStudent: (student_id: string) => request(`/students/${student_id}`, { method: "DELETE" }),

  // Teachers
  listTeachers: () => request("/teachers"),
  createTeacher: (body: any) => request("/teachers", { method: "POST", body }),
  deleteTeacher: (id: string) => request(`/teachers/${id}`, { method: "DELETE" }),

  // Notices
  listNotices: () => request("/notices"),
  createNotice: (body: any) => request("/notices", { method: "POST", body }),
  deleteNotice: (id: string) => request(`/notices/${id}`, { method: "DELETE" }),

  // Notes
  listNotes: () => request("/notes"),
  getNote: (id: string) => request(`/notes/${id}`),
  createNote: (body: any) => request("/notes", { method: "POST", body }),
  deleteNote: (id: string) => request(`/notes/${id}`, { method: "DELETE" }),

  // Events
  listEvents: () => request("/events"),
  createEvent: (body: any) => request("/events", { method: "POST", body }),
  deleteEvent: (id: string) => request(`/events/${id}`, { method: "DELETE" }),

  // Timetable
  listTimetable: () => request("/timetable"),
  createTimetable: (body: any) => request("/timetable", { method: "POST", body }),
  deleteTimetable: (id: string) => request(`/timetable/${id}`, { method: "DELETE" }),

  // Assignments
  listAssignments: () => request("/assignments"),
  createAssignment: (body: any) => request("/assignments", { method: "POST", body }),
  deleteAssignment: (id: string) => request(`/assignments/${id}`, { method: "DELETE" }),

  // Exams
  listExams: () => request("/exams"),
  createExam: (body: any) => request("/exams", { method: "POST", body }),
  deleteExam: (id: string) => request(`/exams/${id}`, { method: "DELETE" }),

  // Attendance
  markAttendance: (body: any) => request("/attendance", { method: "POST", body }),
  markAttendanceBulk: (body: { subject: string; date: string; entries: { student_id: string; present: boolean }[] }) =>
    request("/attendance/bulk", { method: "POST", body }),
  attendanceSummary: (student_id?: string) =>
    request(`/attendance/summary${student_id ? `?student_id=${student_id}` : ""}`),
  toggleCR: (student_id: string, body: { is_cr: boolean; cr_role?: string | null }) =>
    request(`/students/${student_id}/cr`, { method: "PUT", body }),

  // Results
  listResults: () => request("/results"),
  createResult: (body: any) => request("/results", { method: "POST", body }),
  deleteResult: (id: string) => request(`/results/${id}`, { method: "DELETE" }),

  adminStats: () => request("/admin/stats"),
};

export async function saveSession(token: string, role: string, user: any) {
  await storeSet(TOKEN_KEY, token);
  await storeSet(ROLE_KEY, role);
  await storeSet(USER_KEY, JSON.stringify(user));
}

export async function clearSession() {
  await storeDel(TOKEN_KEY);
  await storeDel(ROLE_KEY);
  await storeDel(USER_KEY);
}
