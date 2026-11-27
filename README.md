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

```bash
cd frontend
npm install
npm start
```

Open <http://localhost:3000>. The frontend calls the backend at `http://localhost:5000`. To use a different address, set `REACT_APP_API_URL` in `frontend/.env`.

## Notes

- **Groq models:** Groq retired `llama-3.3-70b-versatile` and `llama-3.1-8b-instant` for regular accounts in August 2026. The app now uses `openai/gpt-oss-120b`, then `openai/gpt-oss-20b`. You can override the list with `GROQ_MODELS` in `.env`.
- **Sample jobs:** if Adzuna isn't configured or returns nothing, the app shows built-in sample jobs and labels them clearly.
- **Scanned PDFs** (images without selectable text) can't be read.
- Never commit `backend/.env`. It's listed in `.gitignore`.
