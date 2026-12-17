export type CompanionState =
  | 'idle'
  | 'thinking'
  | 'planning'
  | 'focusing'
  | 'cheering'
  | 'resting';

export type EnergyLevel = 'low' | 'medium' | 'high';

export type RescheduleBucket =
  | 'later_today'
  | 'tomorrow'
  | 'parking_lot'
  | 'someday_gentle';

export type StepStatus = 'pending' | 'active' | 'completed' | 'rescheduled';

export interface MicroStep {
  id: string;
  title: string;
  estimated_minutes: number;
  tiny_nudge: string | null;
  friction_level: 'ultra_low' | 'low' | 'moderate';
  status: StepStatus;
  actual_minutes: number | null;
  rescheduled_to: RescheduleBucket | null;
  completed_at: string | null;
}

export interface RescheduledItem {
  step_id: string;
  title: string;
  estimated_minutes: number;
  target_bucket: RescheduleBucket;
  kind_note: string;
  rescheduled_at: string;
}

export interface CompanionStatus {
  state: CompanionState;
  caption: string;
  updated_at: string;
}

export interface ToolTraceEntry {
  id: string;
  timestamp: string;
  tool_name: string;
  arguments: Record<string, unknown>;
  result: Record<string, unknown>;
  provider: string;
  duration_ms: number;
}

export interface PebbleState {
  goal_title: string | null;
  energy_level: EnergyLevel;
  time_budget_min: number;
  steps: MicroStep[];
  no_guilt_queue: RescheduledItem[];
  companion: CompanionStatus;
  trace: ToolTraceEntry[];
}

export interface ActionResponse {
  state: PebbleState;
  message: string;
}

export interface TraceResponse {
  count: number;
  entries: ToolTraceEntry[];
}

async function requestJson<T>(url: string, init?: RequestInit): Promise<T> {
  const response = await fetch(url, {
    headers: {
      'Content-Type': 'application/json',
      ...(init?.headers ?? {}),
    },
    ...init,
  });

  if (!response.ok) {
    let detail = `Request failed (${response.status})`;
    try {
      const err = (await response.json()) as { detail?: string };
      if (err.detail) detail = err.detail;
    } catch {
      // ignore non-JSON error body
    }
    throw new Error(detail);
  }

  return (await response.json()) as T;
}

export const pebbleApi = {
  fetchState: () => requestJson<PebbleState>('/api/state'),

  createGoal: (
    goal_title: string,
    energy_level: EnergyLevel,
    time_budget_min: number,
  ) =>
    requestJson<ActionResponse>('/api/goals', {
      method: 'POST',
      body: JSON.stringify({ goal_title, energy_level, time_budget_min }),
    }),

  adjustStep: (step_id: string, blocker_reason: string) =>
    requestJson<ActionResponse>(
      `/api/steps/${encodeURIComponent(step_id)}/adjust`,
      {
        method: 'POST',
        body: JSON.stringify({ blocker_reason }),
      },
    ),

  completeStep: (step_id: string, actual_minutes: number | null) =>
    requestJson<ActionResponse>(
      `/api/steps/${encodeURIComponent(step_id)}/complete`,
      {
        method: 'POST',
        body: JSON.stringify({ actual_minutes }),
      },
    ),

  rescheduleSteps: (step_ids: string[], target_bucket: RescheduleBucket) =>
    requestJson<ActionResponse>('/api/steps/reschedule', {
      method: 'POST',
      body: JSON.stringify({ step_ids, target_bucket }),
    }),

  fetchTrace: () => requestJson<TraceResponse>('/api/trace'),

  resetSession: () =>
    requestJson<PebbleState>('/api/reset', {
      method: 'POST',
    }),
};

export function describeTraceEntry(entry: ToolTraceEntry): string {
  const args = entry.arguments;
  const result = entry.result;

  switch (entry.tool_name) {
    case 'decompose_goal': {
      const count = result.step_count ?? 'a few';
      const goal = String(args.goal_title ?? 'your goal');
      const energy = String(args.energy_level ?? 'medium');
      return `Broke "${goal}" into ${count} gentle micro-steps tuned for ${energy} energy.`;
    }
    case 'adjust_step_friction': {
      const reason = String(args.blocker_reason ?? 'feeling stuck');
      return `Softened and split a heavy step because: "${reason}".`;
    }
    case 'reschedule_no_guilt': {
      const count = Number(result.moved_count ?? 1);
      const bucket = String(args.target_bucket ?? 'tomorrow').replace('_', ' ');
      return `Moved ${count} unfinished ${count === 1 ? 'step' : 'steps'} to "${bucket}" with zero guilt.`;
    }
    case 'log_step_completion': {
      const title = String(result.completed_title ?? 'a micro-step');
      const left = Number(result.remaining_count ?? 0);
      return `Logged completion of "${title}" (${left} ${left === 1 ? 'step' : 'steps'} remaining).`;
    }
    case 'set_companion_state': {
      const state = String(args.state ?? 'idle');
      const caption = String(args.caption ?? '');
      return `Updated Pebble to "${state}" — "${caption}"`;
    }
    default:
      return `Executed ${entry.tool_name}.`;
  }
}
