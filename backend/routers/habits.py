"""Habit endpoints: CRUD, check-in (binary toggle / quant increment), logs."""
from __future__ import annotations

import sqlite3
import uuid
from datetime import date, datetime

from fastapi import APIRouter, Depends, HTTPException

import kpi
from database import get_db
from models import CheckinBody, HabitCreate, HabitUpdate

router = APIRouter(prefix="/api/habits", tags=["habits"])


def _now() -> str:
    return datetime.now().isoformat(timespec="seconds")


def _serialize(conn: sqlite3.Connection, h: sqlite3.Row) -> dict:
    d = dict(h)
    d["done"] = kpi.is_done_today(conn, h)
    d["streak"] = kpi.streak(conn, h)
    d["best"] = max(h["target_count"] and 0, kpi.best_streak(conn, h))
    today = kpi.iso(date.today())
    lg = conn.execute(
        "SELECT value FROM habit_logs WHERE habit_id=? AND log_date=?", (h["id"], today)
    ).fetchone()
    d["value"] = (lg["value"] if lg else 0) or 0
    d["scheduled_today"] = kpi.is_scheduled(h, date.today())
    return d


@router.get("")
def list_habits(include_archived: bool = False, db: sqlite3.Connection = Depends(get_db)):
    q = "SELECT * FROM habits"
    if not include_archived:
        q += " WHERE archived_at IS NULL"
    q += " ORDER BY sort_order, created_at"
    return [_serialize(db, h) for h in db.execute(q).fetchall()]


@router.post("", status_code=201)
def create_habit(body: HabitCreate, db: sqlite3.Connection = Depends(get_db)):
    hid = "h_" + uuid.uuid4().hex[:8]
    start = body.start_date or kpi.iso(date.today())
    nxt = db.execute("SELECT COALESCE(MAX(sort_order),0)+1 s FROM habits").fetchone()["s"]
    db.execute(
        """INSERT INTO habits(id,name,icon,color,difficulty,type,target_value,unit,frequency_type,
               frequency_days,target_count,start_date,sort_order,created_at)
           VALUES(?,?,?,?,?,?,?,?,?,?,?,?,?,?)""",
        (hid, body.name, body.icon, body.color, body.difficulty, body.type, body.target_value, body.unit,
         body.frequency_type, body.frequency_days, body.target_count, start, nxt, _now()),
    )
    return _serialize(db, db.execute("SELECT * FROM habits WHERE id=?", (hid,)).fetchone())


@router.patch("/{hid}")
def update_habit(hid: str, body: HabitUpdate, db: sqlite3.Connection = Depends(get_db)):
    h = db.execute("SELECT * FROM habits WHERE id=?", (hid,)).fetchone()
    if not h:
        raise HTTPException(404, "habit not found")
    fields = body.model_dump(exclude_none=True)
    if fields:
        sets = ", ".join(f"{k}=?" for k in fields)
        db.execute(f"UPDATE habits SET {sets} WHERE id=?", (*fields.values(), hid))
    return _serialize(db, db.execute("SELECT * FROM habits WHERE id=?", (hid,)).fetchone())


@router.delete("/{hid}", status_code=204)
def delete_habit(hid: str, db: sqlite3.Connection = Depends(get_db)):
    db.execute("DELETE FROM habits WHERE id=?", (hid,))
    return None


@router.post("/{hid}/checkin")
def checkin(hid: str, body: CheckinBody, db: sqlite3.Connection = Depends(get_db)):
    """Binary: toggle today's completion. Quant: add `value` to the day's total."""
    h = db.execute("SELECT * FROM habits WHERE id=?", (hid,)).fetchone()
    if not h:
        raise HTTPException(404, "habit not found")
    day = body.date or kpi.iso(date.today())
    existing = db.execute(
        "SELECT * FROM habit_logs WHERE habit_id=? AND log_date=?", (hid, day)
    ).fetchone()

    if h["type"] == "binary":
        if existing and existing["status"] == "completed" and body.status == "completed" and body.value is None:
            db.execute("DELETE FROM habit_logs WHERE id=?", (existing["id"],))   # toggle off
        else:
            _upsert_log(db, existing, hid, day, value=1, status=body.status, note=body.note)
    else:
        delta = body.value if body.value is not None else h["target_value"]
        new_val = max(0.0, round(((existing["value"] if existing else 0) + delta) * 10) / 10)
        status = "completed" if new_val >= h["target_value"] else "skipped"
        if new_val == 0 and existing:
            db.execute("DELETE FROM habit_logs WHERE id=?", (existing["id"],))
        else:
            _upsert_log(db, existing, hid, day, value=new_val, status=status, note=body.note)

    return _serialize(db, db.execute("SELECT * FROM habits WHERE id=?", (hid,)).fetchone())


def _upsert_log(db, existing, hid, day, *, value, status, note):
    if existing:
        db.execute(
            "UPDATE habit_logs SET value=?,status=?,note=?,logged_at=? WHERE id=?",
            (value, status, note, _now(), existing["id"]),
        )
    else:
        db.execute(
            "INSERT INTO habit_logs(id,habit_id,log_date,value,status,note,logged_at) VALUES(?,?,?,?,?,?,?)",
            ("l_" + uuid.uuid4().hex[:10], hid, day, value, status, note, _now()),
        )


@router.get("/{hid}/logs")
def habit_logs(hid: str, db: sqlite3.Connection = Depends(get_db)):
    rows = db.execute(
        "SELECT log_date,value,status,note FROM habit_logs WHERE habit_id=? ORDER BY log_date DESC",
        (hid,),
    ).fetchall()
    return [dict(r) for r in rows]
