// ============================================================
// utils/skills.js - Skill Extraction Utilities
// ============================================================
// Contains the master skill list and keyword-based extraction logic.
// Skills are organized by category for better suggestions.

const SKILL_CATEGORIES = {
  "Programming Languages": [
    "python", "java", "javascript", "typescript", "c++", "c#", "c",
    "go", "golang", "rust", "kotlin", "swift", "scala", "ruby", "php",
    "r", "matlab", "perl", "bash", "shell", "powershell", "dart", "lua"
  ],
  "Web Frontend": [
    "react", "reactjs", "angular", "vue", "vuejs", "nextjs", "next.js",
    "svelte", "html", "css", "sass", "scss", "tailwind", "bootstrap",
    "jquery", "redux", "graphql", "webpack", "vite", "figma"
  ],
  "Web Backend": [
    "node", "nodejs", "node.js", "express", "expressjs", "django",
    "flask", "fastapi", "spring", "springboot", "laravel", "rails",
    "asp.net", "nestjs", "hapi", "koa", "gin", "fiber"
  ],
  "Databases": [
    "sql", "mysql", "postgresql", "postgres", "mongodb", "redis",
    "sqlite", "oracle", "cassandra", "dynamodb", "elasticsearch",
    "neo4j", "firebase", "supabase", "prisma", "sequelize"
  ],
  "Cloud & DevOps": [
    "aws", "azure", "gcp", "google cloud", "docker", "kubernetes",
    "k8s", "terraform", "ansible", "jenkins", "github actions",
    "ci/cd", "linux", "nginx", "apache", "helm", "vagrant"
  ],
  "AI & Machine Learning": [
    "machine learning", "ml", "deep learning", "dl", "tensorflow",
    "pytorch", "keras", "scikit-learn", "sklearn", "nlp",
    "computer vision", "llm", "openai", "langchain", "huggingface",
    "pandas", "numpy", "matplotlib", "seaborn", "jupyter",
    "data science", "artificial intelligence", "ai", "neural network",
    "transformers", "bert", "gpt", "reinforcement learning"
  ],
  "Mobile": [
    "react native", "flutter", "android", "ios", "swift", "kotlin",
    "xamarin", "ionic", "cordova", "expo"
  ],
  "Tools & Practices": [
    "git", "github", "gitlab", "bitbucket", "jira", "agile",
    "scrum", "kanban", "rest", "restful", "api", "microservices",
    "tdd", "unit testing", "jest", "mocha", "selenium", "postman",
    "swagger", "linux", "unix", "websocket", "oauth", "jwt"
  ],
  "Data & Analytics": [
    "tableau", "power bi", "excel", "spark", "hadoop", "kafka",
    "airflow", "dbt", "snowflake", "bigquery", "redshift", "etl",
    "data warehouse", "data pipeline", "looker", "superset"
  ],
  "Security": [
    "cybersecurity", "penetration testing", "pen testing", "owasp",
    "encryption", "ssl", "tls", "soc", "siem", "firewall", "vpn"
  ]
};

// Flatten all skills into one array with their categories
const ALL_SKILLS = [];
for (const [category, skills] of Object.entries(SKILL_CATEGORIES)) {
  for (const skill of skills) {
    ALL_SKILLS.push({ skill, category });
  }
}

/**
 * Extracts skills from a given text using keyword matching.
 * Performs case-insensitive matching with word boundary awareness.
 * @param {string} text - The resume or job description text
 * @returns {string[]} - Array of found skill names (deduplicated)
 */
function extractSkills(text) {
  if (!text || typeof text !== "string") return [];

  const lowerText = text.toLowerCase();
  const foundSkills = new Set();

  for (const { skill } of ALL_SKILLS) {
    // Use word-boundary matching to avoid partial matches
    // e.g., "C" shouldn't match inside "scikit"
    const escapedSkill = skill.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
    const pattern = new RegExp(`(?<![a-z0-9])${escapedSkill}(?![a-z0-9])`, "i");

    if (pattern.test(lowerText)) {
      // Normalize to lowercase for consistency
      foundSkills.add(skill.toLowerCase());
    }
  }

  return Array.from(foundSkills);
}

/**
 * Returns the category for a given skill
 * @param {string} skillName
 * @returns {string} category name
 */
function getSkillCategory(skillName) {
  for (const [category, skills] of Object.entries(SKILL_CATEGORIES)) {
    if (skills.includes(skillName.toLowerCase())) {
      return category;
    }
  }
  return "Other";
}

/**
 * Returns the full skill categories map (for suggestions)
 */
function getSkillCategories() {
  return SKILL_CATEGORIES;
}

module.exports = { extractSkills, getSkillCategory, getSkillCategories, ALL_SKILLS };
