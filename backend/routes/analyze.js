// ============================================================
// routes/analyze.js - POST /analyze Endpoint
// ============================================================
// Handles resume upload → text extraction → skill extraction
// → job fetching → job matching → calculated ATS score → AI feedback.
// Optional form field "jobDescription": if sent, the ATS score is
// calculated against it (like Jobscan); otherwise against the top 3 jobs.

const express = require("express");
const multer = require("multer");
const router = express.Router();

const { extractTextFromPDF } = require("../utils/pdfParser");
const { extractSkills } = require("../utils/skills");
const { fetchJobsFromAPI } = require("../utils/jobSearch");
const { processJobMatches } = require("../utils/jobMatcher");
const { generateAIFeedback } = require("../utils/aiFeedback");
const { calculateATSScore } = require("../utils/atsScore");

// Configure multer for in-memory file storage (no disk writes)
const upload = multer({
  storage: multer.memoryStorage(),
  limits: {
    fileSize: 5 * 1024 * 1024, // 5MB max file size
  },
  fileFilter: (req, file, cb) => {
    // Only accept PDF files
    if (file.mimetype === "application/pdf") {
      cb(null, true);
    } else {
      cb(new Error("Only PDF files are accepted."), false);
    }
  },
});

/**
 * POST /analyze
 * Accepts a PDF resume and runs the full analysis pipeline.
 * Returns extracted skills, job matches, and AI feedback.
 */
router.post("/", upload.single("resume"), async (req, res) => {
  // Validate file was uploaded
  if (!req.file) {
    return res.status(400).json({
      error: "No file uploaded. Please attach a PDF resume.",
    });
  }

  try {
    console.log(`📄 Processing resume: ${req.file.originalname} (${req.file.size} bytes)`);

    // ── Step 1: Extract text from PDF ──────────────────────
    const resumeText = await extractTextFromPDF(req.file.buffer);
    console.log(`✅ Extracted ${resumeText.length} characters from PDF`);

    // ── Step 2: Extract skills using keyword matching ───────
    const resumeSkills = extractSkills(resumeText);
    console.log(`✅ Found ${resumeSkills.length} skills: ${resumeSkills.slice(0, 10).join(", ")}`);

    if (resumeSkills.length === 0) {
      return res.status(422).json({
        error:
          "No recognizable technical skills were found in the resume. " +
          "Please ensure your resume includes technical skills and is a text-based PDF.",
      });
    }

    // ── Step 3: Fetch jobs for the roles the resume points to ─
    console.log("🔍 Fetching job listings from API...");
    const { jobs: rawJobs, source: jobSource, reason: jobSourceReason, roles } =
      await fetchJobsFromAPI(resumeSkills, resumeText, 8);
    console.log(`✅ Fetched ${rawJobs.length} job listings (source: ${jobSource})`);

    // ── Step 4: Match jobs against resume & rank ────────────
    const topJobs = processJobMatches(rawJobs, resumeSkills, 6);
    console.log(`✅ Top match: "${topJobs[0]?.title}" at ${topJobs[0]?.matchScore}%`);

    // ── Step 5: Calculate the ATS score (formula, no AI) ────
    const jobDescription = String(req.body?.jobDescription || "").slice(0, 10000);
    const ats = calculateATSScore({ resumeText, jobDescription, topJobs });
    console.log(`✅ ATS score ${ats.score}/100 (scored against ${ats.basisLabel})`);

    // ── Step 6: Generate AI feedback via Groq ───────────────
    console.log("🤖 Generating AI feedback...");
    const aiFeedback = await generateAIFeedback(resumeText, resumeSkills, topJobs, ats);
    console.log(`✅ AI feedback generated. ATS Score: ${aiFeedback.atsScore}`);

    // ── Step 7: Return complete analysis ────────────────────
    return res.json({
      success: true,
      fileName: req.file.originalname,
      resumeSkills,
      topJobs,
      // "adzuna" = live listings, "mock" = built-in sample jobs (see jobSourceReason)
      jobSource,
      jobSourceReason: jobSourceReason || null,
      // Roles the job search looked for, e.g. [{label:"Cybersecurity", query:"cyber security", found:8}]
      searchedRoles: (roles || []).map((r) => ({
        key: r.key, label: r.label, query: r.query || r.queries?.[0], found: r.found ?? null,
      })),
      ats,          // calculated ATS score + breakdown + tips
      aiFeedback,
      // Include a truncated version of resume text for download context
      resumeTextPreview: resumeText.slice(0, 500),
    });
  } catch (err) {
    console.error("❌ Analysis error:", err.message);
    return res.status(500).json({
      error: err.message || "An unexpected error occurred during analysis.",
    });
  }
});

// Handle multer-specific errors (file size, wrong type)
router.use((err, req, res, next) => {
  if (err instanceof multer.MulterError) {
    if (err.code === "LIMIT_FILE_SIZE") {
      return res.status(400).json({ error: "File too large. Maximum size is 5MB." });
    }
    return res.status(400).json({ error: err.message });
  }
  if (err.message === "Only PDF files are accepted.") {
    return res.status(400).json({ error: err.message });
  }
  next(err);
});

module.exports = router;
