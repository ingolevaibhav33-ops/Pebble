import { describe, expect, it } from 'vitest';
import { describeTraceEntry, type ToolTraceEntry } from '../pebbleApi';

describe('describeTraceEntry', () => {
  it('formats each backend tool action in plain English', () => {
    const base = {
      id: 'trace_1',
      timestamp: '2026-12-17T12:00:00Z',
      provider: 'mock',
      duration_ms: 2,
    };

    const decompose: ToolTraceEntry = {
      ...base,
      tool_name: 'decompose_goal',
      arguments: { goal_title: 'Clean desk', energy_level: 'low' },
      result: { step_count: 3 },
    };
    expect(describeTraceEntry(decompose)).toContain('Clean desk');
    expect(describeTraceEntry(decompose)).toContain('low energy');

    const resched: ToolTraceEntry = {
      ...base,
      tool_name: 'reschedule_no_guilt',
      arguments: { target_bucket: 'parking_lot' },
      result: { moved_count: 1 },
    };
    expect(describeTraceEntry(resched)).toContain('parking lot');
    expect(describeTraceEntry(resched)).toContain('zero guilt');
  });
});
