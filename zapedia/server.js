const path = require("path");
const express = require("express");
const cors = require("cors");
const dotenv = require("dotenv");
const mysql = require("mysql2/promise");
const bcrypt = require("bcryptjs");

dotenv.config({ path: path.join(__dirname, ".env") });

const PORT = process.env.PORT || 4000;
const allowedOrigins = process.env.ALLOWED_ORIGINS
  ? process.env.ALLOWED_ORIGINS.split(",").map((origin) => origin.trim())
  : true;

const app = express();

app.use(
  cors({
    origin: allowedOrigins,
    credentials: false,
  })
);
app.use(express.json());
app.use(express.static(__dirname));

const pool = mysql.createPool({
  host: process.env.DB_HOST || "localhost",
  user: process.env.DB_USER || "root",
  password: process.env.DB_PASSWORD || "",
  database: process.env.DB_NAME || "zapedia",
  waitForConnections: true,
  connectionLimit: 10,
  queueLimit: 0,
});

const basicFieldError = (field) => `${field} wajib diisi.`;

app.get("/health", async (_req, res) => {
  try {
    const [result] = await pool.query("SELECT 1 AS ok");
    res.json({ status: "ok", db: result[0].ok === 1 });
  } catch (error) {
    res.status(500).json({ status: "error", message: error.message });
  }
});

app.post("/api/auth/register", async (req, res) => {
  try {
    const { fullName, email, password } = req.body;

    if (!fullName) return res.status(400).json({ message: basicFieldError("Nama lengkap") });
    if (!email) return res.status(400).json({ message: basicFieldError("Email") });
    if (!password)
      return res.status(400).json({ message: basicFieldError("Password") });

    if (password.length < 6) {
      return res.status(400).json({ message: "Password minimal 6 karakter." });
    }

    const normalizedEmail = String(email).toLowerCase();

    const [existing] = await pool.query("SELECT id FROM users WHERE email = ?", [
      normalizedEmail,
    ]);

    if (existing.length > 0) {
      return res.status(409).json({ message: "Email sudah terdaftar." });
    }

    const passwordHash = await bcrypt.hash(password, 10);

    await pool.query(
      "INSERT INTO users (full_name, email, password_hash) VALUES (?, ?, ?)",
      [fullName, normalizedEmail, passwordHash]
    );

    res.status(201).json({
      message: "Akun berhasil dibuat! Silakan login.",
    });
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: "Terjadi kesalahan pada server." });
  }
});

app.post("/api/auth/login", async (req, res) => {
  try {
    const { email, password } = req.body;

    if (!email) return res.status(400).json({ message: basicFieldError("Email") });
    if (!password)
      return res.status(400).json({ message: basicFieldError("Password") });

    const normalizedEmail = String(email).toLowerCase();

    const [users] = await pool.query(
      "SELECT id, full_name, email, password_hash FROM users WHERE email = ?",
      [normalizedEmail]
    );

    if (users.length === 0) {
      return res.status(404).json({ message: "Email belum terdaftar." });
    }

    const user = users[0];
    const passwordValid = await bcrypt.compare(password, user.password_hash);

    if (!passwordValid) {
      return res.status(401).json({ message: "Password salah." });
    }

    res.json({
      message: "Login berhasil!",
      user: {
        id: user.id,
        fullName: user.full_name,
        email: user.email,
      },
    });
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: "Terjadi kesalahan pada server." });
  }
});

app.listen(PORT, () => {
  console.log(`Zapedia server running on http://localhost:${PORT}`);
});
