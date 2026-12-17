import { PEBBLE_TOOLS } from './tools';
import {
  mockBreakdownGoal,
  mockCelebrateStep,
  mockMakeGentler,
  mockRescheduleStep,
  type GeneratedStepDraft,
} from './mockResponses';
import type { LLMSettings, MicroStep, RescheduleTarget, ToolName } from './types';

export interface ToolInvocationResult<T = Record<string, unknown>> {
  toolName: ToolName;
  args: Record<string, unknown>;
  output: T;
  durationMs: number;
  provider: 'mock' | 'openai-compatible';
}

export interface BreakdownOutput {
  steps: GeneratedStepDraft[];
  encouragement: string;
}

export interface GentlerOutput {
  steps: GeneratedStepDraft[];
  reassurance: string;
}

export interface CelebrateOutput {
  celebrationMessage: string;
  nextPrompt?: string;
}

export interface RescheduleOutput {
  kindNote: string;
}

export interface AgentLLMProvider {
  readonly kind: 'mock' | 'openai-compatible';
  breakdownGoal(goal: string): Promise<ToolInvocationResult<BreakdownOutput>>;
  makeGentler(
    steps: MicroStep[],
    gentlenessLevel: number,
  ): Promise<ToolInvocationResult<GentlerOutput>>;
  celebrateStep(
    completedTitle: string,
    remainingCount: number,
  ): Promise<ToolInvocationResult<CelebrateOutput>>;
  rescheduleStep(
    stepTitle: string,
    target: RescheduleTarget,
  ): Promise<ToolInvocationResult<RescheduleOutput>>;
}

const delay = (ms: number) =>
  ms > 0 ? new Promise((resolve) => setTimeout(resolve, ms)) : Promise.resolve();

export class MockPebbleLLMProvider implements AgentLLMProvider {
  readonly kind = 'mock' as const;
  private readonly simulatedLatencyMs: number;

  constructor(simulatedLatencyMs = 450) {
    this.simulatedLatencyMs = simulatedLatencyMs;
  }

  async breakdownGoal(
    goal: string,
  ): Promise<ToolInvocationResult<BreakdownOutput>> {
    const start = performance.now();
    await delay(this.simulatedLatencyMs);
    const output = mockBreakdownGoal(goal);
    return {
      toolName: 'breakdown_goal',
      args: { goal },
      output,
      durationMs: Math.round(performance.now() - start),
      provider: this.kind,
    };
  }

  async makeGentler(
    steps: MicroStep[],
    gentlenessLevel: number,
  ): Promise<ToolInvocationResult<GentlerOutput>> {
    const start = performance.now();
    await delay(this.simulatedLatencyMs);
    const output = mockMakeGentler(steps, gentlenessLevel);
    return {
      toolName: 'make_gentler_breakdown',
      args: {
        stepCount: steps.length,
        gentlenessLevel,
      },
      output,
      durationMs: Math.round(performance.now() - start),
      provider: this.kind,
    };
  }

  async celebrateStep(
    completedTitle: string,
    remainingCount: number,
  ): Promise<ToolInvocationResult<CelebrateOutput>> {
    const start = performance.now();
    await delay(Math.min(this.simulatedLatencyMs, 220));
    const output = mockCelebrateStep(completedTitle, remainingCount);
    return {
      toolName: 'celebrate_step',
      args: { completedTitle, remainingCount },
      output,
      durationMs: Math.round(performance.now() - start),
      provider: this.kind,
    };
  }

  async rescheduleStep(
    stepTitle: string,
    target: RescheduleTarget,
  ): Promise<ToolInvocationResult<RescheduleOutput>> {
    const start = performance.now();
    await delay(Math.min(this.simulatedLatencyMs, 220));
    const output = mockRescheduleStep(stepTitle, target);
    return {
      toolName: 'reschedule_step',
      args: { stepTitle, target },
      output,
      durationMs: Math.round(performance.now() - start),
      provider: this.kind,
    };
  }
}

export class OpenAICompatibleProvider implements AgentLLMProvider {
  readonly kind = 'openai-compatible' as const;
  private readonly settings: LLMSettings;
  private readonly fallback = new MockPebbleLLMProvider(150);

  constructor(settings: LLMSettings) {
    this.settings = settings;
  }

  private async invokeTool<T>(
    toolName: ToolName,
    userPrompt: string,
    args: Record<string, unknown>,
  ): Promise<ToolInvocationResult<T>> {
    const start = performance.now();
    const toolDef = PEBBLE_TOOLS.find((t) => t.function.name === toolName);
    const endpoint = `${this.settings.baseUrl.replace(/\/$/, '')}/chat/completions`;

    const response = await fetch(endpoint, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${this.settings.apiKey}`,
      },
      body: JSON.stringify({
        model: this.settings.model,
        temperature: 0.6,
        messages: [
          {
            role: 'system',
            content:
              'You are PebblePal, a warm, gentle, zero-guilt focus companion. Always respond by calling the requested tool with concise, low-friction steps (2-15 minutes).',
          },
          { role: 'user', content: userPrompt },
        ],
        tools: toolDef ? [toolDef] : PEBBLE_TOOLS,
        tool_choice: { type: 'function', function: { name: toolName } },
      }),
    });

    if (!response.ok) {
      throw new Error(`LLM API returned ${response.status}`);
    }

    const data = (await response.json()) as {
      choices?: Array<{
        message?: {
          tool_calls?: Array<{
            function?: { arguments?: string };
          }>;
        };
      }>;
    };

    const rawArgs =
      data.choices?.[0]?.message?.tool_calls?.[0]?.function?.arguments;
    if (!rawArgs) {
      throw new Error('LLM response did not include tool_calls arguments');
    }

    const parsed = JSON.parse(rawArgs) as T;
    return {
      toolName,
      args,
      output: parsed,
      durationMs: Math.round(performance.now() - start),
      provider: this.kind,
    };
  }

  async breakdownGoal(
    goal: string,
  ): Promise<ToolInvocationResult<BreakdownOutput>> {
    try {
      return await this.invokeTool<BreakdownOutput>(
        'breakdown_goal',
        `Break this goal into 3-5 tiny, low-friction micro-steps: "${goal}"`,
        { goal },
      );
    } catch {
      return this.fallback.breakdownGoal(goal);
    }
  }

  async makeGentler(
    steps: MicroStep[],
    gentlenessLevel: number,
  ): Promise<ToolInvocationResult<GentlerOutput>> {
    try {
      return await this.invokeTool<GentlerOutput>(
        'make_gentler_breakdown',
        `Make these steps even gentler (level ${gentlenessLevel}): ${JSON.stringify(
          steps.map((s) => ({
            title: s.title,
            estimatedMinutes: s.estimatedMinutes,
            status: s.status,
          })),
        )}`,
        { stepCount: steps.length, gentlenessLevel },
      );
    } catch {
      return this.fallback.makeGentler(steps, gentlenessLevel);
    }
  }

  async celebrateStep(
    completedTitle: string,
    remainingCount: number,
  ): Promise<ToolInvocationResult<CelebrateOutput>> {
    try {
      return await this.invokeTool<CelebrateOutput>(
        'celebrate_step',
        `Celebrate completing "${completedTitle}" with ${remainingCount} steps remaining.`,
        { completedTitle, remainingCount },
      );
    } catch {
      return this.fallback.celebrateStep(completedTitle, remainingCount);
    }
  }

  async rescheduleStep(
    stepTitle: string,
    target: RescheduleTarget,
  ): Promise<ToolInvocationResult<RescheduleOutput>> {
    try {
      return await this.invokeTool<RescheduleOutput>(
        'reschedule_step',
        `Write a warm, guilt-free note for rescheduling "${stepTitle}" to ${target}.`,
        { stepTitle, target },
      );
    } catch {
      return this.fallback.rescheduleStep(stepTitle, target);
    }
  }
}

export function createLLMProvider(settings: LLMSettings): AgentLLMProvider {
  if (settings.mode === 'openai-compatible' && settings.apiKey.trim()) {
    return new OpenAICompatibleProvider(settings);
  }
  return new MockPebbleLLMProvider();
}
