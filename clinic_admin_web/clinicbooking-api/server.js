// server.js
require("dotenv").config();
const express = require("express");
const cors = require("cors");

const authRoutes = require("./routes/auth");
const adminRoutes = require("./routes/admin");
const doctorRoutes = require("./routes/doctor");
const doctorPatientsRoutes = require("./routes/doctorPatients");
const patientRoutes = require("./routes/patient");
const publicRoutes = require("./routes/public");

const app = express();

app.use(cors({
  origin: [
    "http://localhost:5173", // web admin/doctor (vite)
    "http://127.0.0.1:5173",
  ],
  credentials: true,
  allowedHeaders: ["Content-Type", "Authorization"],
  methods: ["GET", "POST", "PUT", "DELETE", "OPTIONS"],
}));

app.use(express.json());

app.get("/", (req, res) => res.json({ message: "ClinicBooking API is running" }));

app.use("/api/auth", authRoutes);
app.use("/api/admin", adminRoutes);
app.use("/api/doctor", doctorRoutes);
app.use("/api/doctor", doctorPatientsRoutes);
app.use("/api/patient", patientRoutes);
app.use("/api/public", publicRoutes);

app.get("/api/health", (req, res) => res.json({ ok: true }));

const PORT = Number(process.env.PORT || 8080);
app.listen(PORT, () => console.log(`API running on http://localhost:${PORT}`));