import { useEffect, useState } from "react";
import { AdminApi } from "../lib/adminApi";

export default function DoctorsPage() {
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(false);
  const [err, setErr] = useState("");

  async function load() {
    setErr("");
    setLoading(true);
    try {
      const data = await AdminApi.getDoctors();
      setItems(data?.items || []);
    } catch (e) {
      setErr(e?.message || "Không tải được danh sách bác sĩ.");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    load();
  }, []);

  async function remove(id) {
    if (!window.confirm("Xoá bác sĩ này?")) return;
    try {
      await AdminApi.deleteDoctor(id);
      load();
    } catch (e) {
      alert(e?.message || "Xoá thất bại.");
    }
  }

  return (
    <div>
      <h2 className="page-title">QUẢN LÝ BÁC SĨ</h2>

      {err && <p className="error">{err}</p>}
      {loading && <p>Đang tải...</p>}

      {!loading && items.length === 0 && <p>Chưa có bác sĩ.</p>}

      {!loading && items.length > 0 && (
        <div className="table-wrap">
          <table className="table">
            <thead>
              <tr>
                <th>Doctor ID</th>
                <th>Tên</th>
                <th>Chuyên khoa</th>
                <th>Email</th>
                <th style={{ width: 120 }}>Hành động</th>
              </tr>
            </thead>
            <tbody>
              {items.map((d) => (
                <tr key={d.doctorId}>
                  <td>{d.doctorId}</td>
                  <td>{d.name}</td>
                  <td>{d.specialty}</td>
                  <td>{d.email || "-"}</td>
                  <td>
                    <button
                      className="btn-danger"
                      onClick={() => remove(d.doctorId)}
                    >
                      Xoá
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
