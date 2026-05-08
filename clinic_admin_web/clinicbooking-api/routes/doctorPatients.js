// clinicbooking-api/routes/doctorPatients.js
const express = require("express");
const router = express.Router();

const { db } = require("../firebaseAdmin");
const { requireAuth } = require("../middleware/authz");

router.use(requireAuth(["doctor"]));

function isLikelyPatientCode(s) {
  return /^[A-Za-z0-9]{4,10}$/.test(String(s || "").trim());
}

router.get("/patients/search", async (req, res) => {
  try {
    const qRaw = String(req.query.q || "").trim();
    if (!qRaw) return res.json({ ok: true, items: [] });

    const qLower = qRaw.toLowerCase();

    if (qRaw.length >= 20) {
      const u = await db.collection("users").doc(qRaw).get();
      if (!u.exists) return res.json({ ok: true, items: [] });

      const data = u.data() || {};
      if ((data.role || "") !== "patient") return res.json({ ok: true, items: [] });

      return res.json({
        ok: true,
        items: [
          {
            uid: u.id,
            fullName: data.fullName || "",
            email: data.email || "",
            patientCode: data.patientCode || "",
            gender: data.gender || "",
            dob: data.dob || "",
            address: data.address || "",
          },
        ],
      });
    }

    if (qRaw.includes("@")) {
      const snap = await db
        .collection("users")
        .where("role", "==", "patient")
        .where("email", "==", qRaw)
        .limit(10)
        .get();

      const items = snap.docs.map((d) => {
        const x = d.data() || {};
        return {
          uid: d.id,
          fullName: x.fullName || "",
          email: x.email || "",
          patientCode: x.patientCode || "",
          gender: x.gender || "",
          dob: x.dob || "",
          address: x.address || "",
        };
      });

      return res.json({ ok: true, items });
    }

    if (isLikelyPatientCode(qRaw)) {
      const snap = await db
        .collection("users")
        .where("role", "==", "patient")
        .where("patientCode", "==", qRaw.toUpperCase())
        .limit(10)
        .get();

      const items = snap.docs.map((d) => {
        const x = d.data() || {};
        return {
          uid: d.id,
          fullName: x.fullName || "",
          email: x.email || "",
          patientCode: x.patientCode || "",
          gender: x.gender || "",
          dob: x.dob || "",
          address: x.address || "",
        };
      });

      if (items.length > 0) return res.json({ ok: true, items });
    }

    const snap = await db
      .collection("users")
      .where("role", "==", "patient")
      .limit(50)
      .get();

    const items = snap.docs
      .map((d) => {
        const x = d.data() || {};
        return {
          uid: d.id,
          fullName: x.fullName || "",
          email: x.email || "",
          patientCode: x.patientCode || "",
          gender: x.gender || "",
          dob: x.dob || "",
          address: x.address || "",
        };
      })
      .filter((p) => (p.fullName || "").toLowerCase().includes(qLower));

    return res.json({ ok: true, items });
  } catch (e) {
    console.error("GET /doctor/patients/search error:", e);
    return res.status(500).json({ message: "SEARCH_PATIENTS_FAILED" });
  }
});

module.exports = router;