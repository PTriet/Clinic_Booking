// clinicbooking-api/routes/doctor.js
const express = require("express");
const router = express.Router();

const { admin, db } = require("../firebaseAdmin");
const { requireAuth } = require("../middleware/authz");

function isISODate(s) {
  return /^\d{4}-\d{2}-\d{2}$/.test(String(s || ""));
}

router.use(requireAuth(["doctor"]));

/* =========================================================
   ✅ ME (GET /api/doctor/me)
   - để web login() gọi được và biết role=doctor
   ========================================================= */
router.get("/me", async (req, res) => {
  try {
    const uid = req.user?.uid;
    if (!uid) return res.status(401).json({ message: "UNAUTHENTICATED" });

    const userSnap = await db.collection("users").doc(uid).get();
    const userData = userSnap.exists ? userSnap.data() || {} : {};

    return res.json({
      uid,
      role: req.user?.role || "doctor",
      email: req.user?.email || userData.email || "",
      ...userData, // nếu bạn muốn show thêm name/dob/phone/address...
    });
  } catch (e) {
    console.error("GET /doctor/me error:", e);
    return res.status(500).json({ message: "GET_ME_FAILED" });
  }
});

/* =========================================================
   ✅ UPDATE ME (PUT /api/doctor/me)
   - để ProfilePage cập nhật thông tin cá nhân
   ========================================================= */
router.put("/me", async (req, res) => {
  try {
    const uid = req.user?.uid;
    if (!uid) return res.status(401).json({ message: "UNAUTHENTICATED" });

    const body = req.body || {};

    // chỉ cho update các field an toàn
    const payload = {
      lastName: String(body.lastName || "").trim(),
      middleName: String(body.middleName || "").trim(),
      firstName: String(body.firstName || "").trim(),
      dob: String(body.dob || "").trim(),
      phone: String(body.phone || "").trim(),
      address: String(body.address || "").trim(),
      updatedAt: Date.now(),
    };

    // bỏ field rỗng để không ghi đè thành ""
    Object.keys(payload).forEach((k) => {
      if (payload[k] === "") delete payload[k];
    });

    await db.collection("users").doc(uid).set(payload, { merge: true });

    const userSnap = await db.collection("users").doc(uid).get();
    const userData = userSnap.exists ? userSnap.data() || {} : {};

    return res.json({
      profile: {
        uid,
        role: req.user?.role || "doctor",
        email: req.user?.email || userData.email || "",
        ...userData,
      },
    });
  } catch (e) {
    console.error("PUT /doctor/me error:", e);
    return res.status(500).json({ message: "UPDATE_ME_FAILED" });
  }
});

/**
 * ✅ GET /api/doctor/appointments?date=YYYY-MM-DD&status=...
 * Bác sĩ xem lịch hẹn của chính mình (lọc theo doctorUid)
 */
router.get("/appointments", async (req, res) => {
  try {
    const uid = req.user?.uid;
    if (!uid) return res.status(401).json({ message: "UNAUTHENTICATED" });

    const date = String(req.query.date || "").trim();
    const status = String(req.query.status || "").trim();

    let q = db.collection("appointments").where("doctorUid", "==", String(uid));

    if (date) {
      if (!isISODate(date)) return res.status(400).json({ message: "DATE_INVALID" });
      q = q.where("date", "==", date);
    }

    if (status && status !== "Tất cả") {
      q = q.where("status", "==", status);
    }

    const snap = await q.get();
    const items = snap.docs.map((d) => ({ id: d.id, ...(d.data() || {}) }));

    return res.json({ ok: true, items });
  } catch (e) {
    console.error("GET /doctor/appointments error:", e);
    return res.status(500).json({ message: "GET_APPOINTMENTS_FAILED" });
  }
});

/**
 * ✅ POST /api/doctor/appointments/:id/confirm
 * Bác sĩ xác nhận lịch -> đổi status + tạo thông báo cho bệnh nhân
 */
router.post("/appointments/:id/confirm", async (req, res) => {
  try {
    const uid = req.user?.uid;
    if (!uid) return res.status(401).json({ message: "UNAUTHENTICATED" });

    const id = String(req.params.id || "").trim();
    if (!id) return res.status(400).json({ message: "ID_REQUIRED" });

    const ref = db.collection("appointments").doc(id);
    const snap = await ref.get();
    if (!snap.exists) return res.status(404).json({ message: "APPOINTMENT_NOT_FOUND" });

    const appt = snap.data() || {};
    if (String(appt.doctorUid || "") !== String(uid)) {
      return res.status(403).json({ message: "FORBIDDEN" });
    }

    await ref.set(
      {
        status: "Đã xác nhận",
        confirmedAt: Date.now(),
        updatedAt: admin.firestore.FieldValue.serverTimestamp(),
      },
      { merge: true }
    );

    const patientId = String(appt.userId || appt.patientId || "");
    if (patientId) {
      await db.collection("notifications").add({
        userId: patientId,
        title: "Lịch hẹn đã được xác nhận",
        message: `Bác sĩ ${String(appt.doctorName || "")} đã xác nhận lịch khám ngày ${String(
          appt.date || ""
        )} (${String(appt.time || "")}).`,
        createdAt: Date.now(),
        isRead: false,
      });
    }

    return res.json({ ok: true });
  } catch (e) {
    console.error("POST /doctor/appointments/:id/confirm error:", e);
    return res.status(500).json({ message: "CONFIRM_FAILED" });
  }
});

/**
 * ✅ POST /api/doctor/appointments/:id/cancel
 * Bác sĩ huỷ lịch -> đổi status + tạo thông báo cho bệnh nhân
 */
router.post("/appointments/:id/cancel", async (req, res) => {
  try {
    const uid = req.user?.uid;
    if (!uid) return res.status(401).json({ message: "UNAUTHENTICATED" });

    const id = String(req.params.id || "").trim();
    if (!id) return res.status(400).json({ message: "ID_REQUIRED" });

    const ref = db.collection("appointments").doc(id);
    const snap = await ref.get();
    if (!snap.exists) return res.status(404).json({ message: "APPOINTMENT_NOT_FOUND" });

    const appt = snap.data() || {};
    if (String(appt.doctorUid || "") !== String(uid)) {
      return res.status(403).json({ message: "FORBIDDEN" });
    }

    await ref.set(
      {
        status: "Đã hủy",
        canceledAt: Date.now(),
        updatedAt: admin.firestore.FieldValue.serverTimestamp(),
      },
      { merge: true }
    );

    const patientId = String(appt.userId || appt.patientId || "");
    if (patientId) {
      await db.collection("notifications").add({
        userId: patientId,
        title: "Lịch hẹn đã bị huỷ",
        message: `Lịch khám với bác sĩ ${String(appt.doctorName || "")} ngày ${String(
          appt.date || ""
        )} (${String(appt.time || "")}) đã bị huỷ.`,
        createdAt: Date.now(),
        isRead: false,
      });
    }

    return res.json({ ok: true });
  } catch (e) {
    console.error("POST /doctor/appointments/:id/cancel error:", e);
    return res.status(500).json({ message: "CANCEL_FAILED" });
  }
});

/**
 * ✅ GET /api/doctor/week-schedule?weekStart=YYYY-MM-DD
 * bác sĩ xem lịch tuần của chính mình
 */
router.get("/week-schedule", async (req, res) => {
  try {
    const weekStart = String(req.query.weekStart || "").trim();
    if (!isISODate(weekStart)) return res.status(400).json({ message: "WEEKSTART_INVALID" });

    const uid = req.user?.uid;
    if (!uid) return res.status(401).json({ message: "UNAUTHENTICATED" });

    const snap = await db
      .collection("schedules")
      .doc(weekStart)
      .collection("items")
      .where("doctorUid", "==", String(uid))
      .get();

    const items = snap.docs.map((d) => ({ id: d.id, ...(d.data() || {}) }));
    return res.json({ ok: true, weekStart, items });
  } catch (e) {
    console.error("GET /doctor/week-schedule error:", e);
    return res.status(500).json({ message: "GET_WEEK_SCHEDULE_FAILED" });
  }
});

module.exports = router;