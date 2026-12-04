// ============================================================
// utils/jobMatcher.js - Job Matching & Scoring Logic
// ============================================================
// Handles match score calculation, missing skills, and rule-based suggestions.

const { extractSkills, getSkillCategory } = require("./skills");

// Currency symbol for each Adzuna country code
const COUNTRY_CURRENCY = {
  us: "USD", gb: "GBP", in: "INR", au: "AUD", ca: "CAD", nz: "NZD",
  sg: "SGD", za: "ZAR", br: "BRL", mx: "MXN", pl: "PLN", ch: "CHF",
  at: "EUR", be: "EUR", de: "EUR", es: "EUR", fr: "EUR", it: "EUR", nl: "EUR",
};
const CURRENCY_SYMBOL = {
  USD: "$", GBP: "£", INR: "₹", AUD: "A$", CAD: "C$", NZD: "NZ$", SGD: "S$",
  ZAR: "R", BRL: "R$", MXN: "MX$", PLN: "zł", CHF: "CHF ", EUR: "€",
};

/**
 * Formats Adzuna's salary_min / salary_max in the right currency.
 * Indian salaries are shown in lakhs per annum (LPA), others in thousands.
 */
function formatSalary(job) {
  const min = Number(job.salary_min);
  const max = Number(job.salary_max) || min;
  if (!min) return "Not disclosed";

  const country = (process.env.ADZUNA_COUNTRY || "us").toLowerCase();
  const currency = job.salary_currency || COUNTRY_CURRENCY[country] || "USD";
  const symbol = CURRENCY_SYMBOL[currency] || `${currency} `;

  if (currency === "INR") {
    const lakhs = (n) => (n / 100000).toFixed(1).replace(/\.0$/, "");
    return min === max ? `${symbol}${lakhs(min)} LPA` : `${symbol}${lakhs(min)} – ${lakhs(max)} LPA`;
  }
  const k = (n) => `${symbol}${Math.round(n / 1000)}k`;
  return min === max ? k(min) : `${k(min)} – ${k(max)}`;
}

/**
 * Calculates a match percentage between resume skills and job skills.
 * @param {string[]} resumeSkills - Skills extracted from resume
 * @param {string[]} jobSkills - Skills extracted from job description
 * @returns {number} - Score from 0 to 100
 */
function calculateMatchScore(resumeSkills, jobSkills) {
  if (!jobSkills || jobSkills.length === 0) return 0;
  if (!resumeSkills || resumeSkills.length === 0) return 0;

  const resumeSet = new Set(resumeSkills.map((s) => s.toLowerCase()));
  let matches = 0;

  for (const skill of jobSkills) {
    if (resumeSet.has(skill.toLowerCase())) {
      matches++;
    }
  }

  return Math.round((matches / jobSkills.length) * 100);
}

/**
 * Returns the list of skills in the job but NOT in the resume.
 * @param {string[]} resumeSkills
 * @param {string[]} jobSkills
 * @returns {string[]} - Missing skills array
 */
function getMissingSkills(resumeSkills, jobSkills) {
  if (!jobSkills) return [];
  const resumeSet = new Set(resumeSkills.map((s) => s.toLowerCase()));
  return jobSkills.filter((skill) => !resumeSet.has(skill.toLowerCase()));
}

/**
 * Generates rule-based improvement suggestions based on missing skills.
 * Groups missing skills by category and provides targeted advice.
 * @param {string[]} missingSkills - Skills the candidate is missing
 * @param {number} matchScore - Overall match percentage
 * @returns {string[]} - Array of suggestion strings
 */
function generateSuggestions(missingSkills, matchScore) {
  const suggestions = [];

  if (matchScore >= 80) {
    suggestions.push("✅ Excellent match! Your resume is well-aligned with this role.");
    suggestions.push("💡 Focus on tailoring your cover letter to highlight key achievements.");
  } else if (matchScore >= 60) {
    suggestions.push("👍 Good match! A few skill additions would make you a strong candidate.");
  } else if (matchScore >= 40) {
    suggestions.push("⚠️ Moderate match. Consider upskilling in the missing areas before applying.");
  } else {
    suggestions.push("📚 Low match. Significant skill gaps exist — target courses for missing skills.");
  }

  // Group missing skills by category for targeted suggestions
  const categoryMap = {};
  for (const skill of missingSkills) {
    const cat = getSkillCategory(skill);
    if (!categoryMap[cat]) categoryMap[cat] = [];
    categoryMap[cat].push(skill);
  }

  for (const [category, skills] of Object.entries(categoryMap)) {
    const skillList = skills.slice(0, 4).join(", ");
    switch (category) {
      case "Programming Languages":
        suggestions.push(`💻 Learn these programming languages: ${skillList}. Start with free resources on freeCodeCamp or Codecademy.`);
        break;
      case "Web Frontend":
        suggestions.push(`🎨 Build frontend skills in: ${skillList}. The official React/Vue docs are excellent starting points.`);
        break;
      case "Web Backend":
        suggestions.push(`⚙️ Develop backend expertise in: ${skillList}. Build REST APIs as practice projects.`);
        break;
      case "Databases":
        suggestions.push(`🗄️ Add database skills: ${skillList}. SQLZoo and MongoDB University offer free courses.`);
        break;
      case "Cloud & DevOps":
        suggestions.push(`☁️ Gain cloud/DevOps experience with: ${skillList}. AWS Free Tier is a great practice environment.`);
        break;
      case "AI & Machine Learning":
        suggestions.push(`🤖 Expand ML/AI knowledge in: ${skillList}. Kaggle and fast.ai offer excellent free courses.`);
        break;
      case "Tools & Practices":
        suggestions.push(`🔧 Strengthen tooling skills: ${skillList}. Contribute to open source projects to practice.`);
        break;
      case "Security":
        suggestions.push(`🛡️ Build security skills in: ${skillList}. Practise hands-on labs on TryHackMe or Hack The Box and write up what you did.`);
        break;
      case "CS Fundamentals":
        suggestions.push(`🧠 Brush up on: ${skillList}. Solve problems on LeetCode and mention notable projects or rankings.`);
        break;
      default:
        suggestions.push(`📖 Consider learning: ${skillList} to improve your fit for this role.`);
    }
  }

  // General advice
  if (missingSkills.length > 0) {
    suggestions.push(`📝 Add a "Projects" section to your resume demonstrating hands-on use of your skills.`);
    suggestions.push(`🔗 Update your LinkedIn and GitHub to showcase relevant work.`);
  }

  return suggestions;
}

/**
 * Processes raw job listings from the API and enriches them with match data.
 * Returns only the top N jobs sorted by match score.
 * @param {Object[]} jobs - Raw job objects from Adzuna API
 * @param {string[]} resumeSkills - Skills from the resume
 * @param {number} topN - How many jobs to return (default 5)
 * @returns {Object[]} - Enriched and ranked job matches
 */
function processJobMatches(jobs, resumeSkills, topN = 5) {
  const enriched = jobs.map((job) => {
    // Extract skills from job title + description combined
    const jobText = `${job.title || ""} ${job.description || ""}`;
    const jobSkills = extractSkills(jobText);

    const matchScore = calculateMatchScore(resumeSkills, jobSkills);
    const missingSkills = getMissingSkills(resumeSkills, jobSkills);
    const suggestions = generateSuggestions(missingSkills, matchScore);

    return {
      id: job.id || Math.random().toString(36).substr(2, 9),
      title: job.title || "Untitled Role",
      company: job.company?.display_name || "Company Not Listed",
      location: job.location?.display_name || "Remote/Unknown",
      description: (job.description || "").slice(0, 600) + "...",
      url: job.redirect_url || "#",
      salary: formatSalary(job),
      jobSkills,
      matchScore,
      missingSkills: missingSkills.slice(0, 8), // cap at 8 for display
      suggestions,
      postedDate: job.created || null,
      // Which target role this job was found for (set by jobSearch.js)
      roleKey: job.roleKey || null,
      roleLabel: job.roleLabel || null,
      roleRank: Number.isInteger(job.roleRank) ? job.roleRank : 0,
    };
  });

  const byScore = (a, b) => b.matchScore - a.matchScore;

  // Jobs found for different target roles: take the best job of each role
  // in turn (role 1, role 2, role 3, role 1, ...) so one kind of role can't
  // fill every slot. Short listings (e.g. "React, JavaScript") otherwise
  // score 100% and push out longer security / SDE listings.
  const roleKeys = [...new Set(enriched.filter((j) => j.roleKey)
    .sort((a, b) => a.roleRank - b.roleRank).map((j) => j.roleKey))];

  if (roleKeys.length > 1) {
    const queues = roleKeys.map((k) => enriched.filter((j) => j.roleKey === k).sort(byScore));
    const picked = [];
    while (picked.length < topN && queues.some((q) => q.length)) {
      for (const q of queues) {
        if (q.length && picked.length < topN) picked.push(q.shift());
      }
    }
    return picked.sort(byScore);
  }

  // Single role (or sample jobs): sort descending by match score, top N
  return enriched.sort(byScore).slice(0, topN);
}

module.exports = {
  calculateMatchScore,
  getMissingSkills,
  generateSuggestions,
  processJobMatches,
  formatSalary,
};
