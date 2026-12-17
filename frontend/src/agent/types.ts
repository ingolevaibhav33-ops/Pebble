export type AgentPhase =
  | 'idle'
  | 'planning'
  | 'review'
  | 'focusing'
  | 'completed';

export type MascotMood =
  | 'idle'
  | 'thinking'
  | 'happy'
  | 'celebrating'
  | 'gentle'
  | 'resting';

export type StepStatus = 'pending' | 'active' | 'done' | 'rescheduled';

export type RescheduleTarget = 'later_today' | 'tomorrow' | 'next_week';

export interface MicroStep {
  id: string;
  title: string;
  /** Estimated duration in minutes (kept small, typically 2-15 min) */
  estimatedMinutes: number;
  /** Optional tiny physical/mental nudge to lower activation energy */
  tinyNudge?: string;
  status: StepStatus;
  rescheduledTo?: RescheduleTarget;
  completedAt?: string;
}

export type ToolName =
  | 'breakdown_goal'
  | 'make_gentler_breakdown'
  | 'celebrate_step'
  | 'reschedule_step';

export interface ToolCallRecord {
  id: string;
  timestamp: string;
  toolName: ToolName;
  args: Record<string, unknown>;
  result: Record<string, unknown>;
  durationMs: number;
  provider: 'mock' | 'openai-compatible';
}

export interface AgentMessage {
  text: string;
  subtext?: string;
  mood: MascotMood;
}

export interface AgentState {
  phase: AgentPhase;
  goal: string;
  steps: MicroStep[];
  activeStepIndex: number;
  gentlenessLevel: number;
  isBusy: boolean;
  message: AgentMessage;
  celebrationTrigger: number;
  toolLog: ToolCallRecord[];
}

export interface LLMSettings {
  mode: 'mock' | 'openai-compatible';
  apiKey: string;
  baseUrl: string;
  model: string;
}
