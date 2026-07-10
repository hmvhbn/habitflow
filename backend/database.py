"""SQLite connection, schema, and one-time initialisation for HabitFlow Pro.

Design notes
------------
* Local-first: a single SQLite file (`habitflow.db`) next to this module.
* No ORM — the schema is small and the stdlib `sqlite3` keeps the dependency
  surface minimal, which matches the PRD's local-first / offline constraint.
* Dates are stored as ISO-8601 strings (`YYYY-MM-DD`) and timestamps as full
  ISO datetimes; SQLite has no native date type.
* `PRAGMA foreign_keys = ON` is enabled per-connection so `ON DELETE CASCADE`
  actually fires.
"""
from __future__ import annotations

import sqlite3
import os
from pathlib import Path

DEFAULT_DB_PATH = Path(__file__).with_name("habitflow.db")
DB_PATH = DEFAULT_DB_PATH


def get_db_path() -> Path:
    override = os.environ.get("HABITFLOW_DB_PATH")
    return Path(override) if override else DB_PATH

SCHEMA = """
CREATE TABLE IF NOT EXISTS habits (
    id              TEXT PRIMARY KEY,
    name            TEXT NOT NULL,
    icon            TEXT DEFAULT '',
    color           TEXT DEFAULT '#C2A868',
    type            TEXT NOT NULL CHECK (type IN ('binary','quant')),
    target_value    REAL DEFAULT 1,
    unit            TEXT DEFAULT '',
    frequency_type  TEXT NOT NULL DEFAULT 'daily'
                       CHECK (frequency_type IN ('daily','days_of_week','times_per_week','monthly')),
    frequency_days  TEXT DEFAULT '',     -- CSV of 0..6 (Mon..Sun) for days_of_week
    target_count    INTEGER DEFAULT 1,   -- for times_per_week / monthly
    start_date      TEXT NOT NULL,
    archived_at     TEXT,
    sort_order      INTEGER DEFAULT 0,
    created_at      TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS habit_logs (
    id          TEXT PRIMARY KEY,
    habit_id    TEXT NOT NULL REFERENCES habits(id) ON DELETE CASCADE,
    log_date    TEXT NOT NULL,
    value       REAL DEFAULT 0,
    status      TEXT NOT NULL DEFAULT 'completed'
                   CHECK (status IN ('completed','skipped','overdue')),
    note        TEXT DEFAULT '',
    logged_at   TEXT NOT NULL,
    UNIQUE (habit_id, log_date)
);
CREATE INDEX IF NOT EXISTS idx_habit_logs_habit_date ON habit_logs(habit_id, log_date);

CREATE TABLE IF NOT EXISTS goals (
    id            TEXT PRIMARY KEY,
    title         TEXT NOT NULL,
    description   TEXT DEFAULT '',
    framework     TEXT NOT NULL DEFAULT 'SMART' CHECK (framework IN ('OKR','SMART')),
    category      TEXT DEFAULT 'Personal',
    status        TEXT NOT NULL DEFAULT 'active'
                     CHECK (status IN ('active','paused','achieved','abandoned')),
    start_date    TEXT NOT NULL,
    target_date   TEXT,
    color         TEXT DEFAULT '#C2A868',
    created_at    TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS key_results (
    id            TEXT PRIMARY KEY,
    goal_id       TEXT NOT NULL REFERENCES goals(id) ON DELETE CASCADE,
    name          TEXT NOT NULL,
    start_value   REAL DEFAULT 0,
    target_value  REAL DEFAULT 100,
    current_value REAL DEFAULT 0
);

CREATE TABLE IF NOT EXISTS milestones (
    id        TEXT PRIMARY KEY,
    goal_id   TEXT NOT NULL REFERENCES goals(id) ON DELETE CASCADE,
    name      TEXT NOT NULL,
    due_date  TEXT,
    done      INTEGER DEFAULT 0
);

CREATE TABLE IF NOT EXISTS goal_habit_links (
    goal_id   TEXT NOT NULL REFERENCES goals(id) ON DELETE CASCADE,
    habit_id  TEXT NOT NULL REFERENCES habits(id) ON DELETE CASCADE,
    PRIMARY KEY (goal_id, habit_id)
);

CREATE TABLE IF NOT EXISTS tasks (
    id                TEXT PRIMARY KEY,
    title             TEXT NOT NULL,
    description       TEXT DEFAULT '',
    quadrant          TEXT NOT NULL DEFAULT 'q2' CHECK (quadrant IN ('q1','q2','q3','q4')),
    priority_label    TEXT NOT NULL DEFAULT 'M' CHECK (priority_label IN ('H','M','L')),
    status            TEXT NOT NULL DEFAULT 'active'
                         CHECK (status IN ('active','completed','overdue','cancelled')),
    due_date          TEXT,
    estimated_minutes INTEGER,
    goal_id           TEXT REFERENCES goals(id) ON DELETE SET NULL,
    recurrence_rule   TEXT DEFAULT '',
    sort_order        INTEGER DEFAULT 0,
    created_at        TEXT NOT NULL,
    completed_at      TEXT
);
CREATE INDEX IF NOT EXISTS idx_tasks_status_due ON tasks(status, due_date);

CREATE TABLE IF NOT EXISTS subtasks (
    id       TEXT PRIMARY KEY,
    task_id  TEXT NOT NULL REFERENCES tasks(id) ON DELETE CASCADE,
    label    TEXT NOT NULL,
    done     INTEGER DEFAULT 0
);

CREATE TABLE IF NOT EXISTS scratch_items (
    id          TEXT PRIMARY KEY,
    text        TEXT NOT NULL,
    done        INTEGER DEFAULT 0,
    created_at  TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS time_blocks (
    id                  TEXT PRIMARY KEY,
    label               TEXT NOT NULL,
    date                TEXT NOT NULL,
    start_min           INTEGER NOT NULL,   -- minutes from midnight
    end_min             INTEGER NOT NULL,
    category            TEXT DEFAULT 'Deep Work',
    color               TEXT DEFAULT '#C2A868',
    habit_id            TEXT REFERENCES habits(id) ON DELETE SET NULL,
    task_id             TEXT REFERENCES tasks(id) ON DELETE SET NULL,
    adherence_confirmed INTEGER DEFAULT 0
);
CREATE INDEX IF NOT EXISTS idx_blocks_date ON time_blocks(date);

CREATE TABLE IF NOT EXISTS calendar_events (
    id              TEXT PRIMARY KEY,
    title           TEXT NOT NULL,
    notes           TEXT DEFAULT '',
    start_datetime  TEXT NOT NULL,
    end_datetime    TEXT,
    all_day         INTEGER DEFAULT 0,
    color_tag       TEXT DEFAULT '#C2A868',
    recurrence_rule TEXT DEFAULT ''
);

CREATE TABLE IF NOT EXISTS kpi_snapshots (
    id                    TEXT PRIMARY KEY,
    snapshot_date         TEXT UNIQUE NOT NULL,
    productivity_index    INTEGER,
    habit_completion_rate INTEGER,
    task_throughput       INTEGER,
    schedule_adherence    INTEGER
);

CREATE TABLE IF NOT EXISTS vault_settings (
    id          INTEGER PRIMARY KEY CHECK (id = 1),
    total_fund  REAL NOT NULL DEFAULT 0,
    updated_at  TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS vault_transactions (
    id          TEXT PRIMARY KEY,
    kind        TEXT NOT NULL CHECK (kind IN ('deposit','spend')),
    amount      REAL NOT NULL CHECK (amount > 0),
    label       TEXT DEFAULT '',
    created_at  TEXT NOT NULL
);
CREATE INDEX IF NOT EXISTS idx_vault_transactions_kind_created
    ON vault_transactions(kind, created_at);

CREATE TABLE IF NOT EXISTS vault_reward_contracts (
    id                  TEXT PRIMARY KEY,
    name                TEXT NOT NULL,
    cost                REAL NOT NULL CHECK (cost > 0),
    required_rank_level INTEGER NOT NULL DEFAULT 1 CHECK (required_rank_level BETWEEN 1 AND 4),
    status              TEXT NOT NULL DEFAULT 'planned'
                            CHECK (status IN ('planned','redeemed')),
    created_at          TEXT NOT NULL,
    redeemed_at         TEXT,
    receipt_id          TEXT
);
CREATE INDEX IF NOT EXISTS idx_vault_contracts_status_created
    ON vault_reward_contracts(status, created_at);

CREATE TABLE IF NOT EXISTS vault_reward_receipts (
    id          TEXT PRIMARY KEY,
    contract_id TEXT NOT NULL REFERENCES vault_reward_contracts(id) ON DELETE CASCADE,
    reward_name TEXT NOT NULL,
    cost        REAL NOT NULL CHECK (cost > 0),
    rank_name   TEXT NOT NULL,
    total_xp    INTEGER NOT NULL,
    evidence    TEXT NOT NULL,
    created_at  TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS vault_boss_state (
    id          INTEGER PRIMARY KEY CHECK (id = 1),
    habit_id    TEXT REFERENCES habits(id) ON DELETE SET NULL,
    week_start  TEXT NOT NULL,
    updated_at  TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS vault_comeback_events (
    id          TEXT PRIMARY KEY,
    event_date  TEXT UNIQUE NOT NULL,
    note        TEXT DEFAULT '',
    created_at  TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS vault_achievement_unlocks (
    achievement_key TEXT PRIMARY KEY,
    unlocked_at     TEXT NOT NULL
);
"""


def _columns(conn: sqlite3.Connection, table: str) -> set[str]:
    return {row["name"] for row in conn.execute(f"PRAGMA table_info({table})").fetchall()}


def _apply_schema_upgrades(conn: sqlite3.Connection) -> None:
    """Small idempotent upgrades for existing local SQLite files."""
    habit_cols = _columns(conn, "habits")
    if "difficulty" not in habit_cols:
        conn.execute(
            "ALTER TABLE habits ADD COLUMN difficulty TEXT NOT NULL DEFAULT 'easy' "
            "CHECK (difficulty IN ('easy','medium','hard'))"
        )


def get_conn() -> sqlite3.Connection:
    # check_same_thread=False: FastAPI runs sync handlers in a threadpool and each
    # request opens its own short-lived connection (never shared), so this is safe.
    conn = sqlite3.connect(get_db_path(), check_same_thread=False)
    conn.row_factory = sqlite3.Row
    conn.execute("PRAGMA foreign_keys = ON")
    return conn


def get_db():
    """FastAPI dependency: yields a connection and always closes it."""
    conn = get_conn()
    try:
        yield conn
        conn.commit()
    finally:
        conn.close()


def init_db() -> None:
    conn = get_conn()
    try:
        conn.executescript(SCHEMA)
        _apply_schema_upgrades(conn)
        conn.commit()
    finally:
        conn.close()
