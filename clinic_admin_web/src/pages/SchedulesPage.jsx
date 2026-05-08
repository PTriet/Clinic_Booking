import { useEffect, useMemo, useState } from "react";
import { AdminApi } from "../lib/adminApi";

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
  const day = dt.getDay();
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

function pickName(items, date, slots) {
  // gom lịch theo ca: nếu có ít nhất 1 slot trong ca thì lấy doctorName/doctorId
  for (const s of slots) {
    const found = items.find((x) => x.date === date && x.slot === s);
    if (found) return found.doctorName || found.doctorId || "—";
  }
  return "—";
}

export default function SchedulesPage() {
  const [doctors, setDoctors] = useState([]);
  const [doctorId, setDoctorId] = useState("");

  const todayISO = toISODate(new Date());
  const [pickedDate, setPickedDate] = useState(todayISO);
  const weekStart = useMemo(() => startOfWeekMonday(pickedDate), [pickedDate]);

  const days = useMemo(() => Array.from({ length: 7 }).map((_, i) => addDays(weekStart, i)), [weekStart]);

  const [weekItems, setWeekItems] = useState([]);
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [randoming, setRandoming] = useState(false);
  const [err, setErr] = useState("");
  const [msg, setMsg] = useState("");

  async function loadDoctors() {
    const res = await AdminApi.getDoctors();
    const list = res.items || [];
    setDoctors(list);
    if (!doctorId && list.length) setDoctorId(list[0].doctorId);
  }

  async function loadWeek() {
    setErr("");
    setMsg("");
    setLoading(true);
    try {
      const res = await AdminApi.getWeekSchedules(weekStart);
      setWeekItems(res.items || []);
    } catch (e) {
      setErr(e?.message || "Không tải được lịch tuần");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => { loadDoctors().catch(console.error); }, []);
  useEffect(() => { loadWeek(); }, [weekStart]);

  // ✅ Gán CA cho 1 ngày theo bác sĩ đang chọn (không click từng slot)
async function assignShift(date, shift) {
  if (!doctorId) return setErr("Chưa chọn bác sĩ.");
  setErr("");
  setMsg("");
  setSaving(true);

  try {
    await AdminApi.assignShift({
      weekStart,
      date,
      shift,     // "morning" | "afternoon"
      doctorId,  // bác sĩ đang chọn
    });

    setMsg(`Đã gán ${shift === "morning" ? "ca sáng" : "ca chiều"} cho ngày ${date}.`);
    await loadWeek();
  } catch (e) {
    setErr(e?.message || "Gán ca thất bại");
  } finally {
    setSaving(false);
  }
}
  async function onRandomWeek() {
    setErr("");
    setMsg("");
    if (!confirm("Bạn muốn RANDOM lịch tuần này? (Mỗi ngày 2 ca: sáng 8-12, chiều 13-17)")) return;

    setRandoming(true);
    try {
      await AdminApi.randomizeWeekSchedules(weekStart);
      setMsg("Đã random lịch tuần.");
      await loadWeek();
    } catch (e) {
      setErr(e?.message || "Random thất bại");
    } finally {
      setRandoming(false);
    }
  }

  const viewRows = useMemo(() => {
    return days.map((d) => ({
      date: d,
      morning: pickName(weekItems, d, MORNING_SLOTS),
      afternoon: pickName(weekItems, d, AFTERNOON_SLOTS),
    }));
  }, [days, weekItems]);

  return (
    <div className="page">
      <h2 className="page-title">QUẢN LÝ KẾ HOẠCH KHÁM (THEO TUẦN)</h2>

      {err && <p className="error">{err}</p>}
      {msg && <p style={{ margin: 0, color: "#0a7", fontSize: 13 }}>{msg}</p>}

      <div className="card">
        <div className="form-grid-2">
          <div>
            <label>Chọn bác sĩ (để gán ca thủ công)</label>
            <select value={doctorId} onChange={(e) => setDoctorId(e.target.value)}>
              {doctors.map((d) => (
                <option key={d.doctorId} value={d.doctorId}>
                  {d.doctorId} - {d.name}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label>Chọn ngày (tự hiển thị theo tuần)</label>
            <input type="date" value={pickedDate} onChange={(e) => setPickedDate(e.target.value)} />
            <div className="muted" style={{ marginTop: 6 }}>
              Tuần: {weekStart} → {addDays(weekStart, 6)}
            </div>
          </div>
        </div>

        <div style={{ display: "flex", gap: 10, marginTop: 12, flexWrap: "wrap" }}>
          <button className="btn-outline" type="button" onClick={loadWeek} style={{ maxWidth: 160 }}>
            {loading ? "Đang tải..." : "Tải lại tuần"}
          </button>

          <button className="btn-danger" type="button" onClick={onRandomWeek} style={{ maxWidth: 220 }} disabled={randoming || saving}>
            {randoming ? "Đang random..." : "Random lịch tuần"}
          </button>
        </div>

        <div style={{ marginTop: 12, overflowX: "auto" }}>
          <table className="table">
            <thead>
              <tr>
                <th style={{ width: 140 }}>Ngày</th>
                <th>Ca sáng (08:00–12:00)</th>
                <th>Ca chiều (13:00–17:00)</th>
                <th style={{ width: 260 }}>Thao tác</th>
              </tr>
            </thead>

            <tbody>
              {viewRows.map((row, idx) => (
                <tr key={row.date}>
                  <td style={{ fontWeight: 900 }}>
                    {["T2","T3","T4","T5","T6","T7","CN"][idx]}<br />
                    <span className="muted" style={{ fontWeight: 500 }}>{row.date}</span>
                  </td>

                  <td style={{ fontWeight: 800 }}>{row.morning}</td>
                  <td style={{ fontWeight: 800 }}>{row.afternoon}</td>

                  <td>
                    <div style={{ display: "flex", gap: 8 }}>
                      <button
                        className="btn-primary"
                        type="button"
                        disabled={saving || randoming}
                        onClick={() => assignShift(row.date, "morning")}
                        style={{ width: "100%" }}
                      >
                        Gán ca sáng
                      </button>

                      <button
                        className="btn-primary"
                        type="button"
                        disabled={saving || randoming}
                        onClick={() => assignShift(row.date, "afternoon")}
                        style={{ width: "100%" }}
                      >
                        Gán ca chiều
                      </button>
                    </div>
                  </td>
                </tr>
              ))}

              {viewRows.length === 0 && (
                <tr>
                  <td colSpan={4} className="muted">Chưa có dữ liệu.</td>
                </tr>
              )}
            </tbody>
          </table>
        </div>

        <div className="muted" style={{ marginTop: 8 }}>
          Gợi ý: bấm <b>Random lịch tuần</b> để hệ thống tự chia ca sáng/chiều. Hoặc chọn bác sĩ rồi “Gán ca sáng/chiều” cho từng ngày.
        </div>
      </div>
    </div>
  );
}