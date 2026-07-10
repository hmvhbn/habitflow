"""HabitVault reward-fund and XP clearance endpoints."""
from __future__ import annotations

import sqlite3
import uuid
from datetime import datetime

from fastapi import APIRouter, Depends, HTTPException

import progression
from database import get_db
from models import (
    VaultBossHabitBody,
    VaultComebackBody,
    VaultFundBody,
    VaultRewardContractBody,
    VaultSpendBody,
)

router = APIRouter(prefix="/api/vault", tags=["vault"])


def _now() -> str:
    return datetime.now().isoformat(timespec="seconds")


@router.get("")
def get_vault(db: sqlite3.Connection = Depends(get_db)):
    return progression.summary(db)


@router.post("/fund", status_code=201)
def add_funds(body: VaultFundBody, db: sqlite3.Connection = Depends(get_db)):
    progression.ensure_settings(db)
    now = _now()
    db.execute(
        "UPDATE vault_settings SET total_fund=total_fund+?, updated_at=? WHERE id=1",
        (body.amount, now),
    )
    db.execute(
        "INSERT INTO vault_transactions(id,kind,amount,label,created_at) VALUES(?,?,?,?,?)",
        ("vt_" + uuid.uuid4().hex[:10], "deposit", body.amount, body.label, now),
    )
    return progression.summary(db)


@router.post("/spend", status_code=201)
def log_spend(body: VaultSpendBody, db: sqlite3.Connection = Depends(get_db)):
    summary = progression.summary(db)
    if body.amount > summary["available"]:
        raise HTTPException(400, "spend exceeds current vault clearance")
    now = _now()
    db.execute(
        "UPDATE vault_settings SET total_fund=MAX(0,total_fund-?), updated_at=? WHERE id=1",
        (body.amount, now),
    )
    db.execute(
        "INSERT INTO vault_transactions(id,kind,amount,label,created_at) VALUES(?,?,?,?,?)",
        ("vt_" + uuid.uuid4().hex[:10], "spend", body.amount, body.label, now),
    )
    return progression.summary(db)


@router.post("/boss", status_code=201)
def set_boss_habit(body: VaultBossHabitBody, db: sqlite3.Connection = Depends(get_db)):
    habit = db.execute("SELECT id FROM habits WHERE id=? AND archived_at IS NULL", (body.habit_id,)).fetchone()
    if not habit:
        raise HTTPException(404, "habit not found")
    now = _now()
    db.execute(
        """INSERT INTO vault_boss_state(id,habit_id,week_start,updated_at)
           VALUES(1,?,?,?)
           ON CONFLICT(id) DO UPDATE SET habit_id=excluded.habit_id,
             week_start=excluded.week_start, updated_at=excluded.updated_at""",
        (body.habit_id, progression.iso(progression.week_start()), now),
    )
    return progression.summary(db)


@router.post("/comeback/complete", status_code=201)
def complete_comeback(body: VaultComebackBody, db: sqlite3.Connection = Depends(get_db)):
    now = _now()
    db.execute(
        """INSERT OR IGNORE INTO vault_comeback_events(id,event_date,note,created_at)
           VALUES(?,?,?,?)""",
        ("vc_" + uuid.uuid4().hex[:10], progression.iso(progression.today()), body.note, now),
    )
    return progression.summary(db)


@router.post("/contracts", status_code=201)
def create_contract(body: VaultRewardContractBody, db: sqlite3.Connection = Depends(get_db)):
    cid = "rc_" + uuid.uuid4().hex[:10]
    db.execute(
        """INSERT INTO vault_reward_contracts(id,name,cost,required_rank_level,status,created_at)
           VALUES(?,?,?,?,?,?)""",
        (cid, body.name, body.cost, body.required_rank_level, "planned", _now()),
    )
    return progression.summary(db)


@router.post("/contracts/{contract_id}/redeem", status_code=201)
def redeem_contract(contract_id: str, db: sqlite3.Connection = Depends(get_db)):
    contract = db.execute("SELECT * FROM vault_reward_contracts WHERE id=?", (contract_id,)).fetchone()
    if not contract:
        raise HTTPException(404, "reward contract not found")
    if contract["status"] == "redeemed":
        raise HTTPException(400, "reward contract already redeemed")

    snapshot = progression.summary(db)
    rendered = next((item for item in snapshot["reward_contracts"] if item["id"] == contract_id), None)
    if not rendered or rendered["status"] != "available":
        raise HTTPException(400, "reward contract is not available")

    now = _now()
    receipt_id = "rr_" + uuid.uuid4().hex[:10]
    tx_id = "vt_" + uuid.uuid4().hex[:10]
    db.execute(
        "UPDATE vault_settings SET total_fund=MAX(0,total_fund-?), updated_at=? WHERE id=1",
        (contract["cost"], now),
    )
    db.execute(
        "INSERT INTO vault_transactions(id,kind,amount,label,created_at) VALUES(?,?,?,?,?)",
        (tx_id, "spend", contract["cost"], f"Planned reward: {contract['name']}", now),
    )
    db.execute(
        """INSERT INTO vault_reward_receipts(id,contract_id,reward_name,cost,rank_name,total_xp,evidence,created_at)
           VALUES(?,?,?,?,?,?,?,?)""",
        (
            receipt_id,
            contract_id,
            contract["name"],
            contract["cost"],
            snapshot["rank"]["name"],
            snapshot["total_xp"],
            progression.receipt_evidence(snapshot),
            now,
        ),
    )
    db.execute(
        """UPDATE vault_reward_contracts
           SET status='redeemed', redeemed_at=?, receipt_id=?
           WHERE id=?""",
        (now, receipt_id, contract_id),
    )
    return progression.summary(db)
