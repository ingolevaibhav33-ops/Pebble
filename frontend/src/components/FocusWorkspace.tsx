import { useEffect, useState } from 'react';
import {
  CheckCircle2,
  Pause,
  Play,
  RotateCcw,
  CalendarClock,
  Feather,
  Sparkles,
  Wind,
} from 'lucide-react';
import type { MicroStep, RescheduleBucket } from '../api/pebbleApi';

interface FocusWorkspaceProps {
  goalTitle: string;
  steps: MicroStep[];
  isBusy: boolean;
  onCompleteStep: (stepId: string, actualMinutes: number) => void;
  onMakeSmaller: (stepId: string, reason: string) => void;
  onLater: (stepId: string, bucket: RescheduleBucket) => void;
  onBackToReview: () => void;
  onNewGoal: () => void;
  onOpenQueue: () => void;
}

const LATER_OPTIONS: Array<{ bucket: RescheduleBucket; label: string }> = [
  { bucket: 'tomorrow', label: 'Tomorrow, gently' },
  { bucket: 'parking_lot', label: 'Parking lot (no rush)' },
  { bucket: 'later_today', label: 'Later today' },
];

export function FocusWorkspace({
  goalTitle,
  steps,
  isBusy,
  onCompleteStep,
  onMakeSmaller,
  onLater,
  onBackToReview,
  onNewGoal,
  onOpenQueue,
}: FocusWorkspaceProps) {
  const activeStep =
    steps.find((s) => s.status === 'active') ??
    steps.find((s) => s.status === 'pending');

  const doneCount = steps.filter((s) => s.status === 'completed').length;
  const rescheduledCount = steps.filter((s) => s.status === 'rescheduled').length;
  const isAllFinished = !activeStep;

  const initialSeconds = (activeStep?.estimated_minutes ?? 5) * 60;
  const [secondsLeft, setSecondsLeft] = useState(initialSeconds);
  const [timerRunning, setTimerRunning] = useState(false);
  const [showLaterMenu, setShowLaterMenu] = useState(false);
  const [breatherActive, setBreatherActive] = useState(false);

  useEffect(() => {
    setSecondsLeft((activeStep?.estimated_minutes ?? 5) * 60);
    setTimerRunning(false);
    setShowLaterMenu(false);
  }, [activeStep?.id, activeStep?.estimated_minutes]);

  useEffect(() => {
    if (!timerRunning) return;
    const id = window.setInterval(() => {
      setSecondsLeft((prev) => (prev > 0 ? prev - 1 : 0));
    }, 1000);
    return () => window.clearInterval(id);
  }, [timerRunning]);

  const mins = Math.floor(secondsLeft / 60);
  const secs = secondsLeft % 60;
  const formattedTime = `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
  const elapsedMinutes = Math.max(
    1,
    Math.round((initialSeconds - secondsLeft) / 60) ||
      (activeStep?.estimated_minutes ?? 1),
  );

  return (
    <div
      className="animate-surface-enter"
      style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}
    >
      {/* Progress Trail */}
      <section className="expressive-card" style={{ padding: '16px 20px' }}>
        <div
          style={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            flexWrap: 'wrap',
            gap: '8px',
            marginBottom: '12px',
          }}
        >
          <span style={{ fontSize: '0.9rem', fontWeight: 700 }}>{goalTitle}</span>
          <span
            style={{
              fontSize: '0.82rem',
              fontWeight: 700,
              color: 'var(--on-mint)',
              background: 'var(--mint-glow)',
              padding: '4px 12px',
              borderRadius: 'var(--radius-pill)',
            }}
          >
            {doneCount} of {steps.length} pebbles placed
          </span>
        </div>

        <div style={{ display: 'flex', gap: '8px', alignItems: 'center' }}>
          {steps.map((step) => {
            const bg =
              step.status === 'completed'
                ? 'var(--sage)'
                : step.status === 'active'
                  ? 'var(--terracotta)'
                  : step.status === 'rescheduled'
                    ? 'var(--berry-blush)'
                    : 'var(--surface-soft)';
            return (
              <div
                key={step.id}
                title={step.title}
                style={{
                  flex: 1,
                  height: '11px',
                  borderRadius: 'var(--radius-pill)',
                  background: bg,
                  border: '1px solid var(--border-subtle)',
                  transition: 'background 0.25s ease',
                }}
              />
            );
          })}
        </div>
      </section>

      {/* Celebration & Breather Options when all steps are finished */}
      {isAllFinished ? (
        <section
          aria-label="Celebration and breather"
          className="expressive-card-elevated"
          style={{ padding: '32px 24px', textAlign: 'center' }}
        >
          <div
            style={{
              width: 58,
              height: 58,
              borderRadius: '50%',
              background: 'var(--mint-glow)',
              color: 'var(--on-mint)',
              display: 'inline-flex',
              alignItems: 'center',
              justifyContent: 'center',
              marginBottom: '14px',
            }}
          >
            <Sparkles size={28} />
          </div>
          <h2 style={{ margin: '0 0 8px', fontSize: '1.52rem' }}>
            Lovely Momentum!
          </h2>
          <p
            style={{
              margin: '0 auto 22px',
              maxWidth: '460px',
              color: 'var(--ink-secondary)',
              fontSize: '0.96rem',
            }}
          >
            You completed {doneCount} micro-step{doneCount === 1 ? '' : 's'}
            {rescheduledCount > 0
              ? ` and tucked ${rescheduledCount} into your No-Guilt Queue for later.`
              : '.'}
          </p>

          {breatherActive && (
            <div
              style={{
                maxWidth: '420px',
                margin: '0 auto 20px',
                padding: '16px 20px',
                borderRadius: 'var(--radius-md)',
                background: 'var(--mint-glow)',
                color: 'var(--on-mint)',
                fontWeight: 600,
                fontSize: '0.94rem',
              }}
            >
              Inhale softly for 4 seconds… hold… exhale slowly for 6. You did
              enough for right now.
            </div>
          )}

          <div
            style={{
              display: 'flex',
              flexWrap: 'wrap',
              justifyContent: 'center',
              gap: '10px',
            }}
          >
            <button
              type="button"
              onClick={() => setBreatherActive((b) => !b)}
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: '7px',
                padding: '0 18px',
                borderRadius: 'var(--radius-pill)',
                border: '1.5px solid var(--border-strong)',
                background: 'var(--surface-soft)',
                color: 'var(--ink-primary)',
                fontWeight: 700,
                fontSize: '0.9rem',
              }}
            >
              <Wind size={16} />
              <span>{breatherActive ? 'Hide breather' : 'Take a breather'}</span>
            </button>

            {rescheduledCount > 0 && (
              <button
                type="button"
                onClick={onOpenQueue}
                style={{
                  padding: '0 18px',
                  borderRadius: 'var(--radius-pill)',
                  border: '1.5px solid #EBC1B8',
                  background: 'var(--berry-blush)',
                  color: 'var(--on-blush)',
                  fontWeight: 700,
                  fontSize: '0.9rem',
                }}
              >
                View No-Guilt Queue
              </button>
            )}

            <button
              type="button"
              onClick={onNewGoal}
              style={{
                padding: '0 24px',
                borderRadius: 'var(--radius-pill)',
                border: 'none',
                background: 'var(--sage)',
                color: '#FFFFFF',
                fontWeight: 700,
                fontSize: '0.94rem',
              }}
            >
              Start a new goal
            </button>
          </div>
        </section>
      ) : (
        /* Single Spotlighted Focus Step */
        <section
          aria-label="Spotlighted focus step"
          className="expressive-card-elevated"
          style={{ padding: '26px 24px' }}
        >
          <div
            style={{
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
              gap: '10px',
              marginBottom: '10px',
            }}
          >
            <span
              style={{
                fontSize: '0.76rem',
                fontWeight: 700,
                color: 'var(--sage)',
                textTransform: 'uppercase',
                letterSpacing: '0.05em',
              }}
            >
              Step 3 · Single Spotlight Focus
            </span>

            <button
              type="button"
              onClick={onBackToReview}
              style={{
                padding: '0 14px',
                borderRadius: 'var(--radius-pill)',
                border: '1.5px solid var(--border-subtle)',
                background: 'var(--surface-soft)',
                color: 'var(--ink-primary)',
                fontSize: '0.82rem',
                fontWeight: 600,
              }}
            >
              Back to plan
            </button>
          </div>

          <h2 style={{ margin: '0 0 10px', fontSize: '1.46rem', lineHeight: 1.35 }}>
            {activeStep.title}
          </h2>

          {activeStep.tiny_nudge && (
            <p
              style={{
                margin: '0 0 20px',
                fontSize: '0.94rem',
                color: 'var(--on-blush)',
                background: 'var(--berry-blush)',
                padding: '12px 16px',
                borderRadius: 'var(--radius-md)',
                borderLeft: '4px solid var(--terracotta)',
              }}
            >
              {activeStep.tiny_nudge}
            </p>
          )}

          {/* Gentle Timer */}
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              flexWrap: 'wrap',
              gap: '12px',
              padding: '14px 18px',
              borderRadius: 'var(--radius-md)',
              background: 'var(--surface-soft)',
              border: '1px solid var(--border-subtle)',
              marginBottom: '22px',
            }}
          >
            <div>
              <div style={{ fontSize: '0.78rem', fontWeight: 700, color: 'var(--ink-secondary)' }}>
                Gentle Timer
              </div>
              <div
                style={{
                  fontSize: '1.65rem',
                  fontWeight: 700,
                  fontVariantNumeric: 'tabular-nums',
                  color: secondsLeft === 0 ? 'var(--sage)' : 'var(--ink-primary)',
                }}
              >
                {secondsLeft === 0 ? 'Time is up — nice!' : formattedTime}
              </div>
            </div>

            <div style={{ display: 'flex', gap: '8px' }}>
              <button
                type="button"
                onClick={() => setTimerRunning((r) => !r)}
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '7px',
                  padding: '0 16px',
                  borderRadius: 'var(--radius-pill)',
                  border: '1.5px solid var(--border-strong)',
                  background: 'var(--surface-card)',
                  color: 'var(--ink-primary)',
                  fontWeight: 700,
                  fontSize: '0.88rem',
                }}
              >
                {timerRunning ? <Pause size={15} /> : <Play size={15} />}
                <span>{timerRunning ? 'Pause' : 'Start timer'}</span>
              </button>
              <button
                type="button"
                aria-label="Reset timer"
                onClick={() => {
                  setTimerRunning(false);
                  setSecondsLeft(initialSeconds);
                }}
                style={{
                  width: 44,
                  display: 'inline-flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  borderRadius: 'var(--radius-pill)',
                  border: '1.5px solid var(--border-strong)',
                  background: 'var(--surface-card)',
                  color: 'var(--ink-primary)',
                }}
              >
                <RotateCcw size={16} />
              </button>
            </div>
          </div>

          {/* Focus Actions */}
          <div
            style={{
              display: 'flex',
              flexWrap: 'wrap',
              justifyContent: 'space-between',
              gap: '10px',
              alignItems: 'center',
            }}
          >
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: '8px', position: 'relative' }}>
              <button
                type="button"
                disabled={isBusy}
                onClick={() => onMakeSmaller(activeStep.id, 'Feels heavy right now')}
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '6px',
                  padding: '0 15px',
                  borderRadius: 'var(--radius-pill)',
                  border: '1.5px solid #EBC1B8',
                  background: 'var(--berry-blush)',
                  color: 'var(--on-blush)',
                  fontWeight: 700,
                  fontSize: '0.88rem',
                }}
              >
                <Feather size={15} />
                <span>Make smaller</span>
              </button>

              <button
                type="button"
                disabled={isBusy}
                aria-expanded={showLaterMenu}
                onClick={() => setShowLaterMenu((v) => !v)}
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '6px',
                  padding: '0 15px',
                  borderRadius: 'var(--radius-pill)',
                  border: '1.5px solid var(--border-strong)',
                  background: 'var(--surface-soft)',
                  color: 'var(--ink-primary)',
                  fontWeight: 600,
                  fontSize: '0.88rem',
                }}
              >
                <CalendarClock size={15} />
                <span>Later</span>
              </button>

              {showLaterMenu && (
                <div
                  role="menu"
                  style={{
                    position: 'absolute',
                    bottom: '112%',
                    right: 0,
                    minWidth: '210px',
                    background: 'var(--surface-card)',
                    border: '1.5px solid var(--border-strong)',
                    borderRadius: 'var(--radius-md)',
                    boxShadow: 'var(--shadow-elevated)',
                    padding: '6px',
                    zIndex: 10,
                  }}
                >
                  {LATER_OPTIONS.map((opt) => (
                    <button
                      key={opt.bucket}
                      role="menuitem"
                      type="button"
                      onClick={() => {
                        setShowLaterMenu(false);
                        onLater(activeStep.id, opt.bucket);
                      }}
                      style={{
                        display: 'flex',
                        alignItems: 'center',
                        width: '100%',
                        textAlign: 'left',
                        padding: '0 14px',
                        border: 'none',
                        borderRadius: '10px',
                        background: 'transparent',
                        color: 'var(--ink-primary)',
                        fontSize: '0.88rem',
                        fontWeight: 600,
                      }}
                    >
                      {opt.label}
                    </button>
                  ))}
                </div>
              )}
            </div>

            <button
              type="button"
              disabled={isBusy}
              onClick={() => onCompleteStep(activeStep.id, elapsedMinutes)}
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: '8px',
                padding: '0 24px',
                borderRadius: 'var(--radius-pill)',
                border: 'none',
                background: 'var(--sage)',
                color: '#FFFFFF',
                fontWeight: 700,
                fontSize: '0.96rem',
              }}
            >
              <CheckCircle2 size={18} />
              <span>Done with this step!</span>
            </button>
          </div>
        </section>
      )}
    </div>
  );
}
