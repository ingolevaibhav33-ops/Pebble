from __future__ import annotations

import json
import os
from typing import Protocol

import httpx

from app.schemas import EnergyLevel, MicroStep, RescheduleBucket


class AgentProvider(Protocol):
    name: str

    def generate_decomposition(
        self,
        goal_title: str,
        energy_level: EnergyLevel,
        time_budget_min: int,
    ) -> tuple[list[MicroStep], str]: ...

    def generate_friction_adjustment(
        self,
        step: MicroStep,
        blocker_reason: str,
    ) -> tuple[list[MicroStep], str]: ...

    def generate_celebration(
        self,
        completed_step: MicroStep,
        remaining_count: int,
    ) -> str: ...

    def generate_reschedule_note(
        self,
        step_titles: list[str],
        target_bucket: RescheduleBucket,
    ) -> str: ...


class MockAgentProvider:
    """Zero-config local mock provider calibrated to energy and time budget."""

    name = "mock"

    def generate_decomposition(
        self,
        goal_title: str,
        energy_level: EnergyLevel,
        time_budget_min: int,
    ) -> tuple[list[MicroStep], str]:
        lower = goal_title.lower()
        max_step_min = 4 if energy_level == "low" else (8 if energy_level == "medium" else 12)
        friction = "ultra_low" if energy_level == "low" else "low"

        if any(k in lower for k in ("clean", "desk", "room", "tidy", "kitchen")):
            raw_steps = [
                ("Pick up 5 obvious items", 3, "Just five things—no sorting required."),
                ("Clear one small surface corner", 5, "A tiny clear patch makes the room feel lighter."),
                ("Gather loose papers into one neat pile", 4, "Gather now, file another day."),
                ("Quick 3-minute wipe of the main spot", 3, "Stop as soon as the 3 minutes end."),
            ]
            encouragement = "We don't have to clean everything at once—just a little breathing room."
        elif any(k in lower for k in ("write", "email", "doc", "report", "essay", "draft")):
            raw_steps = [
                ("Open the doc and type a rough working title", 2, "It can be messy—just break the blank page."),
                ("Jot 3 quick bullet points", 4, "Fragments and typos are completely welcome."),
                ("Expand just the first bullet into 3 sentences", 6, "Write like you're explaining it to a friend."),
                ("Skim once and fix only one rough spot", 4, "Momentum matters more than polish right now."),
            ]
            encouragement = "Blank pages are the hardest part. Let's start with tiny, messy drafts."
        elif any(k in lower for k in ("code", "bug", "api", "feature", "test", "build")):
            raw_steps = [
                ("Open the entry file and read the first function", 4, "No need to trace the whole repo yet."),
                ("Write a 1-line check for what 'working' means", 4, "One clear expectation keeps scope tiny."),
                ("Make the smallest possible first edit", 7, "Keep it small enough to test in 2 minutes."),
                ("Run the check and note what changed", 4, "Even a helpful error message is real progress."),
            ]
            encouragement = "Big technical tasks shrink fast once we isolate the first small experiment."
        else:
            clean_title = goal_title.strip().rstrip(".?!")
            raw_steps = [
                (f"Set up your space for '{clean_title}'", 3, "Getting to the starting line counts as a step."),
                ("Do the smallest 4-minute warm-up piece", 4, "Pick the easiest corner first."),
                ("Work on the core piece for one short block", 7, "Pause and check in when the timer ends."),
                ("Leave a 1-line bookmark for next time", 2, "A gentle landing makes returning effortless."),
            ]
            encouragement = "I broke this into calm, low-friction pebbles. We can soften any step anytime."

        steps: list[MicroStep] = []
        running_min = 0
        for idx, (title, est, nudge) in enumerate(raw_steps):
            capped = min(est, max_step_min)
            if running_min + capped > time_budget_min and steps:
                break
            running_min += capped
            steps.append(
                MicroStep(
                    title=title,
                    estimated_minutes=capped,
                    tiny_nudge=nudge,
                    friction_level=friction,
                    status="active" if idx == 0 else "pending",
                )
            )

        return steps, encouragement

    def generate_friction_adjustment(
        self,
        step: MicroStep,
        blocker_reason: str,
    ) -> tuple[list[MicroStep], str]:
        reason_lower = blocker_reason.lower()
        half_a = max(2, step.estimated_minutes // 2)
        half_b = max(2, step.estimated_minutes - half_a)

        if any(k in reason_lower for k in ("tired", "low", "overwhelm", "big", "heavy")):
            adjusted = [
                MicroStep(
                    title=f"Tiny warm-up: {step.title} (just 2 minutes)",
                    estimated_minutes=min(2, half_a),
                    tiny_nudge="You have full permission to stop right after this 2-minute start.",
                    friction_level="ultra_low",
                    status=step.status,
                ),
                MicroStep(
                    title=f"Continue gently: finish '{step.title}'",
                    estimated_minutes=half_b,
                    tiny_nudge="Only if your energy still feels okay.",
                    friction_level="low",
                    status="pending",
                ),
            ]
            reassurance = "Let's lower the bar—a 2-minute warm-up is more than enough."
        elif any(k in reason_lower for k in ("unclear", "confus", "don't know", "stuck")):
            adjusted = [
                MicroStep(
                    title=f"Write 1 question about '{step.title}'",
                    estimated_minutes=2,
                    tiny_nudge="Naming the exact unknown shrinks the fog.",
                    friction_level="ultra_low",
                    status=step.status,
                ),
                MicroStep(
                    title=f"Do the smallest clear piece of '{step.title}'",
                    estimated_minutes=max(3, half_b),
                    tiny_nudge="Ignore the unclear part until you have momentum.",
                    friction_level="low",
                    status="pending",
                ),
            ]
            reassurance = "When something feels foggy, we just clear one tiny question first."
        else:
            adjusted = [
                MicroStep(
                    title=f"Softened start: {step.title}",
                    estimated_minutes=half_a,
                    tiny_nudge=f"Adjusted for: {blocker_reason}",
                    friction_level="ultra_low",
                    status=step.status,
                ),
                MicroStep(
                    title=f"Second half: {step.title}",
                    estimated_minutes=half_b,
                    tiny_nudge="Take a breath between halves.",
                    friction_level="low",
                    status="pending",
                ),
            ]
            reassurance = "No pressure at all—I split that step into softer, easier pieces."

        return adjusted, reassurance

    def generate_celebration(
        self,
        completed_step: MicroStep,
        remaining_count: int,
    ) -> str:
        if remaining_count == 0:
            return f"Yay! You finished '{completed_step.title}' and wrapped up the whole session!"
        if remaining_count == 1:
            return f"Lovely! '{completed_step.title}' is done—just one tiny pebble left."
        return f"Smoothly done! '{completed_step.title}' is complete ({remaining_count} gentle steps left)."

    def generate_reschedule_note(
        self,
        step_titles: list[str],
        target_bucket: RescheduleBucket,
    ) -> str:
        bucket_label = target_bucket.replace("_", " ")
        count = len(step_titles)
        noun = "step" if count == 1 else "steps"
        return (
            f"Zero guilt—I tucked {count} {noun} safely into '{bucket_label}'. "
            "Listening to your energy is part of pacing yourself."
        )


class OpenAICompatibleProvider:
    """Optional OpenAI-compatible provider with automatic fallback to MockAgentProvider."""

    name = "openai-compatible"

    def __init__(self, api_key: str, base_url: str, model: str) -> None:
        self._api_key = api_key
        self._base_url = base_url.rstrip("/")
        self._model = model
        self._fallback = MockAgentProvider()

    def _chat_json(self, prompt: str) -> dict | None:
        try:
            with httpx.Client(timeout=15.0) as client:
                resp = client.post(
                    f"{self._base_url}/chat/completions",
                    headers={"Authorization": f"Bearer {self._api_key}"},
                    json={
                        "model": self._model,
                        "temperature": 0.5,
                        "response_format": {"type": "json_object"},
                        "messages": [
                            {
                                "role": "system",
                                "content": "You are PebblePal, a gentle, zero-guilt focus companion. Return valid JSON only.",
                            },
                            {"role": "user", "content": prompt},
                        ],
                    },
                )
                resp.raise_for_status()
                content = resp.json()["choices"][0]["message"]["content"]
                return json.loads(content)
        except Exception:
            return None

    def generate_decomposition(
        self,
        goal_title: str,
        energy_level: EnergyLevel,
        time_budget_min: int,
    ) -> tuple[list[MicroStep], str]:
        data = self._chat_json(
            f"Decompose goal '{goal_title}' for energy='{energy_level}', budget={time_budget_min}m. "
            "Return JSON: {encouragement: str, steps: [{title, estimated_minutes, tiny_nudge}]}"
        )
        if not data or not isinstance(data.get("steps"), list):
            return self._fallback.generate_decomposition(goal_title, energy_level, time_budget_min)

        steps: list[MicroStep] = []
        for idx, item in enumerate(data["steps"][:6]):
            steps.append(
                MicroStep(
                    title=str(item.get("title", "Tiny step")),
                    estimated_minutes=max(1, min(30, int(item.get("estimated_minutes", 5)))),
                    tiny_nudge=item.get("tiny_nudge"),
                    status="active" if idx == 0 else "pending",
                )
            )
        return steps, str(data.get("encouragement", "Let's take this one small pebble at a time."))

    def generate_friction_adjustment(
        self,
        step: MicroStep,
        blocker_reason: str,
    ) -> tuple[list[MicroStep], str]:
        return self._fallback.generate_friction_adjustment(step, blocker_reason)

    def generate_celebration(
        self,
        completed_step: MicroStep,
        remaining_count: int,
    ) -> str:
        return self._fallback.generate_celebration(completed_step, remaining_count)

    def generate_reschedule_note(
        self,
        step_titles: list[str],
        target_bucket: RescheduleBucket,
    ) -> str:
        return self._fallback.generate_reschedule_note(step_titles, target_bucket)


def get_provider_from_env() -> AgentProvider:
    mode = os.getenv("PEBBLE_LLM_PROVIDER", "mock").lower()
    api_key = os.getenv("PEBBLE_API_KEY", "").strip()
    if mode == "openai" and api_key:
        base_url = os.getenv("PEBBLE_API_BASE_URL", "https://api.openai.com/v1")
        model = os.getenv("PEBBLE_MODEL", "gpt-4o-mini")
        return OpenAICompatibleProvider(api_key=api_key, base_url=base_url, model=model)
    return MockAgentProvider()
