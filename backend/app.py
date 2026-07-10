"""HabitFlow Pro — FastAPI application entry point.

Run (from the backend/ directory):
    pip install -r requirements.txt
    uvicorn app:app --reload --port 8200

Interactive API docs: http://localhost:8200/docs
"""
from __future__ import annotations

from contextlib import asynccontextmanager
from datetime import date

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from database import get_conn, init_db
from routers import goals, habits, schedule, tasks, export, vault


def daily_rollover() -> None:
    """Mark past-due active tasks as overdue (PRD: 00:01 rollover, run at boot)."""
    conn = get_conn()
    try:
        conn.execute(
            "UPDATE tasks SET status='overdue' "
            "WHERE status='active' AND due_date IS NOT NULL AND due_date < ?",
            (date.today().isoformat(),),
        )
        conn.commit()
    finally:
        conn.close()


@asynccontextmanager
async def lifespan(app: FastAPI):
    init_db()
    daily_rollover()
    yield


app = FastAPI(title="HabitFlow Pro API", version="1.0.0", lifespan=lifespan)

# Vite dev server origins (CRA/other ports included for convenience)
app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:5200", "http://127.0.0.1:5200"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

for r in (habits.router, tasks.router, goals.router, schedule.router, export.router, vault.router):
    app.include_router(r)


@app.get("/api/health", tags=["meta"])
def health():
    return {"status": "ok", "service": "habitflow", "date": date.today().isoformat()}
