// ============================================================
// routes/chat.js - POST /chat Endpoint
// ============================================================
// Powers the AI career chat assistant with conversation history support.

const express = require("express");
const router = express.Router();
const { chatWithCareerAssistant } = require("../utils/aiFeedback");

/**
 * POST /chat
 * Accepts a user message and optional conversation history.
 * Returns the AI assistant's reply.
 * Body: { message: string, history: [{role, content}] }
 */
router.post("/", async (req, res) => {
  const { message, history = [] } = req.body;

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
    const safeHistory = (history || [])
      .filter((msg) => msg.role && msg.content && ["user", "assistant"].includes(msg.role))
      .slice(-10); // keep max 10 messages of history

    const reply = await chatWithCareerAssistant(message.trim(), safeHistory);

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
