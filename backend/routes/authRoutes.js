const express = require("express");
const bcrypt = require("bcryptjs");
const jwt = require("jsonwebtoken");
const { readUsers } = require("../utils/userDb");

const router = express.Router();

const JWT_SECRET = process.env.JWT_SECRET || "FNC_SECRET_KEY_CHANGE_LATER";

router.post("/login", async (req, res) => {
  try {
    const { username, password } = req.body || {};

    if (!username || !password) {
      return res.status(400).json({ message: "Utilisateur et mot de passe requis" });
    }

    const users = readUsers();

    const user = users.find(u =>
      u.username === username ||
      u.name === username
    );

    if (!user) {
      return res.status(401).json({ message: "Utilisateur introuvable" });
    }

    let validPassword = false;

    if (user.password && user.password.startsWith("$2")) {
      validPassword = await bcrypt.compare(password, user.password);
    } else {
      validPassword = password === user.password;
    }

    if (!validPassword) {
      return res.status(401).json({ message: "Mot de passe incorrect" });
    }

    const token = jwt.sign(
      {
        id: user.id,
        username: user.username,
        name: user.name || user.username,
        role: user.role,
        departments: user.departments || []
      },
      JWT_SECRET,
      { expiresIn: "8h" }
    );

    res.json({
      token,
      user: {
        id: user.id,
        username: user.username,
        name: user.name || user.username,
        role: user.role,
        departments: user.departments || []
      }
    });

  } catch (error) {
    console.error("Erreur login:", error);
    res.status(500).json({ message: "Erreur serveur" });
  }
});

module.exports = router;