"""Learning statistics for the dashboard and the calendar, from the learner's own records.

Input is what the device stores: card reviews, reading sessions, test results,
saved words and the cards' due times. Nothing is estimated: every number is a
count or a share of those records. Days are the learner's local calendar days
(the app passes its UTC offset).

- day(): per local day, what was done (reviews and how many were right, reading
  sessions and minutes, tests and how many answers were right, words added),
  and how many cards fall due that day.
- summary(): totals for the dashboard — words (learning / known), cards (new,
  learning, mature: interval of 21 days or more), due now, reviews today, review
  accuracy and active days in the last 7 / 30 days, reading minutes this week,
  the streak and, when a target is given, the daily goal.
- streaks(): the current and the longest run of active days.
- activity(): the last N days, oldest first, for the weekly chart and the heatmap.
- goal(): today's card reviews against the learner's daily target.
"""

from __future__ import annotations

from collections import defaultdict
from datetime import date, timedelta

from .srs import parse_time

MATURE_DAYS = 21


def local_day(iso: str, offset_minutes: int) -> str:
    """The local calendar day of a UTC time, for a UTC offset in minutes (Tashkent: +300)."""
    return (parse_time(iso) + timedelta(minutes=offset_minutes)).date().isoformat()


def _empty() -> dict:
    return {"reviews": 0, "reviews_right": 0, "readings": 0, "reading_minutes": 0, "tests": 0,
            "test_answers": 0, "test_right": 0, "words_added": 0, "due": 0}


def days(records: dict, offset_minutes: int) -> dict[str, dict]:
    """Local day → what happened that day (and how many cards fall due that day)."""
    out: dict[str, dict] = defaultdict(_empty)
    for r in records.get("reviews", []):
        d = out[local_day(r["reviewed_at"], offset_minutes)]
        d["reviews"] += 1
        d["reviews_right"] += int(r["grade"]) >= 2
    for r in records.get("readings", []):
        d = out[local_day(r["read_at"], offset_minutes)]
        d["readings"] += 1
        d["reading_minutes"] += round(int(r.get("duration_ms", 0)) / 60000)
    for r in records.get("tests", []):
        d = out[local_day(r["taken_at"], offset_minutes)]
        d["tests"] += 1
        d["test_answers"] += int(r["total"])
        d["test_right"] += int(r["correct"])
    for r in records.get("words", []):
        out[local_day(r["created_at"], offset_minutes)]["words_added"] += 1
    for c in records.get("cards", []):
        if c.get("last_review_at"):
            out[local_day(c["due_at"], offset_minutes)]["due"] += 1
    return dict(out)


def _active(day: dict) -> bool:
    return bool(day["reviews"] or day["readings"] or day["tests"] or day["words_added"])


def actions(day: dict) -> int:
    """How much was done on a day: card reviews, test answers, reading sessions and words added."""
    return day["reviews"] + day["test_answers"] + day["readings"] + day["words_added"]


# Heatmap intensity by a day's actions: 0 none, 1: 1–9, 2: 10–24, 3: 25–49, 4: 50 or more.
# The legend in the app (i18n `activity.levels`) states the same ranges.
HEAT_LEVELS = (1, 10, 25, 50)


def heat_level(count: int) -> int:
    return sum(count >= t for t in HEAT_LEVELS)


def streaks(per_day: dict[str, dict], today: date) -> dict:
    """Runs of consecutive active days. The current run ends today, or yesterday while today has
    no activity yet (the run is not broken until the day is over). Days after today are ignored."""
    active = {date.fromisoformat(d) for d, v in per_day.items() if _active(v)}
    active = {d for d in active if d <= today}
    longest = run = 0
    previous: date | None = None
    for d in sorted(active):
        run = run + 1 if previous is not None and d - previous == timedelta(days=1) else 1
        longest = max(longest, run)
        previous = d
    today_active = today in active
    current, d = 0, today if today_active else today - timedelta(days=1)
    while d in active:
        current += 1
        d -= timedelta(days=1)
    return {"current": current, "longest": longest, "today_active": today_active}


DAILY_GOAL_MIN, DAILY_GOAL_MAX = 5, 200


def goal(today_done: dict, target: int) -> dict:
    """Today's card reviews against the daily target."""
    if not DAILY_GOAL_MIN <= target <= DAILY_GOAL_MAX:
        raise ValueError(f"daily goal must be {DAILY_GOAL_MIN}–{DAILY_GOAL_MAX}")
    done = today_done["reviews"]
    return {"target": target, "done": done, "remaining": max(0, target - done), "reached": done >= target}


def week_days(per_day: dict[str, dict], today: date, daily_goal: int | None = None) -> list[dict]:
    """The last 7 days, oldest first, each `goal` (reviews reached today's target — the current
    target, applied to every day), `active` (any activity) or `empty`."""
    out = []
    for i in range(6, -1, -1):
        d = (today - timedelta(days=i)).isoformat()
        day = per_day.get(d, _empty())
        state = "empty"
        if _active(day):
            state = "goal" if daily_goal is not None and day["reviews"] >= daily_goal else "active"
        out.append({"day": d, "state": state})
    return out


def activity(records: dict, now: str, count: int, offset_minutes: int) -> list[dict]:
    """The last `count` local days ending today, oldest first, with what was done on each."""
    today = date.fromisoformat(local_day(now, offset_minutes))
    per_day = days(records, offset_minutes)
    out = []
    for i in range(count - 1, -1, -1):
        d = (today - timedelta(days=i)).isoformat()
        day = per_day.get(d, _empty())
        count = actions(day)
        out.append({"day": d, **day, "actions": count, "level": heat_level(count), "active": _active(day)})
    return out


def summary(records: dict, now: str, offset_minutes: int, daily_goal: int | None = None) -> dict:
    at = parse_time(now)
    today = date.fromisoformat(local_day(now, offset_minutes))
    per_day = days(records, offset_minutes)

    def window(n: int) -> list[dict]:
        return [per_day.get((today - timedelta(days=i)).isoformat(), _empty()) for i in range(n)]

    week, month = window(7), window(30)
    words = records.get("words", [])
    cards = records.get("cards", [])
    reviews_week = sum(d["reviews"] for d in week)
    right_week = sum(d["reviews_right"] for d in week)
    answers_week = sum(d["test_answers"] for d in week)
    test_right_week = sum(d["test_right"] for d in week)
    today_done = per_day.get(today.isoformat(), _empty())
    out = {
        "today": today.isoformat(),
        "words": {"total": len(words), "known": sum(w.get("status") == "known" for w in words),
                  "learning": sum(w.get("status") != "known" for w in words)},
        "cards": {
            "total": len(cards),
            "new": sum(not c.get("last_review_at") for c in cards),
            "learning": sum(bool(c.get("last_review_at")) and float(c["interval_days"]) < MATURE_DAYS for c in cards),
            "mature": sum(float(c["interval_days"]) >= MATURE_DAYS for c in cards),
            "due_now": sum(bool(c.get("last_review_at")) and parse_time(c["due_at"]) <= at for c in cards),
        },
        "today_done": today_done,
        "week": {
            "reviews": reviews_week,
            "review_accuracy": round(100 * right_week / reviews_week, 1) if reviews_week else None,
            "test_accuracy": round(100 * test_right_week / answers_week, 1) if answers_week else None,
            "reading_minutes": sum(d["reading_minutes"] for d in week),
            "tests": sum(d["tests"] for d in week),
            "active_days": sum(_active(d) for d in week),
        },
        "month_active_days": sum(_active(d) for d in month),
        "last_14_days": [{"day": (today - timedelta(days=i)).isoformat(),
                          **per_day.get((today - timedelta(days=i)).isoformat(), _empty())} for i in range(13, -1, -1)],
        "streak": streaks(per_day, today),
        "last_7_days": week_days(per_day, today, daily_goal),
    }
    if daily_goal is not None:
        out["goal"] = goal(today_done, daily_goal)
    return out


def month(records: dict, year: int, month_number: int, offset_minutes: int) -> list[dict]:
    """Every day of a month with its activity and due cards (for the calendar)."""
    per_day = days(records, offset_minutes)
    first = date(year, month_number, 1)
    following = date(year + (month_number == 12), month_number % 12 + 1, 1)
    out = []
    d = first
    while d < following:
        out.append({"day": d.isoformat(), **per_day.get(d.isoformat(), _empty())})
        d += timedelta(days=1)
    return out


__all__ = ["DAILY_GOAL_MAX", "DAILY_GOAL_MIN", "HEAT_LEVELS", "MATURE_DAYS", "actions", "activity", "days", "goal",
           "heat_level", "local_day",
           "month", "streaks", "summary", "week_days"]
