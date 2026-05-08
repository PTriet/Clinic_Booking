import { NavLink, useNavigate } from "react-router-dom";
import { getLocalSession, logout } from "../lib/auth";

function maskEmail(email = "") {
  const [name, domain] = email.split("@");
  if (!domain) return email;
  const first = name.slice(0, 1);
  const last2 = name.slice(-2);
  const stars = "*".repeat(Math.max(0, name.length - 3));
  return `${first}${stars}${last2}@${domain}`;
}

export default function DoctorSidebar() {
  const nav = useNavigate();
  const session = getLocalSession();

  const displayName =
    `${session?.lastName || ""} ${session?.middleName || ""} ${session?.firstName || ""}`
      .replace(/\s+/g, " ")
      .trim() || "Bác sĩ";

  const avatarLetter = (session?.firstName?.[0] || "B").toUpperCase();

  return (
    <aside className="sidebar">
      <nav className="sidebar-nav">
        <NavLink to="/doctor/appointments" className="nav-item">
          Lịch đã đặt
        </NavLink>

        <NavLink to="/doctor/patient-notes" className="nav-item">
          Ghi chú bệnh nhân
        </NavLink>

        <NavLink to="/doctor/my-schedule" className="nav-item">
          Lịch làm việc
        </NavLink>
      </nav>

      <div className="sidebar-spacer" />

      <div className="profile-card">
        <div className="profile-avatar">{avatarLetter}</div>
        <div className="profile-name">{displayName}</div>
        <div className="profile-email">{maskEmail(session?.email || "")}</div>

        <button
          className="btn-outline"
          type="button"
          onClick={() => nav("/doctor/profile")}
        >
          Chỉnh sửa
        </button>

        <button
          className="btn-danger"
          type="button"
          onClick={async () => {
            await logout();
            nav("/login");
          }}
        >
          Đăng xuất
        </button>
      </div>
    </aside>
  );
}
