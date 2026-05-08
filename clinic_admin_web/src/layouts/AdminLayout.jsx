import { Outlet, Navigate } from "react-router-dom";
import Sidebar from "../components/Sidebar";
import Topbar from "../components/Topbar";
import { isAuthedAdmin } from "../lib/auth";

export default function AdminLayout() {
  if (!isAuthedAdmin()) return <Navigate to="/login" replace />;

  return (
    <div className="admin-root">
      <Topbar />

      <div className="admin-body">
        <Sidebar />

        <main className="admin-content">
          <div className="container">
            <Outlet />
          </div>
        </main>
      </div>
    </div>
  );
}