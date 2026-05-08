import { apiFetch } from "./api";

export const DoctorApi = {
  myAppointments: () => apiFetch("/doctor/appointments"),

  confirmAppointment: (id) =>
    apiFetch(`/doctor/appointments/${id}/confirm`, { method: "POST" }),

  cancelAppointment: (id) =>
    apiFetch(`/doctor/appointments/${id}/cancel`, { method: "POST" }),

  savePatientNote: (payload) =>
    apiFetch("/doctor/patient-notes", {
      method: "POST",
      body: JSON.stringify(payload),
    }),

  searchPatients: (q) =>
    apiFetch(`/doctor/patients/search?q=${encodeURIComponent(q)}`),

  myWeekSchedule: (weekStart) =>
    apiFetch(`/doctor/week-schedule?weekStart=${encodeURIComponent(weekStart)}`),
};
