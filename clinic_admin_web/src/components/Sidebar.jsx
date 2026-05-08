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

export default function Sidebar() {
  const nav = useNavigate();
  const session = getLocalSession();

  const displayName =
    `${session?.lastName || ""} ${session?.middleName || ""} ${session?.firstName || ""}`
      .replace(/\s+/g, " ")
      .trim() || "Admin";

  const avatarLetter = (session?.firstName?.[0] || "A").toUpperCase();

  return (
    <aside className="sidebar">
      {/* bỏ logo khỏi sidebar */}

      <nav className="sidebar-nav">
        <NavLink to="/users" className="nav-item">Quản lý người dùng</NavLink>
        <NavLink to="/doctors" className="nav-item">Quản lý bác sĩ</NavLink>
        <NavLink to="/schedules" className="nav-item">Kế hoạch khám</NavLink>
        <NavLink to="/admin/create-account" className="nav-item">Tạo tài khoản</NavLink>
      </nav>

      <div className="sidebar-spacer" />

      <div className="profile-card">
        <div className="profile-avatar">{avatarLetter}</div>

        <div className="profile-name">{displayName}</div>
        <div className="profile-email">{maskEmail(session?.email || "")}</div>

        <button
          className="btn-outline"
          type="button"
          onClick={() => nav("/admin/profile")}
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
