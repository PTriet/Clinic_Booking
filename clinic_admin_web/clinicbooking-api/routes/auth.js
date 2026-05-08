// clinicbooking-api/routes/auth.js
const express = require("express");
const router = express.Router();

const { auth, db } = require("../firebaseAdmin");

// ✅ set trong .env backend: BOOTSTRAP_ADMIN_EMAIL=you@gmail.com
const BOOTSTRAP_ADMIN_EMAIL = String(process.env.BOOTSTRAP_ADMIN_EMAIL || "")
  .trim()
  .toLowerCase();

function makePatientCode(len = 6) {
  const chars = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
  let s = "";
  for (let i = 0; i < len; i++) s += chars[Math.floor(Math.random() * chars.length)];
  return s;
}

async function allocatePatientCode(uid, tries = 12) {
  for (let i = 0; i < tries; i++) {
    const code = makePatientCode(6);
    const ref = db.collection("patientCodes").doc(code);

    try {
      await db.runTransaction(async (tx) => {
        const snap = await tx.get(ref);
        if (snap.exists) throw new Error("CODE_TAKEN");
        tx.set(ref, { uid, createdAt: Date.now() });
      });
      return code;
    } catch (e) {
      if (String(e?.message || "") !== "CODE_TAKEN") throw e;
    }
  }
  throw new Error("ALLOCATE_PATIENT_CODE_FAILED");
}

// POST /api/auth/firebase-login
router.post("/firebase-login", async (req, res) => {
  try {
    const { idToken } = req.body || {};
    const tokenIn = String(idToken || "").trim();
    if (!tokenIn) return res.status(400).json({ message: "MISSING_ID_TOKEN" });

    // ✅ verify Firebase ID token
    const decoded = await auth.verifyIdToken(tokenIn);
    const uid = decoded.uid;

    const decodedEmail = String(decoded.email || "").trim().toLowerCase();

    const userRef = db.collection("users").doc(uid);
    const snap = await userRef.get();
    const prev = snap.exists ? snap.data() || {} : {};

    // ✅ role: dùng role đang có, nếu chưa có thì patient
    // ✅ bootstrap admin theo email env
    let role = String(prev.role || "").trim();
    if (!role) role = "patient";

    if (
      BOOTSTRAP_ADMIN_EMAIL &&
      decodedEmail &&
      decodedEmail === BOOTSTRAP_ADMIN_EMAIL
    ) {
      role = "admin";
    }

    if (!["admin", "doctor", "patient"].includes(role)) role = "patient";

    const email = String(prev.email || decoded.email || "").trim();
    const fullName =
      String(prev.fullName || prev.name || "").trim() ||
      String(decoded.name || "").trim() ||
      (email.includes("@") ? email.split("@")[0] : "Người dùng");

    // patientCode chỉ dành cho patient
    let patientCode = String(prev.patientCode || "").trim();
    if (role === "patient" && !patientCode) {
      patientCode = await allocatePatientCode(uid);
    }

    const toSave = {
      uid,
      role,
      email,
      fullName,
      nameLower: fullName.toLowerCase(),
      avatarUrl: String(prev.avatarUrl || ""),
      patientCode: role === "patient" ? patientCode : "",
      patientCodeLower: role === "patient" ? patientCode.toLowerCase() : "",
      updatedAt: Date.now(),
      ...(snap.exists ? {} : { createdAt: Date.now() }),
    };

    await userRef.set(toSave, { merge: true });
    const profile = { ...prev, ...toSave };

    // ✅ không cần trả token (web tự lấy idToken từ Firebase)
    return res.json({ ok: true, profile });
  } catch (err) {
    console.error("firebase-login error:", err);

    if (String(err?.message || "").includes("Failed to parse")) {
      return res.status(500).json({ message: "INVALID_SERVICE_ACCOUNT_JSON" });
    }
    return res.status(401).json({ message: "INVALID_ID_TOKEN" });
  }
});

module.exports = router;