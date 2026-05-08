import { useMemo, useState } from "react";
import { AdminApi } from "../../lib/adminApi";

import Visibility from "@mui/icons-material/Visibility";
import VisibilityOff from "@mui/icons-material/VisibilityOff";

const SPECIALTIES = [
  "Cơ xương khớp","Thần kinh","Tiêu hoá","Tim mạch","Tai Mũi Họng","Cột sống",
  "Y học cổ truyền","Châm cứu","Sản - Phụ khoa","Da liễu","Nhi khoa","Nội tổng quát",
  "Răng - Hàm - Mặt","Mắt","Tâm lý","Khác",
];

export default function CreateAccountPage() {
  const [firstName, setFirstName] = useState("");
  const [middleName, setMiddleName] = useState("");
  const [lastName, setLastName] = useState("");

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");

  const [showPassword, setShowPassword] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);

  const [role, setRole] = useState("doctor");
  const [gender, setGender] = useState("male");
  const [doctorId, setDoctorId] = useState("");

  const [specialty, setSpecialty] = useState(SPECIALTIES[0]);
  const [specialtyOther, setSpecialtyOther] = useState("");

  const [saving, setSaving] = useState(false);
  const [err, setErr] = useState("");
  const [info, setInfo] = useState("");

  const finalSpecialty = useMemo(() => {
    if (role !== "doctor") return "";
    if (specialty !== "Khác") return specialty;
    return specialtyOther.trim();
  }, [role, specialty, specialtyOther]);

  async function handleSubmit(e) {
    e.preventDefault();
    setErr("");
    setInfo("");

    if (!lastName.trim() || !firstName.trim())
      return setErr("Vui lòng nhập ít nhất Họ và Tên.");
    if (!email.trim()) return setErr("Vui lòng nhập Email.");
    if (password.length < 6)
      return setErr("Mật khẩu tối thiểu 6 ký tự.");
    if (password !== confirm)
      return setErr("Mật khẩu nhập lại không khớp.");

    if (role === "doctor") {
      if (!finalSpecialty)
        return setErr("Vui lòng chọn/nhập chuyên khoa.");
      if (doctorId.trim() && !/^\d+$/.test(doctorId.trim())) {
        return setErr("Doctor ID chỉ được là số (vd: 101, 102).");
      }
    }

    setSaving(true);
    try {
      await AdminApi.createAccount({
        email: email.trim(),
        password,
        role,
        firstName: firstName.trim(),
        middleName: middleName.trim(),
        lastName: lastName.trim(),
        specialty: role === "doctor" ? finalSpecialty : "",
        gender: role === "doctor" ? gender : "",
        doctorId: role === "doctor" ? doctorId.trim() : "",
      });

      setInfo(
        "Đã gửi mail xác thực, vui lòng kiểm tra hộp thư (Spam nếu không thấy)."
      );

      setPassword("");
      setConfirm("");
      setDoctorId("");
    } catch (e2) {
      const msg = e2?.message || "Tạo tài khoản thất bại.";
      if (msg.includes("EMAIL_ALREADY_EXISTS"))
        setErr("Email đã tồn tại.");
      else if (msg.includes("DOCTOR_ID_ALREADY_EXISTS"))
        setErr("Doctor ID đã tồn tại.");
      else setErr(msg);
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="card">
      <h2 className="page-title">TẠO TÀI KHOẢN</h2>

      <form className="form-grid" onSubmit={handleSubmit}>
        <input placeholder="Họ" value={lastName} onChange={(e) => setLastName(e.target.value)} />
        <input placeholder="Họ đệm" value={middleName} onChange={(e) => setMiddleName(e.target.value)} />
        <input placeholder="Tên" value={firstName} onChange={(e) => setFirstName(e.target.value)} />

        <input placeholder="Email" value={email} onChange={(e) => setEmail(e.target.value)} />

        <div className="pw-wrap">
          <input
            className="pw-input"
            type={showPassword ? "text" : "password"}
            placeholder="Mật khẩu"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
          />
          <button type="button" className="pw-toggle" onClick={() => setShowPassword(v => !v)}>
            {showPassword ? <VisibilityOff /> : <Visibility />}
          </button>
        </div>

        <div className="pw-wrap">
          <input
            className="pw-input"
            type={showConfirm ? "text" : "password"}
            placeholder="Nhập lại mật khẩu"
            value={confirm}
            onChange={(e) => setConfirm(e.target.value)}
          />
          <button type="button" className="pw-toggle" onClick={() => setShowConfirm(v => !v)}>
            {showConfirm ? <VisibilityOff /> : <Visibility />}
          </button>
        </div>

        <select value={role} onChange={(e) => setRole(e.target.value)}>
          <option value="doctor">Bác sĩ</option>
          <option value="admin">Admin</option>
        </select>

        {role === "doctor" && (
          <>
            <input
              placeholder="Doctor ID (bỏ trống để auto)"
              value={doctorId}
              onChange={(e) => setDoctorId(e.target.value)}
            />

            <select value={gender} onChange={(e) => setGender(e.target.value)}>
              <option value="male">Nam</option>
              <option value="female">Nữ</option>
            </select>

            <select value={specialty} onChange={(e) => setSpecialty(e.target.value)}>
              {SPECIALTIES.map((s) => (
                <option key={s} value={s}>{s}</option>
              ))}
            </select>

            {specialty === "Khác" && (
              <input
                placeholder="Nhập chuyên khoa khác..."
                value={specialtyOther}
                onChange={(e) => setSpecialtyOther(e.target.value)}
              />
            )}
          </>
        )}

        {err && <p className="error" style={{ gridColumn: "1 / -1" }}>{err}</p>}
        {info && <p style={{ gridColumn: "1 / -1", color: "#0a7", fontSize: 13 }}>{info}</p>}

        <button className="btn-primary" type="submit" disabled={saving}>
          {saving ? "Đang tạo..." : "Tạo tài khoản"}
        </button>
      </form>
    </div>
  );
}
