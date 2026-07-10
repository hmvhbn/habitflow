from __future__ import annotations

import sqlite3

import database
from app import health
from routers import vault


def test_init_db_uses_temp_path_without_touching_default(db_path):
    assert db_path.exists()
    assert database.get_db_path() == db_path

    conn = sqlite3.connect(db_path)
    try:
        tables = {
            row[0]
            for row in conn.execute("SELECT name FROM sqlite_master WHERE type='table'").fetchall()
        }
    finally:
        conn.close()

    assert "vault_reward_contracts" in tables
    assert "vault_reward_receipts" in tables
    assert "vault_boss_state" in tables
    assert "vault_achievement_unlocks" in tables


def test_init_db_is_idempotent_for_reward_tables(db_path):
    database.init_db()
    database.init_db()

    conn = database.get_conn()
    try:
        count = conn.execute("SELECT COUNT(*) FROM vault_reward_contracts").fetchone()[0]
    finally:
        conn.close()

    assert count == 0


def test_route_functions_read_from_temp_database(db_path):
    response = health()
    assert response["status"] == "ok"

    conn = database.get_conn()
    try:
        conn.execute(
            "INSERT INTO vault_settings(id,total_fund,updated_at) VALUES(1,25,'2026-07-10T00:00:00')"
        )
        conn.commit()
    finally:
        conn.close()

    conn = database.get_conn()
    try:
        summary = vault.get_vault(conn)
    finally:
        conn.close()
    assert summary["total_fund"] == 25
