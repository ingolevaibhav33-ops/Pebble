import type { CompanionState, CompanionStatus } from '../api/pebbleApi';

interface PebbleMascotProps {
  companion: CompanionStatus;
  celebrationTrigger: number;
}

const STATE_BADGE: Record<
  CompanionState,
  { label: string; bg: string; color: string }
> = {
  idle: {
    label: 'Idle & Curious',
    bg: 'var(--mint-glow)',
    color: 'var(--on-mint)',
  },
  thinking: {
    label: 'Thinking Gently',
    bg: 'var(--berry-blush)',
    color: 'var(--on-blush)',
  },
  planning: {
    label: 'Planning Steps',
    bg: 'var(--mint-glow)',
    color: 'var(--on-mint)',
  },
  focusing: {
    label: 'Focusing Together',
    bg: 'var(--mint-glow)',
    color: 'var(--on-mint)',
  },
  cheering: {
    label: 'Cheering You On!',
    bg: 'var(--berry-blush)',
    color: 'var(--on-blush)',
  },
  resting: {
    label: 'Resting · Zero Guilt',
    bg: 'var(--surface-soft)',
    color: 'var(--ink-secondary)',
  },
};

export function PebbleMascot({
  companion,
  celebrationTrigger,
}: PebbleMascotProps) {
  const { state, caption } = companion;
  const badge = STATE_BADGE[state] ?? STATE_BADGE.idle;
  const motionClass = `animate-pebble-${state}`;

  return (
    <section
      aria-label="Pebble companion"
      className="expressive-card-elevated"
      style={{
        display: 'flex',
        alignItems: 'center',
        gap: '20px',
        padding: '20px 24px',
      }}
    >
      <div
        key={`${state}-${celebrationTrigger}`}
        className={motionClass}
        style={{
          position: 'relative',
          width: 94,
          height: 88,
          flexShrink: 0,
        }}
        aria-hidden="true"
      >
        {state === 'cheering' && (
          <>
            <svg
              className="animate-sparkle"
              width="20"
              height="20"
              viewBox="0 0 24 24"
              style={{ position: 'absolute', top: -4, left: 2 }}
            >
              <path
                d="M12 2L14.3 9.7L22 12L14.3 14.3L12 22L9.7 14.3L2 12L9.7 9.7Z"
                fill="var(--terracotta)"
              />
            </svg>
            <svg
              className="animate-sparkle"
              width="16"
              height="16"
              viewBox="0 0 24 24"
              style={{
                position: 'absolute',
                top: 2,
                right: 2,
                animationDelay: '130ms',
              }}
            >
              <path
                d="M12 2L14.3 9.7L22 12L14.3 14.3L12 22L9.7 14.3L2 12L9.7 9.7Z"
                fill="var(--sage)"
              />
            </svg>
          </>
        )}

        <svg viewBox="0 0 132 126" width="94" height="88">
          <ellipse
            cx="66"
            cy="115"
            rx="40"
            ry="6.5"
            fill="rgba(36, 32, 28, 0.10)"
          />

          {/* Botanical sprout crest */}
          <path
            d="M66 25 C66 14, 75 8, 84 11 C83 20, 74 25, 66 25 Z"
            fill="#2F6F5E"
          />
          <path
            d="M65 26 C62 18, 53 14, 48 17 C50 24, 58 27, 65 26 Z"
            fill="#6EE7B7"
          />
          <path
            d="M65.5 24 L65.5 31"
            stroke="#255A4C"
            strokeWidth="2.6"
            strokeLinecap="round"
          />

          {/* Smooth river-pebble silhouette */}
          <path
            d="M22 76 C18 46, 37 26, 66 26 C95 26, 113 46, 110 75 C107 98, 89 108, 65 108 C39 108, 25 97, 22 76 Z"
            fill={state === 'cheering' ? '#F3ECE0' : '#ECE3D4'}
            stroke="#D5C8B4"
            strokeWidth="2.8"
          />

          <path
            d="M39 40 C50 32, 68 31, 80 35"
            fill="none"
            stroke="rgba(255, 255, 255, 0.8)"
            strokeWidth="4.5"
            strokeLinecap="round"
          />

          {/* Berry-blush cheeks */}
          <ellipse cx="41" cy="75" rx="7.5" ry="4.2" fill="#E06D53" opacity="0.34" />
          <ellipse cx="91" cy="75" rx="7.5" ry="4.2" fill="#E06D53" opacity="0.34" />

          {/* Eyes across all 6 states */}
          {state === 'cheering' ? (
            <>
              <path
                d="M44 64 Q50 55 56 64"
                fill="none"
                stroke="#24201C"
                strokeWidth="3.4"
                strokeLinecap="round"
              />
              <path
                d="M76 64 Q82 55 88 64"
                fill="none"
                stroke="#24201C"
                strokeWidth="3.4"
                strokeLinecap="round"
              />
            </>
          ) : state === 'resting' ? (
            <>
              <path
                d="M44 64 Q50 69 56 64"
                fill="none"
                stroke="#24201C"
                strokeWidth="3"
                strokeLinecap="round"
              />
              <path
                d="M76 64 Q82 69 88 64"
                fill="none"
                stroke="#24201C"
                strokeWidth="3"
                strokeLinecap="round"
              />
            </>
          ) : state === 'thinking' || state === 'planning' ? (
            <>
              <path
                d="M44 54 Q50 51 55 54"
                fill="none"
                stroke="#544B42"
                strokeWidth="2.4"
                strokeLinecap="round"
              />
              <circle cx="50" cy="63" r="4" fill="#24201C" />
              <circle cx="82" cy="60.5" r="4.2" fill="#24201C" />
              <circle cx="48.5" cy="61.5" r="1.4" fill="#FFFFFF" />
              <circle cx="80.5" cy="59" r="1.4" fill="#FFFFFF" />
            </>
          ) : state === 'focusing' ? (
            <>
              <path
                d="M45 55 L55 57"
                fill="none"
                stroke="#544B42"
                strokeWidth="2.2"
                strokeLinecap="round"
              />
              <path
                d="M87 55 L77 57"
                fill="none"
                stroke="#544B42"
                strokeWidth="2.2"
                strokeLinecap="round"
              />
              <circle cx="50" cy="63" r="4.1" fill="#24201C" />
              <circle cx="82" cy="63" r="4.1" fill="#24201C" />
              <circle cx="48.5" cy="61.3" r="1.5" fill="#FFFFFF" />
              <circle cx="80.5" cy="61.3" r="1.5" fill="#FFFFFF" />
            </>
          ) : (
            <>
              <circle cx="50" cy="63" r="4.1" fill="#24201C" />
              <circle cx="82" cy="63" r="4.1" fill="#24201C" />
              <circle cx="48.5" cy="61.3" r="1.5" fill="#FFFFFF" />
              <circle cx="80.5" cy="61.3" r="1.5" fill="#FFFFFF" />
            </>
          )}

          {/* Mouth */}
          {state === 'thinking' || state === 'planning' ? (
            <ellipse cx="66" cy="77" rx="3.4" ry="3.8" fill="#24201C" />
          ) : state === 'cheering' ? (
            <path
              d="M57 73 Q66 85 75 73 Z"
              fill="#E06D53"
              stroke="#24201C"
              strokeWidth="2.4"
              strokeLinejoin="round"
            />
          ) : (
            <path
              d="M58 75 Q66 81 74 75"
              fill="none"
              stroke="#24201C"
              strokeWidth="2.8"
              strokeLinecap="round"
            />
          )}
        </svg>
      </div>

      <div style={{ flex: 1, minWidth: 0 }} aria-live="polite">
        <span
          style={{
            display: 'inline-flex',
            alignItems: 'center',
            fontSize: '0.74rem',
            fontWeight: 700,
            letterSpacing: '0.03em',
            textTransform: 'uppercase',
            color: badge.color,
            background: badge.bg,
            padding: '4px 12px',
            borderRadius: 'var(--radius-pill)',
            marginBottom: '8px',
          }}
        >
          {badge.label}
        </span>

        <p
          style={{
            margin: 0,
            fontSize: '1.06rem',
            lineHeight: 1.5,
            fontWeight: 600,
            color: 'var(--ink-primary)',
          }}
        >
          {caption}
        </p>
      </div>
    </section>
  );
}
