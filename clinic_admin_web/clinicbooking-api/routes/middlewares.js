const { verifyToken } = require("../jwt");

function requireAuth(roles = []) {
  return (req, res, next) => {
    try {
      const h = req.headers.authorization || "";
      const token = h.startsWith("Bearer ") ? h.slice(7) : "";
      if (!token) return res.status(401).json({ message: "NO_TOKEN" });

      const payload = verifyToken(token);
      req.user = payload;

      if (roles.length && !roles.includes(payload.role)) {
        return res.status(403).json({ message: "FORBIDDEN" });
      }

      next();
    } catch (e) {
      return res.status(401).json({ message: "INVALID_TOKEN" });
    }
  };
}

module.exports = { requireAuth };