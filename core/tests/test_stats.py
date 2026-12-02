"""Learning statistics (tilsim_core/stats.py)."""

import pytest

from tilsim_core.bridge import BridgeError, dispatch
from tilsim_core.stats import activity, days, goal, heat_level, local_day, month, streaks, summary

TASHKENT = 300
NOW = "2026-11-21T10:00:00Z"            # 15:00 in Tashkent


def records():
    return {
        "reviews": [
            {"reviewed_at": "2026-11-21T05:00:00Z", "grade": 2},
            {"reviewed_at": "2026-11-21T05:01:00Z", "grade": 0},
            {"reviewed_at": "2026-11-20T20:00:00Z", "grade": 3},     # 01:00 on the 21st in Tashkent
            {"reviewed_at": "2026-11-10T08:00:00Z", "grade": 1},
        ],
        "readings": [{"read_at": "2026-11-19T08:00:00Z", "duration_ms": 600000}],
        "tests": [{"taken_at": "2026-11-21T06:00:00Z", "total": 10, "correct": 7}],
        "words": [{"created_at": "2026-11-21T04:00:00Z", "status": "learning"},
                  {"created_at": "2026-11-01T04:00:00Z", "status": "known"}],
        "cards": [
            {"due_at": "2026-11-21T09:00:00Z", "interval_days": 3, "last_review_at": "2026-11-18T09:00:00Z"},
            {"due_at": "2026-12-30T09:00:00Z", "interval_days": 30, "last_review_at": "2026-11-30T09:00:00Z"},
            {"due_at": "2026-11-21T04:00:00Z", "interval_days": 0, "last_review_at": None},
        ],
    }


def test_local_day_uses_the_offset():
    assert local_day("2026-11-20T20:00:00Z", TASHKENT) == "2026-11-21"
    assert local_day("2026-11-20T20:00:00Z", 0) == "2026-11-20"


def test_summary_counts_the_records():
    s = summary(records(), NOW, TASHKENT)
    assert s["today"] == "2026-11-21"
    assert s["words"] == {"total": 2, "known": 1, "learning": 1}
    assert s["cards"] == {"total": 3, "new": 1, "learning": 1, "mature": 1, "due_now": 1}
    assert s["today_done"]["reviews"] == 3 and s["today_done"]["reviews_right"] == 2
    assert s["today_done"]["tests"] == 1 and s["today_done"]["test_right"] == 7
    assert s["week"]["reviews"] == 3 and s["week"]["review_accuracy"] == 66.7
    assert s["week"]["test_accuracy"] == 70.0 and s["week"]["reading_minutes"] == 10 and s["week"]["tests"] == 1
    assert s["week"]["active_days"] == 2 and s["month_active_days"] == 4
    assert len(s["last_14_days"]) == 14 and s["last_14_days"][-1]["day"] == "2026-11-21"


def test_no_records_gives_zeros_not_made_up_numbers():
    s = summary({}, NOW, TASHKENT)
    assert s["week"]["review_accuracy"] is None and s["week"]["test_accuracy"] is None
    assert s["cards"]["total"] == 0 and s["month_active_days"] == 0


def test_month_lists_every_day_with_due_cards():
    days = month(records(), 2026, 12, TASHKENT)
    assert len(days) == 31 and days[29]["day"] == "2026-12-30" and days[29]["due"] == 1
    assert len(month({}, 2028, 2, 0)) == 29


def _on(*local_days: str, kind: str = "reviews") -> dict:
    """Records with one action on each local day (UTC noon, so the Tashkent day is the same)."""
    field = {"reviews": ("reviewed_at", {"grade": 2}), "readings": ("read_at", {"duration_ms": 60000}),
             "tests": ("taken_at", {"total": 5, "correct": 4}), "words": ("created_at", {"status": "learning"})}[kind]
    return {kind: [{field[0]: f"{d}T07:00:00Z", **field[1]} for d in local_days]}


def _streak(records: dict, today: str) -> dict:
    from datetime import date
    return streaks(days(records, TASHKENT), date.fromisoformat(today))


def test_streak_ends_today_when_today_is_active():
    s = _streak(_on("2026-11-19", "2026-11-20", "2026-11-21"), "2026-11-21")
    assert s == {"current": 3, "longest": 3, "today_active": True}


def test_streak_still_counts_yesterday_while_today_is_not_active_yet():
    s = _streak(_on("2026-11-19", "2026-11-20"), "2026-11-21")
    assert s == {"current": 2, "longest": 2, "today_active": False}


def test_streak_is_broken_by_a_missed_day():
    s = _streak(_on("2026-11-01", "2026-11-02", "2026-11-03", "2026-11-04", "2026-11-20"), "2026-11-22")
    assert s == {"current": 0, "longest": 4, "today_active": False}


def test_streak_counts_every_kind_of_activity_and_ignores_due_cards():
    records = {**_on("2026-11-19", kind="readings"), **_on("2026-11-20", kind="tests"), **_on("2026-11-21", kind="words"),
               "cards": [{"due_at": "2026-11-18T07:00:00Z", "interval_days": 3, "last_review_at": "2026-11-15T07:00:00Z"}]}
    assert _streak(records, "2026-11-21")["current"] == 3


def test_streak_ignores_days_after_today():
    assert _streak(_on("2026-11-22", "2026-11-23"), "2026-11-21") == {"current": 0, "longest": 0, "today_active": False}


def test_no_history_has_no_streak():
    assert summary({}, NOW, TASHKENT)["streak"] == {"current": 0, "longest": 0, "today_active": False}


def test_summary_streak_uses_local_days():
    # 20:00 UTC on the 20th is already the 21st in Tashkent.
    s = summary({"reviews": [{"reviewed_at": "2026-11-20T20:00:00Z", "grade": 2},
                             {"reviewed_at": "2026-11-20T07:00:00Z", "grade": 2}]}, NOW, TASHKENT)
    assert s["streak"] == {"current": 2, "longest": 2, "today_active": True}


def test_goal_counts_todays_reviews():
    assert goal({"reviews": 3}, 20) == {"target": 20, "done": 3, "remaining": 17, "reached": False}
    assert goal({"reviews": 25}, 20) == {"target": 20, "done": 25, "remaining": 0, "reached": True}
    with pytest.raises(ValueError):
        goal({"reviews": 0}, 4)


def test_summary_has_a_goal_only_when_a_target_is_given():
    assert "goal" not in summary(records(), NOW, TASHKENT)
    assert summary(records(), NOW, TASHKENT, 5)["goal"] == {"target": 5, "done": 3, "remaining": 2, "reached": False}


def test_last_7_days_mark_goal_active_and_empty_days():
    reviews = [{"reviewed_at": "2026-11-21T07:00:00Z", "grade": 2}] * 5 + [{"reviewed_at": "2026-11-19T07:00:00Z", "grade": 2}]
    records = {"reviews": reviews, **_on("2026-11-16", kind="words")}
    week = summary(records, NOW, TASHKENT, 5)["last_7_days"]
    assert [d["day"] for d in week] == [f"2026-11-{n}" for n in range(15, 22)]
    assert [d["state"] for d in week] == ["empty", "active", "empty", "empty", "active", "empty", "goal"]


def test_last_7_days_without_a_target_has_no_goal_days():
    week = summary(records(), NOW, TASHKENT)["last_7_days"]
    assert {d["state"] for d in week} <= {"active", "empty"} and week[-1]["state"] == "active"


def test_activity_lists_the_last_days_oldest_first():
    out = activity(records(), NOW, 7, TASHKENT)
    assert [d["day"] for d in out] == [f"2026-11-{n}" for n in range(15, 22)]
    today = out[-1]
    assert today["reviews"] == 3 and today["test_answers"] == 10 and today["words_added"] == 1
    assert today["actions"] == 3 + 10 + 0 + 1 and today["active"] is True
    reading_day = out[4]
    assert reading_day["day"] == "2026-11-19" and reading_day["actions"] == 1 and reading_day["reading_minutes"] == 10
    assert today["level"] == 2 and reading_day["level"] == 1
    assert out[0] == {"day": "2026-11-15", "reviews": 0, "reviews_right": 0, "readings": 0, "reading_minutes": 0,
                      "tests": 0, "test_answers": 0, "test_right": 0, "words_added": 0, "due": 0,
                      "actions": 0, "level": 0, "active": False}


@pytest.mark.parametrize(("count", "level"), [(0, 0), (1, 1), (9, 1), (10, 2), (24, 2), (25, 3), (49, 3), (50, 4), (500, 4)])
def test_heat_levels_follow_the_documented_ranges(count, level):
    assert heat_level(count) == level


def test_activity_covers_a_year_without_history():
    out = activity({}, NOW, 371, TASHKENT)
    assert len(out) == 371 and out[-1]["day"] == "2026-11-21" and out[0]["day"] == "2025-11-16"
    assert not any(d["active"] for d in out)


def test_ops_validate():
    assert dispatch("stats", {"records": records(), "now": NOW, "offset_minutes": TASHKENT})["cards"]["total"] == 3
    assert len(dispatch("calendar", {"records": {}, "year": 2026, "month": 11, "offset_minutes": 0})) == 30
    with pytest.raises(BridgeError):
        dispatch("stats", {"records": {"reviews": [{"grade": 2}]}, "now": NOW})
    with pytest.raises(BridgeError):
        dispatch("calendar", {"records": {}, "year": 2026, "month": 13})
    assert dispatch("stats", {"records": {}, "now": NOW, "daily_goal": 20})["goal"]["remaining"] == 20
    for bad in (4, 201, "20", True, 12.5):
        with pytest.raises(BridgeError):
            dispatch("stats", {"records": {}, "now": NOW, "daily_goal": bad})
