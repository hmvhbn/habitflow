"""Optional FinDash balance adapter for the HabitVault reward fund."""
from __future__ import annotations

import json
import os
from datetime import datetime
from typing import Any
from urllib.error import URLError
from urllib.request import Request, urlopen


DEFAULT_ACCOUNT_ID = "1245"
DEFAULT_ACCOUNT_NAME = "Reward Fund"


def _account_id() -> str:
    return os.getenv("FINDASH_REWARD_FUND_ACCOUNT_ID", DEFAULT_ACCOUNT_ID)


def _account_name() -> str:
    return os.getenv("FINDASH_REWARD_FUND_NAME", DEFAULT_ACCOUNT_NAME)


def _balance_url(account_id: str) -> str | None:
    explicit = os.getenv("FINDASH_BALANCE_URL")
    if explicit:
        return explicit.format(account_id=account_id)

    base = os.getenv("FINDASH_BASE_URL")
    if not base:
        return None
    return f"{base.rstrip('/')}/api/accounts/{account_id}/balance"


def _extract_amount(payload: Any, account_id: str) -> float | None:
    if isinstance(payload, dict):
        for key in ("accounting_balance", "current_balance", "balance", "amount"):
            value = payload.get(key)
            if isinstance(value, (int, float, str)):
                try:
                    return float(value)
                except ValueError:
                    pass

        data = payload.get("data")
        if data is not None:
            nested = _extract_amount(data, account_id)
            if nested is not None:
                return nested

        accounts = payload.get("accounts")
        if isinstance(accounts, list):
            for account in accounts:
                if not isinstance(account, dict):
                    continue
                if str(account.get("id") or account.get("account_id")) == account_id:
                    return _extract_amount(account, account_id)

    if isinstance(payload, list):
        for item in payload:
            if not isinstance(item, dict):
                continue
            if str(item.get("id") or item.get("account_id")) == account_id:
                return _extract_amount(item, account_id)

    return None


def reward_fund_balance() -> dict[str, Any] | None:
    """Fetch the current accounting balance for the configured reward fund.

    The adapter is opt-in. Without FINDASH_BALANCE_URL or FINDASH_BASE_URL the
    vault uses its local stored fund amount. Network or parse failures also fall
    back to local state so HabitFlow stays usable offline.
    """
    account_id = _account_id()
    url = _balance_url(account_id)
    if not url:
        return None

    headers = {"Accept": "application/json"}
    api_key = os.getenv("FINDASH_API_KEY")
    if api_key:
        headers["Authorization"] = f"Bearer {api_key}"

    try:
        timeout = float(os.getenv("FINDASH_TIMEOUT_SECONDS", "2.5"))
        with urlopen(Request(url, headers=headers), timeout=timeout) as response:
            payload = json.loads(response.read().decode("utf-8"))
    except (OSError, URLError, json.JSONDecodeError, ValueError):
        return None

    amount = _extract_amount(payload, account_id)
    if amount is None:
        return None

    return {
        "kind": "findash",
        "account_id": account_id,
        "account_name": _account_name(),
        "balance": round(max(0, amount), 2),
        "fetched_at": datetime.now().isoformat(timespec="seconds"),
    }
