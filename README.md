# CareerPilot AI

CareerPilot AI is an MCA final-year project that guides a candidate from resume preparation through placement practice. It uses a React/Vite client, an Express/Mongoose API, MongoDB, and an OpenAI-compatible LLM provider.

## Features

- Upload PDF and DOCX resumes, extract text, and organize skills, education, projects, and experience.
- Improve resume sections with AI suggestions and print the preview to PDF.
- Compare a resume with a job description and return an **estimated** ATS score, missing keywords, formatting checks, and fixes.
- Match extracted skills against curated employer listings with skill gaps and official apply links.
- Generate aptitude, technical, and coding practice; submit answers for AI feedback and weak-area reports.
- Generate a career readiness summary and a short skills roadmap.
- Track resumes, ATS reports, practice scores, jobs, and milestones on the dashboard.
- Switch between optional light and dark themes; the choice is saved in the browser.

## Requirements

- Node.js 22 or newer
- npm
- MongoDB running locally or a MongoDB connection URI
- An API key and model name for an OpenAI-compatible chat-completions provider (AI features only)

## Local setup

### Start the API

```powershell
cd server
npm install
Copy-Item .env.example .env
```

Edit `server/.env` with a private JWT secret, MongoDB URI, and provider settings. Never put actual secrets in `.env.example` or commit `.env`.

```powershell
npm run dev
```

The API listens on port `3000` by default. Check `http://localhost:3000/api/health` for its health response.

### Start the client

In another terminal:

```powershell
cd client
npm install
npm run dev
```

Vite prints the local client URL (normally `http://localhost:5173`). The API URL can be changed with `client/.env` using `VITE_API_URL`; the default is `http://localhost:3000/api`.

### Seed verified jobs

After MongoDB is available, seed or refresh the curated listings:

```powershell
cd server
npm run seed:jobs
```

The seed script upserts by employer job ID. Each listing includes its employer source and apply link. Review those official pages before refreshing the dataset; do not add unverified or invented jobs.

## Environment variables

See [`server/.env.example`](server/.env.example) and [`client/.env.example`](client/.env.example). Server configuration:

| Variable | Purpose |
| --- | --- |
| `PORT` | API port, default `3000` |
| `CLIENT_ORIGIN` | Allowed browser origin for CORS |
| `MONGODB_URI` | MongoDB connection string |
| `JWT_SECRET` | Private signing secret for access tokens |
| `JWT_EXPIRES_IN` | Token lifetime, default `1d` |
| `MAIL_HOST` | SMTP host used for password reset email |
| `MAIL_PORT` | SMTP port, usually `587` or `465` |
| `MAIL_USER` | SMTP account username |
| `MAIL_PASSWORD` | SMTP password or provider app password |
| `MAIL_FROM` | Sender address shown in reset emails |
| `LLM_BASE_URL` | OpenAI-compatible API base URL |
| `LLM_API_KEY` | Private provider key |
| `LLM_MODEL` | Provider model identifier |
| `LLM_TIMEOUT_MS` | Provider request timeout |
| `LLM_MAX_RETRIES` | Retry count for temporary provider failures |

Vite exposes variables prefixed with `VITE_` to browser code. Never put provider or JWT secrets in a `VITE_` variable.

Password reset links expire after 30 minutes and can be used once. Configure the SMTP variables in `server/.env` before requesting a reset. For Gmail, use an app password instead of the account password.

## Architecture

```mermaid
flowchart LR
  Browser[React and Vite client] -->|Bearer JWT, JSON and uploads| API[Express routes]
  API --> Auth[Auth middleware]
  API --> Controllers[MVC controllers]
  Controllers --> Services[Parsing, ATS, matching and AI services]
  Services --> Mongo[(MongoDB with Mongoose)]
  Services --> Files[PDF and DOCX parsers]
  Services --> LLM[OpenAI-compatible LLM API]
  Jobs[Verified job seed JSON] --> Mongo
```

The server keeps HTTP routes, request controllers, feature services, and Mongoose models in separate folders under `server/src/`. LLM output is parsed and checked before it is stored or returned.

## API

All routes except registration, login, and health require `Authorization: Bearer <token>`.

| Method | Path | Purpose |
| --- | --- | --- |
| `POST` | `/api/auth/register` | Create an account |
| `POST` | `/api/auth/login` | Log in and receive a JWT |
| `GET` | `/api/health` | Check API status |
| `POST` | `/api/resumes/upload` | Upload a PDF or DOCX resume (`resume` multipart field) |
| `POST` | `/api/resumes/:resumeId/parse` | Extract text from the uploaded file |
| `POST` | `/api/resumes/:resumeId/extract` | Extract skills, education, projects, and experience |
| `POST` | `/api/resumes/:resumeId/improve` | Improve one resume section |
| `POST` | `/api/resumes/:resumeId/ats` | Create an estimated ATS analysis from a job description |
| `GET` | `/api/resumes/:resumeId/ats` | List saved ATS reports |
| `GET` | `/api/jobs/matches?resumeId=...` | Match verified jobs to a resume (uses latest resume if omitted) |
| `POST` | `/api/prep/aptitude/questions` | Generate aptitude questions |
| `POST` | `/api/prep/technical/questions` | Generate technical questions |
| `POST` | `/api/prep/coding/questions` | Generate coding questions |
| `POST` | `/api/prep/:sessionId/evaluate` | Submit answers and save feedback and weak areas |
| `POST` | `/api/reports/generate` | Generate and save a career report and roadmap |
| `GET` | `/api/reports/latest` | Get the latest career report |
| `GET` | `/api/progress` | Get dashboard milestones and progress metrics |

The question-generation request accepts an optional `{ "resumeId": "..." }` and always returns 10 questions (aptitude returns five logical reasoning and five English comprehension questions). Evaluation accepts `{ "answers": [{ "questionId": "...", "answer": "..." }] }`. Report generation accepts an optional `{ "resumeId": "..." }`.

## Tests and quality checks

```powershell
cd server
npm test

cd ../client
npm run lint
npm run build
```

The server tests cover PDF text extraction, job skill matching, and ATS analysis. External LLM features need valid local provider settings to run end to end.

## Screenshots

Run the client and server using the setup above, then capture the landing page, dashboard, resume builder, ATS report, job matches, practice feedback, and career roadmap from your local browser. Screenshots may contain resume or account data, so keep them synthetic before adding them under `docs/screenshots/`. No user data or private credentials belong in committed screenshots.

## Deployment notes

- Configure `MONGODB_URI`, `JWT_SECRET`, LLM settings, and `CLIENT_ORIGIN` in the deployment platform's secret/environment manager.
- Keep `.env` files and uploaded resumes out of source control; the repository ignores environment files and `server/uploads/`.
- Build the frontend with `npm run build` from `client/` and serve `client/dist` through a static host.
- Run the API with `npm start` from `server/` behind HTTPS and restrict CORS to the deployed client origin.
- Recheck curated employer links and eligibility before publishing updated seed data.
