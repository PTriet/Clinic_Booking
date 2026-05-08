import { Outlet, Navigate } from "react-router-dom";
import DoctorSidebar from "../components/DoctorSidebar";
import DoctorTopbar from "../components/DoctorTopbar";
import { getLocalSession } from "../lib/auth";

export default function DoctorLayout() {
  const s = getLocalSession();
  if (!s) return <Navigate to="/login" replace />;
  if (s.role !== "doctor") return <Navigate to="/login" replace />;

  return (
    <div className="admin-root">
      <DoctorTopbar />

      <div className="admin-body">
        <DoctorSidebar />

        <main className="admin-content">
          <div className="container">
            <Outlet />
          </div>
        </main>
      </div>
    </div>
  );
}
