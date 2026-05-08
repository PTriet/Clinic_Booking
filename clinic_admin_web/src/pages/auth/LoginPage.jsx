import { useState } from "react";
import { useNavigate, Link } from "react-router-dom";
import { login } from "../../lib/auth";

function EyeIcon({ off = false }) {
  // off=false: mắt mở | off=true: mắt gạch
  return off ? (
    <svg
      width="22"
      height="22"
      viewBox="0 0 24 24"
      fill="none"
      aria-hidden="true"
    >
      <path
        d="M3 3l18 18"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="round"
      />
      <path
        d="M10.6 10.6A2.5 2.5 0 0 0 12 14.5a2.5 2.5 0 0 0 1.9-.9"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <path
        d="M9.9 5.1A11 11 0 0 1 12 5c7 0 10 7 10 7a18 18 0 0 1-3.2 4.2"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <path
        d="M6.7 6.7C4.1 8.4 2 12 2 12s3 7 10 7c1.7 0 3.3-.3 4.6-.9"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  ) : (
    <svg
      width="22"
      height="22"
      viewBox="0 0 24 24"
      fill="none"
      aria-hidden="true"
    >
      <path
        d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7S2 12 2 12Z"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <path
        d="M12 15a3 3 0 1 0 0-6 3 3 0 0 0 0 6Z"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

export default function LoginPage() {
  const nav = useNavigate();

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");

  const [showPw, setShowPw] = useState(false);

  const [err, setErr] = useState("");
  const [loading, setLoading] = useState(false);

  async function handleSubmit(e) {
    e.preventDefault();
    setErr("");

    if (!email.trim() || !password) {
      setErr("Vui lòng nhập đầy đủ Email và Mật khẩu.");
      return;
    }

    setLoading(true);
    try {
      const profile = await login(email.trim(), password);

      if (profile.role === "admin") nav("/users");
      else if (profile.role === "doctor") nav("/doctor/appointments");
      else nav("/login");
    } catch (e2) {
      const msg = String(e2?.message || "");

      if (msg.includes("EMAIL_NOT_VERIFIED"))
        setErr("Email chưa được xác thực. Vui lòng kiểm tra hộp thư.");
      else if (
        msg.includes("INVALID_PASSWORD") ||
        msg.includes("INVALID_LOGIN")
      )
        setErr("Sai email hoặc mật khẩu.");
      else if (msg.includes("FORBIDDEN_ROLE"))
        setErr("Tài khoản này không có quyền vào trang web.");
      else setErr("Đăng nhập thất bại.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="auth-page">
      <form className="auth-card" onSubmit={handleSubmit}>
        <h2 className="auth-title">ĐĂNG NHẬP</h2>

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

          <div>
            <label>Mật khẩu</label>
            <div className="pw-wrap">
              <input
                className="pw-input"
                type={showPw ? "text" : "password"}
                placeholder="Nhập mật khẩu"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                autoComplete="current-password"
              />
              <button
                type="button"
                className="pw-toggle"
                onClick={() => setShowPw((v) => !v)}
                aria-label={showPw ? "Ẩn mật khẩu" : "Hiện mật khẩu"}
                title={showPw ? "Ẩn mật khẩu" : "Hiện mật khẩu"}
              >
                <EyeIcon off={showPw} />
              </button>
            </div>
          </div>

          {err && <p className="error">{err}</p>}

          <button className="btn-primary" type="submit" disabled={loading}>
            {loading ? "Đang đăng nhập..." : "Đăng nhập"}
          </button>

          <div className="auth-links">
            <Link to="/forgot-password">Quên mật khẩu?</Link>
          </div>
        </div>
      </form>
    </div>
  );
}
