import { useState, type FormEvent } from 'react';
import { X } from 'lucide-react';
import type { LLMSettings } from '../agent/types';

interface SettingsModalProps {
  settings: LLMSettings;
  onSave: (next: LLMSettings) => void;
  onClose: () => void;
}

export function SettingsModal({
  settings,
  onSave,
  onClose,
}: SettingsModalProps) {
  const [draft, setDraft] = useState<LLMSettings>(settings);

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    onSave(draft);
    onClose();
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="LLM Provider Settings"
      style={{
        position: 'fixed',
        inset: 0,
        background: 'rgba(36, 32, 28, 0.42)',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        padding: '16px',
        zIndex: 50,
      }}
    >
      <div
        className="expressive-card-elevated"
        style={{
          width: '100%',
          maxWidth: '460px',
          padding: '24px',
        }}
      >
        <div
          style={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            marginBottom: '16px',
          }}
        >
          <h3 style={{ margin: 0, fontSize: '1.25rem' }}>Agent LLM Provider</h3>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close settings"
            style={{
              width: 44,
              height: 44,
              display: 'inline-flex',
              alignItems: 'center',
              justifyContent: 'center',
              borderRadius: 'var(--radius-sm)',
              border: 'none',
              background: 'transparent',
              color: 'var(--ink-secondary)',
            }}
          >
            <X size={20} />
          </button>
        </div>

        <form
          onSubmit={handleSubmit}
          style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}
        >
          <label style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
            <span style={{ fontSize: '0.86rem', fontWeight: 700 }}>Mode</span>
            <select
              value={draft.mode}
              onChange={(e) =>
                setDraft({
                  ...draft,
                  mode: e.target.value as LLMSettings['mode'],
                })
              }
              style={{
                padding: '10px 12px',
                borderRadius: 'var(--radius-sm)',
                border: '1.5px solid var(--border-strong)',
                background: 'var(--surface-low)',
              }}
            >
              <option value="mock">Built-in Mock Agent (Instant, Offline)</option>
              <option value="openai-compatible">
                OpenAI-Compatible API (Tool Calling)
              </option>
            </select>
          </label>

          {draft.mode === 'openai-compatible' && (
            <>
              <label
                style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}
              >
                <span style={{ fontSize: '0.86rem', fontWeight: 700 }}>
                  API Base URL
                </span>
                <input
                  type="url"
                  value={draft.baseUrl}
                  onChange={(e) =>
                    setDraft({ ...draft, baseUrl: e.target.value })
                  }
                  placeholder="https://api.openai.com/v1"
                  style={{
                    padding: '10px 12px',
                    borderRadius: 'var(--radius-sm)',
                    border: '1.5px solid var(--border-strong)',
                    background: 'var(--surface-low)',
                  }}
                />
              </label>

              <label
                style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}
              >
                <span style={{ fontSize: '0.86rem', fontWeight: 700 }}>
                  Model
                </span>
                <input
                  type="text"
                  value={draft.model}
                  onChange={(e) =>
                    setDraft({ ...draft, model: e.target.value })
                  }
                  placeholder="gpt-4o-mini"
                  style={{
                    padding: '10px 12px',
                    borderRadius: 'var(--radius-sm)',
                    border: '1.5px solid var(--border-strong)',
                    background: 'var(--surface-low)',
                  }}
                />
              </label>

              <label
                style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}
              >
                <span style={{ fontSize: '0.86rem', fontWeight: 700 }}>
                  API Key (stored in browser localStorage)
                </span>
                <input
                  type="password"
                  value={draft.apiKey}
                  onChange={(e) =>
                    setDraft({ ...draft, apiKey: e.target.value })
                  }
                  placeholder="sk-..."
                  style={{
                    padding: '10px 12px',
                    borderRadius: 'var(--radius-sm)',
                    border: '1.5px solid var(--border-strong)',
                    background: 'var(--surface-low)',
                  }}
                />
              </label>
            </>
          )}

          <div
            style={{
              display: 'flex',
              justifyContent: 'flex-end',
              gap: '10px',
              marginTop: '8px',
            }}
          >
            <button
              type="button"
              onClick={onClose}
              style={{
                padding: '0 18px',
                borderRadius: 'var(--radius-sm)',
                border: '1.5px solid var(--border-strong)',
                background: 'var(--surface-lowest)',
                color: 'var(--ink-primary)',
                fontWeight: 600,
              }}
            >
              Cancel
            </button>
            <button
              type="submit"
              style={{
                padding: '0 22px',
                borderRadius: 'var(--radius-sm)',
                border: 'none',
                background: 'var(--primary)',
                color: '#FFFFFF',
                fontWeight: 700,
              }}
            >
              Save
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
