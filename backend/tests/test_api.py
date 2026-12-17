from __future__ import annotations

from pathlib import Path

from fastapi.testclient import TestClient

from app.main import create_app
from app.store import StateStore


def make_client(tmp_path: Path) -> tuple[TestClient, Path]:
    state_file = tmp_path / "api_state.json"
    app = create_app(state_path=state_file)
    return TestClient(app), state_file


def test_health_state_and_reset_endpoints(tmp_path: Path) -> None:
    client, _ = make_client(tmp_path)

    health = client.get("/api/health")
    assert health.status_code == 200
    assert health.json()["status"] == "ok"
    assert health.json()["provider"] == "mock"

    initial = client.get("/api/state")
    assert initial.status_code == 200
    assert initial.json()["companion"]["state"] == "idle"
    assert initial.json()["steps"] == []

    client.post(
        "/api/goals",
        json={"goal_title": "Tidy desk", "energy_level": "low", "time_budget_min": 15},
    )
    reset_resp = client.post("/api/reset")
    assert reset_resp.status_code == 200
    assert reset_resp.json()["goal_title"] is None
    assert reset_resp.json()["steps"] == []


def test_goal_decomposition_updates_steps_companion_and_trace(tmp_path: Path) -> None:
    client, _ = make_client(tmp_path)

    resp = client.post(
        "/api/goals",
        json={
            "goal_title": "Clean my messy desk",
            "energy_level": "low",
            "time_budget_min": 15,
        },
    )
    assert resp.status_code == 200
    state = resp.json()["state"]
    assert state["goal_title"] == "Clean my messy desk"
    assert len(state["steps"]) >= 2
    assert all(s["estimated_minutes"] <= 5 for s in state["steps"])
    assert state["companion"]["state"] == "focusing"

    trace = client.get("/api/trace").json()
    tool_names = [e["tool_name"] for e in trace["entries"]]
    assert "decompose_goal" in tool_names
    assert "set_companion_state" in tool_names


def test_adjust_complete_reschedule_and_persistence(tmp_path: Path) -> None:
    client, state_file = make_client(tmp_path)

    goal_state = client.post(
        "/api/goals",
        json={
            "goal_title": "Write project update",
            "energy_level": "medium",
            "time_budget_min": 25,
        },
    ).json()["state"]

    first_id = goal_state["steps"][0]["id"]
    last_title = goal_state["steps"][-1]["title"]

    # Adjust step friction
    adj = client.post(
        f"/api/steps/{first_id}/adjust",
        json={"blocker_reason": "Feeling tired and overwhelmed"},
    )
    assert adj.status_code == 200
    adj_steps = adj.json()["state"]["steps"]
    assert len(adj_steps) == len(goal_state["steps"]) + 1
    assert adj_steps[-1]["title"] == last_title

    # Complete first softened step
    comp = client.post(
        f"/api/steps/{adj_steps[0]['id']}/complete",
        json={"actual_minutes": 2},
    )
    assert comp.status_code == 200
    comp_state = comp.json()["state"]
    assert comp_state["steps"][0]["status"] == "completed"
    assert comp_state["companion"]["state"] == "cheering"

    # Reschedule remaining steps to tomorrow and parking_lot
    step_tomorrow = comp_state["steps"][1]["id"]
    step_parking = comp_state["steps"][2]["id"]

    r1 = client.post(
        "/api/steps/reschedule",
        json={"step_ids": [step_tomorrow], "target_bucket": "tomorrow"},
    )
    assert r1.status_code == 200

    r2 = client.post(
        "/api/steps/reschedule",
        json={"step_ids": [step_parking], "target_bucket": "parking_lot"},
    )
    assert r2.status_code == 200
    final_state = r2.json()["state"]
    assert final_state["companion"]["state"] == "resting"
    buckets = [q["target_bucket"] for q in final_state["no_guilt_queue"]]
    assert buckets == ["tomorrow", "parking_lot"]

    # Verify every action appended a readable trace entry
    trace = client.get("/api/trace").json()
    assert trace["count"] >= 9
    for entry in trace["entries"]:
        assert entry["tool_name"]
        assert isinstance(entry["result"], dict)
        assert entry["timestamp"]

    # Verify JSON persistence on disk
    reloaded = StateStore(file_path=state_file).get_state()
    assert reloaded.goal_title == "Write project update"
    assert len(reloaded.no_guilt_queue) == 2


def test_not_found_errors_return_404(tmp_path: Path) -> None:
    client, _ = make_client(tmp_path)

    assert (
        client.post(
            "/api/steps/nonexistent/adjust",
            json={"blocker_reason": "stuck"},
        ).status_code
        == 404
    )
    assert (
        client.post(
            "/api/steps/nonexistent/complete",
            json={"actual_minutes": 1},
        ).status_code
        == 404
    )
    assert (
        client.post(
            "/api/steps/reschedule",
            json={"step_ids": ["nonexistent"], "target_bucket": "parking_lot"},
        ).status_code
        == 404
    )
