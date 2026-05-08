// web/src/pages/doctor/PatientNotesPage.jsx
import { useEffect, useMemo, useRef, useState } from "react";
import { DoctorApi } from "../../lib/doctorApi";

function toGenderValue(g) {
  const v = String(g || "").toLowerCase();
  if (v === "male" || v === "nam") return "male";
  if (v === "female" || v === "nữ" || v === "nu") return "female";
  return "male";
}

function pickPatientLabel(p) {
  const name = p.fullName || p.name || "";
  const code = p.patientCode || p.code || "";
  const email = p.email || "";
  if (name && code) return `${name} • ${code}`;
  if (name && email) return `${name} • ${email}`;
  return name || email || code || p.uid || "-";
}

export default function PatientNotesPage() {
  // ✅ search states
  const [q, setQ] = useState("");
  const [suggestions, setSuggestions] = useState([]);
  const [searching, setSearching] = useState(false);
  const [searchErr, setSearchErr] = useState("");
  const [picked, setPicked] = useState(null);
  const debounceRef = useRef(null);

  // ✅ note form
  const [fullName, setFullName] = useState("");
  const [gender, setGender] = useState("male");
  const [dob, setDob] = useState("");
  const [address, setAddress] = useState("");
  const [symptom, setSymptom] = useState("");

  const [saving, setSaving] = useState(false);
  const [err, setErr] = useState("");
  const [msg, setMsg] = useState("");

  // ✅ debounce search
  useEffect(() => {
    setSearchErr("");
    if (debounceRef.current) clearTimeout(debounceRef.current);

    const kw = q.trim();
    if (!kw) {
      setSuggestions([]);
      return;
    }

    debounceRef.current = setTimeout(async () => {
      setSearching(true);
      try {
        const res = await DoctorApi.searchPatients(kw);
        const items = res?.items || [];
        setSuggestions(items);
      } catch (e) {
        setSearchErr(e?.message || "Không tìm được bệnh nhân");
        setSuggestions([]);
      } finally {
        setSearching(false);
      }
    }, 350);

    return () => {
      if (debounceRef.current) clearTimeout(debounceRef.current);
    };
  }, [q]);

  // ✅ chọn bệnh nhân -> auto fill
  function onPickPatient(p) {
    setPicked(p);
    setSuggestions([]);
    setQ(pickPatientLabel(p));

    setFullName((p.fullName || p.name || "").trim());
    setGender(toGenderValue(p.gender));
    setDob((p.dob || "").trim());
    setAddress((p.address || "").trim());

    setErr("");
    setMsg("");
  }

  // ✅ clear selected patient
  function clearPick() {
    setPicked(null);
    setQ("");
    setSuggestions([]);

    setFullName("");
    setGender("male");
    setDob("");
    setAddress("");
    setSymptom("");

    setErr("");
    setMsg("");
  }

  const pickedInfo = useMemo(() => {
    if (!picked) return "";
    const uid = picked.uid || "";
    const code = picked.patientCode || picked.code || "";
    if (code) return `Đã chọn: ${pickPatientLabel(picked)} (UID: ${uid})`;
    return `Đã chọn: ${pickPatientLabel(picked)} (UID: ${uid})`;
  }, [picked]);

  async function handleSave(e) {
    e.preventDefault();
    setErr("");
    setMsg("");

    if (!picked?.uid) return setErr("Vui lòng tìm và chọn bệnh nhân trước.");
    if (!fullName.trim()) return setErr("Vui lòng nhập tên bệnh nhân.");
    if (!dob) return setErr("Vui lòng chọn ngày sinh.");
    if (!symptom.trim())
      return setErr("Vui lòng nhập mô tả bệnh / triệu chứng.");

    setSaving(true);
    try {
      await DoctorApi.savePatientNote({
        // ✅ quan trọng: gắn đúng bệnh nhân
        patientUid: picked.uid,
        patientCode: picked.patientCode || picked.code || "",

        // info hiển thị
        fullName: fullName.trim(),
        gender,
        dob,
        address: address.trim(),
        symptom: symptom.trim(),
      });

      setMsg("Đã lưu ghi chú cho bệnh nhân.");
      setSymptom("");
    } catch (e2) {
      setErr(e2?.message || "Lưu thất bại");
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="page">
      <h2 className="page-title">GHI CHÚ BỆNH NHÂN</h2>

      <div className="card">
        {/* ✅ Search bệnh nhân */}
        <div style={{ marginBottom: 12, position: "relative" }}>
          <label>Tìm bệnh nhân (Tên / Email / Mã bệnh nhân / UID)</label>

          <div style={{ display: "flex", gap: 8 }}>
            <input
              placeholder="VD: Nguyễn Văn A / nguyenvana@gmail.com / A9K2QZ"
              value={q}
              onChange={(e) => {
                setQ(e.target.value);
                setPicked(null); // đổi query thì yêu cầu chọn lại
              }}
            />

            <button className="btn-outline" type="button" onClick={clearPick}>
              Xoá chọn
            </button>
          </div>

          <div className="muted" style={{ marginTop: 6 }}>
            {searching ? "Đang tìm..." : pickedInfo}
          </div>

          {searchErr && <p className="error">{searchErr}</p>}

          {/* ✅ dropdown gợi ý */}
          {suggestions.length > 0 && (
            <div
              style={{
                position: "absolute",
                zIndex: 20,
                left: 0,
                right: 0,
                top: 78,
                background: "#fff",
                border: "1px solid #e5e7eb",
                borderRadius: 10,
                overflow: "hidden",
                boxShadow: "0 8px 24px rgba(0,0,0,0.08)",
              }}
            >
              {suggestions.map((p) => (
                <button
                  key={p.uid || p.id}
                  type="button"
                  onClick={() => onPickPatient({ ...p, uid: p.uid || p.id })}
                  style={{
                    width: "100%",
                    textAlign: "left",
                    padding: "10px 12px",
                    border: "none",
                    background: "transparent",
                    cursor: "pointer",
                  }}
                >
                  <div style={{ fontWeight: 600 }}>
                    {(p.fullName || p.name || "-").trim() || "-"}
                  </div>
                  <div className="muted" style={{ fontSize: 12 }}>
                    {p.patientCode ? `Mã: ${p.patientCode} • ` : ""}
                    {p.email ? `Email: ${p.email} • ` : ""}
                    {p.uid || p.id ? `UID: ${p.uid || p.id}` : ""}
                  </div>
                </button>
              ))}
            </div>
          )}
        </div>

        <form className="auth-form" onSubmit={handleSave}>
          {/* Row 1: 3 cột */}
          <div className="form-grid-3">
            <input
              placeholder="Họ tên bệnh nhân"
              value={fullName}
              onChange={(e) => setFullName(e.target.value)}
            />

            <select value={gender} onChange={(e) => setGender(e.target.value)}>
              <option value="male">Nam</option>
              <option value="female">Nữ</option>
            </select>

            <input
              type="date"
              value={dob}
              onChange={(e) => setDob(e.target.value)}
            />
          </div>

          {/* Row 2: address full */}
          <input
            placeholder="Địa chỉ"
            value={address}
            onChange={(e) => setAddress(e.target.value)}
          />

          {/* Row 3: textarea full */}
          <textarea
            rows={6}
            placeholder="Mô tả bệnh / triệu chứng..."
            value={symptom}
            onChange={(e) => setSymptom(e.target.value)}
          />

          {err && <p className="error">{err}</p>}
          {msg && (
            <p style={{ margin: 0, color: "#0a7", fontSize: 13 }}>{msg}</p>
          )}

          <button className="btn-primary" type="submit" disabled={saving}>
            {saving ? "Đang lưu..." : "Lưu ghi chú"}
          </button>
        </form>
      </div>
    </div>
  );
}
