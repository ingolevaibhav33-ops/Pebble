from __future__ import annotations

from pathlib import Path

import pytest

from app.llm_provider import MockAgentProvider
from app.store import StateStore
from app.tools import PebbleToolbox


def make_toolbox(tmp_path: Path) -> tuple[PebbleToolbox, StateStore]:
    store = StateStore(file_path=tmp_path / "tools_state.json")
    toolbox = PebbleToolbox(store=store, provider=MockAgentProvider())
    return toolbox, store


def test_decompose_goal_returns_short_micro_steps(tmp_path: Path) -> None:
    toolbox, store = make_toolbox(tmp_path)

    out = toolbox.decompose_goal(
        goal_title="Write a weekly project update",
        energy_level="low",
        time_budget_min=15,
    )

    assert len(out.steps) >= 2
    assert all(1 <= step.estimated_minutes <= 5 for step in out.steps)
    assert out.steps[0].status == "active"
    assert sum(s.estimated_minutes for s in out.steps) <= 15

    state = store.get_state()
    assert state.goal_title == "Write a weekly project update"
    assert state.trace[0].tool_name == "decompose_goal"


def test_adjust_step_friction_splits_without_losing_context(tmp_path: Path) -> None:
    toolbox, store = make_toolbox(tmp_path)
    out = toolbox.decompose_goal(
        goal_title="Fix the login bug",
        energy_level="medium",
        time_budget_min=25,
    )
    original_titles = [s.title for s in out.steps]
    target_step = out.steps[1]

    adjusted = toolbox.adjust_step_friction(
        step_id=target_step.id,
        blocker_reason="Unclear where the session token is checked",
    )

    assert len(adjusted.adjusted_steps) == 2
    assert adjusted.reassurance

    updated_steps = store.get_state().steps
    # Original first and later steps remain intact around the split step
    assert updated_steps[0].title == original_titles[0]
    assert updated_steps[-1].title == original_titles[-1]
    assert len(updated_steps) == len(original_titles) + 1
    assert store.get_state().trace[0].tool_name == "adjust_step_friction"


def test_reschedule_no_guilt_supports_tomorrow_and_parking_lot(tmp_path: Path) -> None:
    toolbox, store = make_toolbox(tmp_path)
    out = toolbox.decompose_goal(
        goal_title="Organize kitchen",
        energy_level="medium",
        time_budget_min=20,
    )
    step_a, step_b = out.steps[0], out.steps[1]

    res_tomorrow = toolbox.reschedule_no_guilt([step_a.id], target_bucket="tomorrow")
    assert res_tomorrow.moved_items[0].target_bucket == "tomorrow"

    res_parking = toolbox.reschedule_no_guilt([step_b.id], target_bucket="parking_lot")
    assert res_parking.moved_items[0].target_bucket == "parking_lot"

    state = store.get_state()
    assert len(state.no_guilt_queue) == 2
    assert {item.target_bucket for item in state.no_guilt_queue} == {
        "tomorrow",
        "parking_lot",
    }
    assert state.steps[0].status == "rescheduled"
    assert state.steps[1].status == "rescheduled"
    # Remaining pending step automatically becomes active
    assert state.steps[2].status == "active"


def test_log_step_completion_and_set_companion_state(tmp_path: Path) -> None:
    toolbox, store = make_toolbox(tmp_path)
    out = toolbox.decompose_goal("Clean my desk", energy_level="medium", time_budget_min=20)
    first_id = out.steps[0].id

    completion = toolbox.log_step_completion(step_id=first_id, actual_minutes=3)
    assert completion.completed_step.status == "completed"
    assert completion.completed_step.actual_minutes == 3
    assert completion.remaining_count == len(out.steps) - 1

    companion_out = toolbox.set_companion_state(
        state="cheering",
        caption=completion.celebration_message,
    )
    assert companion_out.companion.state == "cheering"
    assert store.get_state().companion.state == "cheering"

    with pytest.raises(KeyError):
        toolbox.log_step_completion(step_id="missing_step")
