from __future__ import annotations

import json
from pathlib import Path
from threading import RLock
from typing import Callable

from app.schemas import PebbleState, ToolTraceEntry


DEFAULT_STATE_PATH = Path(__file__).resolve().parent.parent / "data" / "state.json"


class StateStore:
    """Thread-safe in-memory state store with atomic JSON file persistence."""

    def __init__(self, file_path: Path | None = None) -> None:
        self._path = file_path or DEFAULT_STATE_PATH
        self._lock = RLock()
        self._state = self._load_or_init()

    @property
    def persistence_path(self) -> str:
        return str(self._path)

    def _load_or_init(self) -> PebbleState:
        if self._path.exists():
            try:
                raw = self._path.read_text(encoding="utf-8")
                return PebbleState.model_validate_json(raw)
            except (OSError, ValueError):
                pass
        state = PebbleState()
        self._flush(state)
        return state

    def _flush(self, state: PebbleState) -> None:
        self._path.parent.mkdir(parents=True, exist_ok=True)
        tmp_path = self._path.with_suffix(".tmp")
        tmp_path.write_text(
            json.dumps(state.model_dump(mode="json"), indent=2),
            encoding="utf-8",
        )
        tmp_path.replace(self._path)

    def get_state(self) -> PebbleState:
        with self._lock:
            return self._state.model_copy(deep=True)

    def mutate(self, mutator: Callable[[PebbleState], None]) -> PebbleState:
        with self._lock:
            working = self._state.model_copy(deep=True)
            mutator(working)
            self._state = working
            self._flush(self._state)
            return self._state.model_copy(deep=True)

    def append_trace(self, entry: ToolTraceEntry) -> PebbleState:
        def _add(state: PebbleState) -> None:
            state.trace.insert(0, entry)
            if len(state.trace) > 100:
                state.trace = state.trace[:100]

        return self.mutate(_add)

    def reset(self) -> PebbleState:
        with self._lock:
            self._state = PebbleState()
            self._flush(self._state)
            return self._state.model_copy(deep=True)
