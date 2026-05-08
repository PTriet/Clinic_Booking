import { useEffect, useState } from "react";
import { AdminApi } from "../lib/adminApi";

export default function UsersPage() {
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(false);
  const [err, setErr] = useState("");

  async function load() {
    setErr("");
    setLoading(true);
    try {
      const data = await AdminApi.getUsers();
      setItems(data || []);
    } catch (e) {
      setErr(e?.message || "Không tải được danh sách người dùng.");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    load();
  }, []);

  return (
    <div>
      <h2 className="page-title">QUẢN LÝ NGƯỜI DÙNG</h2>

      {err && <p className="error">{err}</p>}
      {loading && <p>Đang tải...</p>}

      {!loading && items.length === 0 && <p>Chưa có người dùng.</p>}

      {!loading && items.length > 0 && (
        <div className="table-wrap">
          <table className="table">
            <thead>
              <tr>
                <th>Tên</th>
                <th>Email</th>
                <th>Vai trò</th>
                <th>Mã BN</th>
              </tr>
            </thead>
            <tbody>
              {items.map((u) => (
                <tr key={u.uid}>
                  <td>{u.fullName || "-"}</td>
                  <td>{u.email}</td>
                  <td>{u.role}</td>
                  <td>{u.patientCode || "-"}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
