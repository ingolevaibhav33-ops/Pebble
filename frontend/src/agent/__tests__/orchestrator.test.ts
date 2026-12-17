import { describe, expect, it } from 'vitest';
import { MockPebbleLLMProvider } from '../llmClient';
import { PebbleOrchestrator } from '../orchestrator';

describe('PebbleOrchestrator', () => {
  it('breaks down a goal into micro-steps and logs tool call', async () => {
    const orchestrator = new PebbleOrchestrator(new MockPebbleLLMProvider(0));

    await orchestrator.submitGoal('Clean my messy desk');
    const state = orchestrator.getState();

    expect(state.phase).toBe('review');
    expect(state.steps.length).toBeGreaterThanOrEqual(3);
    expect(state.steps.every((s) => s.estimatedMinutes <= 15)).toBe(true);
    expect(state.toolLog[0]?.toolName).toBe('breakdown_goal');
  });

  it('supports gentler breakdown, step editing, and approval', async () => {
    const orchestrator = new PebbleOrchestrator(new MockPebbleLLMProvider(0));
    await orchestrator.submitGoal('Write a project proposal');

    const beforeCount = orchestrator.getState().steps.length;
    await orchestrator.requestGentlerBreakdown();

    const gentlerState = orchestrator.getState();
    expect(gentlerState.gentlenessLevel).toBe(1);
    expect(gentlerState.steps.length).toBeGreaterThanOrEqual(beforeCount);
    expect(gentlerState.toolLog[0]?.toolName).toBe('make_gentler_breakdown');

    const firstId = gentlerState.steps[0].id;
    orchestrator.updateStep(firstId, {
      title: 'Open blank doc and type title',
      estimatedMinutes: 2,
    });
    expect(orchestrator.getState().steps[0].title).toBe(
      'Open blank doc and type title',
    );

    orchestrator.approvePlan();
    expect(orchestrator.getState().phase).toBe('focusing');
    expect(orchestrator.getState().steps[0].status).toBe('active');
  });

  it('celebrates completed steps and reschedules unfinished ones without guilt', async () => {
    const orchestrator = new PebbleOrchestrator(new MockPebbleLLMProvider(0));
    await orchestrator.submitGoal('Study chapter 4');
    orchestrator.approvePlan();

    await orchestrator.completeActiveStep();
    let state = orchestrator.getState();
    expect(state.steps[0].status).toBe('done');
    expect(state.celebrationTrigger).toBe(1);
    expect(state.message.mood).toBe('celebrating');
    expect(state.toolLog[0]?.toolName).toBe('celebrate_step');

    await orchestrator.rescheduleActiveStep('tomorrow');
    state = orchestrator.getState();
    expect(state.steps[1].status).toBe('rescheduled');
    expect(state.steps[1].rescheduledTo).toBe('tomorrow');
    expect(state.message.mood).toBe('resting');
    expect(state.toolLog[0]?.toolName).toBe('reschedule_step');
  });
});
