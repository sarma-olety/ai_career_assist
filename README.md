<<<<<<< HEAD
# AI Career Assistant

Upload a PDF resume and get:

- **Extracted skills**, grouped by category
- **Live job matches** from Adzuna, ranked by how well your skills fit, with missing skills and suggestions for each job
- **AI resume feedback** from Groq: ATS score, strengths, weaknesses, rewritten bullet points and career outlook
- **A career chatbot** that knows your analyzed resume
- **A downloadable .txt report** of the whole analysis

## Tech stack

| Part | Technology |
|---|---|
| Frontend | React 18 (Create React App), axios |
| Backend | Node.js, Express, multer (uploads), pdf-parse |
| AI | Groq Chat Completions API (`openai/gpt-oss-120b`, with fallbacks) |
| Jobs | Adzuna Jobs API (falls back to sample jobs if not configured) |

## How it works

```
React (port 3000)
  │  POST /analyze  (PDF upload)
  ▼
Express (port 5000)
  ├─ pdfParser.js   → extract text from the PDF
  ├─ skills.js      → match ~200 known skills
  ├─ jobSearch.js   → fetch jobs from Adzuna (or sample jobs)
  ├─ jobMatcher.js  → match score, missing skills, suggestions → top 6
  └─ aiFeedback.js  → Groq: ATS score + feedback (JSON)

  POST /chat      → Groq chatbot, given your resume summary + recent messages
  POST /download  → builds a .txt report from the results
  GET  /health    → shows whether Groq and Adzuna keys are configured
```

## Setup

You need **Node.js 18+**.

### 1. Backend

```bash
cd backend
npm install
cp .env.example .env      # Windows: copy .env.example .env
```

Edit `backend/.env`:

- `GROQ_API_KEY`: free key from <https://console.groq.com/keys>
- `ADZUNA_APP_ID` / `ADZUNA_APP_KEY`: free keys from <https://developer.adzuna.com> (optional; sample jobs are shown without them)
- `ADZUNA_COUNTRY`: e.g. `us`, `gb`, `in`. Salaries are shown in that country's currency (lakhs per annum for `in`).

```bash
npm run dev               # or: npm start
```

Check <http://localhost:5000/health>.

### 2. Frontend
=======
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
| ⚡ Skill Gaps | Tells you exactly what each job wants that your resume doesn't show |
| 🤖 AI Feedback | ATS score, strengths, weaknesses, and rewritten bullet suggestions via Groq |
| 💬 Career Chat | Ask about interviews, salary, career pivots — whatever's on your mind |
| ⬇️ Report Download | Full analysis exported as a `.txt` file |

---

## Tech Stack

- **Frontend**: React 18 (hooks + functional components)
- **Backend**: Node.js + Express
- **PDF Parsing**: `pdf-parse`
- **AI**: Groq API (fast inference for feedback and chat)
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
git clone https://github.com/yourusername/ai-career-assistant.git
cd ai-career-assistant

# Or just unzip the folder if you downloaded it directly
```

---

### Step 2 — Create your `.env` file in the backend

> ⚠️ **The `.env` file is not included in this project.** It was intentionally left out for security reasons — you need to create it yourself inside the `/backend` folder and add your own API keys before the app will work.

```bash
cd backend
```

Create a new file called `.env` right there in the `/backend` directory:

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
```

The file lives here when you're done:

```
ai-career-assistant/
└── backend/
    └── .env   ← right here
```

`GROQ_API_KEY` is the only required one — without it, the AI features won't run at all. Adzuna is optional; the app falls back to mock job data if you leave those two fields blank.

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
>>>>>>> 8f4353c037b178f76e208e527da017a9e02cac23

```bash
cd frontend
npm install
npm start
```

<<<<<<< HEAD
Open <http://localhost:3000>. The frontend calls the backend at `http://localhost:5000`. To use a different address, set `REACT_APP_API_URL` in `frontend/.env`.

## Notes

- **Groq models:** Groq retired `llama-3.3-70b-versatile` and `llama-3.1-8b-instant` for regular accounts in August 2026. The app now uses `openai/gpt-oss-120b`, then `openai/gpt-oss-20b`. You can override the list with `GROQ_MODELS` in `.env`.
- **Sample jobs:** if Adzuna isn't configured or returns nothing, the app shows built-in sample jobs and labels them clearly.
- **Scanned PDFs** (images without selectable text) can't be read.
- Never commit `backend/.env`. It's listed in `.gitignore`.
=======
React opens the app at **http://localhost:3000** automatically.

---

## How to Use It

1. Drag your resume PDF onto the upload zone (or click to browse)
2. Hit **"Analyze My Resume"**
3. Wait about 15–30 seconds while the pipeline runs
4. Review your results:
   - **Extracted Skills** — everything the parser found
   - **AI Analysis** — ATS score, what's working, what isn't, rewritten bullets
   - **Job Matches** — ranked list of compatible roles
   - **Skill Gaps** — what each job needs that you're not showing yet
5. Use the **Chat** tab to ask follow-up questions
6. **Download** the full report if you want to keep it

---

## Project Structure

```
ai-career-assistant/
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
│       ├── jobMatcher.js      # Scoring, gaps, suggestions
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
| `POST` | `/analyze` | Accepts a PDF, runs the full analysis pipeline |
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
| `Jobs showing mock data` | Add your Adzuna credentials to `.env` |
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
>>>>>>> 8f4353c037b178f76e208e527da017a9e02cac23
