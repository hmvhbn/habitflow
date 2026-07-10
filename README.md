# HabitFlow Pro

A local-first personal habit-tracker and productivity dashboard. Six modules —
**KPI Dashboard, Goals, Habits, Tasks, Schedule, Calendar** — over a FastAPI +
SQLite backend and a React/Vite frontend in an editorial "quantified-self"
visual style.

The dashboard recomputes live from the source tables: check off a habit,
complete a task, or confirm a time block and the Productivity Index, streaks,
weekly bars and consistency heatmap all update on the next fetch. No
denormalised counters to drift out of sync.

```
habitflow/
├── backend/      FastAPI + SQLite (stdlib sqlite3, no ORM)
└── frontend/     React 18 + Vite, recharts, editorial design system
```

## Prerequisites

- Python 3.10+
- Node.js 18+ and npm

## Quick start — run both at once

```bash
cd habitflow
npm install        # installs `concurrently` for dev:all
npm run dev:all    # backend on :8200, frontend on :5200
```

## 1 · Backend (port 8200)

```bash
cd backend
python3 -m venv .venv && source .venv/bin/activate   # optional
pip install -r requirements.txt
uvicorn app:app --reload --port 8200
```

- On first boot the app creates an empty `habitflow.db`. All habits, goals,
  tasks, blocks and events are entered through the UI.
- Past-due tasks are rolled to `overdue` at boot.
- Interactive API docs: <http://localhost:8200/docs>
- Health check: <http://localhost:8200/api/health>
- To reset all data, stop the server and delete `backend/habitflow.db`.

### API surface

| Area      | Routes |
|-----------|--------|
| Dashboard | `GET /api/kpi/summary` |
| Habits    | `GET/POST /api/habits`, `PATCH/DELETE /api/habits/{id}`, `POST /api/habits/{id}/checkin`, `GET /api/habits/{id}/logs` |
| Tasks     | `GET/POST /api/tasks`, `PATCH/DELETE /api/tasks/{id}`, `POST /api/tasks/{id}/toggle`, subtasks, `GET/POST/PATCH/DELETE /api/scratch` |
| Goals     | `GET/POST /api/goals`, `PATCH/DELETE /api/goals/{id}`, key-results, milestones, habit links |
| Schedule  | `GET/POST /api/blocks` (overlap → `409`), `PATCH/DELETE /api/blocks/{id}` |
| Calendar  | `GET/POST /api/events`, `PATCH/DELETE /api/events/{id}` |
| Vault     | `GET /api/vault`, `POST /api/vault/fund`, `POST /api/vault/spend`, boss habit, comeback, reward contracts, redemption receipts |
| Export    | `GET /api/export/{module}.csv`, `GET /api/export/all.json` |

The Productivity Index is a weighted blend: **habits 40% · tasks 35% ·
schedule 25%** (see `kpi.py`).

HabitVault progression is server-authored. `GET /api/vault` returns XP,
rank, clearance, missions, weekly boss habit state, comeback state, planned
reward contracts, receipts, achievements and next actions. Planned rewards are
created through `POST /api/vault/contracts` and redeemed through
`POST /api/vault/contracts/{id}/redeem`; quick spend logging remains available
through `POST /api/vault/spend`.

Daily action state is date-scoped: today's checklist and daily missions reset
with the calendar date. XP is lifetime progression from completed habit logs,
with the existing drift rule applied after inactivity.

### Optional FinDash reward fund

By default, HabitVault uses the local `vault_settings.total_fund`. To sync the
fund from FinDash account `1245` (`Reward Fund`), configure either an explicit
balance URL or a base URL:

```bash
export FINDASH_BALANCE_URL="https://findash.example.com/api/accounts/1245/balance"
# or:
export FINDASH_BASE_URL="https://findash.example.com"

export FINDASH_API_KEY="..."
export FINDASH_REWARD_FUND_ACCOUNT_ID="1245"
export FINDASH_REWARD_FUND_NAME="Reward Fund"
```

`FINDASH_BALANCE_URL` may include `{account_id}`. The adapter accepts common
JSON fields such as `accounting_balance`, `current_balance`, `balance`, or
`amount`; if FinDash is not configured or cannot be reached, the vault falls
back to the local stored fund.

## 2 · Frontend (port 5200)

```bash
cd frontend
npm install
npm run dev
```

Open <http://localhost:5200>. The Vite dev server proxies `/api/*` to the
backend on `:8200` (see `vite.config.js`), so run the backend first. Production
build: `npm run build` → static assets in `dist/`.

## Design system

Editorial / quantified-self: soft linen background, cream cards, crisp charcoal
text, warm-gold and champagne accents. Type: **Fraunces** (display), **Hanken
Grotesk** (UI), **JetBrains Mono** (metrics). Tokens live at the top of
`frontend/src/styles.css`.

Accessibility: keyboard-operable controls with visible focus rings, AA text
contrast, `prefers-reduced-motion` honoured, responsive at 375 / 768 / 1024 /
1440 px (sidebar collapses to a bottom nav on small screens).

## Notes

- Single-user and local-first by design; there is no auth layer.
- SQLite connections use `check_same_thread=False` because FastAPI runs sync
  handlers across a threadpool; each request opens its own short-lived
  connection and never shares it.
# habitflow
