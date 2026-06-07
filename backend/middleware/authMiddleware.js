const jwt = require("jsonwebtoken");

const JWT_SECRET = process.env.JWT_SECRET || "FNC_SECRET_KEY_CHANGE_LATER";

function authMiddleware(req, res, next) {
  const authHeader = req.headers.authorization;

  if (!authHeader || !authHeader.startsWith("Bearer ")) {
    return res.status(401).json({ message: "Token manquant" });
  }

  const token = authHeader.split(" ")[1];

  try {
    req.user = jwt.verify(token, JWT_SECRET);
    next();
  } catch {
    return res.status(401).json({ message: "Token invalide" });
  }
}

module.exports = authMiddleware;