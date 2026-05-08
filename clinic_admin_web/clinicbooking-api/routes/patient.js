// clinicbooking-api/routes/patient.js
const express = require("express");
const router = express.Router();
const { db } = require("../firebaseAdmin");
const { requireAuth } = require("../middleware/authz");

function isISODate(s) {
  return /^\d{4}-\d{2}-\d{2}$/.test(String(s || ""));
}
function normalizeSlot(raw) {
  return String(raw || "").trim().replace("–", "-").replace("—", "-").replace(/\s+/g, "");
}

router.use(requireAuth(["patient"]));

router.post("/appointments", async (req, res) => {
  try {
    const uid = req.user?.uid;
    if (!uid) return res.status(401).json({ message: "UNAUTHENTICATED" });

    const doctorId = String(req.body?.doctorId || "").trim();
    const doctorName = String(req.body?.doctorName || "").trim();
    const specialty = String(req.body?.specialty || "").trim();
    const date = String(req.body?.date || "").trim();
    const time = normalizeSlot(req.body?.time);

    if (!doctorId) return res.status(400).json({ message: "DOCTOR_ID_REQUIRED" });
    if (!isISODate(date)) return res.status(400).json({ message: "DATE_INVALID" });
    if (!time) return res.status(400).json({ message: "TIME_REQUIRED" });

    // lấy doctorUid từ doctors/{doctorId}
    const doctorSnap = await db.collection("doctors").doc(doctorId).get();
    if (!doctorSnap.exists) return res.status(404).json({ message: "DOCTOR_NOT_FOUND" });

    const doctorData = doctorSnap.data() || {};
    const doctorUid = String(doctorData.uid || doctorData.userId || "").trim();
    if (!doctorUid) return res.status(500).json({ message: "DOCTOR_UID_MISSING" });

    // chặn trùng slot
    const existed = await db.collection("appointments")
      .where("doctorId", "==", doctorId)
      .where("date", "==", date)
      .where("time", "==", time)
      .get();

    const hasActive = existed.docs.some(d => String(d.data()?.status || "").trim() !== "Đã hủy");
    if (hasActive) return res.status(409).json({ message: "SLOT_ALREADY_BOOKED" });

    // patient info
    const userSnap = await db.collection("users").doc(uid).get();
    const userData = userSnap.exists ? (userSnap.data() || {}) : {};
    const patientName = String(userData.fullName || userData.name || "").trim();
    const patientEmail = String(userData.email || "").trim();

    const ref = await db.collection("appointments").add({
      userId: uid,
      patientId: uid,
      patientName,
      patientEmail,

      doctorId,
      doctorUid,
      doctorName,
      specialty,

      date,
      time,

      status: "Chờ xác nhận",
      createdAt: Date.now(),
    });

    // ✅ TẠO NOTIFICATION NGAY TRONG BACKEND
    await db.collection("notifications").add({
      userId: uid,
      title: "Đặt lịch thành công",
      message: `Bạn đã đặt lịch với bác sĩ ${doctorName} vào ${date} (${time}). Trạng thái: Chờ xác nhận.`,
      createdAt: Date.now(),
      isRead: false,
    });

    return res.json({ ok: true, id: ref.id });
  } catch (e) {
    console.error("POST /patient/appointments error:", e);
    return res.status(500).json({ message: "CREATE_APPOINTMENT_FAILED" });
  }
});

module.exports = router;