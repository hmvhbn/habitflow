from __future__ import annotations

import pytest
from fastapi import HTTPException

import database
from models import ScratchCreate, ScratchUpdate, SubtaskCreate, SubtaskUpdate, TaskCreate
from routers import tasks


def test_task_toggle_completes_then_reopens(db_path):
    conn = database.get_conn()
    try:
        task = tasks.create_task(TaskCreate(title="Email"), conn)
        done = tasks.toggle_task(task["id"], conn)
        active = tasks.toggle_task(task["id"], conn)
    finally:
        conn.close()

    assert done["status"] == "completed"
    assert done["completed_at"] is not None
    assert active["status"] == "active"
    assert active["completed_at"] is None


def test_all_subtasks_done_auto_completes_parent(db_path):
    conn = database.get_conn()
    try:
        task = tasks.create_task(TaskCreate(title="Launch"), conn)
        first = tasks.add_subtask(task["id"], SubtaskCreate(label="Draft"), conn)
        second = tasks.add_subtask(task["id"], SubtaskCreate(label="Review"), conn)
        first_id = first["subtasks"][0]["id"]
        second_id = second["subtasks"][1]["id"]

        partial = tasks.update_subtask(first_id, SubtaskUpdate(done=True), conn)
        complete = tasks.update_subtask(second_id, SubtaskUpdate(done=True), conn)
    finally:
        conn.close()

    assert partial["status"] == "active"
    assert complete["status"] == "completed"


def test_subtask_missing_returns_404(db_path):
    conn = database.get_conn()
    try:
        with pytest.raises(HTTPException) as exc:
            tasks.update_subtask("st_missing", SubtaskUpdate(done=True), conn)
    finally:
        conn.close()

    assert exc.value.status_code == 404


def test_scratch_create_toggle_delete(db_path):
    conn = database.get_conn()
    try:
        item = tasks.add_scratch(ScratchCreate(text="Buy milk"), conn)
        toggled = tasks.update_scratch(item["id"], ScratchUpdate(done=True), conn)
        tasks.delete_scratch(item["id"], conn)
        remaining = tasks.list_scratch(conn)
    finally:
        conn.close()

    assert item["done"] == 0
    assert toggled["done"] == 1
    assert not any(row["id"] == item["id"] for row in remaining)
