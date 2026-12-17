import { useState, type FormEvent } from 'react';
import { Sparkles, ArrowRight, BatteryLow, BatteryMedium, BatteryFull } from 'lucide-react';
import type { EnergyLevel } from '../api/pebbleApi';

interface GoalInputProps {
  isBusy: boolean;
  onSubmitGoal: (
    goalTitle: string,
    energyLevel: EnergyLevel,
    timeBudgetMin: number,
  ) => void;
}

const ENERGY_OPTIONS: Array<{
  value: EnergyLevel;
  label: string;
  hint: string;
}> = [
  { value: 'low', label: 'Low energy', hint: 'Tiny 2-4m bites' },
  { value: 'medium', label: 'Steady', hint: 'Calm 4-8m steps' },
  { value: 'high', label: 'Energized', hint: 'Up to 12m blocks' },
];

const TIME_BUDGETS = [15, 25, 45];

const SAMPLE_GOALS = [
  'Clean my messy desk',
  'Write a weekly project update',
  'Fix the login bug in my app',
  'Organize kitchen & dishes',
];

export function GoalInput({ isBusy, onSubmitGoal }: GoalInputProps) {
  const [goal, setGoal] = useState('');
  const [energy, setEnergy] = useState<EnergyLevel>('medium');
  const [budget, setBudget] = useState<number>(25);

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    if (!goal.trim() || isBusy) return;
    onSubmitGoal(goal.trim(), energy, budget);
  };

  return (
    <section
      aria-label="Enter a goal"
      className="expressive-card animate-surface-enter"
      style={{ padding: '26px' }}
    >
      <h2 style={{ margin: '0 0 6px', fontSize: '1.42rem', fontWeight: 600 }}>
        What feels big right now?
      </h2>
      <p style={{ margin: '0 0 18px', fontSize: '0.96rem', color: 'var(--ink-secondary)' }}>
        Tell Pebble your goal and how your energy feels today. We&apos;ll shape a gentle plan together.
      </p>

      <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: '10px' }}>
          <input
            type="text"
            value={goal}
            onChange={(e) => setGoal(e.target.value)}
            placeholder="e.g., Clean my desk, Draft Q4 update..."
            disabled={isBusy}
            aria-label="Big task or goal"
            style={{
              flex: '1 1 260px',
              padding: '12px 16px',
              borderRadius: 'var(--radius-md)',
              border: '1.5px solid var(--border-strong)',
              background: 'var(--surface-soft)',
              fontSize: '0.98rem',
            }}
          />
          <button
            type="submit"
            disabled={!goal.trim() || isBusy}
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              justifyContent: 'center',
              gap: '8px',
              padding: '0 24px',
              borderRadius: 'var(--radius-pill)',
              border: 'none',
              background: !goal.trim() || isBusy ? 'var(--border-subtle)' : 'var(--sage)',
              color: !goal.trim() || isBusy ? 'var(--ink-muted)' : '#FFFFFF',
              fontWeight: 700,
              fontSize: '0.95rem',
            }}
          >
            <Sparkles size={17} />
            <span>{isBusy ? 'Planning...' : 'Shape Plan'}</span>
            <ArrowRight size={16} />
          </button>
        </div>

        {/* Energy selector & Time budget */}
        <div
          style={{
            display: 'flex',
            flexWrap: 'wrap',
            justifyContent: 'space-between',
            alignItems: 'center',
            gap: '12px',
            padding: '14px 16px',
            borderRadius: 'var(--radius-md)',
            background: 'var(--surface-soft)',
            border: '1px solid var(--border-subtle)',
          }}
        >
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: '8px', alignItems: 'center' }}>
            <span style={{ fontSize: '0.82rem', fontWeight: 700, color: 'var(--ink-secondary)' }}>
              Energy:
            </span>
            {ENERGY_OPTIONS.map((opt) => {
              const selected = energy === opt.value;
              const Icon =
                opt.value === 'low'
                  ? BatteryLow
                  : opt.value === 'medium'
                    ? BatteryMedium
                    : BatteryFull;
              return (
                <button
                  key={opt.value}
                  type="button"
                  aria-pressed={selected}
                  onClick={() => setEnergy(opt.value)}
                  style={{
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: '6px',
                    padding: '0 14px',
                    borderRadius: 'var(--radius-pill)',
                    border: selected ? '1.5px solid var(--sage)' : '1.5px solid var(--border-subtle)',
                    background: selected ? 'var(--mint-glow)' : 'var(--surface-card)',
                    color: selected ? 'var(--on-mint)' : 'var(--ink-primary)',
                    fontSize: '0.84rem',
                    fontWeight: 700,
                  }}
                >
                  <Icon size={15} />
                  <span>{opt.label}</span>
                </button>
              );
            })}
          </div>

          <div style={{ display: 'flex', gap: '6px', alignItems: 'center' }}>
            <span style={{ fontSize: '0.82rem', fontWeight: 700, color: 'var(--ink-secondary)' }}>
              Time:
            </span>
            {TIME_BUDGETS.map((m) => {
              const selected = budget === m;
              return (
                <button
                  key={m}
                  type="button"
                  aria-pressed={selected}
                  onClick={() => setBudget(m)}
                  style={{
                    padding: '0 12px',
                    borderRadius: 'var(--radius-pill)',
                    border: selected ? '1.5px solid var(--sage)' : '1.5px solid var(--border-subtle)',
                    background: selected ? 'var(--sage)' : 'var(--surface-card)',
                    color: selected ? '#FFFFFF' : 'var(--ink-primary)',
                    fontSize: '0.82rem',
                    fontWeight: 700,
                  }}
                >
                  {m}m
                </button>
              );
            })}
          </div>
        </div>
      </form>

      <div
        style={{
          marginTop: '16px',
          display: 'flex',
          flexWrap: 'wrap',
          alignItems: 'center',
          gap: '8px',
        }}
      >
        <span style={{ fontSize: '0.84rem', fontWeight: 600, color: 'var(--ink-secondary)' }}>
          Try one:
        </span>
        {SAMPLE_GOALS.map((sample) => (
          <button
            key={sample}
            type="button"
            disabled={isBusy}
            onClick={() => {
              setGoal(sample);
              onSubmitGoal(sample, energy, budget);
            }}
            style={{
              padding: '0 14px',
              borderRadius: 'var(--radius-pill)',
              border: '1.5px solid var(--border-subtle)',
              background: 'var(--surface-soft)',
              color: 'var(--ink-primary)',
              fontSize: '0.84rem',
              fontWeight: 600,
            }}
          >
            {sample}
          </button>
        ))}
      </div>
    </section>
  );
}
