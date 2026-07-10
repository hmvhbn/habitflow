"""Server-authored HabitVault progression and reward state."""
from __future__ import annotations

import json
import sqlite3
from datetime import date, datetime, timedelta
from typing import Any

import findash
import kpi

XP_BY_DIFFICULTY = {"easy": 10, "medium": 20, "hard": 30}
RANKS = [
    {"level": 1, "name": "Novice", "min": 0, "max": 500, "unlock": "Base essentials only"},
    {"level": 2, "name": "Achiever", "min": 501, "max": 1500, "unlock": "10% fund access, capped at $50/week"},
    {"level": 3, "name": "Master", "min": 1501, "max": 3500, "unlock": "25% fund access + 1 guilt-free purchase"},
    {"level": 4, "name": "Legend", "min": 3501, "max": None, "unlock": "Full Rewards Fund + luxury privileges"},
]

ACHIEVEMENTS = [
    {
        "key": "first_rank_up",
        "title": "First Clearance Upgrade",
        "description": "Reach Achiever clearance.",
    },
    {
        "key": "boss_habit_win",
        "title": "Boss Habit Win",
        "description": "Complete the weekly boss habit.",
    },
    {
        "key": "first_planned_redemption",
        "title": "Earned Reward Receipt",
        "description": "Redeem a planned reward.",
    },
    {
        "key": "comeback_completed",
        "title": "Comeback Completed",
        "description": "Complete a recovery action after drift.",
    },
    {
        "key": "all_clear_week",
        "title": "All-Clear Week",
        "description": "Complete every scheduled habit for seven days.",
    },
]


def now_iso() -> str:
    return datetime.now().isoformat(timespec="seconds")


def today() -> date:
    return date.today()


def iso(d: date) -> str:
    return d.isoformat()


def week_start(d: date | None = None) -> date:
    current = d or today()
    return current - timedelta(days=current.weekday())


def rank_for(xp: int) -> dict[str, Any]:
    for rank in RANKS:
        if xp >= rank["min"] and (rank["max"] is None or xp <= rank["max"]):
            return dict(rank)
    return dict(RANKS[-1])


def next_rank(rank: dict[str, Any]) -> dict[str, Any] | None:
    for candidate in RANKS:
        if candidate["level"] == rank["level"] + 1:
            return dict(candidate)
    return None


def gross_access(rank: dict[str, Any], total_fund: float) -> float:
    if rank["level"] == 1:
        return 0
    if rank["level"] == 2:
        return min(total_fund * 0.1, 50)
    if rank["level"] == 3:
        return total_fund * 0.25
    return total_fund


def ensure_settings(db: sqlite3.Connection) -> sqlite3.Row:
    row = db.execute("SELECT * FROM vault_settings WHERE id=1").fetchone()
    if row:
        return row
    db.execute("INSERT INTO vault_settings(id,total_fund,updated_at) VALUES(1,0,?)", (now_iso(),))
    return db.execute("SELECT * FROM vault_settings WHERE id=1").fetchone()


def base_xp(db: sqlite3.Connection) -> tuple[int, str | None, list[dict[str, Any]]]:
    rows = db.execute(
        """SELECT h.id habit_id, h.name habit_name, h.difficulty, l.log_date
           FROM habit_logs l
           JOIN habits h ON h.id = l.habit_id
           WHERE l.status = 'completed'
           ORDER BY l.log_date DESC, l.logged_at DESC"""
    ).fetchall()
    total = sum(XP_BY_DIFFICULTY.get(row["difficulty"], 10) for row in rows)
    last_completed = max((row["log_date"] for row in rows), default=None)
    evidence = [
        {
            "kind": "habit",
            "habit_id": row["habit_id"],
            "label": row["habit_name"],
            "date": row["log_date"],
            "xp": XP_BY_DIFFICULTY.get(row["difficulty"], 10),
        }
        for row in rows[:5]
    ]
    return total, last_completed, evidence


def decayed_xp(base: int, last_completed: str | None) -> tuple[int, int]:
    if not last_completed:
        return base, 0
    inactive_days = (today() - date.fromisoformat(last_completed)).days
    if inactive_days < 3:
        return base, 0
    decay_days = inactive_days - 2
    return round(base * (0.95 ** decay_days)), decay_days


def weekly_spend(db: sqlite3.Connection) -> float:
    start = week_start()
    row = db.execute(
        "SELECT COALESCE(SUM(amount),0) total FROM vault_transactions WHERE kind='spend' AND created_at >= ?",
        (iso(start),),
    ).fetchone()
    return float(row["total"] or 0)


def _all_habits(db: sqlite3.Connection) -> list[sqlite3.Row]:
    return db.execute("SELECT * FROM habits WHERE archived_at IS NULL ORDER BY sort_order, created_at").fetchall()


def _completed_on(db: sqlite3.Connection, habit: sqlite3.Row, day: date) -> bool:
    row = db.execute(
        "SELECT value,status FROM habit_logs WHERE habit_id=? AND log_date=?",
        (habit["id"], iso(day)),
    ).fetchone()
    if not row or row["status"] != "completed":
        return False
    if habit["type"] == "quant":
        return (row["value"] or 0) >= habit["target_value"]
    return True


def _today_habit_state(db: sqlite3.Connection) -> tuple[list[sqlite3.Row], list[sqlite3.Row]]:
    habits = _all_habits(db)
    scheduled = [habit for habit in habits if kpi.is_scheduled(habit, today())]
    completed = [habit for habit in scheduled if _completed_on(db, habit, today())]
    return scheduled, completed


def _ensure_boss_week(db: sqlite3.Connection) -> sqlite3.Row | None:
    row = db.execute("SELECT * FROM vault_boss_state WHERE id=1").fetchone()
    if not row:
        return None
    current_week = iso(week_start())
    if row["week_start"] != current_week:
        db.execute(
            "UPDATE vault_boss_state SET week_start=?, updated_at=? WHERE id=1",
            (current_week, now_iso()),
        )
        return db.execute("SELECT * FROM vault_boss_state WHERE id=1").fetchone()
    return row


def boss_state(db: sqlite3.Connection) -> dict[str, Any]:
    row = _ensure_boss_week(db)
    if not row or not row["habit_id"]:
        return {
            "selected": False,
            "habit_id": None,
            "habit_name": None,
            "week_start": iso(week_start()),
            "status": "unselected",
            "progress": 0,
            "target": 1,
            "bonus_xp": 0,
        }
    habit = db.execute("SELECT * FROM habits WHERE id=?", (row["habit_id"],)).fetchone()
    if not habit:
        return {
            "selected": False,
            "habit_id": None,
            "habit_name": None,
            "week_start": row["week_start"],
            "status": "unselected",
            "progress": 0,
            "target": 1,
            "bonus_xp": 0,
        }
    completed = db.execute(
        """SELECT COUNT(*) n FROM habit_logs
           WHERE habit_id=? AND status='completed' AND log_date >= ?""",
        (habit["id"], row["week_start"]),
    ).fetchone()["n"]
    done = completed > 0
    return {
        "selected": True,
        "habit_id": habit["id"],
        "habit_name": habit["name"],
        "week_start": row["week_start"],
        "status": "complete" if done else "active",
        "progress": 1 if done else 0,
        "target": 1,
        "bonus_xp": 50 if done else 0,
    }


def comeback_state(db: sqlite3.Connection, decay_days: int) -> dict[str, Any]:
    completed_today = db.execute(
        "SELECT * FROM vault_comeback_events WHERE event_date=?",
        (iso(today()),),
    ).fetchone()
    active = decay_days > 0 and not completed_today
    return {
        "active": active,
        "completed_today": bool(completed_today),
        "decay_days": decay_days,
        "title": "Comeback path ready" if active else "Momentum stable",
        "message": (
            f"XP drift is active for {decay_days} day{'s' if decay_days != 1 else ''}. "
            "Complete one recovery action to restart momentum."
            if active else
            "Your clearance is ready for the next useful action."
        ),
        "recovery_action": "Complete one scheduled habit" if active else None,
        "bonus_xp": 15 if completed_today else 0,
    }


def missions(db: sqlite3.Connection, comeback: dict[str, Any], boss: dict[str, Any]) -> list[dict[str, Any]]:
    scheduled, completed = _today_habit_state(db)
    all_clear = bool(scheduled) and len(completed) == len(scheduled)
    first_done = bool(completed)
    out = [
        {
            "id": "daily-first-check",
            "title": "Start the vault loop",
            "description": "Complete one scheduled habit.",
            "status": "complete" if first_done else "active",
            "progress": min(1, len(completed)),
            "target": 1,
            "bonus_xp": 10 if first_done else 0,
        },
        {
            "id": "daily-all-clear",
            "title": "All-clear day",
            "description": "Complete every scheduled habit today.",
            "status": "complete" if all_clear else "active",
            "progress": len(completed),
            "target": len(scheduled),
            "bonus_xp": 25 if all_clear else 0,
        },
    ]
    if boss["selected"]:
        out.append({
            "id": "weekly-boss",
            "title": "Weekly boss habit",
            "description": f"Complete {boss['habit_name']} this week.",
            "status": boss["status"],
            "progress": boss["progress"],
            "target": boss["target"],
            "bonus_xp": boss["bonus_xp"],
        })
    if comeback["active"] or comeback["completed_today"]:
        out.append({
            "id": "comeback-recovery",
            "title": "Comeback recovery",
            "description": "Complete one recovery action to restart momentum.",
            "status": "complete" if comeback["completed_today"] else "active",
            "progress": 1 if comeback["completed_today"] else 0,
            "target": 1,
            "bonus_xp": comeback["bonus_xp"],
        })
    return out


def all_clear_week(db: sqlite3.Connection) -> bool:
    habits = _all_habits(db)
    if not habits:
        return False
    for offset in range(7):
        day = today() - timedelta(days=offset)
        scheduled = [habit for habit in habits if kpi.is_scheduled(habit, day)]
        if not scheduled:
            return False
        if not all(_completed_on(db, habit, day) for habit in scheduled):
            return False
    return True


def _achievement_conditions(db: sqlite3.Connection, total_xp: int, boss: dict[str, Any]) -> dict[str, bool]:
    return {
        "first_rank_up": total_xp >= 501,
        "boss_habit_win": boss["status"] == "complete",
        "first_planned_redemption": bool(db.execute(
            "SELECT 1 FROM vault_reward_contracts WHERE status='redeemed' LIMIT 1"
        ).fetchone()),
        "comeback_completed": bool(db.execute("SELECT 1 FROM vault_comeback_events LIMIT 1").fetchone()),
        "all_clear_week": all_clear_week(db),
    }


def achievements(db: sqlite3.Connection, total_xp: int, boss: dict[str, Any]) -> list[dict[str, Any]]:
    unlocked = {
        row["achievement_key"]: row["unlocked_at"]
        for row in db.execute("SELECT achievement_key, unlocked_at FROM vault_achievement_unlocks").fetchall()
    }
    conditions = _achievement_conditions(db, total_xp, boss)
    current_time = now_iso()
    for achievement in ACHIEVEMENTS:
        key = achievement["key"]
        if conditions.get(key) and key not in unlocked:
            db.execute(
                "INSERT INTO vault_achievement_unlocks(achievement_key,unlocked_at) VALUES(?,?)",
                (key, current_time),
            )
            unlocked[key] = current_time
    return [
        {
            **achievement,
            "unlocked": achievement["key"] in unlocked,
            "unlocked_at": unlocked.get(achievement["key"]),
        }
        for achievement in ACHIEVEMENTS
    ]


def _contract_status(contract: sqlite3.Row, rank: dict[str, Any], available: float) -> str:
    if contract["status"] == "redeemed":
        return "redeemed"
    if rank["level"] >= contract["required_rank_level"] and contract["cost"] <= available:
        return "available"
    return "locked"


def reward_contracts(db: sqlite3.Connection, rank: dict[str, Any], available: float) -> list[dict[str, Any]]:
    rows = db.execute(
        """SELECT c.*, r.id receipt_id_resolved
           FROM vault_reward_contracts c
           LEFT JOIN vault_reward_receipts r ON r.id = c.receipt_id
           ORDER BY c.created_at DESC"""
    ).fetchall()
    return [
        {
            "id": row["id"],
            "name": row["name"],
            "cost": round(float(row["cost"]), 2),
            "required_rank_level": row["required_rank_level"],
            "status": _contract_status(row, rank, available),
            "stored_status": row["status"],
            "created_at": row["created_at"],
            "redeemed_at": row["redeemed_at"],
            "receipt_id": row["receipt_id_resolved"],
        }
        for row in rows
    ]


def receipts(db: sqlite3.Connection) -> list[dict[str, Any]]:
    rows = db.execute(
        """SELECT id,contract_id,reward_name,cost,rank_name,total_xp,evidence,created_at
           FROM vault_reward_receipts ORDER BY created_at DESC LIMIT 5"""
    ).fetchall()
    out = []
    for row in rows:
        try:
            evidence = json.loads(row["evidence"])
        except json.JSONDecodeError:
            evidence = []
        out.append({
            "id": row["id"],
            "contract_id": row["contract_id"],
            "reward_name": row["reward_name"],
            "cost": round(float(row["cost"]), 2),
            "rank_name": row["rank_name"],
            "total_xp": row["total_xp"],
            "evidence": evidence,
            "created_at": row["created_at"],
        })
    return out


def next_actions(scheduled: list[sqlite3.Row], completed: list[sqlite3.Row],
                 contracts: list[dict[str, Any]], comeback: dict[str, Any],
                 boss: dict[str, Any]) -> list[dict[str, Any]]:
    complete_ids = {habit["id"] for habit in completed}
    actions = []
    for habit in scheduled:
        if habit["id"] not in complete_ids:
            actions.append({
                "kind": "habit",
                "label": habit["name"],
                "detail": f"+{XP_BY_DIFFICULTY.get(habit['difficulty'], 10)} XP base",
            })
    if comeback["active"]:
        actions.append({"kind": "comeback", "label": "Complete recovery action", "detail": "Restart momentum"})
    if boss["selected"] and boss["status"] != "complete":
        actions.append({"kind": "boss", "label": boss["habit_name"], "detail": "+50 XP weekly boss"})
    for contract in contracts:
        if contract["status"] == "available":
            actions.append({"kind": "reward", "label": contract["name"], "detail": "Ready to redeem"})
            break
    if not actions:
        actions.append({"kind": "plan", "label": "Plan tomorrow's reward loop", "detail": "Add or schedule a meaningful habit"})
    return actions[:5]


def summary(db: sqlite3.Connection) -> dict[str, Any]:
    settings = ensure_settings(db)
    raw_base_xp, last_completed, habit_evidence = base_xp(db)
    decayed, decay_days = decayed_xp(raw_base_xp, last_completed)
    boss = boss_state(db)
    comeback = comeback_state(db, decay_days)
    mission_list = missions(db, comeback, boss)
    bonus_xp = sum(mission["bonus_xp"] for mission in mission_list if mission["status"] == "complete")
    total_xp = decayed + bonus_xp
    rank = rank_for(total_xp)
    upcoming = next_rank(rank)
    fund_source = findash.reward_fund_balance()
    if fund_source:
        total_fund = float(fund_source["balance"])
    else:
        total_fund = float(settings["total_fund"] or 0)
        fund_source = {
            "kind": "local",
            "account_id": None,
            "account_name": "Local reward fund",
            "balance": round(total_fund, 2),
            "fetched_at": settings["updated_at"],
        }
    gross = gross_access(rank, total_fund)
    spent_this_week = weekly_spend(db)
    available = gross
    if rank["level"] == 2:
        available = max(0, gross - spent_this_week)
    available = round(max(0, min(available, total_fund)), 2)
    contract_list = reward_contracts(db, rank, available)
    achievement_list = achievements(db, total_xp, boss)
    scheduled, completed = _today_habit_state(db)
    upcoming_rank_min = upcoming["min"] if upcoming else rank["min"] + 1
    rank_span = max(1, upcoming_rank_min - rank["min"])
    rank_progress = 100 if not upcoming else min(100, round(((total_xp - rank["min"]) / rank_span) * 100))
    tx_rows = db.execute(
        "SELECT id,kind,amount,label,created_at FROM vault_transactions ORDER BY created_at DESC LIMIT 8"
    ).fetchall()
    explanation = {
        "base_xp": raw_base_xp,
        "decayed_xp": decayed,
        "bonus_xp": bonus_xp,
        "decay_days": decay_days,
        "parts": [
            {"label": "Completed habits", "value": raw_base_xp},
            {"label": "After XP drift", "value": decayed},
            {"label": "Mission and boss bonuses", "value": bonus_xp},
        ],
    }
    return {
        "today": iso(today()),
        "total_fund": round(total_fund, 2),
        "fund_source": fund_source,
        "available": available,
        "spent_this_week": round(spent_this_week, 2),
        "total_xp": total_xp,
        "base_xp": raw_base_xp,
        "decayed_xp": decayed,
        "bonus_xp": bonus_xp,
        "decay_days": decay_days,
        "rank": rank,
        "next_rank": upcoming,
        "rank_progress": rank_progress,
        "transactions": [dict(row) for row in tx_rows],
        "missions": mission_list,
        "boss_habit": boss,
        "comeback": comeback,
        "achievements": achievement_list,
        "reward_contracts": contract_list,
        "receipts": receipts(db),
        "next_actions": next_actions(scheduled, completed, contract_list, comeback, boss),
        "evidence": habit_evidence,
        "explanation": explanation,
    }


def receipt_evidence(snapshot: dict[str, Any]) -> str:
    evidence = snapshot.get("evidence") or []
    if not evidence:
        evidence = [{"kind": "progression", "label": "Current clearance", "xp": snapshot["total_xp"]}]
    return json.dumps(evidence[:5])
