// ============================================================
// routes/chat.js - POST /chat Endpoint
// ============================================================
// Powers the AI career chat assistant with conversation history support.

const express = require("express");
const router = express.Router();
const { chatWithCareerAssistant } = require("../utils/aiFeedback");

const MAX_HISTORY = 6;               // prior messages passed to the model
const MAX_HISTORY_MSG_CHARS = 2000;  // per message, keeps the prompt small

/** Truncates a value to a short string (guards against oversized input). */
const short = (v, n) => String(v ?? "").slice(0, n);

/**
 * Validates and trims the optional resume summary sent by the frontend.
 * Returns null if nothing usable was sent.
 */
function sanitizeResumeContext(ctx) {
  if (!ctx || typeof ctx !== "object") return null;
  const list = (arr, max, n) =>
    Array.isArray(arr) ? arr.slice(0, max).map((x) => short(x, n)) : [];

  const clean = {
    skills: list(ctx.skills, 40, 40),
    atsScore: typeof ctx.atsScore === "number" ? ctx.atsScore : null,
    atsSummary: short(ctx.atsSummary, 400),
    weaknesses: list(ctx.weaknesses, 3, 300),
    topJobs: Array.isArray(ctx.topJobs)
      ? ctx.topJobs.slice(0, 3).map((j) => ({
          title: short(j?.title, 100),
          company: short(j?.company, 100),
          matchScore: Number(j?.matchScore) || 0,
          missingSkills: list(j?.missingSkills, 6, 40),
        }))
      : [],
  };
  return clean.skills.length || clean.topJobs.length ? clean : null;
}

/**
 * POST /chat
 * Accepts a user message, optional conversation history and an optional
 * summary of the analyzed resume. Returns the AI assistant's reply.
 * Body: { message: string, history: [{role, content}], resumeContext?: {...} }
 */
router.post("/", async (req, res) => {
  const { message, history = [], resumeContext = null } = req.body;

  // Validate input
  if (!message || typeof message !== "string" || message.trim().length === 0) {
    return res.status(400).json({
      error: "Message is required.",
    });
  }

  if (message.trim().length > 1000) {
    return res.status(400).json({
      error: "Message is too long. Please keep it under 1000 characters.",
    });
  }

  try {
    // Filter history to only include valid role/content pairs
    const safeHistory = (Array.isArray(history) ? history : [])
      .filter((msg) => msg && msg.content && ["user", "assistant"].includes(msg.role))
      .slice(-MAX_HISTORY)
      .map((msg) => ({ role: msg.role, content: short(msg.content, MAX_HISTORY_MSG_CHARS) }));

    const reply = await chatWithCareerAssistant(
      message.trim(),
      safeHistory,
      sanitizeResumeContext(resumeContext)
    );

    return res.json({
      success: true,
      reply,
    });
  } catch (err) {
    console.error("Chat error:", err.message);
    return res.status(500).json({
      error: err.message || "Chat assistant is unavailable. Please try again.",
    });
  }
});

module.exports = router;
