from __future__ import annotations

from datetime import datetime, timezone
from typing import Any, Literal
from uuid import uuid4

from pydantic import BaseModel, Field

CompanionState = Literal[
    "idle",
    "thinking",
    "planning",
    "focusing",
    "cheering",
    "resting",
]

EnergyLevel = Literal["low", "medium", "high"]
RescheduleBucket = Literal["later_today", "tomorrow", "parking_lot", "someday_gentle"]
StepStatus = Literal["pending", "active", "completed", "rescheduled"]


def utc_now_iso() -> str:
    return datetime.now(timezone.utc).isoformat()


def new_id(prefix: str) -> str:
    return f"{prefix}_{uuid4().hex[:8]}"


class MicroStep(BaseModel):
    id: str = Field(default_factory=lambda: new_id("step"))
    title: str = Field(..., min_length=1, max_length=240)
    estimated_minutes: int = Field(..., ge=1, le=60)
    tiny_nudge: str | None = None
    friction_level: Literal["ultra_low", "low", "moderate"] = "low"
    status: StepStatus = "pending"
    actual_minutes: int | None = Field(default=None, ge=0, le=240)
    rescheduled_to: RescheduleBucket | None = None
    completed_at: str | None = None


class RescheduledItem(BaseModel):
    step_id: str
    title: str
    estimated_minutes: int
    target_bucket: RescheduleBucket
    kind_note: str
    rescheduled_at: str = Field(default_factory=utc_now_iso)


class CompanionStatus(BaseModel):
    state: CompanionState = "idle"
    caption: str = (
        "Hi! I'm Pebble. Tell me one thing on your mind, and we'll break it into tiny steps."
    )
    updated_at: str = Field(default_factory=utc_now_iso)


class ToolTraceEntry(BaseModel):
    id: str = Field(default_factory=lambda: new_id("trace"))
    timestamp: str = Field(default_factory=utc_now_iso)
    tool_name: str
    arguments: dict[str, Any] = Field(default_factory=dict)
    result: dict[str, Any] = Field(default_factory=dict)
    provider: str = "mock"
    duration_ms: int = 0


class PebbleState(BaseModel):
    goal_title: str | None = None
    energy_level: EnergyLevel = "medium"
    time_budget_min: int = 25
    steps: list[MicroStep] = Field(default_factory=list)
    no_guilt_queue: list[RescheduledItem] = Field(default_factory=list)
    companion: CompanionStatus = Field(default_factory=CompanionStatus)
    trace: list[ToolTraceEntry] = Field(default_factory=list)


# ---------------------------------------------------------------------------
# Tool Input / Output Schemas
# ---------------------------------------------------------------------------


class DecomposeGoalInput(BaseModel):
    goal_title: str = Field(..., min_length=1, max_length=300)
    energy_level: EnergyLevel = "medium"
    time_budget_min: int = Field(default=25, ge=5, le=240)


class DecomposeGoalOutput(BaseModel):
    goal_title: str
    steps: list[MicroStep]
    encouragement: str


class AdjustStepFrictionInput(BaseModel):
    step_id: str = Field(..., min_length=1)
    blocker_reason: str = Field(..., min_length=1, max_length=300)


class AdjustStepFrictionOutput(BaseModel):
    adjusted_steps: list[MicroStep]
    reassurance: str


class RescheduleNoGuiltInput(BaseModel):
    step_ids: list[str] = Field(..., min_length=1)
    target_bucket: RescheduleBucket = "tomorrow"


class RescheduleNoGuiltOutput(BaseModel):
    moved_items: list[RescheduledItem]
    kind_note: str


class LogStepCompletionInput(BaseModel):
    step_id: str = Field(..., min_length=1)
    actual_minutes: int | None = Field(default=None, ge=0, le=240)


class LogStepCompletionOutput(BaseModel):
    completed_step: MicroStep
    remaining_count: int
    celebration_message: str


class SetCompanionStateInput(BaseModel):
    state: CompanionState
    caption: str = Field(..., min_length=1, max_length=320)


class SetCompanionStateOutput(BaseModel):
    companion: CompanionStatus


# ---------------------------------------------------------------------------
# REST Request / Response Models
# ---------------------------------------------------------------------------


class CreateGoalRequest(DecomposeGoalInput):
    pass


class AdjustStepRequest(BaseModel):
    blocker_reason: str = Field(..., min_length=1, max_length=300)


class CompleteStepRequest(BaseModel):
    actual_minutes: int | None = Field(default=None, ge=0, le=240)


class RescheduleStepsRequest(RescheduleNoGuiltInput):
    pass


class ActionResponse(BaseModel):
    state: PebbleState
    message: str


class TraceResponse(BaseModel):
    count: int
    entries: list[ToolTraceEntry]


class HealthResponse(BaseModel):
    status: Literal["ok"] = "ok"
    provider: str
    persistence_path: str
