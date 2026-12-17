import { useState } from 'react';
import { Sparkles, ChevronDown, ChevronUp } from 'lucide-react';
import { describeTraceEntry, type ToolTraceEntry } from '../api/pebbleApi';

interface AgentInspectorProps {
  trace: ToolTraceEntry[];
}

export function AgentInspector({ trace }: AgentInspectorProps) {
  const [open, setOpen] = useState(false);

  return (
    <aside
      aria-label="Agent Trace Drawer"
      className="expressive-card"
      style={{
        borderRadius: 'var(--radius-md)',
        overflow: 'hidden',
      }}
    >
      <button
        type="button"
        aria-expanded={open}
        onClick={() => setOpen((v) => !v)}
        style={{
          width: '100%',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          padding: '0 18px',
          border: 'none',
          background: 'var(--surface-soft)',
          color: 'var(--ink-primary)',
          fontSize: '0.88rem',
          fontWeight: 700,
        }}
      >
        <span style={{ display: 'inline-flex', alignItems: 'center', gap: '8px' }}>
          <Sparkles size={15} color="var(--sage)" />
          <span>Agent Trace ({trace.length})</span>
        </span>
        {open ? <ChevronUp size={17} /> : <ChevronDown size={17} />}
      </button>

      {open && (
        <div
          style={{
            padding: '14px 18px',
            maxHeight: '280px',
            overflowY: 'auto',
            borderTop: '1.5px solid var(--border-subtle)',
            display: 'flex',
            flexDirection: 'column',
            gap: '10px',
          }}
        >
          {trace.length === 0 ? (
            <p style={{ margin: 0, fontSize: '0.86rem', color: 'var(--ink-secondary)' }}>
              No agent actions yet. Enter a goal above to see Pebble&apos;s
              decisions in plain English.
            </p>
          ) : (
            trace.map((entry) => (
              <div
                key={entry.id}
                style={{
                  padding: '12px 14px',
                  borderRadius: '12px',
                  background: 'var(--surface-soft)',
                  border: '1px solid var(--border-subtle)',
                }}
              >
                <div
                  style={{
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'center',
                    gap: '8px',
                    marginBottom: '4px',
                  }}
                >
                  <span
                    style={{
                      fontSize: '0.74rem',
                      fontWeight: 700,
                      padding: '2px 9px',
                      borderRadius: 'var(--radius-pill)',
                      background: 'var(--mint-glow)',
                      color: 'var(--on-mint)',
                    }}
                  >
                    {entry.tool_name}
                  </span>
                  <span style={{ fontSize: '0.76rem', color: 'var(--ink-muted)' }}>
                    {entry.provider} · {entry.duration_ms}ms
                  </span>
                </div>
                <p
                  style={{
                    margin: 0,
                    fontSize: '0.88rem',
                    color: 'var(--ink-primary)',
                    fontWeight: 500,
                  }}
                >
                  {describeTraceEntry(entry)}
                </p>
              </div>
            ))
          )}
        </div>
      )}
    </aside>
  );
}
