from __future__ import annotations

from datetime import date, timedelta

import pytest
from fastapi import HTTPException

import database
from models import CheckinBody, HabitCreate, VaultBossHabitBody, VaultComebackBody
from routers import habits, vault


def test_vault_api_updates_after_habit_checkin_and_boss_selection(db_path):
    conn = database.get_conn()
    habit = habits.create_habit(HabitCreate(
        name="Write",
        difficulty="medium",
        start_date=(date.today() - timedelta(days=1)).isoformat(),
    ), conn)

    boss_response = vault.set_boss_habit(VaultBossHabitBody(habit_id=habit["id"]), conn)
    assert boss_response["boss_habit"]["habit_id"] == habit["id"]

    habits.checkin(habit["id"], CheckinBody(status="completed"), conn)
    current = vault.get_vault(conn)

    assert current["total_xp"] >= 20
    assert current["boss_habit"]["status"] == "complete"
    assert any(mission["id"] == "weekly-boss" for mission in current["missions"])
    conn.close()


def test_invalid_boss_habit_id_is_rejected(db_path):
    conn = database.get_conn()
    with pytest.raises(HTTPException) as exc:
        vault.set_boss_habit(VaultBossHabitBody(habit_id="missing"), conn)

    assert exc.value.status_code == 404
    conn.close()


def test_comeback_complete_is_idempotent(db_path):
    conn = database.get_conn()
    first = vault.complete_comeback(VaultComebackBody(note="one habit done"), conn)
    second = vault.complete_comeback(VaultComebackBody(note="one habit done"), conn)

    assert first["comeback"]["completed_today"] is True
    assert second["comeback"]["completed_today"] is True
    conn.close()
