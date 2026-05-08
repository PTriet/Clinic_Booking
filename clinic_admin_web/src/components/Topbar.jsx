import { getLocalSession } from "../lib/auth";
import logo from "../assets/logo-benh-vien.png";

export default function Topbar() {
  const session = getLocalSession();
  const firstName = session?.firstName || "Admin";

  return (
    <header className="topbar">
      <div className="topbar-left">
        <img src={logo} alt="Logo" className="topbar-logo" />
      </div>

      <div className="topbar-center">BẢNG ĐIỀU KHIỂN ADMIN</div>

      <div className="topbar-right">
        <span>Xin chào, {firstName}</span>
        <button className="btn-ghost" type="button">VN</button>
        <button className="btn-ghost" type="button">EN</button>
      </div>
    </header>
  );
}
