// clinicbooking-api/routes/admin.js
const express = require("express");
const router = express.Router();

const { admin, auth, db } = require("../firebaseAdmin");
const { requireAuth } = require("../middleware/authz");
const { sendVerifyEmail } = require("../lib/mailer");

const MORNING = ["08:00-09:00","09:00-10:00","10:00-11:00","11:00-12:00"];
const AFTERNOON = ["13:00-14:00","14:00-15:00","15:00-16:00","16:00-17:00"];

function isISODate(s) {
  return /^\d{4}-\d{2}-\d{2}$/.test(String(s || ""));
}

function addDays(dateStr, n) {
  const [y, m, d] = dateStr.split("-").map(Number);
  const dt = new Date(y, m - 1, d);
  dt.setDate(dt.getDate() + n);
  const yy = dt.getFullYear();
  const mm = String(dt.getMonth() + 1).padStart(2, "0");
  const dd = String(dt.getDate()).padStart(2, "0");
  return `${yy}-${mm}-${dd}`;
}

function shuffle(arr) {
  const a = [...arr];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

// ✅ only admin
router.use(requireAuth(["admin"]));

router.get("/me", (req, res) => {
  return res.json({
    uid: req.user?.uid,
    role: req.user?.role,
    email: req.user?.email,
  });
});

router.get("/users", async (req, res) => {
  try {
    const snap = await db.collection("users").orderBy("createdAt", "desc").get();
    const items = snap.docs.map((d) => ({ id: d.id, ...d.data() }));
    return res.json(items);
  } catch (e) {
    console.error("GET /admin/users error:", e);
    return res.status(500).json({ message: "GET_USERS_FAILED" });
  }
});

router.get("/doctors", async (req, res) => {
  try {
    const snap = await db.collection("doctors").orderBy("createdAt", "desc").get();
    const items = snap.docs.map((d) => ({
      doctorId: d.id,
      ...d.data(),
    }));
    return res.json({ items });
  } catch (e) {
    console.error("GET /admin/doctors error:", e);
    return res.status(500).json({ message: "GET_DOCTORS_FAILED" });
  }
});

router.delete("/doctors/:doctorId", async (req, res) => {
  try {
    const doctorId = String(req.params.doctorId || "").trim();
    if (!doctorId) return res.status(400).json({ message: "DOCTOR_ID_REQUIRED" });

    await db.collection("doctors").doc(doctorId).delete();
    return res.json({ ok: true });
  } catch (e) {
    console.error("DELETE /admin/doctors/:doctorId error:", e);
    return res.status(500).json({ message: "DELETE_DOCTOR_FAILED" });
  }
});

function normalizeName({ lastName, middleName, firstName }) {
  const ln = String(lastName || "").trim();
  const mn = String(middleName || "").trim();
  const fn = String(firstName || "").trim();
  const full = `${ln} ${mn} ${fn}`.replace(/\s+/g, " ").trim();
  return { ln, mn, fn, full };
}

async function doctorIdExists(id) {
  const snap = await db.collection("doctors").doc(String(id)).get();
  return snap.exists;
}

async function generateDoctorId() {
  for (let i = 0; i < 50; i++) {
    const id = String(Math.floor(100 + Math.random() * 900));
    if (!(await doctorIdExists(id))) return id;
  }
  let cur = 100;
  while (cur < 5000) {
    if (!(await doctorIdExists(String(cur)))) return String(cur);
    cur++;
  }
  throw new Error("DOCTOR_ID_GENERATE_FAILED");
}

router.post("/create-account", async (req, res) => {
  const {
    email,
    password,
    role,
    firstName,
    middleName,
    lastName,
    gender,
    specialty,
    doctorId,
  } = req.body || {};

  const em = String(email || "").trim().toLowerCase();
  const pw = String(password || "");
  const r = String(role || "").trim();

  if (!em) return res.status(400).json({ message: "MISSING_EMAIL" });
  if (!pw || pw.length < 6) return res.status(400).json({ message: "PASSWORD_TOO_SHORT" });
  if (!["admin", "doctor"].includes(r)) return res.status(400).json({ message: "ROLE_INVALID" });

  const name = normalizeName({ lastName, middleName, firstName });
  if (!name.ln || !name.fn) return res.status(400).json({ message: "NAME_REQUIRED" });

  let finalDoctorId = "";
  const gen = r === "doctor" ? String(gender || "").trim() : "";
  const sp = r === "doctor" ? String(specialty || "").trim() : "";

  if (r === "doctor") {
    if (!sp) return res.status(400).json({ message: "SPECIALTY_REQUIRED" });

    const rawId = String(doctorId || "").trim();
    if (rawId) {
      if (!/^\d+$/.test(rawId)) return res.status(400).json({ message: "DOCTOR_ID_INVALID" });
      if (await doctorIdExists(rawId)) return res.status(409).json({ message: "DOCTOR_ID_ALREADY_EXISTS" });
      finalDoctorId = rawId;
    } else {
      finalDoctorId = await generateDoctorId();
    }
  }

  try {
    await auth.getUserByEmail(em);
    return res.status(409).json({ message: "EMAIL_ALREADY_EXISTS" });
  } catch (e) {
    // user-not-found => ok
  }

  let createdUid = "";

  try {
    // 1) tạo Firebase Auth user
    const userRecord = await auth.createUser({
      email: em,
      password: pw,
      displayName: name.full || undefined,
    });
    createdUid = userRecord.uid;

    // 2) lưu Firestore (batch commit trước)
    const batch = db.batch();

    batch.set(db.collection("users").doc(createdUid), {
      uid: createdUid,
      email: em,
      role: r,
      firstName: name.fn,
      middleName: name.mn,
      lastName: name.ln,
      name: name.full,
      doctorId: r === "doctor" ? finalDoctorId : "",
      gender: r === "doctor" ? gen : "",
      specialty: r === "doctor" ? sp : "",
      active: true,
      createdAt: admin.firestore.FieldValue.serverTimestamp(),
      updatedAt: admin.firestore.FieldValue.serverTimestamp(),
    });

    if (r === "doctor") {
      batch.set(db.collection("doctors").doc(finalDoctorId), {
        doctorId: finalDoctorId,
        uid: createdUid,
        userId: createdUid,
        name: name.full,
        gender: gen,
        specialty: sp,
        active: true,
        createdAt: admin.firestore.FieldValue.serverTimestamp(),
        updatedAt: admin.firestore.FieldValue.serverTimestamp(),
      });
    }

    await batch.commit();

    // 3) tạo link verify + gửi mail (sau commit để khỏi lệch dữ liệu)
    const actionCodeSettings = {
      url: String(process.env.VERIFY_REDIRECT_URL || "http://localhost:5173/login").trim(),
      handleCodeInApp: false,
    };

    const verifyLink = await auth.generateEmailVerificationLink(em, actionCodeSettings);

    try {
      await sendVerifyEmail(em, verifyLink);
    } catch (mailErr) {
      console.error("SEND_VERIFY_EMAIL_FAILED:", mailErr?.message || mailErr);

      // ✅ KHÔNG rollback user nữa để tránh tạo xong rồi mất luôn
      // => trả lỗi để admin biết, nhưng tài khoản vẫn tồn tại
      // admin có thể bấm "gửi lại" (mình sẽ chỉ bạn phía dưới)
      return res.status(500).json({ message: "SEND_VERIFY_EMAIL_FAILED" });
    }

    return res.json({ ok: true, uid: createdUid, doctorId: finalDoctorId });
  } catch (err) {
    console.error("create-account error:", err);

    // rollback nếu lỗi xảy ra trước/giữa quá trình
    if (createdUid) {
      try { await auth.deleteUser(createdUid); } catch {}
      // (Firestore batch commit fail thì chưa có doc; nếu fail sau commit thì bạn sẽ thấy)
    }

    return res.status(500).json({ message: "CREATE_ACCOUNT_FAILED" });
  }
});

router.post("/week-schedules/randomize", async (req, res) => {
  try {
    const ws = String(req.body?.weekStart || "").trim();
    if (!isISODate(ws)) return res.status(400).json({ message: "WEEKSTART_INVALID" });

    const doctorsSnap = await db.collection("doctors").where("active", "==", true).get();
    let doctors = doctorsSnap.docs.map((d) => ({ doctorId: d.id, ...(d.data() || {}) }));

    if (doctors.length === 0) return res.status(400).json({ message: "NO_DOCTORS" });
    doctors = shuffle(doctors);

    const schedRef = db.collection("schedules").doc(ws);
    await schedRef.set({ weekStart: ws, updatedAt: Date.now() }, { merge: true });

    const batch = db.batch();

    const old = await schedRef.collection("items").get();
    old.docs.forEach((docu) => batch.delete(docu.ref));

    function pickNot(excludeId) {
      const pool = doctors.filter((x) => x.doctorId !== excludeId);
      const list = pool.length ? pool : doctors;
      return list[Math.floor(Math.random() * list.length)];
    }

    const hasTwoFixed = doctors.length === 2;
    const A = doctors[0];
    const B = doctors[1];

    let lastMorningId = "";
    let lastAfternoonId = "";

    for (let i = 0; i < 7; i++) {
      const date = addDays(ws, i);

      let morningDoc, afternoonDoc;

      if (hasTwoFixed) {
        if (i % 2 === 0) { morningDoc = A; afternoonDoc = B; }
        else { morningDoc = B; afternoonDoc = A; }
      } else {
        if (lastMorningId && lastAfternoonId && i % 2 === 1) {
          const m = doctors.find((x) => x.doctorId === lastAfternoonId);
          const a = doctors.find((x) => x.doctorId === lastMorningId);
          if (m && a && m.doctorId !== a.doctorId) {
            morningDoc = m;
            afternoonDoc = a;
          }
        }

        if (!morningDoc) {
          morningDoc = pickNot("");
          let candidate = pickNot(morningDoc.doctorId);
          if (candidate.doctorId === lastAfternoonId && doctors.length > 2) {
            candidate = pickNot(morningDoc.doctorId);
          }
          afternoonDoc = candidate;
        }
      }

      lastMorningId = morningDoc.doctorId;
      lastAfternoonId = afternoonDoc.doctorId;

      for (const slot of MORNING) {
        const ref = schedRef.collection("items").doc(`${date}_${slot}`);
        batch.set(ref, {
          weekStart: ws,
          date,
          slot,
          doctorId: morningDoc.doctorId,
          doctorName: morningDoc.name || "",
          doctorUid: morningDoc.uid || morningDoc.userId || "",
          updatedAt: Date.now(),
        });
      }

      for (const slot of AFTERNOON) {
        const ref = schedRef.collection("items").doc(`${date}_${slot}`);
        batch.set(ref, {
          weekStart: ws,
          date,
          slot,
          doctorId: afternoonDoc.doctorId,
          doctorName: afternoonDoc.name || "",
          doctorUid: afternoonDoc.uid || afternoonDoc.userId || "",
          updatedAt: Date.now(),
        });
      }
    }

    await batch.commit();
    return res.json({ ok: true, weekStart: ws, doctors: doctors.length });
  } catch (e) {
    console.error("randomize error:", e);
    return res.status(500).json({ message: "RANDOMIZE_FAILED" });
  }
});

router.get("/schedules/week", async (req, res) => {
  try {
    const start = String(req.query?.start || "").trim();
    if (!isISODate(start)) return res.status(400).json({ message: "START_INVALID" });

    const schedRef = db.collection("schedules").doc(start);
    const snap = await schedRef.collection("items").get();

    const items = snap.docs.map((d) => ({ id: d.id, ...d.data() }));
    return res.json({ ok: true, weekStart: start, items });
  } catch (e) {
    console.error("GET /admin/schedules/week error:", e);
    return res.status(500).json({ message: "GET_WEEK_SCHEDULES_FAILED" });
  }
});

router.post("/schedules", async (req, res) => {
  try {
    const ws = String(req.body?.weekStart || "").trim();
    const items = Array.isArray(req.body?.items) ? req.body.items : [];

    if (!isISODate(ws)) return res.status(400).json({ message: "WEEKSTART_INVALID" });

    const schedRef = db.collection("schedules").doc(ws);
    await schedRef.set({ weekStart: ws, updatedAt: Date.now() }, { merge: true });

    const batch = db.batch();

    const old = await schedRef.collection("items").get();
    old.docs.forEach((docu) => batch.delete(docu.ref));

    for (const it of items) {
      const date = String(it.date || "").trim();
      const slot = String(it.slot || "").trim();
      if (!isISODate(date) || !slot) continue;

      const ref = schedRef.collection("items").doc(`${date}_${slot}`);
      batch.set(ref, {
        weekStart: ws,
        date,
        slot,
        doctorId: String(it.doctorId || ""),
        doctorName: String(it.doctorName || ""),
        doctorUid: String(it.doctorUid || ""),
        updatedAt: Date.now(),
      });
    }

    await batch.commit();
    return res.json({ ok: true });
  } catch (e) {
    console.error("POST /admin/schedules error:", e);
    return res.status(500).json({ message: "SAVE_WEEK_SCHEDULES_FAILED" });
  }
});

router.post("/schedules/assign-shift", async (req, res) => {
  try {
    const weekStart = String(req.body?.weekStart || "").trim();
    const date = String(req.body?.date || "").trim();
    const shift = String(req.body?.shift || "").trim();
    const doctorId = String(req.body?.doctorId || "").trim();

    if (!isISODate(weekStart)) return res.status(400).json({ message: "WEEKSTART_INVALID" });
    if (!isISODate(date)) return res.status(400).json({ message: "DATE_INVALID" });
    if (!["morning", "afternoon"].includes(shift)) return res.status(400).json({ message: "SHIFT_INVALID" });
    if (!doctorId) return res.status(400).json({ message: "DOCTOR_ID_REQUIRED" });

    const docSnap = await db.collection("doctors").doc(doctorId).get();
    if (!docSnap.exists) return res.status(404).json({ message: "DOCTOR_NOT_FOUND" });

    const docData = docSnap.data() || {};
    const doctorName = String(docData.name || "");
    const doctorUid = String(docData.uid || docData.userId || "");

    const schedRef = db.collection("schedules").doc(weekStart);
    await schedRef.set({ weekStart, updatedAt: Date.now() }, { merge: true });

    const slots = shift === "morning" ? MORNING : AFTERNOON;

    const batch = db.batch();
    for (const slot of slots) {
      const ref = schedRef.collection("items").doc(`${date}_${slot}`);
      batch.set(
        ref,
        {
          weekStart,
          date,
          slot,
          doctorId,
          doctorName,
          doctorUid,
          updatedAt: Date.now(),
        },
        { merge: true }
      );
    }

    await batch.commit();
    return res.json({ ok: true });
  } catch (e) {
    console.error("assign-shift error:", e);
    return res.status(500).json({ message: "ASSIGN_SHIFT_FAILED" });
  }
});

// POST /api/admin/resend-verify
router.post("/resend-verify", async (req, res) => {
  try {
    const email = String(req.body?.email || "").trim().toLowerCase();
    if (!email) return res.status(400).json({ message: "MISSING_EMAIL" });

    const u = await auth.getUserByEmail(email);
    if (u.emailVerified) return res.json({ ok: true, alreadyVerified: true });

    const actionCodeSettings = {
      url: String(process.env.VERIFY_REDIRECT_URL || "http://localhost:5173/login").trim(),
      handleCodeInApp: false,
    };

    const verifyLink = await auth.generateEmailVerificationLink(email, actionCodeSettings);
    await sendVerifyEmail(email, verifyLink);

    return res.json({ ok: true });
  } catch (e) {
    console.error("resend-verify error:", e);
    return res.status(500).json({ message: "RESEND_VERIFY_FAILED" });
  }
});

module.exports = router;