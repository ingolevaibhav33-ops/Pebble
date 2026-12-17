import { Clock, Feather, Play, CalendarClock } from 'lucide-react';
import type { MicroStep, RescheduleBucket } from '../api/pebbleApi';

interface StepReviewListProps {
  goalTitle: string;
  steps: MicroStep[];
  isBusy: boolean;
  onMakeSmaller: (stepId: string, reason: string) => void;
  onLater: (stepId: string, bucket: RescheduleBucket) => void;
  onApprovePlan: () => void;
  onStartOver: () => void;
}

export function StepReviewList({
  goalTitle,
  steps,
  isBusy,
  onMakeSmaller,
  onLater,
  onApprovePlan,
  onStartOver,
}: StepReviewListProps) {
  const actionableSteps = steps.filter((s) => s.status !== 'rescheduled');
  const totalMinutes = actionableSteps.reduce(
    (sum, s) => sum + s.estimated_minutes,
    0,
  );

  return (
    <section
      aria-label="Agent Plan Review"
      className="expressive-card animate-surface-enter"
      style={{ padding: '24px' }}
    >
      <div
        style={{
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'flex-start',
          flexWrap: 'wrap',
          gap: '12px',
          marginBottom: '18px',
        }}
      >
        <div>
          <span
            style={{
              fontSize: '0.76rem',
              fontWeight: 700,
              color: 'var(--sage)',
              textTransform: 'uppercase',
              letterSpacing: '0.05em',
            }}
          >
            Step 2 · Review Pebble&apos;s Plan
          </span>
          <h2 style={{ margin: '3px 0 0', fontSize: '1.34rem', fontWeight: 600 }}>
            {goalTitle}
          </h2>
        </div>

        <div
          style={{
            display: 'inline-flex',
            alignItems: 'center',
            gap: '6px',
            padding: '7px 14px',
            borderRadius: 'var(--radius-pill)',
            background: 'var(--mint-glow)',
            color: 'var(--on-mint)',
            fontSize: '0.84rem',
            fontWeight: 700,
          }}
        >
          <Clock size={15} />
          <span>~{totalMinutes} min total</span>
        </div>
      </div>

      <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
        {actionableSteps.map((step, index) => (
          <div
            key={step.id}
            style={{
              padding: '16px',
              borderRadius: 'var(--radius-md)',
              background: 'var(--surface-soft)',
              border: '1.5px solid var(--border-subtle)',
              display: 'flex',
              flexDirection: 'column',
              gap: '10px',
            }}
          >
            <div
              style={{
                display: 'flex',
                alignItems: 'flex-start',
                justifyContent: 'space-between',
                gap: '12px',
              }}
            >
              <div style={{ display: 'flex', gap: '12px', alignItems: 'flex-start' }}>
                <span
                  style={{
                    width: 28,
                    height: 28,
                    borderRadius: '50%',
                    background: 'var(--surface-card)',
                    border: '1.5px solid var(--border-strong)',
                    color: 'var(--ink-primary)',
                    display: 'inline-flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    fontSize: '0.82rem',
                    fontWeight: 700,
                    flexShrink: 0,
                  }}
                >
                  {index + 1}
                </span>
                <div>
                  <div style={{ fontWeight: 700, fontSize: '0.98rem' }}>
                    {step.title}
                  </div>
                  {step.tiny_nudge && (
                    <div
                      style={{
                        marginTop: '3px',
                        fontSize: '0.86rem',
                        color: 'var(--ink-secondary)',
                      }}
                    >
                      {step.tiny_nudge}
                    </div>
                  )}
                </div>
              </div>

              <span
                style={{
                  fontSize: '0.8rem',
                  fontWeight: 700,
                  color: 'var(--ink-primary)',
                  background: 'var(--surface-card)',
                  padding: '4px 10px',
                  borderRadius: 'var(--radius-pill)',
                  border: '1px solid var(--border-subtle)',
                  whiteSpace: 'nowrap',
                }}
              >
                {step.estimated_minutes} min
              </span>
            </div>

            {/* Per-card HITL steering controls */}
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: '8px', paddingLeft: '40px' }}>
              <button
                type="button"
                disabled={isBusy}
                onClick={() => onMakeSmaller(step.id, 'Feels too big right now')}
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '6px',
                  padding: '0 14px',
                  borderRadius: 'var(--radius-pill)',
                  border: '1.5px solid #EBC1B8',
                  background: 'var(--berry-blush)',
                  color: 'var(--on-blush)',
                  fontSize: '0.82rem',
                  fontWeight: 700,
                }}
              >
                <Feather size={14} />
                <span>Make smaller</span>
              </button>

              <button
                type="button"
                disabled={isBusy}
                onClick={() => onLater(step.id, 'tomorrow')}
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '6px',
                  padding: '0 14px',
                  borderRadius: 'var(--radius-pill)',
                  border: '1.5px solid var(--border-subtle)',
                  background: 'var(--surface-card)',
                  color: 'var(--ink-secondary)',
                  fontSize: '0.82rem',
                  fontWeight: 600,
                }}
              >
                <CalendarClock size={14} />
                <span>Later</span>
              </button>
            </div>
          </div>
        ))}
      </div>

      {/* Bottom Approval Bar */}
      <div
        style={{
          marginTop: '22px',
          paddingTop: '18px',
          borderTop: '1.5px solid var(--border-subtle)',
          display: 'flex',
          flexWrap: 'wrap',
          justifyContent: 'space-between',
          gap: '10px',
        }}
      >
        <button
          type="button"
          disabled={isBusy}
          onClick={onStartOver}
          style={{
            padding: '0 18px',
            borderRadius: 'var(--radius-pill)',
            border: '1.5px solid var(--border-strong)',
            background: 'var(--surface-card)',
            color: 'var(--ink-primary)',
            fontWeight: 600,
            fontSize: '0.9rem',
          }}
        >
          Start over
        </button>

        <button
          type="button"
          disabled={isBusy || actionableSteps.length === 0}
          onClick={onApprovePlan}
          style={{
            display: 'inline-flex',
            alignItems: 'center',
            gap: '8px',
            padding: '0 26px',
            borderRadius: 'var(--radius-pill)',
            border: 'none',
            background: 'var(--sage)',
            color: '#FFFFFF',
            fontWeight: 700,
            fontSize: '0.96rem',
          }}
        >
          <Play size={16} />
          <span>Approve &amp; Focus</span>
        </button>
      </div>
    </section>
  );
}
