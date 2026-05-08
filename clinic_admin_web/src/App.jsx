import { BrowserRouter, Routes, Route, Navigate } from "react-router-dom";

import AdminLayout from "./layouts/AdminLayout";
import DoctorLayout from "./layouts/DoctorLayout";

import LoginPage from "./pages/auth/LoginPage";
import ForgotPasswordPage from "./pages/auth/ForgotPasswordPage";

import UsersPage from "./pages/UsersPage";
import DoctorsPage from "./pages/DoctorsPage";
import SchedulesPage from "./pages/SchedulesPage";

import CreateAccountPage from "./pages/admin/CreateAccountPage";
import ProfilePage from "./pages/admin/ProfilePage";

import AppointmentsPage from "./pages/doctor/AppointmentsPage";
import PatientNotesPage from "./pages/doctor/PatientNotesPage";
import DoctorProfilePage from "./pages/doctor/DoctorProfilePage";
import MySchedulePage from "./pages/doctor/MySchedulePage";

import "./styles/admin.css";
import "./App.css";

export default function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/login" element={<LoginPage />} />
        <Route path="/forgot-password" element={<ForgotPasswordPage />} />

        <Route element={<AdminLayout />}>
          <Route path="/users" element={<UsersPage />} />
          <Route path="/doctors" element={<DoctorsPage />} />
          <Route path="/schedules" element={<SchedulesPage />} />
          <Route path="/admin/create-account" element={<CreateAccountPage />} />
          <Route path="/admin/profile" element={<ProfilePage />} />
        </Route>

        <Route element={<DoctorLayout />}>
          <Route path="/doctor/appointments" element={<AppointmentsPage />} />
          <Route path="/doctor/patient-notes" element={<PatientNotesPage />} />
          <Route path="/doctor/profile" element={<DoctorProfilePage />} />
          <Route path="/doctor/my-schedule" element={<MySchedulePage />} />
        </Route>

        <Route path="*" element={<Navigate to="/login" replace />} />
      </Routes>
    </BrowserRouter>
  );
}
