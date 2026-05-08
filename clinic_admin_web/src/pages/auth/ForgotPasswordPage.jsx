import { useState } from "react";
import { sendPasswordResetEmail } from "firebase/auth";
import { auth } from "../../lib/firebase";
import { Link } from "react-router-dom";

export default function ForgotPasswordPage() {
  const [email, setEmail] = useState("");
  const [msg, setMsg] = useState("");
  const [err, setErr] = useState("");
  const [loading, setLoading] = useState(false);

  async function handleSubmit(e) {
    e.preventDefault();
    setMsg("");
    setErr("");

    const value = email.trim();
    if (!value) {
      setErr("Vui lòng nhập Email.");
      return;
    }

    setLoading(true);
    try {
      await sendPasswordResetEmail(auth, value);
      setMsg("Đã gửi email đặt lại mật khẩu. Vui lòng kiểm tra hộp thư.");
    } catch (e2) {
      const m = String(e2?.code || e2?.message || "");
      if (m.includes("auth/user-not-found"))
        setErr("Email này chưa có tài khoản.");
      else if (m.includes("auth/invalid-email"))
        setErr("Email không hợp lệ.");
      else setErr("Không gửi được email. Vui lòng kiểm tra lại.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="auth-page">
      <form className="auth-card" onSubmit={handleSubmit}>
        <h2 className="auth-title">QUÊN MẬT KHẨU</h2>

        <div className="auth-form">
          <div>
            <label>Email</label>
            <input
              placeholder="Nhập email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              autoComplete="email"
            />
          </div>

          {err && <p className="error">{err}</p>}
          {msg && <p style={{ color: "#0a7", fontSize: 13, margin: 0 }}>{msg}</p>}

          <button className="btn-primary" type="submit" disabled={loading}>
            {loading ? "Đang gửi..." : "Gửi email"}
          </button>

          <div className="auth-links">
            <Link to="/login">Quay lại đăng nhập</Link>
          </div>
        </div>
      </form>
    </div>
  );
}