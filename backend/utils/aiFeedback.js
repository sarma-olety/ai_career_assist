// ============================================================
// utils/aiFeedback.js - Groq AI (100% FREE, no credit card)
// ============================================================
// Groq gives you Llama 3.3 70B for FREE — no billing needed!
// Sign up at: https://console.groq.com
// Click "API Keys" → "Create API Key" → done!
// Free limits: 30 req/min, 14,400 req/day — more than enough!

const axios = require("axios");

const GROQ_API_URL = "https://api.groq.com/openai/v1/chat/completions";

// Free Groq models (best to fastest fallback)
const GROQ_MODELS = [
  "llama-3.3-70b-versatile",   // Best quality, 1000 req/day free
  "llama-3.1-8b-instant",      // Fastest, 14400 req/day free
  "llama3-70b-8192",           // Fallback
  "llama3-8b-8192",            // Last resort fallback
];

/**
 * Call Groq API — OpenAI-compatible format, completely free
 */
async function callGroq(messages, maxTokens = 1000) {
  const apiKey = process.env.GROQ_API_KEY;

  if (!apiKey || apiKey === "your_groq_api_key_here") {
    throw new Error("GROQ_API_KEY not set. Get a free key at: console.groq.com");
  }

  console.log(`🔑 Groq key: ${apiKey.slice(0, 12)}...`);

  let lastError = null;

  for (const model of GROQ_MODELS) {
    try {
      console.log(`🤖 Trying Groq model: ${model}`);

      const response = await axios.post(
        GROQ_API_URL,
        {
          model,
          messages,
          max_tokens: maxTokens,
          temperature: 0.7,
        },
        {
          headers: {
            "Authorization": `Bearer ${apiKey}`,
            "Content-Type": "application/json",
          },
          timeout: 30000,
        }
      );

      const text = response.data?.choices?.[0]?.message?.content;
      if (!text) throw new Error("Empty response from Groq");

      console.log(`✅ Groq success with: ${model}`);
      return text;

    } catch (err) {
      const status = err.response?.status;
      const msg = err.response?.data?.error?.message || err.message;
      console.error(`❌ ${model} failed (${status}): ${msg.slice(0, 100)}`);
      lastError = err;

      // Auth error — stop immediately, key is wrong
      if (status === 401) {
        console.error("🚫 Invalid Groq API key — check console.groq.com");
        break;
      }
      // Rate limit — try next model (different models have different limits)
      if (status === 429) {
        console.log("⚠️ Rate limited on this model, trying next...");
        continue;
      }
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
    .map((j, i) =>
      `Job ${i + 1}: "${j.title}" at ${j.company} | Skills: ${j.jobSkills.join(", ")} | Match: ${j.matchScore}%`
    )
    .join("\n");

  const messages = [
    {
      role: "system",
      content: "You are an expert HR recruiter. Always respond with ONLY valid JSON — no markdown, no backticks, no extra text.",
    },
    {
      role: "user",
      content: `Analyze this resume and return ONLY a JSON object.

RESUME: ${resumeText.slice(0, 2000)}
SKILLS FOUND: ${resumeSkills.join(", ")}
TOP JOB MATCHES:
${jobContext}

Return this exact JSON structure (fill with real analysis):
{"atsScore":75,"atsSummary":"Your summary.","strengths":["strength 1","strength 2","strength 3"],"weaknesses":["weakness 1","weakness 2","weakness 3"],"missingSkillsExplained":"Explanation of missing skills.","improvedBullets":["Bullet 1","Bullet 2","Bullet 3"],"topRecommendation":"Most important recommendation.","careerOutlook":"Career trajectory assessment."}`,
    },
  ];

  try {
    const raw = await callGroq(messages, 1000);
    console.log("📝 Response preview:", raw.slice(0, 120));

    // Clean markdown if present
    const cleaned = raw.replace(/```json\s*/gi, "").replace(/```\s*/g, "").trim();
    const start = cleaned.indexOf("{");
    const end = cleaned.lastIndexOf("}");
    const f = JSON.parse(cleaned.slice(start, end + 1));

    return {
      atsScore: typeof f.atsScore === "number" ? f.atsScore : 50,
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
      atsScore: 0, atsSummary: msg,
      strengths: [msg], weaknesses: [msg],
      missingSkillsExplained: msg, improvedBullets: [],
      topRecommendation: msg, careerOutlook: "",
    };
  }
}

/**
 * Handles career assistant chat queries.
 */
async function chatWithCareerAssistant(userMessage, conversationHistory = []) {
  const messages = [
    {
      role: "system",
      content: "You are CareerAI, a friendly career assistant. Help with resumes, job search, interview prep, skills, and salary negotiation. Be concise and use bullet points.",
    },
    ...conversationHistory.slice(-6).map((m) => ({
      role: m.role,
      content: m.content,
    })),
    { role: "user", content: userMessage },
  ];

  try {
    return (await callGroq(messages, 500)).trim();
  } catch (err) {
    const status = err.response?.status;
    if (status === 401) throw new Error("Invalid Groq API key. Check console.groq.com/keys");
    if (status === 429) throw new Error("Rate limit hit. Wait 1 minute and retry.");
    throw new Error(`AI error: ${err.message}`);
  }
}

module.exports = { generateAIFeedback, chatWithCareerAssistant };