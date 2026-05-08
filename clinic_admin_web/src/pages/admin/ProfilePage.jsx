import { useMemo, useState } from "react";
import { getLocalSession, updateMyProfile } from "../../lib/auth";
import { sendPasswordResetEmail } from "firebase/auth";
import { auth } from "../../lib/firebase";

export default function ProfilePage() {
  const session = useMemo(() => getLocalSession(), []);

  const [lastName, setLastName] = useState(session?.lastName || "");
  const [middleName, setMiddleName] = useState(session?.middleName || "");
  const [firstName, setFirstName] = useState(session?.firstName || "");

  const [dob, setDob] = useState(session?.dob || "");
  const [phone, setPhone] = useState(session?.phone || "");
  const [address, setAddress] = useState(session?.address || "");

  const [msg, setMsg] = useState("");
  const [err, setErr] = useState("");
  const [saving, setSaving] = useState(false);

  const [pwMsg, setPwMsg] = useState("");
  const [pwErr, setPwErr] = useState("");
  const [pwSending, setPwSending] = useState(false);

  const fullName = `${lastName} ${middleName} ${firstName}`.replace(/\s+/g, " ").trim();
  const avatarLetter = (firstName?.trim()?.[0] || "A").toUpperCase();

  async function handleSave(e) {
    e.preventDefault();
    setMsg("");
    setErr("");

    if (!firstName.trim()) return setErr("Tên không được để trống.");

    setSaving(true);
    try {
      await updateMyProfile({
        lastName: lastName.trim(),
        middleName: middleName.trim(),
        firstName: firstName.trim(),
        dob,
        phone,
        address,
      });
      setMsg("Đã cập nhật thông tin.");
    } catch (e2) {
      setErr(e2?.message || "Không cập nhật được");
    } finally {
      setSaving(false);
    }
  }

  async function handleChangePassword() {
    setPwMsg("");
    setPwErr("");

    const email = session?.email || auth.currentUser?.email || "";
    if (!email) return setPwErr("Không tìm thấy email của tài khoản.");

    setPwSending(true);
    try {
      await sendPasswordResetEmail(auth, email);
      setPwMsg("Đã gửi email đổi mật khẩu. Vui lòng kiểm tra hộp thư (Spam nếu không thấy).");
    } catch (e) {
      setPwErr(e?.message || "Không gửi được email đổi mật khẩu.");
    } finally {
      setPwSending(false);
    }
  }

  return (
    <div>
      <h2 className="page-title">THÔNG TIN CÁ NHÂN</h2>

      <div className="profile-grid">
        <div className="card profile-form">
          <form onSubmit={handleSave} className="auth-form">
            <div className="form-grid-3">
              <input value={lastName} onChange={(e) => setLastName(e.target.value)} placeholder="Họ" />
              <input value={middleName} onChange={(e) => setMiddleName(e.target.value)} placeholder="Họ đệm" />
              <input value={firstName} onChange={(e) => setFirstName(e.target.value)} placeholder="Tên" />
            </div>

            <div className="form-grid-2">
              <input type="date" value={dob} onChange={(e) => setDob(e.target.value)} />
              <input value={phone} onChange={(e) => setPhone(e.target.value)} placeholder="Số điện thoại" />
            </div>

            <input value={address} onChange={(e) => setAddress(e.target.value)} placeholder="Địa chỉ" />

            {err && <p className="error">{err}</p>}
            {msg && <p style={{ color: "#0a7", fontSize: 13 }}>{msg}</p>}

            <div style={{ display: "flex", gap: 10, marginTop: 10 }}>
              <button className="btn-primary" type="submit" disabled={saving}>
                {saving ? "Đang lưu..." : "Lưu thay đổi"}
              </button>

              <button
                type="button"
                className="btn-outline"
                onClick={handleChangePassword}
                disabled={pwSending}
              >
                {pwSending ? "Đang gửi..." : "Đổi mật khẩu"}
              </button>
            </div>

            {pwErr && <p className="error" style={{ marginTop: 10 }}>{pwErr}</p>}
            {pwMsg && <p style={{ color: "#0a7", fontSize: 13, marginTop: 10 }}>{pwMsg}</p>}
          </form>
        </div>

        <div className="profile-preview">
          <div className="avatar-preview">
            <div className="avatar-fallback">{avatarLetter}</div>
          </div>
          <div className="preview-name">{fullName || "Admin"}</div>
        </div>
      </div>
    </div>
  );
}