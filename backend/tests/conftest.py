from __future__ import annotations

import os
import sys
from pathlib import Path

import pytest

BACKEND_DIR = Path(__file__).resolve().parents[1]
if str(BACKEND_DIR) not in sys.path:
    sys.path.insert(0, str(BACKEND_DIR))

import database


@pytest.fixture()
def db_path(tmp_path, monkeypatch):
    path = tmp_path / "habitflow-test.db"
    monkeypatch.setenv("HABITFLOW_DB_PATH", str(path))
    database.init_db()
    return path


@pytest.fixture(autouse=True)
def _clear_db_env(monkeypatch):
    if "HABITFLOW_DB_PATH" in os.environ:
        monkeypatch.delenv("HABITFLOW_DB_PATH", raising=False)
