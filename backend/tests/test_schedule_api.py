from __future__ import annotations

import pytest
from fastapi import HTTPException

import database
from models import BlockCreate, BlockUpdate, EventCreate
from routers import schedule


def test_create_block_rejects_invalid_and_overlapping_times(db_path):
    conn = database.get_conn()
    try:
        with pytest.raises(HTTPException) as invalid:
            schedule.create_block(BlockCreate(label="Bad", start_min=120, end_min=60), conn)

        schedule.create_block(BlockCreate(label="Focus", date="2026-07-10", start_min=60, end_min=120), conn)
        with pytest.raises(HTTPException) as overlap:
            schedule.create_block(BlockCreate(label="Overlap", date="2026-07-10", start_min=90, end_min=150), conn)
    finally:
        conn.close()

    assert invalid.value.status_code == 400
    assert overlap.value.status_code == 409


def test_update_block_allows_self_overlap_and_rejects_other_overlap(db_path):
    conn = database.get_conn()
    try:
        first = schedule.create_block(BlockCreate(label="First", date="2026-07-10", start_min=60, end_min=120), conn)
        schedule.create_block(BlockCreate(label="Second", date="2026-07-10", start_min=180, end_min=240), conn)
        updated = schedule.update_block(first["id"], BlockUpdate(end_min=150), conn)

        with pytest.raises(HTTPException) as overlap:
            schedule.update_block(first["id"], BlockUpdate(end_min=200), conn)
    finally:
        conn.close()

    assert updated["end_min"] == 150
    assert overlap.value.status_code == 409


def test_create_and_delete_event(db_path):
    conn = database.get_conn()
    try:
        event = schedule.create_event(EventCreate(title="Team sync", start_datetime="2026-07-10T10:00:00"), conn)
        listed = schedule.list_events(db=conn)
        schedule.delete_event(event["id"], conn)
        remaining = schedule.list_events(db=conn)
    finally:
        conn.close()

    assert any(row["id"] == event["id"] for row in listed)
    assert not any(row["id"] == event["id"] for row in remaining)
