// clinicbooking-api/routes/public.js
const express = require("express");
const router = express.Router();
const { db } = require("../firebaseAdmin");

function isISODate(s) {
  return /^\d{4}-\d{2}-\d{2}$/.test(String(s || ""));
}
function normalizeSlot(raw) {
  return String(raw || "")
    .trim()
    .replace("–", "-")
    .replace("—", "-")
    .replace(/\s+/g, "");
}

// ✅ GET /api/public/doctors
router.get("/doctors", async (req, res) => {
  try {
    const specialty = String(req.query.specialty || "").trim();

    let q = db.collection("doctors").where("active", "==", true);
    if (specialty) q = q.where("specialty", "==", specialty);

    const snap = await q.get();

    const items = snap.docs
      .map((d) => {
        const data = d.data() || {};
        const createdAt = data.createdAt;

        const createdAtMs =
          createdAt && typeof createdAt.toMillis === "function"
            ? createdAt.toMillis()
            : 0;

        return {
          id: String(data.doctorId || d.id),
          name: String(data.name || ""),
          specialty: String(data.specialty || ""),
          avatarUrl: String(data.avatarUrl || ""),
          _createdAtMs: createdAtMs,
        };
      })
      .sort((a, b) => b._createdAtMs - a._createdAtMs)
      .map(({ _createdAtMs, ...rest }) => rest);

    return res.json(items);
  } catch (e) {
    console.error("GET /public/doctors error:", e);
    return res.status(500).json({
      message: "GET_DOCTORS_FAILED",
      detail: String(e?.message || e),
    });
  }
});

// ✅ NEW: GET /api/public/specialties
router.get("/specialties", async (req, res) => {
  try {
    const snap = await db.collection("doctors").where("active", "==", true).get();

    const set = new Set();
    snap.docs.forEach((d) => {
      const sp = String(d.data()?.specialty || "").trim();
      if (sp) set.add(sp);
    });

    // sort theo tiếng Việt cho đẹp
    const items = Array.from(set).sort((a, b) => a.localeCompare(b, "vi"));

    return res.json({ ok: true, items });
  } catch (e) {
    console.error("GET /public/specialties error:", e);
    return res.status(500).json({ message: "GET_SPECIALTIES_FAILED" });
  }
});

// ✅ GET /api/public/doctors/:doctorId/week-schedule?weekStart=YYYY-MM-DD
router.get("/doctors/:doctorId/week-schedule", async (req, res) => {
  try {
    const doctorId = String(req.params.doctorId || "").trim();
    const weekStart = String(req.query.weekStart || "").trim();

    if (!doctorId) return res.status(400).json({ message: "DOCTOR_ID_REQUIRED" });
    if (!isISODate(weekStart)) return res.status(400).json({ message: "WEEKSTART_INVALID" });

    const snap = await db
      .collection("schedules")
      .doc(weekStart)
      .collection("items")
      .where("doctorId", "==", doctorId)
      .get();

    const items = snap.docs.map((d) => {
      const it = d.data() || {};
      return {
        date: String(it.date || ""),
        slot: normalizeSlot(it.slot || ""),
      };
    });

    return res.json({ weekStart, items });
  } catch (e) {
    console.error("GET /public/week-schedule error:", e);
    return res.status(500).json({ message: "GET_WEEK_SCHEDULE_FAILED" });
  }
});

// ✅ NEW: GET /api/public/booked-slots?doctorId=...&date=YYYY-MM-DD
// Trả về list slot đã có người đặt (status != "Đã hủy")
router.get("/booked-slots", async (req, res) => {
  try {
    const doctorId = String(req.query.doctorId || "").trim();
    const date = String(req.query.date || "").trim();

    if (!doctorId) return res.status(400).json({ message: "DOCTOR_ID_REQUIRED" });
    if (!isISODate(date)) return res.status(400).json({ message: "DATE_INVALID" });

    const snap = await db
      .collection("appointments")
      .where("doctorId", "==", doctorId)
      .where("date", "==", date)
      .get();

    const booked = snap.docs
      .map((d) => d.data() || {})
      .filter((a) => String(a.status || "").trim() !== "Đã hủy")
      .map((a) => normalizeSlot(a.time));

    const unique = Array.from(new Set(booked));
    return res.json({ ok: true, doctorId, date, booked: unique });
  } catch (e) {
    console.error("GET /public/booked-slots error:", e);
    return res.status(500).json({ message: "GET_BOOKED_SLOTS_FAILED" });
  }
});

module.exports = router;