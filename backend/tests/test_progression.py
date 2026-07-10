from __future__ import annotations

from datetime import date, timedelta

import database
import progression


def _insert_habit(conn, *, hid="h_test", name="Deep Work", difficulty="hard", start_date=None):
    conn.execute(
        """INSERT INTO habits(id,name,icon,color,difficulty,type,target_value,unit,frequency_type,
           frequency_days,target_count,start_date,sort_order,created_at)
           VALUES(?,?,?,?,?,?,?,?,?,?,?,?,?,?)""",
        (
            hid,
            name,
            "",
            "#C2A868",
            difficulty,
            "binary",
            1,
            "",
            "daily",
            "",
            1,
            start_date or date.today().isoformat(),
            1,
            "2026-07-10T00:00:00",
        ),
    )


def _insert_log(conn, hid="h_test", day=None):
    log_day = day or date.today().isoformat()
    conn.execute(
        "INSERT INTO habit_logs(id,habit_id,log_date,value,status,note,logged_at) VALUES(?,?,?,?,?,?,?)",
        (f"l_{hid}_{log_day}", hid, log_day, 1, "completed", "", f"{log_day}T08:00:00"),
    )


def test_progression_explains_base_xp_and_rank(db_path):
    conn = database.get_conn()
    try:
        _insert_habit(conn, difficulty="hard")
        _insert_log(conn)
        conn.commit()

        summary = progression.summary(conn)
    finally:
        conn.close()

    assert summary["base_xp"] == 30
    assert summary["total_xp"] >= 30
    assert summary["rank"]["name"] == "Novice"
    assert summary["explanation"]["parts"][0]["label"] == "Completed habits"


def test_empty_progression_has_non_shaming_next_action(db_path):
    conn = database.get_conn()
    try:
        summary = progression.summary(conn)
    finally:
        conn.close()

    assert summary["rank"]["name"] == "Novice"
    assert summary["total_xp"] == 0
    assert summary["next_actions"][0]["label"]
    assert "fail" not in summary["comeback"]["message"].lower()


def test_decay_creates_comeback_guidance(db_path):
    conn = database.get_conn()
    try:
        _insert_habit(conn)
        _insert_log(conn, day=(date.today() - timedelta(days=5)).isoformat())
        conn.commit()

        summary = progression.summary(conn)
    finally:
        conn.close()

    assert summary["decay_days"] == 3
    assert summary["comeback"]["active"] is True
    assert summary["comeback"]["recovery_action"] == "Complete one scheduled habit"


def test_daily_mission_and_boss_habit_complete(db_path):
    conn = database.get_conn()
    try:
        _insert_habit(conn, hid="h_boss", name="Workout", difficulty="medium")
        _insert_log(conn, hid="h_boss")
        conn.execute(
            "INSERT INTO vault_boss_state(id,habit_id,week_start,updated_at) VALUES(1,?,?,?)",
            ("h_boss", progression.iso(progression.week_start()), "2026-07-10T00:00:00"),
        )
        conn.commit()

        summary = progression.summary(conn)
    finally:
        conn.close()

    missions = {mission["id"]: mission for mission in summary["missions"]}
    assert missions["daily-first-check"]["status"] == "complete"
    assert missions["weekly-boss"]["status"] == "complete"
    assert summary["boss_habit"]["bonus_xp"] == 50


def test_daily_actions_reset_but_xp_is_lifetime(db_path):
    conn = database.get_conn()
    try:
        _insert_habit(
            conn,
            difficulty="hard",
            start_date=(date.today() - timedelta(days=1)).isoformat(),
        )
        _insert_log(conn, day=(date.today() - timedelta(days=1)).isoformat())
        conn.commit()

        summary = progression.summary(conn)
    finally:
        conn.close()

    missions = {mission["id"]: mission for mission in summary["missions"]}
    assert summary["base_xp"] == 30
    assert summary["total_xp"] >= 30
    assert missions["daily-first-check"]["status"] == "active"
    assert missions["daily-first-check"]["progress"] == 0
    assert summary["next_actions"][0]["kind"] == "habit"


def test_findash_balance_overrides_local_reward_fund_when_configured(db_path, monkeypatch):
    conn = database.get_conn()
    try:
        progression.ensure_settings(conn)
        conn.execute(
            "UPDATE vault_settings SET total_fund=25, updated_at='2026-07-10T00:00:00' WHERE id=1"
        )
        conn.commit()

        monkeypatch.setattr(progression.findash, "reward_fund_balance", lambda: {
            "kind": "findash",
            "account_id": "1245",
            "account_name": "Reward Fund",
            "balance": 432.1,
            "fetched_at": "2026-07-10T01:00:00",
        })
        summary = progression.summary(conn)
    finally:
        conn.close()

    assert summary["total_fund"] == 432.1
    assert summary["fund_source"]["kind"] == "findash"
    assert summary["fund_source"]["account_id"] == "1245"


def test_achievements_unlock_for_durable_events(db_path):
    conn = database.get_conn()
    try:
        _insert_habit(
            conn,
            hid="h_rank",
            difficulty="hard",
            start_date=(date.today() - timedelta(days=20)).isoformat(),
        )
        for index in range(18):
            _insert_log(conn, hid="h_rank", day=(date.today() - timedelta(days=index)).isoformat())
        conn.commit()

        summary = progression.summary(conn)
    finally:
        conn.close()

    achievements = {item["key"]: item for item in summary["achievements"]}
    assert achievements["first_rank_up"]["unlocked"] is True
    assert achievements["all_clear_week"]["unlocked"] is True
