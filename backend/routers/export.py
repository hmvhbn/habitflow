"""Data portability: per-module CSV and a full JSON dump (PRD NFR-ST-03)."""
from __future__ import annotations

import csv
import io
import sqlite3

from fastapi import APIRouter, Depends, HTTPException
from fastapi.responses import JSONResponse, StreamingResponse

from database import get_db

router = APIRouter(prefix="/api/export", tags=["export"])

TABLES = {
    "habits": "SELECT * FROM habits",
    "habit_logs": "SELECT * FROM habit_logs",
    "tasks": "SELECT * FROM tasks",
    "subtasks": "SELECT * FROM subtasks",
    "scratch": "SELECT * FROM scratch_items",
    "goals": "SELECT * FROM goals",
    "key_results": "SELECT * FROM key_results",
    "milestones": "SELECT * FROM milestones",
    "blocks": "SELECT * FROM time_blocks",
    "events": "SELECT * FROM calendar_events",
}


@router.get("/{module}.csv")
def export_csv(module: str, db: sqlite3.Connection = Depends(get_db)):
    if module not in TABLES:
        raise HTTPException(404, f"unknown module '{module}'")
    rows = db.execute(TABLES[module]).fetchall()
    buf = io.StringIO()
    if rows:
        w = csv.DictWriter(buf, fieldnames=rows[0].keys())
        w.writeheader()
        w.writerows(dict(r) for r in rows)
    buf.seek(0)
    return StreamingResponse(
        iter([buf.getvalue()]),
        media_type="text/csv",
        headers={"Content-Disposition": f'attachment; filename="habitflow_{module}.csv"'},
    )


@router.get("/all.json")
def export_all(db: sqlite3.Connection = Depends(get_db)):
    dump = {name: [dict(r) for r in db.execute(q).fetchall()] for name, q in TABLES.items()}
    return JSONResponse(
        content=dump,
        headers={"Content-Disposition": 'attachment; filename="habitflow_export.json"'},
    )
