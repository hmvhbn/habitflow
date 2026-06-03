"""Analytical core: streaks, completion rates, productivity index, heatmap.

All functions take an open sqlite3 connection. Date math is done in plain
`datetime.date` so it stays correct across month/year boundaries.

Cross-module data flow (mirrors the PRD):
    habit check-in / task completion / block adherence  ->  KPI summary
The summary endpoint recomputes everything live from the source tables; no
denormalised counters to drift out of sync.
"""
from __future__ import annotations

import sqlite3
from datetime import date, timedelta
from typing import Optional

# Weighting of the productivity index (must sum to 1.0)
W_HABITS, W_TASKS, W_SCHEDULE = 0.40, 0.35, 0.25


def today() -> date:
    return date.today()


def iso(d: date) -> str:
    return d.isoformat()


# --------------------------------------------------------------------------- scheduling
def _dow_set(frequency_days: str) -> set[int]:
    out: set[int] = set()
    for part in (frequency_days or "").split(","):
        part = part.strip()
        if part.isdigit():
            out.add(int(part))
    return out


def is_scheduled(habit: sqlite3.Row, d: date) -> bool:
    """Is `habit` due on date `d`? (Mon=0 .. Sun=6)"""
    if habit["archived_at"]:
        return False
    if d < date.fromisoformat(habit["start_date"]):
        return False
    ft = habit["frequency_type"]
    if ft == "daily":
        return True
    if ft == "days_of_week":
        return d.weekday() in _dow_set(habit["frequency_days"])
    # times_per_week / monthly: treat every day as eligible for check-in
    return True


def _logs_for(conn: sqlite3.Connection, habit_id: str) -> dict[str, sqlite3.Row]:
    rows = conn.execute(
        "SELECT log_date, value, status FROM habit_logs WHERE habit_id=?", (habit_id,)
    ).fetchall()
    return {r["log_date"]: r for r in rows}


def streak(conn: sqlite3.Connection, habit: sqlite3.Row) -> int:
    """Consecutive scheduled days (ending today/yesterday) marked completed.

    If today is scheduled but not yet completed, the streak still counts up to
    the most recent completed scheduled day rather than breaking.
    """
    logs = _logs_for(conn, habit["id"])
    start = date.fromisoformat(habit["start_date"])
    d = today()
    # if today is scheduled and not completed, begin counting from yesterday
    if is_scheduled(habit, d):
        lg = logs.get(iso(d))
        if not (lg and lg["status"] == "completed"):
            d -= timedelta(days=1)
    count = 0
    guard = 0
    while d >= start and guard < 4000:
        guard += 1
        if is_scheduled(habit, d):
            lg = logs.get(iso(d))
            if lg and lg["status"] == "completed":
                count += 1
            else:
                break
        d -= timedelta(days=1)
    return count


def best_streak(conn: sqlite3.Connection, habit: sqlite3.Row) -> int:
    logs = _logs_for(conn, habit["id"])
    start = date.fromisoformat(habit["start_date"])
    d = start
    best = run = 0
    while d <= today():
        if is_scheduled(habit, d):
            lg = logs.get(iso(d))
            if lg and lg["status"] == "completed":
                run += 1
                best = max(best, run)
            else:
                run = 0
        d += timedelta(days=1)
    return best


def is_done_today(conn: sqlite3.Connection, habit: sqlite3.Row) -> bool:
    lg = conn.execute(
        "SELECT value, status FROM habit_logs WHERE habit_id=? AND log_date=?",
        (habit["id"], iso(today())),
    ).fetchone()
    if not lg or lg["status"] != "completed":
        return False
    if habit["type"] == "quant":
        return (lg["value"] or 0) >= habit["target_value"]
    return True


# --------------------------------------------------------------------------- rates
def _all_logs_index(conn: sqlite3.Connection) -> dict[tuple[str, str], sqlite3.Row]:
    """One-shot bulk fetch of every log, keyed by (habit_id, log_date). Used by
    aggregates that otherwise issue O(habits × days) point queries."""
    rows = conn.execute(
        "SELECT habit_id, log_date, value, status FROM habit_logs"
    ).fetchall()
    return {(r["habit_id"], r["log_date"]): r for r in rows}


def _completion_on(habits: list[sqlite3.Row], d: date,
                   idx: dict[tuple[str, str], sqlite3.Row]) -> Optional[float]:
    scheduled = [h for h in habits if is_scheduled(h, d)]
    if not scheduled:
        return None
    iso_d = iso(d)
    done = 0
    for h in scheduled:
        lg = idx.get((h["id"], iso_d))
        if lg and lg["status"] == "completed":
            if h["type"] == "quant":
                done += 1 if (lg["value"] or 0) >= h["target_value"] else 0
            else:
                done += 1
    return round(done / len(scheduled) * 100)


def completion_on(conn: sqlite3.Connection, habits: list[sqlite3.Row], d: date) -> Optional[float]:
    """% of scheduled habits completed on date `d`. None if nothing scheduled."""
    return _completion_on(habits, d, _all_logs_index(conn))


def schedule_adherence(conn: sqlite3.Connection, d: date) -> int:
    rows = conn.execute(
        "SELECT adherence_confirmed FROM time_blocks WHERE date=?", (iso(d),)
    ).fetchall()
    if not rows:
        return 0
    confirmed = sum(1 for r in rows if r["adherence_confirmed"])
    return round(confirmed / len(rows) * 100)


def task_throughput(conn: sqlite3.Connection, since: date) -> int:
    row = conn.execute(
        "SELECT COUNT(*) n FROM tasks WHERE status='completed' AND completed_at >= ?",
        (iso(since),),
    ).fetchone()
    return row["n"] if row else 0


def productivity_index(conn: sqlite3.Connection, habits: list[sqlite3.Row]) -> int:
    d = today()
    hc = completion_on(conn, habits, d) or 0
    # Tasks score: today's due-and-completed ratio. Tasks due today form the
    # denominator; if none are due, fall back to whether any tasks were
    # completed today (so the index doesn't sit at 0 forever).
    today_iso = iso(d)
    due_today = conn.execute(
        "SELECT COUNT(*) n FROM tasks WHERE due_date=? AND status != 'cancelled'",
        (today_iso,),
    ).fetchone()["n"]
    done_today = conn.execute(
        "SELECT COUNT(*) n FROM tasks WHERE status='completed' AND completed_at >= ?",
        (today_iso,),
    ).fetchone()["n"]
    if due_today:
        done_of_due = conn.execute(
            "SELECT COUNT(*) n FROM tasks WHERE due_date=? AND status='completed'",
            (today_iso,),
        ).fetchone()["n"]
        tc = round(done_of_due / due_today * 100)
    else:
        tc = 100 if done_today > 0 else 0
    sa = schedule_adherence(conn, d)
    return round(hc * W_HABITS + tc * W_TASKS + sa * W_SCHEDULE)


# --------------------------------------------------------------------------- aggregates
def weekly_completion(conn: sqlite3.Connection, habits: list[sqlite3.Row]) -> list[dict]:
    idx = _all_logs_index(conn)
    out = []
    names = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"]
    start = today() - timedelta(days=6)
    for i in range(7):
        d = start + timedelta(days=i)
        out.append({"d": names[d.weekday()], "date": iso(d), "pct": _completion_on(habits, d, idx) or 0})
    return out


def heatmap(conn: sqlite3.Connection, habits: list[sqlite3.Row], days: int = 364) -> list[int]:
    """0..4 intensity buckets for the trailing `days` days."""
    idx = _all_logs_index(conn)
    out = []
    start = today() - timedelta(days=days - 1)
    for i in range(days):
        d = start + timedelta(days=i)
        pct = _completion_on(habits, d, idx)
        if pct is None:
            out.append(0)
        elif pct == 0:
            out.append(0)
        elif pct < 40:
            out.append(1)
        elif pct < 70:
            out.append(2)
        elif pct < 100:
            out.append(3)
        else:
            out.append(4)
    return out


def goal_progress(conn: sqlite3.Connection, goal_id: str) -> int:
    """OKR -> mean of key-result progress; SMART -> linked-item completion."""
    g = conn.execute("SELECT * FROM goals WHERE id=?", (goal_id,)).fetchone()
    if not g:
        return 0
    if g["framework"] == "OKR":
        krs = conn.execute("SELECT * FROM key_results WHERE goal_id=?", (goal_id,)).fetchall()
        if not krs:
            return 0
        total = 0.0
        for kr in krs:
            span = (kr["target_value"] - kr["start_value"]) or 1
            total += max(0.0, min(1.0, (kr["current_value"] - kr["start_value"]) / span))
        return round(total / len(krs) * 100)
    # SMART: completion of linked habits (done today) + linked tasks (completed)
    links = conn.execute(
        "SELECT habit_id FROM goal_habit_links WHERE goal_id=?", (goal_id,)
    ).fetchall()
    tasks = conn.execute(
        "SELECT status FROM tasks WHERE goal_id=?", (goal_id,)
    ).fetchall()
    total = len(links) + len(tasks)
    if total == 0:
        # milestones fallback
        ms = conn.execute("SELECT done FROM milestones WHERE goal_id=?", (goal_id,)).fetchall()
        if not ms:
            return 0
        return round(sum(1 for m in ms if m["done"]) / len(ms) * 100)
    done = sum(1 for t in tasks if t["status"] == "completed")
    habits = {h["id"]: h for h in conn.execute("SELECT * FROM habits").fetchall()}
    for lk in links:
        h = habits.get(lk["habit_id"])
        if h and is_done_today(conn, h):
            done += 1
    return round(done / total * 100)


def days_left(target_date: Optional[str]) -> Optional[int]:
    if not target_date:
        return None
    return (date.fromisoformat(target_date) - today()).days


def summary(conn: sqlite3.Connection) -> dict:
    """Full dashboard payload — single round-trip for the KPI view."""
    habits = conn.execute(
        "SELECT * FROM habits WHERE archived_at IS NULL ORDER BY sort_order, created_at"
    ).fetchall()

    streaks = []
    for h in sorted(habits, key=lambda r: -streak(conn, r)):
        streaks.append({"id": h["id"], "name": h["name"], "icon": h["icon"],
                        "color": h["color"], "streak": streak(conn, h)})

    goals = conn.execute("SELECT * FROM goals WHERE status='active' ORDER BY created_at").fetchall()
    goal_rows = [{
        "id": g["id"], "title": g["title"], "color": g["color"],
        "pct": goal_progress(conn, g["id"]),
        "days_left": days_left(g["target_date"]),
        "links": conn.execute(
            "SELECT (SELECT COUNT(*) FROM goal_habit_links WHERE goal_id=g.id) + "
            "(SELECT COUNT(*) FROM tasks WHERE goal_id=g.id) AS n FROM goals g WHERE id=?",
            (g["id"],)).fetchone()["n"],
    } for g in goals]

    t = today()
    week = today() - timedelta(days=t.weekday())             # Monday
    month = t.replace(day=1)
    return {
        "date": iso(t),
        "productivity_index": productivity_index(conn, habits),
        "habit_completion": completion_on(conn, habits, t) or 0,
        "habits_done": sum(1 for h in habits if is_done_today(conn, h)),
        "habits_total": len(habits),
        "habit_bars": [{"id": h["id"], "name": h["name"], "color": h["color"],
                        "done": is_done_today(conn, h)} for h in habits],
        "task_throughput": {
            "today": task_throughput(conn, t),
            "week": task_throughput(conn, week),
            "month": task_throughput(conn, month),
        },
        "overdue": conn.execute(
            "SELECT COUNT(*) n FROM tasks WHERE status='overdue'").fetchone()["n"],
        "streaks": streaks[:5],
        "weekly": weekly_completion(conn, habits),
        "goals": goal_rows,
        "heatmap": heatmap(conn, habits),
    }
