import type { AgentLLMProvider } from './llmClient';
import type { GeneratedStepDraft } from './mockResponses';
import type {
  AgentState,
  MicroStep,
  RescheduleTarget,
  ToolCallRecord,
} from './types';

function makeId(prefix: string): string {
  return `${prefix}_${Math.random().toString(36).slice(2, 8)}_${Date.now().toString(36)}`;
}

function draftsToSteps(drafts: GeneratedStepDraft[], preserveDone: MicroStep[] = []): MicroStep[] {
  const doneSteps = preserveDone.filter((s) => s.status === 'done');
  const nextSteps = drafts
    .filter((d) => !doneSteps.some((done) => done.title === d.title))
    .map((d, idx) => ({
      id: makeId(`step${idx}`),
      title: d.title,
      estimatedMinutes: Math.max(1, Math.min(30, Math.round(d.estimatedMinutes))),
      tinyNudge: d.tinyNudge,
      status: 'pending' as const,
    }));

  return [...doneSteps, ...nextSteps];
}

export function createInitialAgentState(): AgentState {
  return {
    phase: 'idle',
    goal: '',
    steps: [],
    activeStepIndex: 0,
    gentlenessLevel: 0,
    isBusy: false,
    celebrationTrigger: 0,
    message: {
      text: "Hi! I'm Pebble. Tell me one big thing on your mind, and we'll shrink it into tiny, friendly steps.",
      mood: 'idle',
    },
    toolLog: [],
  };
}

export class PebbleOrchestrator {
  private state: AgentState;
  private provider: AgentLLMProvider;
  private listeners = new Set<(state: AgentState) => void>();

  constructor(provider: AgentLLMProvider, initialState?: AgentState) {
    this.provider = provider;
    this.state = initialState ?? createInitialAgentState();
  }

  getState(): AgentState {
    return this.state;
  }

  setProvider(provider: AgentLLMProvider): void {
    this.provider = provider;
  }

  subscribe(listener: (state: AgentState) => void): () => void {
    this.listeners.add(listener);
    return () => {
      this.listeners.delete(listener);
    };
  }

  private emit(next: Partial<AgentState>): void {
    this.state = { ...this.state, ...next };
    for (const listener of this.listeners) {
      listener(this.state);
    }
  }

  private appendToolRecord(record: Omit<ToolCallRecord, 'id' | 'timestamp'>): ToolCallRecord[] {
    const entry: ToolCallRecord = {
      ...record,
      id: makeId('tool'),
      timestamp: new Date().toISOString(),
    };
    return [entry, ...this.state.toolLog].slice(0, 30);
  }

  async submitGoal(goalText: string): Promise<void> {
    const goal = goalText.trim();
    if (!goal || this.state.isBusy) return;

    this.emit({
      phase: 'planning',
      goal,
      isBusy: true,
      gentlenessLevel: 0,
      message: {
        text: 'Let me gently break this down into small, low-friction pebbles...',
        mood: 'thinking',
      },
    });

    const invocation = await this.provider.breakdownGoal(goal);
    const steps = draftsToSteps(invocation.output.steps);

    this.emit({
      phase: 'review',
      steps,
      activeStepIndex: 0,
      isBusy: false,
      message: {
        text: invocation.output.encouragement,
        subtext: 'Feel free to edit any step, or ask me to make it gentler.',
        mood: 'happy',
      },
      toolLog: this.appendToolRecord({
        toolName: invocation.toolName,
        args: invocation.args,
        result: {
          stepCount: steps.length,
          encouragement: invocation.output.encouragement,
        },
        durationMs: invocation.durationMs,
        provider: invocation.provider,
      }),
    });
  }

  async requestGentlerBreakdown(): Promise<void> {
    if (this.state.isBusy || this.state.steps.length === 0) return;

    const nextLevel = this.state.gentlenessLevel + 1;
    this.emit({
      isBusy: true,
      message: {
        text: 'Softening the steps so starting feels effortless...',
        mood: 'thinking',
      },
    });

    const invocation = await this.provider.makeGentler(
      this.state.steps,
      nextLevel,
    );
    const steps = draftsToSteps(invocation.output.steps, this.state.steps);
    const firstPending = steps.findIndex((s) => s.status === 'pending');

    this.emit({
      steps,
      gentlenessLevel: nextLevel,
      activeStepIndex: firstPending === -1 ? 0 : firstPending,
      isBusy: false,
      message: {
        text: invocation.output.reassurance,
        mood: 'gentle',
      },
      toolLog: this.appendToolRecord({
        toolName: invocation.toolName,
        args: invocation.args,
        result: {
          stepCount: steps.length,
          reassurance: invocation.output.reassurance,
        },
        durationMs: invocation.durationMs,
        provider: invocation.provider,
      }),
    });
  }

  updateStep(stepId: string, patch: Partial<Pick<MicroStep, 'title' | 'estimatedMinutes'>>): void {
    const steps = this.state.steps.map((s) =>
      s.id === stepId
        ? {
            ...s,
            ...patch,
            estimatedMinutes:
              patch.estimatedMinutes !== undefined
                ? Math.max(1, Math.min(60, Math.round(patch.estimatedMinutes)))
                : s.estimatedMinutes,
          }
        : s,
    );
    this.emit({ steps });
  }

  addCustomStep(title: string, estimatedMinutes = 5): void {
    const trimmed = title.trim();
    if (!trimmed) return;
    const newStep: MicroStep = {
      id: makeId('step'),
      title: trimmed,
      estimatedMinutes: Math.max(1, Math.min(60, Math.round(estimatedMinutes))),
      status: 'pending',
    };
    this.emit({
      steps: [...this.state.steps, newStep],
    });
  }

  removeStep(stepId: string): void {
    const steps = this.state.steps.filter((s) => s.id !== stepId);
    this.emit({ steps });
  }

  approvePlan(): void {
    if (this.state.steps.length === 0) return;
    const firstIdx = this.state.steps.findIndex((s) => s.status === 'pending');
    const activeIdx = firstIdx === -1 ? 0 : firstIdx;

    const steps = this.state.steps.map((s, idx) =>
      idx === activeIdx && s.status === 'pending'
        ? { ...s, status: 'active' as const }
        : s,
    );

    this.emit({
      phase: 'focusing',
      steps,
      activeStepIndex: activeIdx,
      message: {
        text: "Just one tiny pebble at a time. I'm right here with you.",
        mood: 'happy',
      },
    });
  }

  async completeActiveStep(): Promise<void> {
    if (this.state.isBusy || this.state.phase !== 'focusing') return;
    const current = this.state.steps[this.state.activeStepIndex];
    if (!current) return;

    const now = new Date().toISOString();
    let nextActiveIndex = -1;

    const updatedSteps = this.state.steps.map((s, idx) => {
      if (idx === this.state.activeStepIndex) {
        return { ...s, status: 'done' as const, completedAt: now };
      }
      return s;
    });

    nextActiveIndex = updatedSteps.findIndex((s) => s.status === 'pending');
    if (nextActiveIndex !== -1) {
      updatedSteps[nextActiveIndex] = {
        ...updatedSteps[nextActiveIndex],
        status: 'active',
      };
    }

    const remainingCount = updatedSteps.filter(
      (s) => s.status === 'pending' || s.status === 'active',
    ).length;

    const invocation = await this.provider.celebrateStep(
      current.title,
      remainingCount,
    );

    const allDone = remainingCount === 0;
    const hasRescheduled = updatedSteps.some((s) => s.status === 'rescheduled');

    this.emit({
      phase: allDone ? 'completed' : 'focusing',
      steps: updatedSteps,
      activeStepIndex: nextActiveIndex === -1 ? this.state.activeStepIndex : nextActiveIndex,
      celebrationTrigger: this.state.celebrationTrigger + 1,
      message: {
        text: invocation.output.celebrationMessage,
        subtext: allDone
          ? hasRescheduled
            ? 'Anything you tucked away for later is safely waiting—no rush at all.'
            : 'Take a breath and celebrate your gentle momentum!'
          : invocation.output.nextPrompt,
        mood: 'celebrating',
      },
      toolLog: this.appendToolRecord({
        toolName: invocation.toolName,
        args: invocation.args,
        result: { ...invocation.output },
        durationMs: invocation.durationMs,
        provider: invocation.provider,
      }),
    });
  }

  async rescheduleActiveStep(target: RescheduleTarget): Promise<void> {
    if (this.state.isBusy || this.state.phase !== 'focusing') return;
    const current = this.state.steps[this.state.activeStepIndex];
    if (!current) return;

    const updatedSteps = this.state.steps.map((s, idx) =>
      idx === this.state.activeStepIndex
        ? { ...s, status: 'rescheduled' as const, rescheduledTo: target }
        : s,
    );

    const nextActiveIndex = updatedSteps.findIndex((s) => s.status === 'pending');
    if (nextActiveIndex !== -1) {
      updatedSteps[nextActiveIndex] = {
        ...updatedSteps[nextActiveIndex],
        status: 'active',
      };
    }

    const invocation = await this.provider.rescheduleStep(current.title, target);
    const remainingCount = updatedSteps.filter(
      (s) => s.status === 'pending' || s.status === 'active',
    ).length;

    this.emit({
      phase: remainingCount === 0 ? 'completed' : 'focusing',
      steps: updatedSteps,
      activeStepIndex: nextActiveIndex === -1 ? this.state.activeStepIndex : nextActiveIndex,
      message: {
        text: invocation.output.kindNote,
        subtext:
          remainingCount === 0
            ? 'You listened to your energy today, and that counts.'
            : 'Ready for the next light step whenever you are.',
        mood: 'resting',
      },
      toolLog: this.appendToolRecord({
        toolName: invocation.toolName,
        args: invocation.args,
        result: { ...invocation.output },
        durationMs: invocation.durationMs,
        provider: invocation.provider,
      }),
    });
  }

  returnToReview(): void {
    if (this.state.steps.length === 0) return;
    const steps = this.state.steps.map((s) =>
      s.status === 'active' ? { ...s, status: 'pending' as const } : s,
    );
    this.emit({
      phase: 'review',
      steps,
      message: {
        text: 'Let’s adjust the plan together—no pressure.',
        mood: 'gentle',
      },
    });
  }

  reset(): void {
    const fresh = createInitialAgentState();
    this.state = fresh;
    for (const listener of this.listeners) {
      listener(this.state);
    }
  }
}
