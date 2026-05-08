import { useEffect, useMemo, useState } from "react";
import { DoctorApi } from "../../lib/doctorApi";
import { getLocalSession } from "../../lib/auth";

const MORNING_SLOTS = ["08:00-09:00","09:00-10:00","10:00-11:00","11:00-12:00"];
const AFTERNOON_SLOTS = ["13:00-14:00","14:00-15:00","15:00-16:00","16:00-17:00"];

function toISODate(d) {
  const yy = d.getFullYear();
  const mm = String(d.getMonth() + 1).padStart(2, "0");
  const dd = String(d.getDate()).padStart(2, "0");
  return `${yy}-${mm}-${dd}`;
}

function startOfWeekMonday(dateStr) {
  const [y, m, d] = dateStr.split("-").map(Number);
  const dt = new Date(y, m - 1, d);
  const day = dt.getDay(); // 0 CN, 1 T2...
  const diff = (day === 0 ? -6 : 1 - day);
  dt.setDate(dt.getDate() + diff);
  return toISODate(dt);
}

function addDays(dateStr, n) {
  const [y, m, d] = dateStr.split("-").map(Number);
  const dt = new Date(y, m - 1, d);
  dt.setDate(dt.getDate() + n);
  return toISODate(dt);
}

function hasAnySlot(items, date, slots) {
  return items.some((x) => x.date === date && slots.includes(x.slot));
}

export default function MySchedulePage() {
  const session = useMemo(() => getLocalSession(), []);
  const myName =
    `${session?.lastName || ""} ${session?.middleName || ""} ${session?.firstName || ""}`
      .replace(/\s+/g, " ")
      .trim() || "Bác sĩ";

  const todayISO = toISODate(new Date());
  const [pickedDate, setPickedDate] = useState(todayISO);
  const weekStart = useMemo(() => startOfWeekMonday(pickedDate), [pickedDate]);
  const days = useMemo(
    () => Array.from({ length: 7 }).map((_, i) => addDays(weekStart, i)),
    [weekStart]
  );

  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(false);
  const [err, setErr] = useState("");

  async function loadWeek() {
    setErr("");
    setLoading(true);
    try {
      const res = await DoctorApi.myWeekSchedule(weekStart);
      setItems(res.items || []);
    } catch (e) {
      setErr(e?.message || "Không tải được lịch làm việc");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadWeek();
  }, [weekStart]);

  const rows = useMemo(() => {
    return days.map((d, idx) => ({
      dow: ["T2","T3","T4","T5","T6","T7","CN"][idx],
      date: d,
      morning: hasAnySlot(items, d, MORNING_SLOTS),
      afternoon: hasAnySlot(items, d, AFTERNOON_SLOTS),
    }));
  }, [days, items]);

  return (
    <div className="page">
      <h2 className="page-title">LỊCH LÀM VIỆC</h2>

      {err && <p className="error">{err}</p>}

      <div className="card">
        {/* ✅ HEADER: 1fr + auto => nút không rớt */}
        <div className="week-grid">
          <div>
            <label>Chọn ngày (tự hiển thị theo tuần)</label>
            <input
              type="date"
              value={pickedDate}
              onChange={(e) => setPickedDate(e.target.value)}
            />
            <div className="muted" style={{ marginTop: 6 }}>
              Tuần: {weekStart} → {addDays(weekStart, 6)}
            </div>
          </div>

          <div className="week-actions">
            <button
              className="btn-outline"
              type="button"
              onClick={loadWeek}
              disabled={loading}
            >
              {loading ? "Đang tải..." : "Tải lại tuần"}
            </button>
          </div>
        </div>

        <div style={{ marginTop: 12, overflowX: "auto" }}>
          <table className="table">
            <thead>
              <tr>
                <th style={{ width: 160 }}>Ngày</th>
                <th>Ca sáng (08:00–12:00)</th>
                <th>Ca chiều (13:00–17:00)</th>
              </tr>
            </thead>
            <tbody>
              {rows.map((r) => (
                <tr key={r.date}>
                  <td style={{ fontWeight: 900 }}>
                    {r.dow}
                    <br />
                    <span className="muted" style={{ fontWeight: 500 }}>
                      {r.date}
                    </span>
                  </td>
                  <td style={{ fontWeight: 900 }}>
                    {r.morning ? "Có lịch" : "—"}
                  </td>
                  <td style={{ fontWeight: 900 }}>
                    {r.afternoon ? "Có lịch" : "—"}
                  </td>
                </tr>
              ))}
              {rows.length === 0 && (
                <tr>
                  <td colSpan={3} className="muted">
                    Chưa có dữ liệu.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>

        <div className="muted" style={{ marginTop: 10 }}>
          Lịch này do Admin sắp xếp. Nếu muốn đổi ca, vui lòng liên hệ quản trị.
        </div>
      </div>
    </div>
  );
}