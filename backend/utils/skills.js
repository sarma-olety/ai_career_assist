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
    "cybersecurity", "cyber security", "information security", "network security",
    "application security", "cloud security", "penetration testing", "pen testing",
    "ethical hacking", "vulnerability assessment", "vulnerability management",
    "incident response", "threat intelligence", "threat hunting", "malware analysis",
    "digital forensics", "risk assessment", "cryptography", "owasp", "encryption",
    "ssl", "tls", "soc", "siem", "splunk", "firewall", "vpn", "ids", "ips", "iam",
    "nmap", "wireshark", "burp suite", "metasploit", "kali linux", "nessus",
    "nist", "iso 27001", "cissp", "ceh", "comptia security+", "security+"
  ],
  "CS Fundamentals": [
    "data structures", "algorithms", "dsa", "oop", "object oriented programming",
    "object-oriented programming", "system design", "design patterns",
    "operating systems", "computer networks", "dbms", "multithreading",
    "distributed systems", "competitive programming"
  ]
};

// Flatten all skills into one array with their categories
const ALL_SKILLS = [];
for (const [category, skills] of Object.entries(SKILL_CATEGORIES)) {
  for (const skill of skills) {
    ALL_SKILLS.push({ skill, category });
  }
}

// ── Ambiguous keywords ─────────────────────────────────────
// These skill names are also ordinary English words, people's initials or
// company names ("go the extra mile", "R. Sharma", "R&D", "Shell Oil",
// "SOC 2 compliance"). A simple case-insensitive match produced false
// skills, so for these we check the ORIGINAL text with case-sensitive
// patterns (the way the technology is normally written) or a technical
// phrase. A skill counts if ANY of its patterns matches.
const B = "(?<![A-Za-z0-9])"; // not preceded by a letter/digit
const E = "(?![A-Za-z0-9])";  // not followed by a letter/digit
const AMBIGUOUS_SKILL_PATTERNS = {
  // Single letters: uppercase only; not C++ / C# / R&D / initials like "C. Kumar"
  c: [new RegExp(`(?<![A-Za-z0-9.+#&])C(?![A-Za-z0-9+#&]|\\.[A-Za-z]|\\.\\s*[A-Z][a-z])`)],
  r: [new RegExp(`(?<![A-Za-z0-9.+#&])R(?![A-Za-z0-9+#&]|\\.[A-Za-z]|\\.\\s*[A-Z][a-z])`)],
  go: [new RegExp(`(?<![A-Za-z0-9-])(Go|GO)(?![A-Za-z0-9-])(?!\\s+(to|the|for|ahead|beyond|above|back|through)\\b)`)],
  ai: [new RegExp(`${B}AI${E}`)],
  ml: [new RegExp(`${B}ML${E}`)],
  dl: [new RegExp(`${B}DL${E}`)],
  soc: [new RegExp(`${B}SOC${E}(?!\\s*-?\\s*(1|2|3|I{1,3})${E})`)], // not "SOC 2" compliance
  rest: [new RegExp(`${B}REST${E}`), /\brest(ful)?[\s-]+apis?\b/i],
  api: [new RegExp(`${B}APIs?${E}`), /\b(rest|restful|web|graphql)[\s-]+apis?\b/i],
  node: [new RegExp(`${B}Node(\\.js|JS|js)?${E}`), /\bnode\.?js\b/i],
  express: [new RegExp(`${B}Express(\\.js|JS|js)?${E}`)],
  spring: [
    /\bSpring\s*(Boot|MVC|Framework|Cloud|Security|Data)\b/i,
    new RegExp(`${B}Spring${E}(?!\\s+(20\\d\\d|semester|term|break|intern(ship)?)\\b)`),
  ],
  excel: [new RegExp(`${B}(MS[- ]?|Microsoft\\s+)?Excel${E}(?!\\s+(at|in|under|as|with)\\b)`)],
  oracle: [new RegExp(`${B}Oracle${E}`)],
  ruby: [new RegExp(`${B}Ruby${E}`)],
  rails: [new RegExp(`${B}Rails${E}`)],
  shell: [
    /\bshell[\s-]+script(s|ing)?\b/i,
    new RegExp(`${B}Shell${E}(?!\\s+(Oil|plc|India|Energy|Petroleum|Global|Company)\\b)`),
  ],
  bash: [new RegExp(`${B}(Bash|BASH)${E}`), /\bbash[\s-]+script(s|ing)?\b/i],
  dart: [new RegExp(`${B}Dart${E}`)],
  swift: [new RegExp(`${B}Swift(UI)?${E}`)],
  rust: [new RegExp(`${B}Rust${E}`)],
  ios: [new RegExp(`${B}(iOS|IOS)${E}`)],
  helm: [new RegExp(`${B}Helm${E}`)],
  spark: [new RegExp(`${B}(Spark|SPARK)${E}`)],
  bert: [new RegExp(`${B}BERT${E}`)],
  expo: [new RegExp(`(?<!(Tech|Job|Career|Trade|World|Auto)\\s)${B}Expo${E}(?!\\s*'?\\d{2,4})`)],
  gin: [new RegExp(`${B}Gin${E}`)],
  fiber: [new RegExp(`${B}Fiber${E}(?!\\s+optic)`)],
  koa: [new RegExp(`${B}Koa(\\.js)?${E}`)],
  jest: [new RegExp(`${B}Jest${E}`)],
  ionic: [new RegExp(`${B}Ionic${E}`)],
  postman: [new RegExp(`${B}Postman${E}`)],
  swagger: [new RegExp(`${B}Swagger${E}`)],
  looker: [new RegExp(`${B}Looker${E}`)],
  superset: [new RegExp(`${B}(Apache\\s+)?Superset${E}`)],
  mocha: [new RegExp(`${B}Mocha${E}`)],
  // Security acronyms that are also ordinary words ("user ids", "I am")
  ids: [new RegExp(`${B}(IDS|IDS/IPS)${E}`)],
  ips: [new RegExp(`${B}IPS${E}`)],
  iam: [new RegExp(`${B}IAM${E}`)],
  nist: [new RegExp(`${B}NIST${E}`)],
};

/**
 * Extracts skills from a given text using keyword matching.
 * Performs case-insensitive matching with word boundary awareness,
 * except for ambiguous keywords (see AMBIGUOUS_SKILL_PATTERNS).
 * @param {string} text - The resume or job description text
 * @returns {string[]} - Array of found skill names (deduplicated)
 */
function extractSkills(text) {
  if (!text || typeof text !== "string") return [];

  const lowerText = text.toLowerCase();
  const foundSkills = new Set();

  for (const { skill } of ALL_SKILLS) {
    const special = AMBIGUOUS_SKILL_PATTERNS[skill];
    if (special) {
      // Case-sensitive check against the original text
      if (special.some((re) => re.test(text))) foundSkills.add(skill);
      continue;
    }

    // Use word-boundary matching to avoid partial matches
    // e.g., "java" shouldn't match inside "javascript"
    const escapedSkill = skill.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
    const pattern = new RegExp(`(?<![a-z0-9])${escapedSkill}(?![a-z0-9])`, "i");

    if (pattern.test(lowerText)) {
      // Normalize to lowercase for consistency
      foundSkills.add(skill.toLowerCase());
    }
  }

  return Array.from(foundSkills);
}

/** Counts non-overlapping matches of a regex in text (adds the "g" flag). */
function countMatches(re, text) {
  const flags = re.flags.includes("g") ? re.flags : re.flags + "g";
  return (text.match(new RegExp(re.source, flags)) || []).length;
}

/**
 * Counts how many times each known skill is mentioned in a text.
 * Uses exactly the same matching rules as extractSkills(), so a skill is
 * counted here if and only if extractSkills() would return it.
 * Used by the ATS scorer: skills a job mentions often weigh more.
 * @param {string} text
 * @returns {Object<string, number>} - e.g. { python: 3, docker: 1 }
 */
function countSkillMentions(text) {
  if (!text || typeof text !== "string") return {};

  const lowerText = text.toLowerCase();
  const counts = {};

  for (const { skill } of ALL_SKILLS) {
    // A few skills appear in two categories; count each skill once
    if (Object.prototype.hasOwnProperty.call(counts, skill.toLowerCase())) continue;
    let n = 0;
    const special = AMBIGUOUS_SKILL_PATTERNS[skill];
    if (special) {
      // Several patterns can match the same mention ("REST" and "REST API"),
      // so take the highest count rather than adding them up
      n = Math.max(...special.map((re) => countMatches(re, text)));
    } else {
      const escapedSkill = skill.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
      n = countMatches(new RegExp(`(?<![a-z0-9])${escapedSkill}(?![a-z0-9])`, "i"), lowerText);
    }
    counts[skill.toLowerCase()] = n;
  }

  // Keep only skills that were actually mentioned
  for (const k of Object.keys(counts)) if (counts[k] === 0) delete counts[k];
  return counts;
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

module.exports = { extractSkills, countSkillMentions, getSkillCategory, getSkillCategories, ALL_SKILLS };
