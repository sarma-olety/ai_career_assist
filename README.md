# CareerAI — Resume Intelligence & Job Matching

A full-stack AI career assistant that reads your resume, pulls real job listings, scores your compatibility with each one, and lets you chat with an AI coach when you want a second opinion on your next move.

---

## What It Does

| Feature | What you get |
|---|---|
| 📄 Resume Upload | PDF drag-and-drop — no formatting required |
| 🔍 Skill Extraction | Picks up 200+ skills across 10 categories |
| 💼 Job Matching | Live jobs from the Adzuna API, ranked by match % |
| 📊 Match Scoring | A percentage score for every listing |
| 🎯 ATS Score | A calculated score (job match + searchability) with a full breakdown — see [How the ATS score is calculated](#how-the-ats-score-is-calculated) |
| ⚡ Skill Gaps | Tells you exactly what each job wants that your resume doesn't show |
| 🤖 AI Feedback | Explains your ATS score, plus strengths, weaknesses and rewritten bullet suggestions via Groq |
| 💬 Career Chat | Ask about interviews, salary, career pivots — the assistant knows your analyzed resume |
| ⬇️ Report Download | Full analysis exported as a `.txt` file |

---

## Tech Stack

- **Frontend**: React 18 (hooks + functional components)
- **Backend**: Node.js + Express
- **PDF Parsing**: `pdf-parse`
- **AI**: Groq API — `openai/gpt-oss-120b`, falling back to `openai/gpt-oss-20b`
- **Job Search**: Adzuna Public Jobs API
- **HTTP / uploads**: `axios`, `multer`

---

## Setup

### What you need before starting

- Node.js v18+ — [download here](https://nodejs.org)
- npm v9+
- A Groq API key — [get one free at console.groq.com](https://console.groq.com)
- Adzuna credentials — [free tier at developer.adzuna.com](https://developer.adzuna.com/) — **optional** (the app falls back to mock job data if you skip this)

---

### Step 1 — Get the project

```bash
git clone https://github.com/sarma-olety/ai_career_assist.git
cd ai_career_assist

# Or just unzip the folder if you downloaded it directly
```

---

### Step 2 — Create your `.env` file in the backend

> ⚠️ **The `.env` file is not included in this project.** It was intentionally left out for security reasons — you need to create it yourself inside the `/backend` folder and add your own API keys before the app will work.

```bash
cd backend
```

Create a new file called `.env` right there in the `/backend` directory. The quickest way is to copy the template:

```bash
cp .env.example .env      # Windows: copy .env.example .env
```

Or create it by hand:

```bash
touch .env
nano .env   # or open it in VS Code, Notepad, whatever you use
```

Paste this in and fill in your actual keys:

```env
GROQ_API_KEY=your_groq_api_key_here
ADZUNA_APP_ID=your_adzuna_app_id_here
ADZUNA_APP_KEY=your_adzuna_app_key_here
ADZUNA_COUNTRY=in        # change to us, gb, au, ca etc.
PORT=5000
FRONTEND_URL=http://localhost:3000
# Optional: Groq models to try, in order
# GROQ_MODELS=openai/gpt-oss-120b,openai/gpt-oss-20b
```

The file lives here when you're done:

```
ai-career-assistant/
└── backend/
    └── .env   ← right here
```

`GROQ_API_KEY` is the only required one — without it, the AI features won't run at all. Adzuna is optional; the app falls back to mock job data if you leave those two fields blank.

---

### Quick start on Windows

After Step 2, just **double-click `start.bat`** in the project folder. It installs packages on the first run, then opens two windows — the backend (port 5000) and the frontend (port 3000) — and the app opens at http://localhost:3000. Close both windows to stop it.

Prefer doing it by hand? Follow Steps 3 and 4.

---

### Step 3 — Start the backend

```bash
# Inside /backend:
npm install
npm start
```

If everything is set up correctly you'll see:

```
══════════════════════════════════════════════════
  🚀 AI Career Assistant Backend Running!
══════════════════════════════════════════════════
  Server:  http://localhost:5000
  Health:  http://localhost:5000/health
──────────────────────────────────────────────────
  Groq:    ✅ Configured
  Adzuna:  ✅ Configured
══════════════════════════════════════════════════
```

---

### Step 4 — Start the frontend

Open a new terminal tab:

```bash
cd frontend
npm install
npm start
```

React opens the app at **http://localhost:3000** automatically.

---

## How to Use It

1. Drag your resume PDF onto the upload zone (or click to browse)
2. *(Optional)* Paste a job posting into **Job description** to score your resume against that exact job
3. Hit **"Analyze My Resume"**
4. Wait about 15–30 seconds while the pipeline runs
5. Review your results:
   - **Extracted Skills** — everything the parser found
   - **ATS Score** — the calculated score and exactly where the points came from
   - **AI Analysis** — what's working, what isn't, rewritten bullets
   - **Job Matches** — ranked list of compatible roles
   - **Skill Gaps** — what each job needs that you're not showing yet
6. Use the **Chat** tab to ask follow-up questions
7. **Download** the full report if you want to keep it

---

## How the ATS Score Is Calculated

There is no universal "ATS score" — real applicant tracking systems (Workday, Greenhouse, Lever, Taleo…) don't publish one. Resume checkers such as Jobscan instead calculate a **match rate** against a job description, with hard skills weighted most, then education (only when an advanced degree is required), job title and soft skills, plus separate "searchability" checks.

This project follows that published approach with a fixed formula (`backend/utils/atsScore.js`), so **the same resume always gets the same score** and every point can be explained. The exact weights are this project's own choice.

**ATS score (0–100) = Job match (80 pts) + Searchability (20 pts)**

**Job match** is calculated against the job description you paste — or, if you leave it empty, against the combined skills of your top 3 matched jobs:

| Part | Share of the 80 pts | How it's measured |
|---|---|---|
| Hard skills | 60% | Job skills found in your resume, weighted: a skill the job mentions more often (up to 3×) counts more |
| Education | 15% | Only if the job asks for a master's or PhD — do you have that level? |
| Job title | 15% | How many of the job title's key words appear in your resume |
| Soft skills | 10% | Soft skills the job lists (communication, teamwork…) found in your resume |

Parts that don't apply (e.g. no degree requirement) are left out and the others are scaled up to 80.

**Searchability (20 pts)** — can an ATS read the basics?

| Check | Points |
|---|---|
| Email address | 3 |
| Phone number | 2 |
| LinkedIn / GitHub / portfolio link | 2 |
| "Education" section | 3 |
| "Experience" or "Projects" section | 3 |
| "Skills" section | 3 |
| Dates (years) | 2 |
| Readable text in the PDF (150+ words) | 2 |

Like Jobscan, **word count and measurable results are not scored** — they're shown as tips. The AI (Groq) does not decide the score; it only explains it and writes the rest of the feedback. If the AI is unavailable, the score is still calculated.

---

## Project Structure

```
ai-career-assistant/
├── start.bat                  # Windows: starts backend + frontend
├── backend/
│   ├── server.js              # Express entry point
│   ├── .env.example           # Template — copy this to .env and fill in your keys
│   ├── package.json
│   ├── routes/
│   │   ├── analyze.js         # POST /analyze — the main resume pipeline
│   │   ├── download.js        # POST /download — report export
│   │   └── chat.js            # POST /chat — career assistant
│   └── utils/
│       ├── pdfParser.js       # PDF text extraction
│       ├── skills.js          # Skill list and keyword matching
│       ├── jobSearch.js       # Adzuna integration + mock fallback
│       ├── jobMatcher.js      # Job match %, gaps, suggestions
│       ├── atsScore.js        # Calculated ATS score + breakdown
│       └── aiFeedback.js      # Groq feedback and chat logic
│
└── frontend/
    ├── public/
    │   └── index.html
    ├── package.json
    └── src/
        ├── index.js
        ├── index.css
        ├── App.js
        └── components/
            ├── ResumeUploader.jsx
            ├── SkillBadges.jsx
            ├── JobCard.jsx
            ├── AIFeedbackPanel.jsx
            ├── ChatAssistant.jsx
            └── LoadingScreen.jsx
```

---

## API Endpoints

| Method | Endpoint | What it does |
|---|---|---|
| `POST` | `/analyze` | Accepts a PDF (`resume`) and an optional `jobDescription`, runs the full analysis pipeline |
| `POST` | `/download` | Generates a downloadable `.txt` report |
| `POST` | `/chat` | Handles career assistant conversations |
| `GET` | `/health` | Returns server status and API key status |

---

## Getting Your API Keys

### Groq (required for AI features)
1. Go to [console.groq.com](https://console.groq.com)
2. Sign up and create an API key
3. Paste it into `.env` as `GROQ_API_KEY`
4. Groq's free tier is generous enough for development and personal use

### Adzuna (optional)
1. Go to [developer.adzuna.com](https://developer.adzuna.com/)
2. Register for a free account and create an app
3. Copy the App ID and App Key into `.env`
4. Free tier gives you 1,000 requests/month — plenty for testing

---

## Troubleshooting

| Problem | Fix |
|---|---|
| `CORS error` | Make sure the backend is on port 5000 and the frontend on 3000 |
| `Cannot find module 'pdf-parse'` | Run `npm install` in `/backend` |
| `Groq error 401` | Double-check `GROQ_API_KEY` in your `.env` |
| `No skills found` | Your PDF might be image-based (scanned). Use a text-based PDF |
| `Jobs showing mock data` | The page shows a "sample jobs" note. Add your Adzuna credentials to `.env`; the backend window shows why Adzuna returned nothing |
| `Groq 400/404: model decommissioned` | Groq retired `llama-3.3-70b-versatile` and `llama-3.1-8b-instant` for regular accounts in Aug 2026. The app uses `openai/gpt-oss-120b`; override with `GROQ_MODELS` in `.env` |
| Backend won't start | Check your Node version: `node --version` — needs to be v18 or higher |

---

## Deployment

### Backend (Railway, Render, Heroku, etc.)
- Add all your `.env` variables as platform environment variables
- Start command: `node server.js`

### Frontend (Vercel, Netlify)
- Set `REACT_APP_API_URL=https://your-backend-url.com` in the build environment
- Build command: `npm run build`
- Output directory: `build`

---

## License

MIT — use it, modify it, ship it.

---

Built as a full-stack portfolio project. React frontend, Node/Express backend, Groq for AI inference, and Adzuna for live job data.
