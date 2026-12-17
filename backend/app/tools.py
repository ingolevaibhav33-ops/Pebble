from __future__ import annotations

import time
from typing import Any

from app.llm_provider import AgentProvider
from app.schemas import (
    AdjustStepFrictionInput,
    AdjustStepFrictionOutput,
    CompanionState,
    CompanionStatus,
    DecomposeGoalInput,
    DecomposeGoalOutput,
    LogStepCompletionInput,
    LogStepCompletionOutput,
    MicroStep,
    PebbleState,
    RescheduledItem,
    RescheduleNoGuiltInput,
    RescheduleNoGuiltOutput,
    SetCompanionStateInput,
    SetCompanionStateOutput,
    ToolTraceEntry,
    utc_now_iso,
)
from app.store import StateStore


class PebbleToolbox:
    """Executes typed agent tools, updates StateStore, and records action trace."""

    def __init__(self, store: StateStore, provider: AgentProvider) -> None:
        self._store = store
        self._provider = provider

    def _record(
        self,
        tool_name: str,
        arguments: dict[str, Any],
        result: dict[str, Any],
        started: float,
    ) -> None:
        duration_ms = int((time.perf_counter() - started) * 1000)
        self._store.append_trace(
            ToolTraceEntry(
                tool_name=tool_name,
                arguments=arguments,
                result=result,
                provider=self._provider.name,
                duration_ms=duration_ms,
            )
        )

    def decompose_goal(
        self,
        goal_title: str,
        energy_level: str = "medium",
        time_budget_min: int = 25,
    ) -> DecomposeGoalOutput:
        started = time.perf_counter()
        payload = DecomposeGoalInput(
            goal_title=goal_title,
            energy_level=energy_level,  # type: ignore[arg-type]
            time_budget_min=time_budget_min,
        )
        steps, encouragement = self._provider.generate_decomposition(
            payload.goal_title,
            payload.energy_level,
            payload.time_budget_min,
        )

        def _apply(state: PebbleState) -> None:
            state.goal_title = payload.goal_title
            state.energy_level = payload.energy_level
            state.time_budget_min = payload.time_budget_min
            state.steps = steps

        self._store.mutate(_apply)
        output = DecomposeGoalOutput(
            goal_title=payload.goal_title,
            steps=steps,
            encouragement=encouragement,
        )
        self._record(
            "decompose_goal",
            payload.model_dump(mode="json"),
            {"step_count": len(steps), "encouragement": encouragement},
            started,
        )
        return output

    def adjust_step_friction(
        self,
        step_id: str,
        blocker_reason: str,
    ) -> AdjustStepFrictionOutput:
        started = time.perf_counter()
        payload = AdjustStepFrictionInput(
            step_id=step_id,
            blocker_reason=blocker_reason,
        )
        current_state = self._store.get_state()
        target_idx = next(
            (i for i, s in enumerate(current_state.steps) if s.id == payload.step_id),
            None,
        )
        if target_idx is None:
            raise KeyError(f"Step '{payload.step_id}' not found")

        target_step = current_state.steps[target_idx]
        adjusted_steps, reassurance = self._provider.generate_friction_adjustment(
            target_step,
            payload.blocker_reason,
        )

        def _apply(state: PebbleState) -> None:
            idx = next(
                (i for i, s in enumerate(state.steps) if s.id == payload.step_id),
                None,
            )
            if idx is not None:
                state.steps = (
                    state.steps[:idx] + adjusted_steps + state.steps[idx + 1 :]
                )

        self._store.mutate(_apply)
        output = AdjustStepFrictionOutput(
            adjusted_steps=adjusted_steps,
            reassurance=reassurance,
        )
        self._record(
            "adjust_step_friction",
            payload.model_dump(mode="json"),
            {"new_step_count": len(adjusted_steps), "reassurance": reassurance},
            started,
        )
        return output

    def reschedule_no_guilt(
        self,
        step_ids: list[str],
        target_bucket: str = "tomorrow",
    ) -> RescheduleNoGuiltOutput:
        started = time.perf_counter()
        payload = RescheduleNoGuiltInput(
            step_ids=step_ids,
            target_bucket=target_bucket,  # type: ignore[arg-type]
        )
        current_state = self._store.get_state()
        matching = [s for s in current_state.steps if s.id in payload.step_ids]
        if not matching:
            raise KeyError("No matching steps found to reschedule")

        kind_note = self._provider.generate_reschedule_note(
            [s.title for s in matching],
            payload.target_bucket,
        )
        moved_items = [
            RescheduledItem(
                step_id=s.id,
                title=s.title,
                estimated_minutes=s.estimated_minutes,
                target_bucket=payload.target_bucket,
                kind_note=kind_note,
            )
            for s in matching
        ]

        def _apply(state: PebbleState) -> None:
            moved_ids = {s.id for s in matching}
            for step in state.steps:
                if step.id in moved_ids:
                    step.status = "rescheduled"
                    step.rescheduled_to = payload.target_bucket
            state.no_guilt_queue.extend(moved_items)
            if not any(s.status == "active" for s in state.steps):
                for step in state.steps:
                    if step.status == "pending":
                        step.status = "active"
                        break

        self._store.mutate(_apply)
        output = RescheduleNoGuiltOutput(
            moved_items=moved_items,
            kind_note=kind_note,
        )
        self._record(
            "reschedule_no_guilt",
            payload.model_dump(mode="json"),
            {"moved_count": len(moved_items), "kind_note": kind_note},
            started,
        )
        return output

    def log_step_completion(
        self,
        step_id: str,
        actual_minutes: int | None = None,
    ) -> LogStepCompletionOutput:
        started = time.perf_counter()
        payload = LogStepCompletionInput(
            step_id=step_id,
            actual_minutes=actual_minutes,
        )
        completed_holder: list[MicroStep] = []
        remaining_holder: list[int] = [0]

        def _apply(state: PebbleState) -> None:
            found: MicroStep | None = None
            for step in state.steps:
                if step.id == payload.step_id:
                    step.status = "completed"
                    step.actual_minutes = payload.actual_minutes
                    step.completed_at = utc_now_iso()
                    found = step.model_copy(deep=True)
                    break
            if found is None:
                raise KeyError(f"Step '{payload.step_id}' not found")

            if not any(s.status == "active" for s in state.steps):
                for step in state.steps:
                    if step.status == "pending":
                        step.status = "active"
                        break

            remaining = sum(
                1 for s in state.steps if s.status in ("pending", "active")
            )
            completed_holder.append(found)
            remaining_holder[0] = remaining

        self._store.mutate(_apply)
        completed_step = completed_holder[0]
        remaining_count = remaining_holder[0]
        celebration = self._provider.generate_celebration(
            completed_step,
            remaining_count,
        )
        output = LogStepCompletionOutput(
            completed_step=completed_step,
            remaining_count=remaining_count,
            celebration_message=celebration,
        )
        self._record(
            "log_step_completion",
            payload.model_dump(mode="json"),
            {
                "completed_title": completed_step.title,
                "remaining_count": remaining_count,
                "celebration_message": celebration,
            },
            started,
        )
        return output

    def set_companion_state(
        self,
        state: CompanionState,
        caption: str,
    ) -> SetCompanionStateOutput:
        started = time.perf_counter()
        payload = SetCompanionStateInput(state=state, caption=caption)
        companion = CompanionStatus(state=payload.state, caption=payload.caption)

        def _apply(pebble_state: PebbleState) -> None:
            pebble_state.companion = companion

        self._store.mutate(_apply)
        output = SetCompanionStateOutput(companion=companion)
        self._record(
            "set_companion_state",
            payload.model_dump(mode="json"),
            {"state": companion.state, "caption": companion.caption},
            started,
        )
        return output
