"""Task / subtask / scratchpad endpoints."""
from __future__ import annotations

import sqlite3
import uuid
from datetime import datetime

from fastapi import APIRouter, Depends, HTTPException

from database import get_db
from models import (ScratchCreate, ScratchUpdate, SubtaskCreate, SubtaskUpdate,
                    TaskCreate, TaskUpdate)

router = APIRouter(prefix="/api", tags=["tasks"])


def _now() -> str:
    return datetime.now().isoformat(timespec="seconds")


def _task_with_subtasks(db: sqlite3.Connection, tid: str) -> dict:
    t = db.execute("SELECT * FROM tasks WHERE id=?", (tid,)).fetchone()
    if not t:
        raise HTTPException(404, "task not found")
    d = dict(t)
    d["subtasks"] = [dict(s) for s in db.execute(
        "SELECT id,label,done FROM subtasks WHERE task_id=?", (tid,)).fetchall()]
    return d


# --------------------------------------------------------------------------- tasks
@router.get("/tasks")
def list_tasks(db: sqlite3.Connection = Depends(get_db)):
    rows = db.execute("SELECT id FROM tasks ORDER BY sort_order, created_at").fetchall()
    return [_task_with_subtasks(db, r["id"]) for r in rows]


@router.post("/tasks", status_code=201)
def create_task(body: TaskCreate, db: sqlite3.Connection = Depends(get_db)):
    tid = "t_" + uuid.uuid4().hex[:8]
    nxt = db.execute("SELECT COALESCE(MAX(sort_order),0)+1 s FROM tasks").fetchone()["s"]
    db.execute(
        """INSERT INTO tasks(id,title,description,quadrant,priority_label,status,due_date,
               estimated_minutes,goal_id,recurrence_rule,sort_order,created_at)
           VALUES(?,?,?,?,?,'active',?,?,?,?,?,?)""",
        (tid, body.title, body.description, body.quadrant, body.priority_label, body.due_date,
         body.estimated_minutes, body.goal_id, body.recurrence_rule, nxt, _now()),
    )
    return _task_with_subtasks(db, tid)


@router.patch("/tasks/{tid}")
def update_task(tid: str, body: TaskUpdate, db: sqlite3.Connection = Depends(get_db)):
    if not db.execute("SELECT 1 FROM tasks WHERE id=?", (tid,)).fetchone():
        raise HTTPException(404, "task not found")
    fields = body.model_dump(exclude_none=True)
    if "status" in fields:
        fields["completed_at"] = _now() if fields["status"] == "completed" else None
    if fields:
        # allow explicit NULL for completed_at
        sets = ", ".join(f"{k}=?" for k in fields)
        db.execute(f"UPDATE tasks SET {sets} WHERE id=?", (*fields.values(), tid))
    return _task_with_subtasks(db, tid)


@router.post("/tasks/{tid}/toggle")
def toggle_task(tid: str, db: sqlite3.Connection = Depends(get_db)):
    t = db.execute("SELECT status FROM tasks WHERE id=?", (tid,)).fetchone()
    if not t:
        raise HTTPException(404, "task not found")
    if t["status"] == "completed":
        db.execute("UPDATE tasks SET status='active', completed_at=NULL WHERE id=?", (tid,))
    else:
        db.execute("UPDATE tasks SET status='completed', completed_at=? WHERE id=?", (_now(), tid))
    return _task_with_subtasks(db, tid)


@router.delete("/tasks/{tid}", status_code=204)
def delete_task(tid: str, db: sqlite3.Connection = Depends(get_db)):
    db.execute("DELETE FROM tasks WHERE id=?", (tid,))
    return None


# --------------------------------------------------------------------------- subtasks
@router.post("/tasks/{tid}/subtasks", status_code=201)
def add_subtask(tid: str, body: SubtaskCreate, db: sqlite3.Connection = Depends(get_db)):
    if not db.execute("SELECT 1 FROM tasks WHERE id=?", (tid,)).fetchone():
        raise HTTPException(404, "task not found")
    sid = "st_" + uuid.uuid4().hex[:8]
    db.execute("INSERT INTO subtasks(id,task_id,label,done) VALUES(?,?,?,0)", (sid, tid, body.label))
    return _task_with_subtasks(db, tid)


@router.patch("/subtasks/{sid}")
def update_subtask(sid: str, body: SubtaskUpdate, db: sqlite3.Connection = Depends(get_db)):
    s = db.execute("SELECT task_id FROM subtasks WHERE id=?", (sid,)).fetchone()
    if not s:
        raise HTTPException(404, "subtask not found")
    fields = body.model_dump(exclude_none=True)
    if "done" in fields:
        fields["done"] = 1 if fields["done"] else 0
    if fields:
        sets = ", ".join(f"{k}=?" for k in fields)
        db.execute(f"UPDATE subtasks SET {sets} WHERE id=?", (*fields.values(), sid))
    # roll up: complete parent when all subtasks done
    tid = s["task_id"]
    subs = db.execute("SELECT done FROM subtasks WHERE task_id=?", (tid,)).fetchall()
    if subs and all(x["done"] for x in subs):
        db.execute("UPDATE tasks SET status='completed', completed_at=? WHERE id=? AND status!='completed'",
                   (_now(), tid))
    return _task_with_subtasks(db, tid)


@router.delete("/subtasks/{sid}", status_code=204)
def delete_subtask(sid: str, db: sqlite3.Connection = Depends(get_db)):
    db.execute("DELETE FROM subtasks WHERE id=?", (sid,))
    return None


# --------------------------------------------------------------------------- scratchpad
@router.get("/scratch")
def list_scratch(db: sqlite3.Connection = Depends(get_db)):
    return [dict(r) for r in db.execute(
        "SELECT id,text,done FROM scratch_items ORDER BY created_at").fetchall()]


@router.post("/scratch", status_code=201)
def add_scratch(body: ScratchCreate, db: sqlite3.Connection = Depends(get_db)):
    sid = "s_" + uuid.uuid4().hex[:8]
    db.execute("INSERT INTO scratch_items(id,text,done,created_at) VALUES(?,?,0,?)",
               (sid, body.text, _now()))
    return dict(db.execute("SELECT id,text,done FROM scratch_items WHERE id=?", (sid,)).fetchone())


@router.patch("/scratch/{sid}")
def update_scratch(sid: str, body: ScratchUpdate, db: sqlite3.Connection = Depends(get_db)):
    if not db.execute("SELECT 1 FROM scratch_items WHERE id=?", (sid,)).fetchone():
        raise HTTPException(404, "scratch item not found")
    fields = body.model_dump(exclude_none=True)
    if "done" in fields:
        fields["done"] = 1 if fields["done"] else 0
    if fields:
        sets = ", ".join(f"{k}=?" for k in fields)
        db.execute(f"UPDATE scratch_items SET {sets} WHERE id=?", (*fields.values(), sid))
    return dict(db.execute("SELECT id,text,done FROM scratch_items WHERE id=?", (sid,)).fetchone())


@router.delete("/scratch/{sid}", status_code=204)
def delete_scratch(sid: str, db: sqlite3.Connection = Depends(get_db)):
    db.execute("DELETE FROM scratch_items WHERE id=?", (sid,))
    return None
