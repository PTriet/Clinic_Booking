import { useEffect, useMemo, useState } from "react";
import { DoctorApi } from "../../lib/doctorApi";

const STATUS_PENDING = "Chờ xác nhận";
const STATUS_CONFIRMED = "Đã xác nhận";
const STATUS_CANCELED = "Đã hủy";

function normalizeStatus(s) {
  const v = String(s || "").trim();
  if (!v) return STATUS_PENDING;

  // fallback nếu backend/web cũ còn trả enum
  if (v === "PENDING") return STATUS_PENDING;
  if (v === "CONFIRMED") return STATUS_CONFIRMED;
  if (v === "CANCELED" || v === "CANCELLED") return STATUS_CANCELED;

  return v;
}

// ✅ thêm helper: format YYYY-MM-DD cho input type="date"
function todayISO() {
  const d = new Date();
  const yyyy = d.getFullYear();
  const mm = String(d.getMonth() + 1).padStart(2, "0");
  const dd = String(d.getDate()).padStart(2, "0");
  return `${yyyy}-${mm}-${dd}`;
}

export default function AppointmentsPage() {
  const [items, setItems] = useState([]);
  const [err, setErr] = useState("");
  const [loading, setLoading] = useState(false);

  // ✅ filter UI: mặc định là ngày hôm nay
  const [date, setDate] = useState(todayISO());
  const [status, setStatus] = useState("");

  async function load() {
    setErr("");
    setLoading(true);
    try {
      const data = await DoctorApi.myAppointments();
      let list = data?.items || data || [];

      // chuẩn hoá status + fields
      list = list.map((x) => ({
        ...x,
        status: normalizeStatus(x.status),
        // giờ có thể nằm ở time hoặc slot (tuỳ backend)
        time: (x.time || x.slot || "").trim(),
      }));

      if (date) list = list.filter((x) => (x.date || "") === date);
      if (status)
        list = list.filter((x) => normalizeStatus(x.status) === status);

      setItems(list);
    } catch (e) {
      setErr(e?.message || "Không tải được lịch hẹn");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    load();
  }, []);

  async function onConfirm(id) {
    try {
      await DoctorApi.confirmAppointment(id);
      await load();
    } catch (e) {
      alert(e?.message || "Xác nhận thất bại");
    }
  }

  async function onCancel(id) {
    if (!confirm("Huỷ lịch này?")) return;
    try {
      await DoctorApi.cancelAppointment(id);
      await load();
    } catch (e) {
      alert(e?.message || "Huỷ thất bại");
    }
  }

  const totalLabel = useMemo(() => {
    if (loading) return "Đang tải...";
    return `Tổng: ${items.length}`;
  }, [loading, items.length]);

  return (
    <div className="page">
      <h2 className="page-title">LỊCH ĐÃ ĐẶT</h2>

      {err && <p className="error">{err}</p>}

      <div className="card">
        <div className="form-grid-2">
          <div>
            <label>Chọn ngày</label>
            <input
              type="date"
              value={date}
              onChange={(e) => setDate(e.target.value)}
            />
          </div>

          <div>
            <label>Trạng thái</label>
            <select value={status} onChange={(e) => setStatus(e.target.value)}>
              <option value="">Tất cả</option>
              <option value={STATUS_PENDING}>Chờ xác nhận</option>
              <option value={STATUS_CONFIRMED}>Đã xác nhận</option>
              <option value={STATUS_CANCELED}>Đã hủy</option>
            </select>
          </div>
        </div>

        <div
          style={{
            display: "flex",
            justifyContent: "space-between",
            marginTop: 10,
            marginBottom: 10,
          }}
        >
          <div className="muted">{totalLabel}</div>
          <button className="btn-outline" type="button" onClick={load}>
            Tải lại
          </button>
        </div>

        <table className="table">
          <thead>
            <tr>
              <th>Bệnh nhân</th>
              <th>Ngày</th>
              <th>Giờ</th>
              <th>Trạng thái</th>
              <th>Thao tác</th>
            </tr>
          </thead>
          <tbody>
            {items.map((a) => {
              const st = normalizeStatus(a.status);
              const canConfirm = st === STATUS_PENDING;
              const canCancel = st !== STATUS_CANCELED;

              return (
                <tr key={a.id}>
                  <td>{a.patientName || a.patientEmail || "-"}</td>
                  <td>{a.date || "-"}</td>
                  <td>{a.time || "-"}</td>
                  <td>{st}</td>
                  <td style={{ display: "flex", gap: 8 }}>
                    <button
                      className="btn-primary"
                      type="button"
                      disabled={!canConfirm}
                      onClick={() => onConfirm(a.id)}
                      title={
                        !canConfirm ? "Chỉ xác nhận khi đang chờ xác nhận" : ""
                      }
                    >
                      Xác nhận
                    </button>
                    <button
                      className="btn-danger"
                      type="button"
                      disabled={!canCancel}
                      onClick={() => onCancel(a.id)}
                      title={!canCancel ? "Lịch đã huỷ" : ""}
                    >
                      Huỷ
                    </button>
                  </td>
                </tr>
              );
            })}

            {items.length === 0 && (
              <tr>
                <td colSpan={5} className="muted">
                  Chưa có lịch đặt.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
