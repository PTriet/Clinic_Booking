import { getLocalSession } from "../lib/auth";
import logo from "../assets/logo-benh-vien.png";

export default function DoctorTopbar() {
  const session = getLocalSession();
  const firstName = session?.firstName || "Bác sĩ";

  return (
    <header className="topbar">
      <div className="topbar-left">
        <img src={logo} alt="Logo" className="topbar-logo" />
      </div>

      <div className="topbar-center">BẢNG ĐIỀU KHIỂN BÁC SĨ</div>

      <div className="topbar-right">
        <span>Xin chào, {firstName}</span>
        <button className="btn-ghost" type="button">VN</button>
        <button className="btn-ghost" type="button">EN</button>
      </div>
    </header>
  );
}
