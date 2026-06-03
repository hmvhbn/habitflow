"""Schedule (time-blocks), Calendar (events) and the KPI summary endpoint."""
from __future__ import annotations

import sqlite3
import uuid
from datetime import date, datetime

from fastapi import APIRouter, Depends, HTTPException

import kpi
from database import get_db
from models import BlockCreate, BlockUpdate, EventCreate, EventUpdate

router = APIRouter(prefix="/api", tags=["schedule", "calendar", "kpi"])


# =========================================================== KPI summary
@router.get("/kpi/summary")
def kpi_summary(db: sqlite3.Connection = Depends(get_db)):
    return kpi.summary(db)


# =========================================================== schedule / blocks
def _overlaps(db, day, start, end, ignore=None):
    rows = db.execute("SELECT id,start_min,end_min FROM time_blocks WHERE date=?", (day,)).fetchall()
    for r in rows:
        if ignore and r["id"] == ignore:
            continue
        if start < r["end_min"] and end > r["start_min"]:
            return True
    return False


@router.get("/blocks")
def list_blocks(date: str | None = None, db: sqlite3.Connection = Depends(get_db)):
    day = date or kpi.iso(datetime.now().date())
    rows = db.execute(
        "SELECT * FROM time_blocks WHERE date=? ORDER BY start_min", (day,)
    ).fetchall()
    return [dict(r) for r in rows]


@router.post("/blocks", status_code=201)
def create_block(body: BlockCreate, db: sqlite3.Connection = Depends(get_db)):
    day = body.date or kpi.iso(datetime.now().date())
    if body.end_min <= body.start_min:
        raise HTTPException(400, "end_min must be after start_min")
    if _overlaps(db, day, body.start_min, body.end_min):
        raise HTTPException(409, "time block overlaps an existing block")
    bid = "b_" + uuid.uuid4().hex[:8]
    db.execute(
        """INSERT INTO time_blocks(id,label,date,start_min,end_min,category,color,habit_id,task_id)
           VALUES(?,?,?,?,?,?,?,?,?)""",
        (bid, body.label, day, body.start_min, body.end_min, body.category, body.color,
         body.habit_id, body.task_id),
    )
    return dict(db.execute("SELECT * FROM time_blocks WHERE id=?", (bid,)).fetchone())


@router.patch("/blocks/{bid}")
def update_block(bid: str, body: BlockUpdate, db: sqlite3.Connection = Depends(get_db)):
    b = db.execute("SELECT * FROM time_blocks WHERE id=?", (bid,)).fetchone()
    if not b:
        raise HTTPException(404, "block not found")
    fields = body.model_dump(exclude_none=True)
    if "adherence_confirmed" in fields:
        fields["adherence_confirmed"] = 1 if fields["adherence_confirmed"] else 0
    start = fields.get("start_min", b["start_min"])
    end = fields.get("end_min", b["end_min"])
    if end <= start:
        raise HTTPException(400, "end_min must be after start_min")
    if _overlaps(db, b["date"], start, end, ignore=bid):
        raise HTTPException(409, "time block overlaps an existing block")
    if fields:
        sets = ", ".join(f"{k}=?" for k in fields)
        db.execute(f"UPDATE time_blocks SET {sets} WHERE id=?", (*fields.values(), bid))
    return dict(db.execute("SELECT * FROM time_blocks WHERE id=?", (bid,)).fetchone())


@router.delete("/blocks/{bid}", status_code=204)
def delete_block(bid: str, db: sqlite3.Connection = Depends(get_db)):
    db.execute("DELETE FROM time_blocks WHERE id=?", (bid,))
    return None


# =========================================================== calendar / events
@router.get("/events")
def list_events(start: str | None = None, end: str | None = None,
                db: sqlite3.Connection = Depends(get_db)):
    q, args = "SELECT * FROM calendar_events", []
    if start and end:
        q += " WHERE start_datetime BETWEEN ? AND ?"
        args = [start, end]
    q += " ORDER BY start_datetime"
    return [dict(r) for r in db.execute(q, args).fetchall()]


@router.post("/events", status_code=201)
def create_event(body: EventCreate, db: sqlite3.Connection = Depends(get_db)):
    eid = "e_" + uuid.uuid4().hex[:8]
    db.execute(
        """INSERT INTO calendar_events(id,title,notes,start_datetime,end_datetime,all_day,color_tag,recurrence_rule)
           VALUES(?,?,?,?,?,?,?,?)""",
        (eid, body.title, body.notes, body.start_datetime, body.end_datetime,
         1 if body.all_day else 0, body.color_tag, body.recurrence_rule),
    )
    return dict(db.execute("SELECT * FROM calendar_events WHERE id=?", (eid,)).fetchone())


@router.patch("/events/{eid}")
def update_event(eid: str, body: EventUpdate, db: sqlite3.Connection = Depends(get_db)):
    if not db.execute("SELECT 1 FROM calendar_events WHERE id=?", (eid,)).fetchone():
        raise HTTPException(404, "event not found")
    fields = body.model_dump(exclude_none=True)
    if "all_day" in fields:
        fields["all_day"] = 1 if fields["all_day"] else 0
    if fields:
        sets = ", ".join(f"{k}=?" for k in fields)
        db.execute(f"UPDATE calendar_events SET {sets} WHERE id=?", (*fields.values(), eid))
    return dict(db.execute("SELECT * FROM calendar_events WHERE id=?", (eid,)).fetchone())


@router.delete("/events/{eid}", status_code=204)
def delete_event(eid: str, db: sqlite3.Connection = Depends(get_db)):
    db.execute("DELETE FROM calendar_events WHERE id=?", (eid,))
    return None
