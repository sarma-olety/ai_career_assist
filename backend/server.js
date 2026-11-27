// ============================================================
// server.js - AI Career Assistant Backend Server
// ============================================================
// Entry point for the Express.js backend application.
// Handles middleware setup, route registration, and server startup.

require("dotenv").config(); // Load environment variables from .env

const express = require("express");
const cors = require("cors");

// Route handlers
const analyzeRouter = require("./routes/analyze");
const downloadRouter = require("./routes/download");
const chatRouter = require("./routes/chat");

const app = express();
const PORT = process.env.PORT || 5000;

// ── Middleware ─────────────────────────────────────────────
// Enable CORS for the frontend origin
app.use(
  cors({
    origin: process.env.FRONTEND_URL || "http://localhost:3000",
    methods: ["GET", "POST"],
    allowedHeaders: ["Content-Type"],
  })
);

// Parse JSON request bodies (for /download and /chat endpoints)
app.use(express.json({ limit: "10mb" }));
app.use(express.urlencoded({ extended: true }));

// Request logging middleware (lightweight)
app.use((req, res, next) => {
  console.log(`${new Date().toISOString()} ${req.method} ${req.path}`);
  next();
});

// ── Routes ─────────────────────────────────────────────────
app.use("/analyze", analyzeRouter);
app.use("/download", downloadRouter);
app.use("/chat", chatRouter);

// Health check endpoint
app.get("/health", (req, res) => {
  res.json({
    status: "ok",
    timestamp: new Date().toISOString(),
    services: {
      groq: !!process.env.GROQ_API_KEY && process.env.GROQ_API_KEY !== "your_groq_api_key_here",
      adzuna:
        !!process.env.ADZUNA_APP_ID &&
        !!process.env.ADZUNA_APP_KEY &&
        process.env.ADZUNA_APP_ID !== "your_adzuna_app_id_here",
    },
  });
});

// ── Global Error Handler ───────────────────────────────────
app.use((err, req, res, next) => {
  console.error("Unhandled error:", err.message);
  res.status(500).json({
    error: "An internal server error occurred. Please try again.",
  });
});

// 404 handler
app.use((req, res) => {
  res.status(404).json({ error: `Route ${req.path} not found.` });
});

// ── Start Server ───────────────────────────────────────────
app.listen(PORT, () => {
  console.log("\n" + "═".repeat(50));
  console.log("  🚀 AI Career Assistant Backend Running!");
  console.log("═".repeat(50));
  console.log(`  Server:  http://localhost:${PORT}`);
  console.log(`  Health:  http://localhost:${PORT}/health`);
  console.log("─".repeat(50));
  console.log(
    `  Groq:    ${
      process.env.GROQ_API_KEY && process.env.GROQ_API_KEY !== "your_groq_api_key_here"
        ? "✅ Configured"
        : "❌ Not configured (add to .env)"
    }`
  );
  console.log(
    `  Adzuna:  ${
      process.env.ADZUNA_APP_ID && process.env.ADZUNA_APP_ID !== "your_adzuna_app_id_here"
        ? "✅ Configured"
        : "⚠️  Not configured (using mock jobs)"
    }`
  );
  console.log("═".repeat(50) + "\n");
});

module.exports = app;