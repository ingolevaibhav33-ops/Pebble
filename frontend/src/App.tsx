import { useEffect, useState } from 'react';
import { RotateCcw, CalendarHeart, Sparkles } from 'lucide-react';
import {
  pebbleApi,
  type EnergyLevel,
  type PebbleState,
  type RescheduleBucket,
} from './api/pebbleApi';
import { AgentInspector } from './components/AgentInspector';
import { FocusWorkspace } from './components/FocusWorkspace';
import { GoalInput } from './components/GoalInput';
import { NoGuiltQueue } from './components/NoGuiltQueue';
import { PebbleMascot } from './components/PebbleMascot';
import { StepReviewList } from './components/StepReviewList';

type ActiveTab = 'flow' | 'queue';
type FlowStage = 'input' | 'review' | 'focus';

const INITIAL_STATE: PebbleState = {
  goal_title: null,
  energy_level: 'medium',
  time_budget_min: 25,
  steps: [],
  no_guilt_queue: [],
  companion: {
    state: 'idle',
    caption:
      "Hi! I'm Pebble. Tell me one thing on your mind, and we'll break it into tiny steps.",
    updated_at: '',
  },
  trace: [],
};

export function App() {
  const [pebbleState, setPebbleState] = useState<PebbleState>(INITIAL_STATE);
  const [flowStage, setFlowStage] = useState<FlowStage>('input');
  const [activeTab, setActiveTab] = useState<ActiveTab>('flow');
  const [isBusy, setIsBusy] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [celebrationTrigger, setCelebrationTrigger] = useState(0);

  useEffect(() => {
    let mounted = true;
    pebbleApi
      .fetchState()
      .then((loaded) => {
        if (!mounted) return;
        setPebbleState(loaded);
        if (loaded.goal_title && loaded.steps.length > 0) {
          const hasCompleted = loaded.steps.some((s) => s.status === 'completed');
          setFlowStage(hasCompleted ? 'focus' : 'review');
        }
      })
      .catch(() => {
        if (!mounted) return;
        setErrorMsg(
          'Backend not reachable yet — start FastAPI on port 8000 to connect.',
        );
      });
    return () => {
      mounted = false;
    };
  }, []);

  const handleSubmitGoal = async (
    goalTitle: string,
    energyLevel: EnergyLevel,
    timeBudgetMin: number,
  ) => {
    setIsBusy(true);
    setErrorMsg(null);
    setPebbleState((prev) => ({
      ...prev,
      companion: {
        ...prev.companion,
        state: 'thinking',
        caption: `Thinking gently about "${goalTitle}"...`,
      },
    }));

    try {
      const res = await pebbleApi.createGoal(goalTitle, energyLevel, timeBudgetMin);
      setPebbleState(res.state);
      setFlowStage('review');
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Could not plan goal.');
    } finally {
      setIsBusy(false);
    }
  };

  const handleMakeSmaller = async (stepId: string, reason: string) => {
    setIsBusy(true);
    setErrorMsg(null);
    try {
      const res = await pebbleApi.adjustStep(stepId, reason);
      setPebbleState(res.state);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Could not adjust step.');
    } finally {
      setIsBusy(false);
    }
  };

  const handleCompleteStep = async (stepId: string, actualMinutes: number) => {
    setIsBusy(true);
    setErrorMsg(null);
    try {
      const res = await pebbleApi.completeStep(stepId, actualMinutes);
      setPebbleState(res.state);
      setCelebrationTrigger((c) => c + 1);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Could not complete step.');
    } finally {
      setIsBusy(false);
    }
  };

  const handleLater = async (stepId: string, bucket: RescheduleBucket) => {
    setIsBusy(true);
    setErrorMsg(null);
    try {
      const res = await pebbleApi.rescheduleSteps([stepId], bucket);
      setPebbleState(res.state);
    } catch (err) {
      setErrorMsg(
        err instanceof Error ? err.message : 'Could not reschedule step.',
      );
    } finally {
      setIsBusy(false);
    }
  };

  const handleReset = async () => {
    setIsBusy(true);
    setErrorMsg(null);
    try {
      const fresh = await pebbleApi.resetSession();
      setPebbleState(fresh);
      setFlowStage('input');
      setActiveTab('flow');
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Could not reset.');
    } finally {
      setIsBusy(false);
    }
  };

  return (
    <main
      style={{
        maxWidth: '760px',
        margin: '0 auto',
        padding: '28px 18px 56px',
        display: 'flex',
        flexDirection: 'column',
        gap: '18px',
      }}
    >
      {/* Header & Tabs */}
      <header
        style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          flexWrap: 'wrap',
          gap: '12px',
        }}
      >
        <div>
          <h1
            style={{
              margin: 0,
              fontSize: '1.88rem',
              fontWeight: 600,
              letterSpacing: '-0.02em',
            }}
          >
            PebblePal
          </h1>
          <p
            style={{
              margin: '2px 0 0',
              fontSize: '0.9rem',
              color: 'var(--ink-secondary)',
            }}
          >
            Gentle focus &amp; micro-task companion
          </p>
        </div>

        <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap', alignItems: 'center' }}>
          <nav aria-label="Primary views" style={{ display: 'flex', gap: '6px' }}>
            <button
              type="button"
              aria-pressed={activeTab === 'flow'}
              onClick={() => setActiveTab('flow')}
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: '6px',
                padding: '0 16px',
                borderRadius: 'var(--radius-pill)',
                border:
                  activeTab === 'flow'
                    ? '1.5px solid var(--sage)'
                    : '1.5px solid var(--border-subtle)',
                background:
                  activeTab === 'flow' ? 'var(--mint-glow)' : 'var(--surface-card)',
                color:
                  activeTab === 'flow' ? 'var(--on-mint)' : 'var(--ink-primary)',
                fontSize: '0.84rem',
                fontWeight: 700,
              }}
            >
              <Sparkles size={15} />
              <span>Today&apos;s Flow</span>
            </button>

            <button
              type="button"
              aria-pressed={activeTab === 'queue'}
              onClick={() => setActiveTab('queue')}
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: '6px',
                padding: '0 16px',
                borderRadius: 'var(--radius-pill)',
                border:
                  activeTab === 'queue'
                    ? '1.5px solid var(--terracotta)'
                    : '1.5px solid var(--border-subtle)',
                background:
                  activeTab === 'queue'
                    ? 'var(--berry-blush)'
                    : 'var(--surface-card)',
                color:
                  activeTab === 'queue' ? 'var(--on-blush)' : 'var(--ink-primary)',
                fontSize: '0.84rem',
                fontWeight: 700,
              }}
            >
              <CalendarHeart size={15} />
              <span>No-Guilt Queue ({pebbleState.no_guilt_queue.length})</span>
            </button>
          </nav>

          {pebbleState.goal_title && (
            <button
              type="button"
              disabled={isBusy}
              onClick={() => void handleReset()}
              title="Reset session"
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: '6px',
                padding: '0 14px',
                borderRadius: 'var(--radius-pill)',
                border: '1.5px solid var(--border-subtle)',
                background: 'var(--surface-card)',
                color: 'var(--ink-secondary)',
                fontSize: '0.84rem',
                fontWeight: 600,
              }}
            >
              <RotateCcw size={14} />
              <span>Reset</span>
            </button>
          )}
        </div>
      </header>

      {errorMsg && (
        <div
          role="alert"
          style={{
            padding: '12px 16px',
            borderRadius: 'var(--radius-md)',
            background: 'var(--berry-blush)',
            color: 'var(--on-blush)',
            border: '1.5px solid #EBC1B8',
            fontSize: '0.9rem',
            fontWeight: 600,
          }}
        >
          {errorMsg}
        </div>
      )}

      {/* Bespoke 6-state Pebble Companion */}
      <PebbleMascot
        companion={pebbleState.companion}
        celebrationTrigger={celebrationTrigger}
      />

      {activeTab === 'queue' ? (
        <NoGuiltQueue items={pebbleState.no_guilt_queue} />
      ) : (
        <>
          {flowStage === 'input' && (
            <GoalInput
              isBusy={isBusy}
              onSubmitGoal={(title, energy, budget) =>
                void handleSubmitGoal(title, energy, budget)
              }
            />
          )}

          {flowStage === 'review' && pebbleState.goal_title && (
            <StepReviewList
              goalTitle={pebbleState.goal_title}
              steps={pebbleState.steps}
              isBusy={isBusy}
              onMakeSmaller={(id, reason) => void handleMakeSmaller(id, reason)}
              onLater={(id, bucket) => void handleLater(id, bucket)}
              onApprovePlan={() => setFlowStage('focus')}
              onStartOver={() => void handleReset()}
            />
          )}

          {flowStage === 'focus' && pebbleState.goal_title && (
            <FocusWorkspace
              goalTitle={pebbleState.goal_title}
              steps={pebbleState.steps}
              isBusy={isBusy}
              onCompleteStep={(id, mins) => void handleCompleteStep(id, mins)}
              onMakeSmaller={(id, reason) => void handleMakeSmaller(id, reason)}
              onLater={(id, bucket) => void handleLater(id, bucket)}
              onBackToReview={() => setFlowStage('review')}
              onNewGoal={() => void handleReset()}
              onOpenQueue={() => setActiveTab('queue')}
            />
          )}
        </>
      )}

      {/* Collapsible Plain-English Agent Trace Drawer */}
      <AgentInspector trace={pebbleState.trace} />
    </main>
  );
}

export default App;
