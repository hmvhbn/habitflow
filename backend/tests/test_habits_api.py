from __future__ import annotations

import pytest
from fastapi import HTTPException

import database
from models import CheckinBody, HabitCreate, HabitUpdate
from routers import habits


def test_list_habits_excludes_archived_by_default(db_path):
    conn = database.get_conn()
    try:
        habit = habits.create_habit(HabitCreate(name="Archived habit"), conn)
        habits.update_habit(habit["id"], HabitUpdate(archived_at="2026-07-10T00:00:00"), conn)

        active = habits.list_habits(db=conn)
        all_habits = habits.list_habits(include_archived=True, db=conn)
    finally:
        conn.close()

    assert not any(item["id"] == habit["id"] for item in active)
    assert any(item["id"] == habit["id"] for item in all_habits)


def test_binary_checkin_toggles_on_then_off(db_path):
    conn = database.get_conn()
    try:
        habit = habits.create_habit(HabitCreate(name="Meditate"), conn)
        checked = habits.checkin(habit["id"], CheckinBody(status="completed"), conn)
        unchecked = habits.checkin(habit["id"], CheckinBody(status="completed"), conn)
    finally:
        conn.close()

    assert checked["done"] is True
    assert unchecked["done"] is False


def test_quant_checkin_accumulates_and_deletes_at_zero(db_path):
    conn = database.get_conn()
    try:
        habit = habits.create_habit(HabitCreate(name="Water", type="quant", target_value=3), conn)
        partial = habits.checkin(habit["id"], CheckinBody(value=1.5), conn)
        complete = habits.checkin(habit["id"], CheckinBody(value=1.5), conn)
        reset = habits.checkin(habit["id"], CheckinBody(value=-3), conn)
    finally:
        conn.close()

    assert partial["value"] == 1.5
    assert partial["done"] is False
    assert complete["value"] == 3
    assert complete["done"] is True
    assert reset["value"] == 0
    assert reset["done"] is False


def test_checkin_missing_habit_returns_404(db_path):
    conn = database.get_conn()
    try:
        with pytest.raises(HTTPException) as exc:
            habits.checkin("h_missing", CheckinBody(), conn)
    finally:
        conn.close()

    assert exc.value.status_code == 404


def test_habit_logs_returns_history(db_path):
    conn = database.get_conn()
    try:
        habit = habits.create_habit(HabitCreate(name="Journal"), conn)
        habits.checkin(habit["id"], CheckinBody(date="2026-07-01", note="first"), conn)
        habits.checkin(habit["id"], CheckinBody(date="2026-07-02", note="second"), conn)
        logs = habits.habit_logs(habit["id"], conn)
    finally:
        conn.close()

    assert [row["note"] for row in logs] == ["second", "first"]
