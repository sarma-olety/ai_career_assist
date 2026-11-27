// ============================================================
// utils/aiFeedback.js - Groq AI (resume feedback + career chat)
// ============================================================
// Uses Groq's OpenAI-compatible Chat Completions API.
// Sign up at: https://console.groq.com → "API Keys" → "Create API Key"
//
// Model note: Groq shut down llama-3.3-70b-versatile and
// llama-3.1-8b-instant for regular accounts on 16 Aug 2026 and recommends
// openai/gpt-oss-120b and openai/gpt-oss-20b instead.
// See https://console.groq.com/docs/deprecations
// You can override the list with GROQ_MODELS in .env (comma-separated).

const axios = require("axios");

const GROQ_API_URL = "https://api.groq.com/openai/v1/chat/completions";

// Tried in order until one succeeds
const DEFAULT_MODELS = [
  "openai/gpt-oss-120b",      // Best quality
  "openai/gpt-oss-20b",       // Faster, separate rate limit
  "llama-3.3-70b-versatile",  // Only works on accounts that still have access
  "llama-3.1-8b-instant",
];

function getModels() {
  const fromEnv = (process.env.GROQ_MODELS || "")
    .split(",")
    .map((m) => m.trim())
    .filter(Boolean);
  return fromEnv.length ? fromEnv : DEFAULT_MODELS;
}

// GPT-OSS models "think" before answering. Those reasoning tokens use up
// the max_completion_tokens budget, so we keep reasoning short and leave
// the reasoning text out of the response.
const isReasoningModel = (model) => model.startsWith("openai/gpt-oss");

/**
 * Calls Groq, trying each model in turn.
 * @param {Object[]} messages  - [{role, content}]
 * @param {Object}   opts
 * @param {number}   opts.maxTokens   - answer length budget
 * @param {number}   opts.temperature - 0 = predictable, 1 = creative
 * @param {boolean}  opts.json        - force a JSON object reply (JSON mode)
 * @returns {Promise<string>} the model's reply text
 */
async function callGroq(messages, { maxTokens = 1000, temperature = 0.7, json = false } = {}) {
  const apiKey = process.env.GROQ_API_KEY;

  if (!apiKey || apiKey === "your_groq_api_key_here") {
    throw new Error("GROQ_API_KEY not set. Get a free key at: console.groq.com");
  }

  let lastError = null;

  for (const model of getModels()) {
    const reasoning = isReasoningModel(model);
    const body = {
      model,
      messages,
      temperature,
      // Reasoning models get extra room for their (hidden) thinking
      max_completion_tokens: reasoning ? maxTokens + 1000 : maxTokens,
    };
    if (reasoning) {
      body.reasoning_effort = "low";
      body.include_reasoning = false;
    }
    if (json) body.response_format = { type: "json_object" };

    const post = (payload) =>
      axios.post(GROQ_API_URL, payload, {
        headers: {
          Authorization: `Bearer ${apiKey}`,
          "Content-Type": "application/json",
        },
        timeout: 45000,
      });

    try {
      console.log(`🤖 Trying Groq model: ${model}`);

      let response;
      try {
        response = await post(body);
      } catch (firstErr) {
        // 400 = Groq rejected a parameter. Retry once with only the basic
        // fields before giving up on this model. (Retired models also give
        // 400/404 — the retry fails too and we move on to the next model.)
        if (firstErr.response?.status !== 400) throw firstErr;
        const basic = { model, messages, temperature, max_completion_tokens: body.max_completion_tokens };
        console.warn(`⚠️ ${model} rejected request (400) — retrying with basic parameters`);
        response = await post(basic);
      }

      const choice = response.data?.choices?.[0];
      const text = choice?.message?.content?.trim();
      if (!text) {
        throw new Error(
          choice?.finish_reason === "length"
            ? "Reply was cut off (token limit reached)"
            : "Empty response from Groq"
        );
      }

      console.log(`✅ Groq success with: ${model}`);
      return text;
    } catch (err) {
      const status = err.response?.status;
      const msg = err.response?.data?.error?.message || err.message;
      console.error(`❌ ${model} failed (${status ?? "no status"}): ${String(msg).slice(0, 120)}`);
      lastError = err;

      // Wrong key — no point trying other models
      if (status === 401) {
        console.error("🚫 Invalid Groq API key — check console.groq.com/keys");
        break;
      }
      // Anything else (429 rate limit, 400/404 retired model, timeout,
      // empty reply) → try the next model
    }
  }

  throw lastError;
}

/**
 * Generates comprehensive AI feedback for a resume.
 */
async function generateAIFeedback(resumeText, resumeSkills, topJobs) {
  const jobContext = topJobs
    .slice(0, 3)
    .map(
      (j, i) =>
        `Job ${i + 1}: "${j.title}" at ${j.company} | Skills: ${j.jobSkills.join(", ")} | Match: ${j.matchScore}%`
    )
    .join("\n");

  const messages = [
    {
      role: "system",
      content:
        "You are an expert HR recruiter. Always respond with ONLY a valid JSON object — no markdown, no backticks, no extra text.",
    },
    {
      role: "user",
      content: `Analyze this resume and return ONLY a JSON object.

RESUME: ${resumeText.slice(0, 2000)}
SKILLS FOUND: ${resumeSkills.join(", ")}
TOP JOB MATCHES:
${jobContext}

Return this exact JSON structure (fill with real analysis; atsScore is an integer 0-100):
{"atsScore":75,"atsSummary":"Your summary.","strengths":["strength 1","strength 2","strength 3"],"weaknesses":["weakness 1","weakness 2","weakness 3"],"missingSkillsExplained":"Explanation of missing skills.","improvedBullets":["Bullet 1","Bullet 2","Bullet 3"],"topRecommendation":"Most important recommendation.","careerOutlook":"Career trajectory assessment."}`,
    },
  ];

  try {
    // Lower temperature → more consistent ATS scores between runs
    const raw = await callGroq(messages, { maxTokens: 1200, temperature: 0.3, json: true });
    console.log("📝 Response preview:", raw.slice(0, 120));

    // JSON mode should return clean JSON; strip fences just in case a
    // fallback model ignores it
    const cleaned = raw.replace(/```json\s*/gi, "").replace(/```\s*/g, "").trim();
    const start = cleaned.indexOf("{");
    const end = cleaned.lastIndexOf("}");
    const f = JSON.parse(cleaned.slice(start, end + 1));

    const score = Number(f.atsScore);
    return {
      atsScore: Number.isFinite(score) ? Math.max(0, Math.min(100, Math.round(score))) : 50,
      atsSummary: f.atsSummary ?? "Analysis complete.",
      strengths: Array.isArray(f.strengths) ? f.strengths : [],
      weaknesses: Array.isArray(f.weaknesses) ? f.weaknesses : [],
      missingSkillsExplained: f.missingSkillsExplained ?? "",
      improvedBullets: Array.isArray(f.improvedBullets) ? f.improvedBullets : [],
      topRecommendation: f.topRecommendation ?? "",
      careerOutlook: f.careerOutlook ?? "",
    };
  } catch (err) {
    const status = err.response?.status;
    console.error("💥 Groq final error:", status, err.message?.slice(0, 80));

    let msg = "AI feedback unavailable.";
    if (err.message?.includes("not set")) msg = "GROQ_API_KEY not set. Get free key at: console.groq.com";
    else if (status === 401) msg = "Invalid Groq API key. Check your key at console.groq.com/keys";
    else if (status === 429) msg = "Groq rate limit hit. Wait 1 minute and retry.";

    return {
      atsScore: 0,
      atsSummary: msg,
      strengths: [msg],
      weaknesses: [msg],
      missingSkillsExplained: msg,
      improvedBullets: [],
      topRecommendation: msg,
      careerOutlook: "",
    };
  }
}

/**
 * Turns the resume summary from the frontend into text for the system prompt.
 */
function describeResume(ctx) {
  if (!ctx) return "";
  const lines = ["", "The user has uploaded their resume. Use this analysis to personalize your advice:"];
  if (ctx.skills?.length) lines.push(`- Skills: ${ctx.skills.join(", ")}`);
  if (ctx.atsScore !== null && ctx.atsScore !== undefined) {
    lines.push(`- ATS score: ${ctx.atsScore}/100${ctx.atsSummary ? ` — ${ctx.atsSummary}` : ""}`);
  }
  if (ctx.weaknesses?.length) lines.push(`- Weaknesses: ${ctx.weaknesses.join(" | ")}`);
  for (const j of ctx.topJobs || []) {
    const missing = j.missingSkills?.length ? `; missing: ${j.missingSkills.join(", ")}` : "";
    lines.push(`- Matched job: ${j.title} at ${j.company} (${j.matchScore}% match${missing})`);
  }
  return lines.join("\n");
}

/**
 * Handles career assistant chat queries.
 * @param {string}   userMessage
 * @param {Object[]} conversationHistory - prior [{role, content}], already trimmed by the route
 * @param {Object|null} resumeContext    - optional summary of the analyzed resume
 */
async function chatWithCareerAssistant(userMessage, conversationHistory = [], resumeContext = null) {
  const messages = [
    {
      role: "system",
      content:
        "You are CareerAI, a friendly career assistant. Help with resumes, job search, interview prep, skills, and salary negotiation. Be concise and use bullet points." +
        describeResume(resumeContext),
    },
    ...conversationHistory.map((m) => ({ role: m.role, content: m.content })),
    { role: "user", content: userMessage },
  ];

  try {
    return await callGroq(messages, { maxTokens: 600, temperature: 0.7 });
  } catch (err) {
    const status = err.response?.status;
    if (status === 401) throw new Error("Invalid Groq API key. Check console.groq.com/keys");
    if (status === 429) throw new Error("Rate limit hit. Wait 1 minute and retry.");
    throw new Error(`AI error: ${err.message}`);
  }
}

module.exports = { generateAIFeedback, chatWithCareerAssistant, callGroq, describeResume };
