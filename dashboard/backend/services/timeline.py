"""Tournament timeline block builder."""

import time
from typing import Any, Optional

from dashboard.backend.schemas.models import TimelineBlock


def _block_status(start: Optional[int], end: Optional[int], now: int) -> str:
    if start is None and end is None:
        return "skipped"
    if end is not None and now >= end:
        return "past"
    if start is not None and now < start:
        return "upcoming"
    if start is not None and (end is None or now < end):
        if now >= start:
            return "active"
    return "upcoming"


def build_timeline(raw: dict[str, Any], now: Optional[int] = None) -> list[TimelineBlock]:
    """
    Build ordered timeline blocks from tournament API payload.

    Mirrors SN49 contest → public eval → submit window → quiet zone →
    private eval → review → reward → finished.
    """
    if now is None:
        now = int(time.time())

    cs = raw.get("contest_start_time")
    sw = raw.get("submit_window_start_time")
    pe = raw.get("public_eval_end_time")
    ce = raw.get("contest_end_time")
    es = raw.get("evaluation_start_time")
    ee = raw.get("evaluation_end_time")
    rs = raw.get("reward_start_time")
    re_ = raw.get("reward_end_time")
    has_public = raw.get("has_public_eval", False)

    blocks: list[TimelineBlock] = []

    blocks.append(
        TimelineBlock(
            id="contest_start",
            label="Contest opens",
            start_time=cs,
            end_time=sw or ce,
            status=_block_status(cs, sw or ce, now),
            description="Submit opens; train and upload agents.",
        )
    )

    if has_public and pe:
        blocks.append(
            TimelineBlock(
                id="public_eval",
                label="Public evaluation",
                start_time=cs,
                end_time=pe,
                status=_block_status(cs, pe, now),
                description="Validators score on public scenes; leaderboard visible.",
            )
        )

    if sw and ce:
        blocks.append(
            TimelineBlock(
                id="submit_window",
                label="Submit window",
                start_time=sw,
                end_time=ce,
                status=_block_status(sw, ce, now),
                description="Final submit period; eligibility snapshot locks.",
            )
        )

    if pe and es and pe <= es:
        blocks.append(
            TimelineBlock(
                id="quiet_zone",
                label="Quiet zone",
                start_time=pe,
                end_time=es,
                status=_block_status(pe, es, now),
                description="No eval scoring; private config loads. Avoid late submits.",
                highlight=True,
            )
        )

    if es and ee:
        blocks.append(
            TimelineBlock(
                id="private_eval",
                label="Private evaluation",
                start_time=es,
                end_time=ee,
                status=_block_status(es, ee, now),
                description="Hidden scenes; final winner decided here.",
            )
        )

    if ee and rs:
        blocks.append(
            TimelineBlock(
                id="review",
                label="Review",
                start_time=ee,
                end_time=rs,
                status=_block_status(ee, rs, now),
                description="Admin verifies #1 for cheating.",
            )
        )

    if rs and re_:
        blocks.append(
            TimelineBlock(
                id="reward",
                label="Reward",
                start_time=rs,
                end_time=re_,
                status=_block_status(rs, re_, now),
                description="Winner receives ~99% subnet weight (~24h).",
            )
        )

    if re_:
        blocks.append(
            TimelineBlock(
                id="finished",
                label="Finished",
                start_time=re_,
                end_time=None,
                status="past" if now >= re_ else "upcoming",
                description="Tournament complete.",
            )
        )

    return blocks


def next_deadline(raw: dict[str, Any], now: Optional[int] = None) -> tuple[Optional[int], Optional[str]]:
    """Return the next upcoming milestone timestamp and label."""
    if now is None:
        now = int(time.time())

    milestones = [
        ("public_eval_end", raw.get("public_eval_end_time"), "Public eval ends"),
        ("contest_end", raw.get("contest_end_time"), "Submit closes"),
        ("evaluation_end", raw.get("evaluation_end_time"), "Private eval ends"),
        ("reward_start", raw.get("reward_start_time"), "Reward starts"),
        ("reward_end", raw.get("reward_end_time"), "Tournament ends"),
    ]
    upcoming = [(ts, label) for _, ts, label in milestones if ts and ts > now]
    if not upcoming:
        return None, None
    ts, label = min(upcoming, key=lambda x: x[0])
    return ts, label
