// ============================================================
// utils/jobSearch.js - Adzuna Job Search API Integration
// ============================================================
// Finds real job listings on Adzuna for the roles the resume points to.
//
// How it works:
//   1. detectTargetRoles() works out which kinds of role fit the resume
//      (e.g. Cybersecurity, Software Engineering, Backend) from the skills
//      found in each category plus phrases in the resume text.
//   2. For the top 3 roles, one Adzuna search per role is made with a job
//      title such as "cyber security" or "software engineer".
//      For students/freshers it first asks for entry-level jobs.
//   3. Results are tagged with their role so jobMatcher.js can keep a mix
//      of roles in the top 6 instead of one kind of job taking every slot.
// If Adzuna isn't configured or finds nothing, sample jobs are used.

const axios = require("axios");
const { getSkillCategory } = require("./skills");

const ADZUNA_BASE_URL = "https://api.adzuna.com/v1/api/jobs";

// ── Role families ──────────────────────────────────────────
// categories: skill categories (from skills.js) that point to this role
// hints:      phrases in the resume text that point to this role
// queries:    Adzuna job-title searches, tried in order until one has results
const ROLE_FAMILIES = [
  { key: "security", label: "Cybersecurity",
    categories: ["Security"],
    hints: /cyber ?security|information security|security (analyst|engineer|researcher)|penetration test|ethical hack|soc analyst|\binfosec\b|\bctf\b|vapt/gi,
    queries: ["cyber security", "security analyst"] },
  { key: "sde", label: "Software Engineering",
    categories: ["Programming Languages", "CS Fundamentals"],
    hints: /software (engineer|developer|development)|\bSDE\b|data structures|algorithms|competitive programming/gi,
    queries: ["software engineer", "software developer"] },
  { key: "backend", label: "Backend",
    categories: ["Web Backend", "Databases"],
    hints: /back[- ]?end|rest api|microservices/gi,
    queries: ["backend developer", "java developer"] },
  { key: "fullstack", label: "Full Stack",
    categories: [],
    hints: /full[- ]?stack|mern|mean stack/gi,
    queries: ["full stack developer"] },
  { key: "frontend", label: "Frontend",
    categories: ["Web Frontend"],
    hints: /front[- ]?end|ui developer|web developer/gi,
    queries: ["frontend developer", "react developer"] },
  { key: "ml", label: "AI / ML",
    categories: ["AI & Machine Learning"],
    hints: /machine learning|deep learning|artificial intelligence|\bnlp\b|computer vision|data scien/gi,
    queries: ["machine learning engineer", "data scientist"] },
  { key: "data", label: "Data",
    categories: ["Data & Analytics"],
    hints: /data analy|business intelligence|data engineer/gi,
    queries: ["data analyst", "data engineer"] },
  { key: "devops", label: "Cloud / DevOps",
    categories: ["Cloud & DevOps"],
    hints: /devops|cloud engineer|site reliability|\bsre\b/gi,
    queries: ["devops engineer", "cloud engineer"] },
  { key: "mobile", label: "Mobile",
    categories: ["Mobile"],
    hints: /android|ios developer|mobile app|flutter/gi,
    queries: ["android developer", "mobile developer"] },
];

// Student / fresher signals → ask Adzuna for entry-level jobs first
const STUDENT_HINTS = /\b(student|final[- ]year|pursuing|undergraduate|fresher|intern(ship)?|expected graduation|class of 20\d\d|b\.?\s?tech|b\.?\s?e\.?|bachelor)\b/i;
const ENTRY_LEVEL_WORDS = "intern internship fresher graduate trainee junior entry";

/**
 * Scores each role family for this resume and returns the best ones.
 * score = skills found in the role's categories + 2 × resume phrases
 * pointing to the role (max 3 phrases counted).
 * @returns {{key,label,queries,score}[]} best first
 */
function detectTargetRoles(skills, resumeText = "", max = 3) {
  const perCategory = {};
  for (const s of skills) {
    const c = getSkillCategory(s);
    perCategory[c] = (perCategory[c] || 0) + 1;
  }
  const scored = ROLE_FAMILIES.map((f) => {
    const skillScore = f.categories.reduce((n, c) => n + (perCategory[c] || 0), 0);
    const hintScore = Math.min((String(resumeText).match(f.hints) || []).length, 3) * 2;
    return { key: f.key, label: f.label, queries: f.queries, score: skillScore + hintScore };
  })
    .filter((f) => f.score > 0)
    .sort((a, b) => b.score - a.score);

  // Nothing recognised → a general software search
  if (scored.length === 0) {
    const sde = ROLE_FAMILIES.find((f) => f.key === "sde");
    return [{ key: sde.key, label: sde.label, queries: sde.queries, score: 0 }];
  }
  return scored.slice(0, max);
}

/** One Adzuna search request. Returns the results array (may be empty). */
async function searchAdzuna(country, params) {
  const response = await axios.get(`${ADZUNA_BASE_URL}/${country}/search/1`, {
    params: {
      app_id: process.env.ADZUNA_APP_ID,
      app_key: process.env.ADZUNA_APP_KEY,
      "content-type": "application/json",
      ...params,
    },
    timeout: 10000, // 10 second timeout
  });
  return response.data?.results || [];
}

/**
 * Searches Adzuna for one role: entry-level first (for students), then
 * each of the role's job-title queries, until something comes back.
 */
async function searchRole(country, role, perRole, isStudent) {
  const attempts = [];
  for (const q of role.queries) {
    if (isStudent) attempts.push({ what: q, what_or: ENTRY_LEVEL_WORDS });
    attempts.push({ what: q });
  }
  for (const params of attempts) {
    const jobs = await searchAdzuna(country, { ...params, results_per_page: perRole });
    console.log(`Adzuna [${role.label}] what="${params.what}"${params.what_or ? " + entry-level" : ""} → ${jobs.length} results`);
    if (jobs.length > 0) return { jobs, query: params.what, entryLevel: !!params.what_or };
  }
  return { jobs: [], query: role.queries[0], entryLevel: false };
}

/**
 * Fetches job listings from Adzuna for the roles the resume points to.
 * @param {string[]} skills      - Extracted resume skills
 * @param {string}   resumeText  - Full resume text (for role hints)
 * @param {number}   perRole     - Jobs to fetch per role (default 8)
 * @returns {Promise<{jobs: Object[], source: "adzuna"|"mock", reason?: string, roles: Object[]}>}
 */
async function fetchJobsFromAPI(skills, resumeText = "", perRole = 8) {
  const appId = process.env.ADZUNA_APP_ID;
  const appKey = process.env.ADZUNA_APP_KEY;
  const country = (process.env.ADZUNA_COUNTRY || "us").toLowerCase();

  const roles = detectTargetRoles(skills, resumeText);
  const isStudent = STUDENT_HINTS.test(String(resumeText));
  console.log(`🎯 Target roles: ${roles.map((r) => `${r.label} (${r.score})`).join(", ")}${isStudent ? " · entry-level first" : ""}`);

  // Validate API credentials are configured
  if (!appId || !appKey || appId === "your_adzuna_app_id_here") {
    console.warn("⚠️  Adzuna API credentials not configured. Using mock data.");
    return { jobs: getMockJobs(skills), source: "mock", reason: "Adzuna keys not configured", roles };
  }

  // One search per role, in parallel
  const settled = await Promise.allSettled(roles.map((r) => searchRole(country, r, perRole, isStudent)));

  const seen = new Set();
  const jobs = [];
  const roleSummary = [];
  settled.forEach((res, rank) => {
    const role = roles[rank];
    if (res.status === "rejected") {
      console.error(`Adzuna [${role.label}] error:`, res.reason?.response?.data || res.reason?.message);
      roleSummary.push({ ...role, found: 0 });
      return;
    }
    let added = 0;
    for (const job of res.value.jobs) {
      const id = job.id || job.redirect_url || `${job.title}|${job.company?.display_name}`;
      if (seen.has(id)) continue; // same job found by two role searches
      seen.add(id);
      jobs.push({ ...job, roleKey: role.key, roleLabel: role.label, roleRank: rank });
      added++;
    }
    roleSummary.push({ ...role, query: res.value.query, entryLevel: res.value.entryLevel, found: added });
  });

  if (jobs.length > 0) return { jobs, source: "adzuna", roles: roleSummary };

  const allFailed = settled.every((r) => r.status === "rejected");
  console.warn("Adzuna returned no usable results. Using mock data as fallback.");
  return {
    jobs: getMockJobs(skills),
    source: "mock",
    reason: allFailed ? "Adzuna request failed" : "Adzuna returned no results",
    roles,
  };
}

/**
 * Mock job data for development/testing when API keys aren't configured.
 * Provides realistic job listings for demonstration purposes.
 * @param {string[]} skills - Used to make mock jobs contextually relevant
 * @returns {Object[]} - Mock job array matching Adzuna response shape
 */
function getMockJobs(skills) {
  const hasML = skills.some((s) =>
    ["python", "ml", "machine learning", "tensorflow", "pytorch"].includes(s)
  );
  const hasWeb = skills.some((s) =>
    ["react", "javascript", "node", "vue", "angular"].includes(s)
  );
  const hasData = skills.some((s) =>
    ["sql", "data science", "pandas", "spark", "tableau"].includes(s)
  );

  const mockJobs = [
    {
      id: "mock-001",
      title: hasML ? "Machine Learning Engineer" : hasWeb ? "Full Stack Developer" : "Software Engineer",
      company: { display_name: "TechCorp Inc." },
      location: { display_name: "San Francisco, CA (Remote)" },
      description:
        "We are looking for a skilled engineer with experience in Python, Docker, and cloud platforms. " +
        "You will build scalable APIs, work with machine learning models, and collaborate in an agile team. " +
        "Experience with React, Node.js, SQL, and AWS is a strong plus. Must know Git and CI/CD pipelines. " +
        "Great communication skills and a growth mindset are essential.",
      redirect_url: "https://www.adzuna.com",
      salary_min: 120000,
      salary_max: 160000,
      created: new Date().toISOString(),
    },
    {
      id: "mock-002",
      title: hasData ? "Data Engineer" : "Backend Developer",
      company: { display_name: "DataFlow Systems" },
      location: { display_name: "New York, NY (Hybrid)" },
      description:
        "Join our data engineering team to build robust ETL pipelines and data warehouses. " +
        "Proficiency in Python, SQL, Spark, and Kafka required. Experience with Airflow, dbt, " +
        "and cloud platforms (AWS/GCP) is a must. You'll work closely with data scientists and analysts. " +
        "PostgreSQL, Redis, Docker, and Kubernetes experience will be valued.",
      redirect_url: "https://www.adzuna.com",
      salary_min: 110000,
      salary_max: 145000,
      created: new Date().toISOString(),
    },
    {
      id: "mock-003",
      title: "Senior React Developer",
      company: { display_name: "StartupXYZ" },
      location: { display_name: "Austin, TX (Remote)" },
      description:
        "Build beautiful, performant web applications using React, TypeScript, and GraphQL. " +
        "You'll work in a fast-paced startup environment building user-facing features. " +
        "Experience with Node.js, REST APIs, PostgreSQL, and AWS is required. " +
        "Familiarity with Docker, CI/CD, Jest testing, and Tailwind CSS is a plus.",
      redirect_url: "https://www.adzuna.com",
      salary_min: 115000,
      salary_max: 150000,
      created: new Date().toISOString(),
    },
    {
      id: "mock-004",
      title: "DevOps / Cloud Engineer",
      company: { display_name: "CloudNative Co." },
      location: { display_name: "Seattle, WA (Remote)" },
      description:
        "Manage and scale our cloud infrastructure on AWS. You'll work with Kubernetes, " +
        "Terraform, Docker, and GitHub Actions to automate deployments and improve reliability. " +
        "Strong Linux, scripting (Bash/Python), and monitoring skills are essential. " +
        "Experience with Helm, Ansible, Jenkins, and Prometheus is highly valued.",
      redirect_url: "https://www.adzuna.com",
      salary_min: 125000,
      salary_max: 165000,
      created: new Date().toISOString(),
    },
    {
      id: "mock-005",
      title: hasML ? "AI/ML Research Engineer" : "Software Engineer - Platform",
      company: { display_name: "AI Innovations Ltd." },
      location: { display_name: "Boston, MA (Hybrid)" },
      description:
        "Research and deploy machine learning models at scale. Proficiency in Python, PyTorch, " +
        "and TensorFlow is essential. You'll work on NLP, computer vision, and LLM-based systems. " +
        "Experience with Hugging Face, LangChain, MLflow, and SQL databases is required. " +
        "Docker, Kubernetes, and REST API development skills are needed for model serving.",
      redirect_url: "https://www.adzuna.com",
      salary_min: 130000,
      salary_max: 175000,
      created: new Date().toISOString(),
    },
    {
      id: "mock-006",
      title: "Mobile App Developer (React Native)",
      company: { display_name: "AppFactory" },
      location: { display_name: "Chicago, IL (Remote)" },
      description:
        "Build cross-platform mobile apps using React Native and Expo. " +
        "You'll integrate REST APIs, implement state management with Redux, " +
        "and work with Firebase and TypeScript. Experience with iOS, Android, " +
        "Git, and Agile processes required. Node.js backend experience is a plus.",
      redirect_url: "https://www.adzuna.com",
      salary_min: 100000,
      salary_max: 135000,
      created: new Date().toISOString(),
    },
    {
      id: "mock-007",
      title: "Cybersecurity Analyst",
      company: { display_name: "SecureNet Corp." },
      location: { display_name: "Washington, DC (On-site)" },
      description:
        "Protect our infrastructure from threats. You'll conduct penetration testing, " +
        "vulnerability assessments, and incident response. Knowledge of OWASP, SIEM, " +
        "firewalls, and encryption protocols is required. Python scripting, Linux, " +
        "and network security experience are essential.",
      redirect_url: "https://www.adzuna.com",
      salary_min: 95000,
      salary_max: 130000,
      created: new Date().toISOString(),
    },
    {
      id: "mock-008",
      title: "Product Manager - Technical",
      company: { display_name: "Innovatech" },
      location: { display_name: "Los Angeles, CA (Hybrid)" },
      description:
        "Lead product development for our SaaS platform. You'll work with engineers, " +
        "designers, and stakeholders to ship great features. Technical background in " +
        "software engineering required. Experience with Agile, Jira, REST APIs, " +
        "SQL, and data analytics tools like Tableau or Power BI is a strong plus.",
      redirect_url: "https://www.adzuna.com",
      salary_min: 115000,
      salary_max: 155000,
      created: new Date().toISOString(),
    },
  ];

  // Mock salaries are written in US dollars regardless of ADZUNA_COUNTRY
  return mockJobs.map((job) => ({ ...job, salary_currency: "USD" }));
}

module.exports = { fetchJobsFromAPI, detectTargetRoles, ROLE_FAMILIES };
