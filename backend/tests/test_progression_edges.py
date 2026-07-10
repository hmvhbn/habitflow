from __future__ import annotations

from datetime import date, timedelta

import progression


def test_rank_boundaries_and_next_rank():
    assert progression.rank_for(500)["name"] == "Novice"
    assert progression.rank_for(501)["name"] == "Achiever"
    assert progression.rank_for(1500)["name"] == "Achiever"
    assert progression.rank_for(1501)["name"] == "Master"

    legend = progression.rank_for(9999)
    assert legend["name"] == "Legend"
    assert progression.next_rank(legend) is None


def test_gross_access_by_rank_and_cap():
    assert progression.gross_access(progression.rank_for(0), 500) == 0
    assert progression.gross_access(progression.rank_for(501), 200) == 20
    assert progression.gross_access(progression.rank_for(501), 1000) == 50
    assert progression.gross_access(progression.rank_for(1501), 1000) == 250
    assert progression.gross_access(progression.rank_for(3501), 1000) == 1000


def test_decay_starts_after_two_inactive_days():
    recent = (date.today() - timedelta(days=2)).isoformat()
    older = (date.today() - timedelta(days=3)).isoformat()

    assert progression.decayed_xp(100, recent) == (100, 0)
    decayed, decay_days = progression.decayed_xp(100, older)
    assert decay_days == 1
    assert decayed < 100


def test_week_start_is_monday():
    assert progression.week_start(date(2026, 7, 10)) == date(2026, 7, 6)
