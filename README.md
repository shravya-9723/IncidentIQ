# IncidentIQ - Real-Time AI Incident Room

Author: Shravya Palegarthuli

IncidentIQ is a lightweight internal operations dashboard for reporting, tracking, and managing live incidents with real-time updates and AI-powered assistance.

## Features
- Create and manage incidents with title, description, priority, reporter, and status
- Track status workflow: Open -> Investigating -> Resolved
- Post chronological incident updates in a live incident room
- Receive real-time update and status changes via Socket.IO
- Generate AI incident summaries and next-action suggestions
- Use rule-based AI fallback when no OpenRouter API key is configured
- Responsive dashboard with loading, empty, validation, and error states

## Tech Stack
- **Frontend:** React (Vite), Tailwind CSS, Socket.IO Client
- **Backend:** Node.js, Express, Socket.IO
- **Database:** SQLite via `better-sqlite3`
- **AI:** OpenRouter API via `axios`
- **AI model:** `meta-llama/llama-3.1-8b-instruct:free`
- **Monorepo layout:** `/client` for frontend and `/server` for backend

## Setup Commands

### 1. Clone the repository
```bash
git clone <your-repo-url>
cd incidentiq
```

### 2. Configure environment
```bash
cp .env.example .env
# Add your OPENROUTER_API_KEY to .env if you want live AI responses
```

### 3. Install and run the backend
```bash
cd server
npm install
npm run dev
```

Backend runs on:
```bash
http://localhost:3001
```

### 4. Install and run the frontend
Open a second terminal:
```bash
cd client
npm install
npm run dev
```

Frontend runs on:
```bash
http://localhost:5173
```

If Vite has trouble starting in a restricted sandbox environment, run:
```bash
npm run dev -- --host 127.0.0.1 --configLoader runner
```

## Environment Variables

Create a `.env` file from `.env.example`:

```env
OPENROUTER_API_KEY=your_key_here
PORT=3001
```

- `OPENROUTER_API_KEY`: Optional. Enables OpenRouter-powered summaries and next actions.
- `PORT`: Optional. Defaults to `3001` if not provided.

No secrets are hardcoded in the application.

## Architecture Choices

IncidentIQ uses a small monorepo structure to keep frontend and backend concerns separate while remaining easy to run locally.

- `client/` contains the React Vite application, route-level views, reusable UI components, Tailwind styling, and Socket.IO client setup.
- `server/` contains the Express API, Socket.IO server, SQLite database setup, incident routes, and AI routes.
- SQLite was chosen because it is file-based, requires no external database server, and is enough for a lightweight internal incident dashboard.
- `better-sqlite3` is used for simple synchronous queries, which keeps the backend straightforward for this project size.
- The backend auto-creates all required tables on startup, so there is no manual migration step.

## Realtime Approach

Socket.IO powers the live incident-room behavior.

- When a user opens an incident detail page, the client joins a room named `incident:{id}`.
- When the detail page unmounts, the client leaves that room.
- Posting an incident update emits `update:new` to the matching incident room.
- Updating an incident status emits `incident:updated` to all connected clients.
- The dashboard listens for `incident:updated` so status and latest-update previews stay fresh without a page refresh.

## AI Approach

The AI Assist panel calls:

```bash
POST /api/ai/:id
```

Request body:
```json
{
  "type": "summary"
}
```

or:
```json
{
  "type": "next_actions"
}
```

When `OPENROUTER_API_KEY` is set, the backend calls OpenRouter:

- Endpoint: `https://openrouter.ai/api/v1/chat/completions`
- Model: `meta-llama/llama-3.1-8b-instruct:free`
- Prompting includes the incident title, description, priority, status, reporter, and all updates.
- Summary responses are requested as 2-3 clear sentences.
- Next-action responses are requested as 3-5 concrete numbered steps.

All AI results are saved in the `ai_results` table and the latest result is shown when an incident detail page loads.

## Fallback Handling

If `OPENROUTER_API_KEY` is missing, the backend does not fail the AI feature. Instead, it returns a rule-based response based on the incident priority, status, description, and latest update.

Fallback responses are clearly labeled with:

```text
[Note: AI API not configured - using rule-based fallback]
```

The fallback result is saved to SQLite exactly like an OpenRouter result, so the UI behavior stays consistent.

## Tradeoffs and Limitations

- SQLite is great for local and lightweight internal use, but a production multi-team deployment would likely need PostgreSQL or another managed database.
- The app does not include authentication or role-based access control.
- Socket.IO events are not persisted as an event stream; the source of truth remains the SQLite tables.
- AI output depends on the OpenRouter API when a key is configured, so latency and availability depend on that external service.
- The fallback AI logic is intentionally simple and deterministic; it is useful for demos and resilience, but less nuanced than a real model response.
- There is no file upload support for logs, screenshots, or runbooks.
- There is no automated test suite yet; verification was done through build checks and browser smoke testing.

## Data Storage

SQLite database is auto-created at:

```bash
server/incidentiq.db
```

The database file is ignored by Git. No setup or migrations are required.
