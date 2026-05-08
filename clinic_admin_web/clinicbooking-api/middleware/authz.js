// clinicbooking-api/middleware/authz.js
const { auth, db } = require("../firebaseAdmin");

function requireAuth(roles = []) {
  return async (req, res, next) => {
    try {
      const h = req.headers.authorization || "";
      const idToken = h.startsWith("Bearer ") ? h.slice(7) : "";
      if (!idToken) return res.status(401).json({ message: "MISSING_TOKEN" });

      // ✅ verify Firebase ID token
      const decoded = await auth.verifyIdToken(idToken);
      const uid = decoded.uid;

      // ✅ chặn user chưa xác thực email
      // (Firebase sẽ set email_verified=true sau khi bấm link)
      if (decoded.email_verified === false) {
        return res.status(403).json({ message: "EMAIL_NOT_VERIFIED" });
      }

      // ✅ lấy role từ Firestore users/{uid}
      const userSnap = await db.collection("users").doc(uid).get();
      const userData = userSnap.exists ? userSnap.data() || {} : {};
      const role = String(userData.role || "patient").trim();

      req.user = {
        uid,
        email: decoded.email || userData.email || "",
        role,
      };

      if (roles.length > 0 && !roles.includes(role)) {
        return res.status(403).json({ message: "FORBIDDEN" });
      }

      return next();
    } catch (e) {
      console.error("requireAuth error:", e?.message || e);
      return res.status(401).json({ message: "INVALID_TOKEN" });
    }
  };
}

module.exports = { requireAuth };