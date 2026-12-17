import { Check, Cpu, Sparkles } from 'lucide-react';
import type { AgentPhase, ToolCallRecord, ToolName } from '../agent/types';

interface AgentTimelineProps {
  phase: AgentPhase;
  isBusy: boolean;
  latestTool?: ToolCallRecord;
  onSteerGentler?: () => void;
  onSteerEditPlan?: () => void;
}

const STAGES: Array<{
  id: string;
  label: string;
  phases: AgentPhase[];
}> = [
  { id: 'breakdown', label: 'Break Down', phases: ['idle', 'planning'] },
  { id: 'tailor', label: 'Tailor Pace', phases: ['review'] },
  { id: 'focus', label: 'Focus & Cheer', phases: ['focusing'] },
  { id: 'wrap', label: 'Wrap Gently', phases: ['completed'] },
];

const TOOL_LABELS: Record<ToolName, string> = {
  breakdown_goal: 'Broke goal into micro-steps',
  make_gentler_breakdown: 'Softened steps into smaller bites',
  celebrate_step: 'Celebrated completed pebble',
  reschedule_step: 'Tucked step away without guilt',
};

function getStageIndex(phase: AgentPhase): number {
  const idx = STAGES.findIndex((s) => s.phases.includes(phase));
  return idx === -1 ? 0 : idx;
}

export function AgentTimeline({
  phase,
  isBusy,
  latestTool,
  onSteerGentler,
  onSteerEditPlan,
}: AgentTimelineProps) {
  const activeStageIndex = getStageIndex(phase);

  return (
    <section
      aria-label="Agent Plan and Actions"
      className="expressive-card"
      style={{
        padding: '14px 18px',
        background: 'var(--surface-low)',
      }}
    >
      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          flexWrap: 'wrap',
          gap: '8px',
          marginBottom: '12px',
        }}
      >
        <div
          style={{
            display: 'inline-flex',
            alignItems: 'center',
            gap: '7px',
            fontSize: '0.78rem',
            fontWeight: 700,
            textTransform: 'uppercase',
            letterSpacing: '0.04em',
            color: 'var(--accent-indigo)',
          }}
        >
          <Cpu size={14} />
          <span>Agent Plan &amp; Actions</span>
        </div>

        {latestTool && (
          <span
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: '5px',
              fontSize: '0.78rem',
              fontWeight: 600,
              color: 'var(--on-indigo-soft)',
              background: 'var(--accent-indigo-soft)',
              padding: '3px 10px',
              borderRadius: '999px',
            }}
          >
            <Sparkles size={12} />
            <span>
              {TOOL_LABELS[latestTool.toolName]} ({latestTool.durationMs}ms)
            </span>
          </span>
        )}
      </div>

      {/* Compact 4-stage stepper */}
      <ol
        style={{
          listStyle: 'none',
          margin: 0,
          padding: 0,
          display: 'grid',
          gridTemplateColumns: 'repeat(4, minmax(0, 1fr))',
          gap: '8px',
        }}
      >
        {STAGES.map((stage, idx) => {
          const isDone =
            idx < activeStageIndex ||
            (phase === 'completed' && idx === STAGES.length - 1);
          const isCurrent = idx === activeStageIndex && phase !== 'completed';

          return (
            <li
              key={stage.id}
              aria-current={isCurrent ? 'step' : undefined}
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: '7px',
                padding: '7px 10px',
                borderRadius: 'var(--radius-sm)',
                background: isCurrent
                  ? 'var(--surface-lowest)'
                  : isDone
                    ? 'var(--primary-container)'
                    : 'transparent',
                border: isCurrent
                  ? '1.5px solid var(--primary)'
                  : '1px solid var(--border-crisp)',
              }}
            >
              <span
                style={{
                  width: 20,
                  height: 20,
                  borderRadius: '50%',
                  display: 'inline-flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  fontSize: '0.72rem',
                  fontWeight: 700,
                  flexShrink: 0,
                  background: isDone
                    ? 'var(--primary)'
                    : isCurrent
                      ? 'var(--primary)'
                      : 'var(--surface-container)',
                  color:
                    isDone || isCurrent ? '#FFFFFF' : 'var(--ink-secondary)',
                }}
              >
                {isDone ? <Check size={12} strokeWidth={3} /> : idx + 1}
              </span>
              <span
                style={{
                  fontSize: '0.79rem',
                  fontWeight: isCurrent || isDone ? 700 : 500,
                  color: isCurrent
                    ? 'var(--ink-primary)'
                    : isDone
                      ? 'var(--on-primary-container)'
                      : 'var(--ink-secondary)',
                  whiteSpace: 'nowrap',
                  overflow: 'hidden',
                  textOverflow: 'ellipsis',
                }}
              >
                {stage.label}
              </span>
            </li>
          );
        })}
      </ol>

      {/* Quick Steering Row when active */}
      {(phase === 'review' || phase === 'focusing') && (
        <div
          style={{
            marginTop: '10px',
            paddingTop: '10px',
            borderTop: '1px solid var(--border-crisp)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            flexWrap: 'wrap',
            gap: '8px',
          }}
        >
          <span
            style={{
              fontSize: '0.8rem',
              color: 'var(--ink-secondary)',
            }}
          >
            Steer Pebble anytime:
          </span>
          <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
            {phase === 'review' && onSteerGentler && (
              <button
                type="button"
                disabled={isBusy}
                onClick={onSteerGentler}
                style={{
                  minHeight: '36px',
                  padding: '6px 12px',
                  borderRadius: '999px',
                  border: '1px solid var(--border-strong)',
                  background: 'var(--accent-coral-soft)',
                  color: 'var(--on-coral-soft)',
                  fontSize: '0.8rem',
                  fontWeight: 600,
                }}
              >
                Make steps gentler
              </button>
            )}
            {phase === 'focusing' && onSteerEditPlan && (
              <button
                type="button"
                disabled={isBusy}
                onClick={onSteerEditPlan}
                style={{
                  minHeight: '36px',
                  padding: '6px 12px',
                  borderRadius: '999px',
                  border: '1px solid var(--border-strong)',
                  background: 'var(--surface-lowest)',
                  color: 'var(--ink-primary)',
                  fontSize: '0.8rem',
                  fontWeight: 600,
                }}
              >
                Adjust plan
              </button>
            )}
          </div>
        </div>
      )}
    </section>
  );
}
