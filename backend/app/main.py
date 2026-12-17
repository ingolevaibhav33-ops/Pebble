from __future__ import annotations

from pathlib import Path

from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware

from app.llm_provider import AgentProvider, get_provider_from_env
from app.schemas import (
    ActionResponse,
    AdjustStepRequest,
    CompleteStepRequest,
    CreateGoalRequest,
    HealthResponse,
    PebbleState,
    RescheduleStepsRequest,
    TraceResponse,
)
from app.store import StateStore
from app.tools import PebbleToolbox


def create_app(
    state_path: Path | None = None,
    provider: AgentProvider | None = None,
) -> FastAPI:
    app = FastAPI(
        title="PebblePal API",
        version="0.1.0",
        description="Gentle focus & micro-task companion agentic backend.",
    )

    app.add_middleware(
        CORSMiddleware,
        allow_origins=[
            "http://localhost:5173",
            "http://127.0.0.1:5173",
        ],
        allow_credentials=True,
        allow_methods=["*"],
        allow_headers=["*"],
    )

    store = StateStore(file_path=state_path)
    active_provider = provider or get_provider_from_env()
    toolbox = PebbleToolbox(store=store, provider=active_provider)

    @app.get("/api/health", response_model=HealthResponse)
    def health() -> HealthResponse:
        return HealthResponse(
            status="ok",
            provider=active_provider.name,
            persistence_path=store.persistence_path,
        )

    @app.get("/api/state", response_model=PebbleState)
    def get_state() -> PebbleState:
        return store.get_state()

    @app.post("/api/goals", response_model=ActionResponse)
    def create_goal(req: CreateGoalRequest) -> ActionResponse:
        toolbox.set_companion_state(
            "planning",
            f"Breaking '{req.goal_title}' into gentle, low-friction steps...",
        )
        result = toolbox.decompose_goal(
            goal_title=req.goal_title,
            energy_level=req.energy_level,
            time_budget_min=req.time_budget_min,
        )
        toolbox.set_companion_state("focusing", result.encouragement)
        return ActionResponse(
            state=store.get_state(),
            message=result.encouragement,
        )

    @app.post("/api/steps/{step_id}/adjust", response_model=ActionResponse)
    def adjust_step(step_id: str, req: AdjustStepRequest) -> ActionResponse:
        try:
            result = toolbox.adjust_step_friction(
                step_id=step_id,
                blocker_reason=req.blocker_reason,
            )
        except KeyError as exc:
            raise HTTPException(status_code=404, detail=str(exc)) from exc

        toolbox.set_companion_state("focusing", result.reassurance)
        return ActionResponse(
            state=store.get_state(),
            message=result.reassurance,
        )

    @app.post("/api/steps/{step_id}/complete", response_model=ActionResponse)
    def complete_step(step_id: str, req: CompleteStepRequest) -> ActionResponse:
        try:
            result = toolbox.log_step_completion(
                step_id=step_id,
                actual_minutes=req.actual_minutes,
            )
        except KeyError as exc:
            raise HTTPException(status_code=404, detail=str(exc)) from exc

        toolbox.set_companion_state("cheering", result.celebration_message)
        return ActionResponse(
            state=store.get_state(),
            message=result.celebration_message,
        )

    @app.post("/api/steps/reschedule", response_model=ActionResponse)
    def reschedule_steps(req: RescheduleStepsRequest) -> ActionResponse:
        try:
            result = toolbox.reschedule_no_guilt(
                step_ids=req.step_ids,
                target_bucket=req.target_bucket,
            )
        except KeyError as exc:
            raise HTTPException(status_code=404, detail=str(exc)) from exc

        toolbox.set_companion_state("resting", result.kind_note)
        return ActionResponse(
            state=store.get_state(),
            message=result.kind_note,
        )

    @app.get("/api/trace", response_model=TraceResponse)
    def get_trace() -> TraceResponse:
        entries = store.get_state().trace
        return TraceResponse(count=len(entries), entries=entries)

    @app.post("/api/reset", response_model=PebbleState)
    def reset_state() -> PebbleState:
        return store.reset()

    return app


app = create_app()
