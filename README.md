# PebblePal

A gentle, friendly agentic focus & micro-task companion that turns overwhelming goals into calm, low-friction micro-steps—with zero guilt when plans change.

---

## Features

- **Human-in-the-Loop Agentic Flow**
  1. **Goal + Energy Input:** Enter a big task, select your current energy (`low`, `medium`, `high`), and set a time budget.
  2. **Plan Review:** Inspect Pebble's micro-steps, ask to **Make smaller** (splits heavy steps without losing context), or tuck steps into **Later**.
  3. **Single Spotlight Focus:** Work on one tiny step at a time with an optional gentle timer.
  4. **Zero-Guilt Rescheduling & Celebration:** Celebrate completed steps with expressive motion, take a breather, or move unfinished steps to the **No-Guilt Queue** (`tomorrow`, `parking_lot`, `later_today`) with zero red overdue badges.
- **6-State Bespoke SVG Companion:** Expressive Pebble character across `idle`, `thinking`, `planning`, `focusing`, `cheering`, and `resting` states (with `prefers-reduced-motion` support).
- **Agent Transparency:** Collapsible **Agent Trace** drawer translating every backend tool call into plain English.
- **Pluggable LLM Layer:** Works out-of-the-box with `MockAgentProvider` (zero API keys required) and supports OpenAI-compatible endpoints via environment variables.

---

## Project Structure

```text
pebblepel/
├── backend/
│   ├── pyproject.toml           # FastAPI, Pydantic v2, Uvicorn, httpx, pytest
│   ├── app/
│   │   ├── main.py              # FastAPI REST endpoints & CORS
│   │   ├── schemas.py           # Pydantic v2 models & tool I/O schemas
│   │   ├── tools.py             # Agent tools (decompose, adjust, reschedule, complete, companion)
│   │   ├── llm_provider.py      # Pluggable Mock + OpenAI-compatible provider
│   │   └── store.py             # Thread-safe in-memory + JSON persistence store
│   └── tests/
│       ├── test_api.py          # FastAPI endpoint & persistence tests
│       └── test_tools.py        # Direct agent tool unit tests
└── frontend/
    ├── package.json             # Vite + React + TypeScript
    ├── vite.config.ts           # Proxies /api -> http://127.0.0.1:8000
    └── src/
        ├── api/pebbleApi.ts     # Typed FastAPI client & trace formatter
        └── components/          # PebbleMascot, GoalInput, StepReviewList, FocusWorkspace, NoGuiltQueue, AgentInspector
```

---

## Getting Started

### 1. Start the FastAPI Backend

```powershell
cd backend
python -m venv .venv
.\.venv\Scripts\python.exe -m pip install -e ".[dev]"
.\.venv\Scripts\uvicorn.exe app.main:app --reload --port 8000
```

#### Optional: Connect a Real OpenAI-Compatible LLM
Set these environment variables before starting `uvicorn`:

```powershell
$env:PEBBLE_LLM_PROVIDER = "openai"
$env:PEBBLE_API_KEY = "sk-..."
$env:PEBBLE_API_BASE_URL = "https://api.openai.com/v1"
$env:PEBBLE_MODEL = "gpt-4o-mini"
```

### 2. Start the React Frontend

```powershell
cd frontend
npm install
npm run dev
```

Open `http://localhost:5173` in your browser.

---

## Running Tests

### Backend (`pytest`)
```powershell
cd backend
.\.venv\Scripts\pytest.exe -v
```

### Frontend (`vitest` & production build)
```powershell
cd frontend
npm test
npm run build
```

---

## REST API Endpoints

| Method | Endpoint | Description |
| :--- | :--- | :--- |
| `GET` | `/api/health` | Service health & active LLM provider |
| `GET` | `/api/state` | Current goal, steps, no-guilt queue, companion state, and trace |
| `POST` | `/api/goals` | Decompose a goal into micro-steps (`decompose_goal`) |
| `POST` | `/api/steps/{step_id}/adjust` | Soften/split a step (`adjust_step_friction`) |
| `POST` | `/api/steps/{step_id}/complete` | Log completion & celebrate (`log_step_completion`) |
| `POST` | `/api/steps/reschedule` | Move steps to the no-guilt queue (`reschedule_no_guilt`) |
| `GET` | `/api/trace` | Retrieve chronological agent action trace |
| `POST` | `/api/reset` | Reset session state |
