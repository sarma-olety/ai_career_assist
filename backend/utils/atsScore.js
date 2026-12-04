// ============================================================
// utils/atsScore.js - Calculated ATS score (no AI guessing)
// ============================================================
// There is no universal "ATS score": real applicant tracking systems
// (Workday, Greenhouse, Lever, Taleo...) don't publish one. Resume-checker
// sites such as Jobscan compute a "match rate" against a job description.
// Jobscan documents its priorities (hard skills first, then education when
// an advanced degree is required, job title, soft skills) plus separate
// "searchability" checks (contact info, section headings, dates).
//
// This file follows that published approach. The exact weights below are
// this project's own choice — Jobscan does not publish its weights.
//
//   ATS score (0-100) = Job match (80 points) + Searchability (20 points)
//
//   Job match is scored against EITHER the job description the user pasted
//   OR (if none) the combined skills of the top 3 matched jobs:
//     Hard skills  60%  - weighted: skills the job mentions more count more
//     Education    15%  - only when the job asks for a master's or PhD
//     Job title    15%  - only when the job title is known
//     Soft skills  10%  - only when the job lists soft skills
//   Parts that don't apply are left out and the rest are scaled up to 80.
//
//   Searchability checks (20 points): email, phone, profile link,
//   Education / Experience-or-Projects / Skills headings, dates, and
//   enough readable text in the PDF.
//
//   Like Jobscan, word count and measurable results are NOT scored;
//   they are reported as tips.

const { countSkillMentions } = require("./skills");

const JOB_MATCH_POINTS = 80;

// Relative weights inside "Job match" (Jobscan's order of priority)
const MATCH_WEIGHTS = { hardSkills: 60, education: 15, jobTitle: 15, softSkills: 10 };

// ── Soft skills ────────────────────────────────────────────
// canonical name → pattern (case-insensitive)
const SOFT_SKILLS = {
  communication: /\bcommunicat(e|ion|ions|ing)\b/i,
  teamwork: /\b(team ?work|team player|work(ing)? in (a )?teams?)\b/i,
  collaboration: /\bcollaborat(e|ion|ive|ing)\b/i,
  leadership: /\b(leadership|led a team|team lead)\b/i,
  "problem solving": /\bproblem[- ]solv(ing|er)\b/i,
  "critical thinking": /\bcritical thinking\b/i,
  "analytical skills": /\banalytical\b/i,
  "time management": /\btime[- ]management\b/i,
  adaptability: /\b(adaptab(le|ility)|flexib(le|ility))\b/i,
  "attention to detail": /\b(attention to detail|detail[- ]oriented)\b/i,
  creativity: /\b(creativ(e|ity)|innovative)\b/i,
  "self-motivated": /\b(self[- ]motivated|self[- ]starter|proactive)\b/i,
  "interpersonal skills": /\binterpersonal\b/i,
  "presentation skills": /\bpresentation skills?\b/i,
  mentoring: /\bmentor(ing|ed)?\b/i,
  "decision making": /\bdecision[- ]making\b/i,
  "stakeholder management": /\bstakeholder(s| management)\b/i,
  ownership: /\b(ownership|take ownership)\b/i,
  "fast learner": /\b(fast|quick) learner\b/i,
  multitasking: /\bmulti[- ]?task(ing)?\b/i,
};

function findSoftSkills(text) {
  return Object.keys(SOFT_SKILLS).filter((k) => SOFT_SKILLS[k].test(text || ""));
}

// ── Education level ────────────────────────────────────────
// 0 = none found, 1 = bachelor's, 2 = master's, 3 = PhD
function educationLevel(text) {
  const t = text || "";
  // Short abbreviations are matched case-sensitively so that "MS Excel",
  // "to be" or "BS" in other words aren't read as degrees
  if (/\b(ph\.?\s?d|doctorate|doctoral)\b/i.test(t)) return 3;
  if (/\b(master'?s|postgraduate|post-graduate)\b/i.test(t) ||
      /\b(M\.\s?Tech|MTech|M\.\s?Sc|MSc|M\.S\.|MBA|MCA|M\.E\.)(?![A-Za-z])/.test(t) ||
      /\bMS\s+(in|degree)\b/.test(t)) return 2;
  if (/\b(bachelor'?s|undergraduate)\b/i.test(t) ||
      /\b(B\.\s?Tech|BTech|B\.\s?Sc|BSc|B\.S\.|BCA|B\.\s?Com|B\.E\.)(?![A-Za-z])/.test(t) ||
      /\b(BS|BE)\s+(in|degree)\b/.test(t)) return 1;
  return 0;
}
const LEVEL_NAMES = ["none", "bachelor's", "master's", "PhD"];

// ── Job title ──────────────────────────────────────────────
const TITLE_FILLER = new Set([
  "senior", "sr", "junior", "jr", "lead", "principal", "staff", "head", "chief",
  "i", "ii", "iii", "iv", "1", "2", "3", "remote", "hybrid", "onsite", "on-site",
  "full", "part", "time", "fulltime", "parttime", "contract", "temporary", "permanent",
  "the", "a", "an", "of", "and", "for", "in", "at", "to", "with", "&", "-", "–", "/",
  "level", "entry", "graduate", "trainee", "fresher", "new", "grad",
]);
const ROLE_WORDS = /\b(engineer|developer|analyst|intern|manager|scientist|designer|administrator|architect|consultant|specialist|tester|associate|programmer|officer|technician)\b/i;

function titleWords(title) {
  return String(title || "")
    .toLowerCase()
    .replace(/\(.*?\)/g, " ")
    .split(/[^a-z0-9+#.]+/)
    .filter((w) => w && !TITLE_FILLER.has(w));
}

/** Fraction (0-1) of the title's core words that appear in the resume. */
function titleMatchFraction(title, resumeLower) {
  const words = titleWords(title);
  if (words.length === 0) return null;
  const found = words.filter((w) => {
    const esc = w.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
    // Longer words also match their forms ("intern" → "internship",
    // "engineer" → "engineering"); short words must match exactly
    const end = w.length >= 4 ? "" : "s?(?![a-z0-9])";
    return new RegExp(`(?<![a-z0-9])${esc}${end}`).test(resumeLower);
  });
  return found.length / words.length;
}

/** Tries to find the job title in a pasted job description. */
function detectTitle(jd) {
  const lines = String(jd || "").split(/\r?\n/).map((l) => l.trim()).filter(Boolean);
  for (const line of lines.slice(0, 15)) {
    const m = line.match(/^(job title|title|position|role)\s*[:\-–]\s*(.{3,80})$/i);
    if (m) return m[2].trim();
  }
  const first = lines[0] || "";
  if (first.split(/\s+/).length <= 8 && ROLE_WORDS.test(first)) return first;
  return null;
}

// ── Searchability checks (20 points) ───────────────────────
const SEARCHABILITY_CHECKS = [
  { key: "has_email", label: "Email address", points: 3,
    test: (t) => /[\w.+-]+@[\w-]+\.[\w.-]+/.test(t) },
  { key: "has_phone", label: "Phone number", points: 2,
    // 10-13 digits, allowing spaces/dashes/brackets — but not "2020 - 2024"
    test: (t) => (t.match(/\+?\(?\d[\d\s().-]{8,16}\d/g) || [])
      .some((m) => { const d = m.replace(/\D/g, ""); return d.length >= 10 && d.length <= 13 && !/^(19|20)\d{2}\s*[-–]\s*(19|20)\d{2}$/.test(m.trim()); }) },
  { key: "has_link", label: "LinkedIn / GitHub / portfolio link", points: 2,
    test: (t) => /(linkedin\.com|github\.com|gitlab\.com|behance\.net|portfolio|https?:\/\/)/i.test(t) },
  { key: "has_education", label: "\"Education\" section", points: 3,
    test: (t) => /\b(education|academic (background|qualifications?)|qualifications?)\b/i.test(t) },
  { key: "has_experience", label: "\"Experience\" or \"Projects\" section", points: 3,
    test: (t) => /\b(experience|employment|work history|internships?|projects?)\b/i.test(t) },
  { key: "has_skills", label: "\"Skills\" section", points: 3,
    test: (t) => /\b(skills|technical skills|core competencies|technologies)\b/i.test(t) },
  { key: "has_dates", label: "Dates (years, or month + year)", points: 2,
    test: (t) => /\b(19|20)\d{2}\b/.test(t) },
  { key: "has_readable", label: "Readable text in the PDF (150+ words)", points: 2,
    test: (t) => wordCount(t) >= 150 },
];

function wordCount(text) {
  return (String(text || "").match(/[A-Za-z][A-Za-z'+#.-]*/g) || []).length;
}

/** Bullet-like lines containing a number or % ("measurable results"). */
function countMeasurableResults(text) {
  return String(text || "")
    .split(/\r?\n|•|▪|●|◦/)
    .filter((line) => line.trim().split(/\s+/).length >= 4)
    .filter((line) => /(\d+\s?%|\$\s?\d|₹\s?\d|\b\d{2,}\b|\b\d+(\.\d+)?\s?(x|k|m|ms|s|hrs?|hours|users|people|students|projects)\b)/i.test(line))
    .length;
}

/**
 * Splits `total` points across parts in proportion to their weights,
 * using whole numbers that add up exactly to `total`.
 */
function apportion(weights, total) {
  const keys = Object.keys(weights);
  const sum = keys.reduce((s, k) => s + weights[k], 0);
  const raw = keys.map((k) => ({ k, v: (weights[k] / sum) * total }));
  const out = {};
  raw.forEach((r) => (out[r.k] = Math.floor(r.v)));
  let left = total - keys.reduce((s, k) => s + out[k], 0);
  raw.sort((a, b) => (b.v - Math.floor(b.v)) - (a.v - Math.floor(a.v)));
  for (let i = 0; left > 0; i = (i + 1) % raw.length, left--) out[raw[i].k] += 1;
  return out;
}

/**
 * Calculates the ATS score.
 * @param {Object}   p
 * @param {string}   p.resumeText
 * @param {string}   [p.jobDescription] - text the user pasted (optional)
 * @param {Object[]} [p.topJobs]        - ranked jobs from processJobMatches()
 * @returns {Object} score, breakdown and tips
 */
function calculateATSScore({ resumeText, jobDescription = "", topJobs = [] }) {
  const resume = String(resumeText || "");
  const resumeLower = resume.toLowerCase();
  const resumeHard = countSkillMentions(resume);
  const resumeSoft = new Set(findSoftSkills(resume));
  const jd = String(jobDescription || "").trim();
  const usingJD = jd.length >= 50;

  // ── What we score against ──
  let targetHard = {};   // skill → weight
  let targetSoft = [];
  let targetText = "";
  let titles = [];
  let basisLabel;

  if (usingJD) {
    targetText = jd;
    const counts = countSkillMentions(jd);
    for (const [s, n] of Object.entries(counts)) targetHard[s] = Math.min(n, 3);
    const t = detectTitle(jd);
    if (t) titles = [t];
    basisLabel = "the job description you pasted";
  } else {
    const jobs = (topJobs || []).slice(0, 3);
    for (const j of jobs) {
      // A skill listed by several of the top jobs weighs more (max 3)
      for (const s of j.jobSkills || []) targetHard[s] = Math.min((targetHard[s] || 0) + 1, 3);
      targetText += `\n${j.title || ""}\n${j.description || ""}`;
      if (j.title) titles.push(j.title);
    }
    basisLabel = jobs.length
      ? `your top ${jobs.length} matched job${jobs.length > 1 ? "s" : ""}: ${jobs.map((j) => j.title).join(" · ")}`
      : "no job (none available)";
  }
  targetSoft = findSoftSkills(targetText);
  const requiredLevel = educationLevel(targetText);
  const resumeLevel = educationLevel(resume);

  // ── Job match parts that apply ──
  const parts = {};
  const hardSkills = Object.keys(targetHard);
  if (hardSkills.length) {
    const total = hardSkills.reduce((s, k) => s + targetHard[k], 0);
    const matched = hardSkills.filter((k) => resumeHard[k]);
    const got = matched.reduce((s, k) => s + targetHard[k], 0);
    parts.hardSkills = {
      label: "Hard skills", fraction: got / total,
      detail: `${matched.length} of ${hardSkills.length} job skills found`,
      matched, missing: hardSkills.filter((k) => !resumeHard[k])
        .sort((a, b) => targetHard[b] - targetHard[a]),
    };
  }
  if (requiredLevel >= 2) {
    // Jobscan only counts education when an advanced degree is asked for
    parts.education = {
      label: "Education", fraction: resumeLevel >= requiredLevel ? 1 : 0,
      detail: `job asks for ${LEVEL_NAMES[requiredLevel]}; resume shows ${LEVEL_NAMES[resumeLevel]}`,
    };
  }
  if (titles.length) {
    const fr = titles.map((t) => ({ t, f: titleMatchFraction(t, resumeLower) })).filter((x) => x.f !== null);
    if (fr.length) {
      const best = fr.sort((a, b) => b.f - a.f)[0];
      parts.jobTitle = {
        label: "Job title", fraction: best.f,
        detail: best.f === 1 ? `"${best.t}" appears in your resume`
          : best.f > 0 ? `part of "${best.t}" appears in your resume`
          : `"${best.t}" doesn't appear in your resume`,
      };
    }
  }
  if (targetSoft.length) {
    const matched = targetSoft.filter((s) => resumeSoft.has(s));
    parts.softSkills = {
      label: "Soft skills", fraction: matched.length / targetSoft.length,
      detail: `${matched.length} of ${targetSoft.length} found`,
      matched, missing: targetSoft.filter((s) => !resumeSoft.has(s)),
    };
  }

  // ── Points ──
  const breakdown = [];
  const keys = Object.keys(parts);
  let jobMatchEarned = 0;

  if (keys.length) {
    const maxes = apportion(Object.fromEntries(keys.map((k) => [k, MATCH_WEIGHTS[k]])), JOB_MATCH_POINTS);
    for (const k of ["hardSkills", "education", "jobTitle", "softSkills"]) {
      if (!parts[k]) continue;
      const earned = Math.round(parts[k].fraction * maxes[k]);
      jobMatchEarned += earned;
      breakdown.push({ group: "Job match", key: k, label: parts[k].label, earned, max: maxes[k], detail: parts[k].detail });
    }
  }

  const checks = SEARCHABILITY_CHECKS.map((c) => ({ key: c.key, label: c.label, passed: c.test(resume), max: c.points }));
  let searchEarned = 0;
  for (const c of checks) {
    const earned = c.passed ? c.max : 0;
    searchEarned += earned;
    breakdown.push({ group: "Searchability", key: c.key, label: c.label, earned, max: c.max, passed: c.passed });
  }

  // If nothing about the job could be compared, score searchability out of 100
  const score = keys.length ? jobMatchEarned + searchEarned : Math.round((searchEarned / 20) * 100);

  // ── Tips (not scored, same as Jobscan) ──
  const words = wordCount(resume);
  const measurable = countMeasurableResults(resume);
  const tips = [];
  if (parts.hardSkills?.missing.length) {
    tips.push(`Add these job skills if you have them: ${parts.hardSkills.missing.slice(0, 6).join(", ")}.`);
  }
  if (parts.softSkills?.missing.length) {
    tips.push(`Show these soft skills with examples: ${parts.softSkills.missing.slice(0, 4).join(", ")}.`);
  }
  for (const c of checks) if (!c.passed) tips.push(`Missing: ${c.label.toLowerCase()}.`);
  if (measurable < 3) tips.push(`Only ${measurable} line(s) with numbers — add measurable results (%, users, time saved).`);
  if (words < 300) tips.push(`Resume is short (${words} words). 400–800 words is typical for one page.`);
  else if (words > 1000) tips.push(`Resume is long (${words} words). Consider trimming to 1–2 pages.`);

  return {
    score,
    method: "calculated",
    basis: usingJD ? "job_description" : "top_jobs",
    basisLabel,
    jobMatch: { earned: jobMatchEarned, max: keys.length ? JOB_MATCH_POINTS : 0 },
    searchability: { earned: searchEarned, max: 20 },
    breakdown,
    missingHardSkills: parts.hardSkills?.missing.slice(0, 10) || [],
    missingSoftSkills: parts.softSkills?.missing || [],
    stats: { wordCount: words, measurableResults: measurable },
    tips,
  };
}

module.exports = { calculateATSScore, detectTitle, educationLevel, findSoftSkills, apportion };
