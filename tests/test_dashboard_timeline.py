"""Tests for tournament timeline builder."""

import time

from dashboard.backend.services.timeline import build_timeline, next_deadline


def _leatherback_phase2_raw():
    """Representative timestamps (Aug 2026 leatherback phase 2 pattern)."""
    base = 1787297253  # contest start
    return {
        "has_public_eval": True,
        "contest_start_time": base,
        "submit_window_start_time": base + 86400 * 9,
        "public_eval_end_time": base + 86400 * 10 - 3600,
        "contest_end_time": base + 86400 * 10,
        "evaluation_start_time": base + 86400 * 10 + 12,
        "evaluation_end_time": base + 86400 * 11,
        "reward_start_time": base + 86400 * 12,
        "reward_end_time": base + 86400 * 13,
    }


def test_timeline_has_quiet_zone_block():
    raw = _leatherback_phase2_raw()
    now = raw["public_eval_end_time"] + 100
    blocks = build_timeline(raw, now=now)
    ids = [b.id for b in blocks]
    assert "quiet_zone" in ids
    quiet = next(b for b in blocks if b.id == "quiet_zone")
    assert quiet.highlight
    assert quiet.status == "active"


def test_timeline_contest_start_past_after_contest():
    raw = _leatherback_phase2_raw()
    now = raw["reward_end_time"] + 1
    blocks = build_timeline(raw, now=now)
    contest = next(b for b in blocks if b.id == "contest_start")
    assert contest.status == "past"
    finished = next(b for b in blocks if b.id == "finished")
    assert finished.status == "past"


def test_next_deadline_returns_upcoming():
    raw = _leatherback_phase2_raw()
    now = raw["contest_start_time"] + 100
    ts, label = next_deadline(raw, now=now)
    assert ts is not None
    assert label is not None
    assert ts > now
