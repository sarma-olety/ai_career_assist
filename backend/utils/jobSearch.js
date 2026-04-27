// ============================================================
// utils/jobSearch.js - Adzuna Job Search API Integration
// ============================================================
// Fetches real job listings from Adzuna's public API using
// the candidate's extracted skills as search keywords.

const axios = require("axios");

const ADZUNA_BASE_URL = "https://api.adzuna.com/v1/api/jobs";

/**
 * Fetches job listings from Adzuna API based on skill keywords.
 * @param {string[]} skills - Extracted resume skills used as search query
 * @param {number} resultsPerPage - How many jobs to fetch (default 10)
 * @returns {Promise<Object[]>} - Array of raw job listing objects
 */
async function fetchJobsFromAPI(skills, resultsPerPage = 10) {
  const appId = process.env.ADZUNA_APP_ID;
  const appKey = process.env.ADZUNA_APP_KEY;
  const country = process.env.ADZUNA_COUNTRY || "us";

  // Validate API credentials are configured
  if (!appId || !appKey || appId === "your_adzuna_app_id_here") {
    console.warn("⚠️  Adzuna API credentials not configured. Using mock data.");
    return getMockJobs(skills);
  }

  // Build a smart search query from top skills
  // Prioritize meaningful technical skills (avoid very common words)
  const searchQuery = skills
    .filter((s) => s.length > 2) // skip very short skill names like "r"
    .slice(0, 5) // use top 5 skills for query
    .join(" OR ");

  const query = searchQuery || "software developer";

  try {
    const response = await axios.get(
      `${ADZUNA_BASE_URL}/${country}/search/1`,
      {
        params: {
          app_id: appId,
          app_key: appKey,
          what: query,
          results_per_page: resultsPerPage,
          content_type: "application/json",
        },
        timeout: 10000, // 10 second timeout
      }
    );

    const jobs = response.data?.results || [];

    if (jobs.length === 0) {
      console.warn("Adzuna returned 0 results. Using mock data as fallback.");
      return getMockJobs(skills);
    }

    return jobs;
  } catch (err) {
    console.error("Adzuna API error:", err.response?.data || err.message);
    console.warn("Falling back to mock job data.");
    return getMockJobs(skills);
  }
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

  return mockJobs;
}

module.exports = { fetchJobsFromAPI };
