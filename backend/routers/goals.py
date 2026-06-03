"""Goal endpoints: CRUD plus nested key-results, milestones and habit links."""
from __future__ import annotations

import sqlite3
import uuid
from datetime import date, datetime

from fastapi import APIRouter, Depends, HTTPException

import kpi
from database import get_db
from models import GoalCreate, GoalUpdate, KeyResult, Milestone

router = APIRouter(prefix="/api/goals", tags=["goals"])


def _now() -> str:
    return datetime.now().isoformat(timespec="seconds")


def _serialize(db: sqlite3.Connection, gid: str) -> dict:
    g = db.execute("SELECT * FROM goals WHERE id=?", (gid,)).fetchone()
    if not g:
        raise HTTPException(404, "goal not found")
    d = dict(g)
    d["pct"] = kpi.goal_progress(db, gid)
    d["days_left"] = kpi.days_left(g["target_date"])
    d["key_results"] = [dict(r) for r in db.execute(
        "SELECT * FROM key_results WHERE goal_id=?", (gid,)).fetchall()]
    d["milestones"] = [dict(r) for r in db.execute(
        "SELECT * FROM milestones WHERE goal_id=? ORDER BY due_date", (gid,)).fetchall()]
    d["habit_ids"] = [r["habit_id"] for r in db.execute(
        "SELECT habit_id FROM goal_habit_links WHERE goal_id=?", (gid,)).fetchall()]
    d["links"] = len(d["habit_ids"]) + db.execute(
        "SELECT COUNT(*) n FROM tasks WHERE goal_id=?", (gid,)).fetchone()["n"]
    return d


@router.get("")
def list_goals(status: str | None = None, db: sqlite3.Connection = Depends(get_db)):
    q, args = "SELECT id FROM goals", []
    if status:
        q += " WHERE status=?"
        args.append(status)
    q += " ORDER BY created_at"
    return [_serialize(db, r["id"]) for r in db.execute(q, args).fetchall()]


@router.post("", status_code=201)
def create_goal(body: GoalCreate, db: sqlite3.Connection = Depends(get_db)):
    gid = "g_" + uuid.uuid4().hex[:8]
    start = body.start_date or kpi.iso(date.today())
    db.execute(
        """INSERT INTO goals(id,title,description,framework,category,status,start_date,
               target_date,color,created_at) VALUES(?,?,?,?,?,'active',?,?,?,?)""",
        (gid, body.title, body.description, body.framework, body.category, start,
         body.target_date, body.color, _now()),
    )
    for kr in body.key_results:
        db.execute(
            "INSERT INTO key_results(id,goal_id,name,start_value,target_value,current_value) VALUES(?,?,?,?,?,?)",
            ("kr_" + uuid.uuid4().hex[:8], gid, kr.name, kr.start_value, kr.target_value, kr.current_value),
        )
    for m in body.milestones:
        db.execute(
            "INSERT INTO milestones(id,goal_id,name,due_date,done) VALUES(?,?,?,?,?)",
            ("m_" + uuid.uuid4().hex[:8], gid, m.name, m.due_date, 1 if m.done else 0),
        )
    for hid in body.habit_ids:
        db.execute("INSERT OR IGNORE INTO goal_habit_links(goal_id,habit_id) VALUES(?,?)", (gid, hid))
    return _serialize(db, gid)


@router.patch("/{gid}")
def update_goal(gid: str, body: GoalUpdate, db: sqlite3.Connection = Depends(get_db)):
    if not db.execute("SELECT 1 FROM goals WHERE id=?", (gid,)).fetchone():
        raise HTTPException(404, "goal not found")
    fields = body.model_dump(exclude_none=True)
    if fields:
        sets = ", ".join(f"{k}=?" for k in fields)
        db.execute(f"UPDATE goals SET {sets} WHERE id=?", (*fields.values(), gid))
    return _serialize(db, gid)


@router.delete("/{gid}", status_code=204)
def delete_goal(gid: str, db: sqlite3.Connection = Depends(get_db)):
    db.execute("DELETE FROM goals WHERE id=?", (gid,))
    return None


# --------------------------------------------------------------------------- nested
@router.patch("/key-results/{krid}")
def update_kr(krid: str, value: float, db: sqlite3.Connection = Depends(get_db)):
    kr = db.execute("SELECT goal_id FROM key_results WHERE id=?", (krid,)).fetchone()
    if not kr:
        raise HTTPException(404, "key result not found")
    db.execute("UPDATE key_results SET current_value=? WHERE id=?", (value, krid))
    return _serialize(db, kr["goal_id"])


@router.post("/{gid}/milestones", status_code=201)
def add_milestone(gid: str, body: Milestone, db: sqlite3.Connection = Depends(get_db)):
    if not db.execute("SELECT 1 FROM goals WHERE id=?", (gid,)).fetchone():
        raise HTTPException(404, "goal not found")
    db.execute("INSERT INTO milestones(id,goal_id,name,due_date,done) VALUES(?,?,?,?,?)",
               ("m_" + uuid.uuid4().hex[:8], gid, body.name, body.due_date, 1 if body.done else 0))
    return _serialize(db, gid)


@router.post("/milestones/{mid}/toggle")
def toggle_milestone(mid: str, db: sqlite3.Connection = Depends(get_db)):
    m = db.execute("SELECT goal_id,done FROM milestones WHERE id=?", (mid,)).fetchone()
    if not m:
        raise HTTPException(404, "milestone not found")
    db.execute("UPDATE milestones SET done=? WHERE id=?", (0 if m["done"] else 1, mid))
    return _serialize(db, m["goal_id"])


@router.post("/{gid}/link/{hid}", status_code=201)
def link_habit(gid: str, hid: str, db: sqlite3.Connection = Depends(get_db)):
    db.execute("INSERT OR IGNORE INTO goal_habit_links(goal_id,habit_id) VALUES(?,?)", (gid, hid))
    return _serialize(db, gid)


@router.delete("/{gid}/link/{hid}", status_code=200)
def unlink_habit(gid: str, hid: str, db: sqlite3.Connection = Depends(get_db)):
    db.execute("DELETE FROM goal_habit_links WHERE goal_id=? AND habit_id=?", (gid, hid))
    return _serialize(db, gid)
