// src/lib/adminApi.js
import { apiFetch } from "./api";

export const AdminApi = {
  me: () => apiFetch("/admin/me"),

  createAccount: (payload) =>
    apiFetch("/admin/create-account", {
      method: "POST",
      body: JSON.stringify(payload),
    }),

  getUsers: () => apiFetch("/admin/users"),

  getDoctors: () => apiFetch("/admin/doctors"),

  deleteDoctor: (doctorId) =>
    apiFetch(`/admin/doctors/${doctorId}`, { method: "DELETE" }),

  getWeekSchedules: (start) =>
    apiFetch(`/admin/schedules/week?start=${encodeURIComponent(start)}`),

  randomizeWeekSchedules: (weekStart) =>
    apiFetch("/admin/week-schedules/randomize", {
      method: "POST",
      body: JSON.stringify({ weekStart }),
    }),

  assignShift: ({ weekStart, date, shift, doctorId }) =>
    apiFetch("/admin/schedules/assign-shift", {
      method: "POST",
      body: JSON.stringify({ weekStart, date, shift, doctorId }),
    }),

  saveWeekSchedules: (payload) =>
    apiFetch("/admin/schedules", {
      method: "POST",
      body: JSON.stringify(payload),
    }),
};