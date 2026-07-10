from __future__ import annotations

from datetime import date, timedelta

import pytest
from fastapi import HTTPException

import database
from models import VaultRewardContractBody, VaultSpendBody
from routers import vault


def _seed_rank_and_fund(conn):
    conn.execute(
        """INSERT INTO habits(id,name,icon,color,difficulty,type,target_value,unit,frequency_type,
           frequency_days,target_count,start_date,sort_order,created_at)
           VALUES('h_rank','Deep Work','','#C2A868','hard','binary',1,'','daily','',1,?,1,?)""",
        ((date.today() - timedelta(days=20)).isoformat(), "2026-07-10T00:00:00"),
    )
    for index in range(18):
        day = (date.today() - timedelta(days=index)).isoformat()
        conn.execute(
            "INSERT INTO habit_logs(id,habit_id,log_date,value,status,note,logged_at) VALUES(?,?,?,?,?,?,?)",
            (f"l_{index}", "h_rank", day, 1, "completed", "", f"{day}T08:00:00"),
        )
    conn.execute(
        "INSERT INTO vault_settings(id,total_fund,updated_at) VALUES(1,500,'2026-07-10T00:00:00')"
    )


def test_contract_status_and_redemption_receipt(db_path):
    conn = database.get_conn()
    _seed_rank_and_fund(conn)
    created = vault.create_contract(VaultRewardContractBody(
        name="Cafe reward",
        cost=20,
        required_rank_level=2,
    ), conn)

    contract = created["reward_contracts"][0]
    assert contract["status"] == "available"

    redeemed = vault.redeem_contract(contract["id"], conn)
    redeemed_contract = redeemed["reward_contracts"][0]

    assert redeemed_contract["status"] == "redeemed"
    assert redeemed["receipts"][0]["reward_name"] == "Cafe reward"
    assert redeemed["receipts"][0]["evidence"]
    assert any(tx["label"].startswith("Planned reward") for tx in redeemed["transactions"])


    conn.close()


def test_locked_contract_cannot_redeem(db_path):
    conn = database.get_conn()
    _seed_rank_and_fund(conn)
    created = vault.create_contract(VaultRewardContractBody(
        name="Luxury reward",
        cost=400,
        required_rank_level=4,
    ), conn)
    contract = created["reward_contracts"][0]

    with pytest.raises(HTTPException) as exc:
        vault.redeem_contract(contract["id"], conn)

    assert exc.value.status_code == 400
    current = vault.get_vault(conn)
    assert current["reward_contracts"][0]["status"] == "locked"
    assert current["total_fund"] == 500
    conn.close()


def test_quick_spend_still_works_without_contract(db_path):
    conn = database.get_conn()
    _seed_rank_and_fund(conn)
    summary = vault.log_spend(VaultSpendBody(amount=10, label="Snack"), conn)

    assert any(tx["label"] == "Snack" for tx in summary["transactions"])
    conn.close()
