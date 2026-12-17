import { CalendarHeart, Clock } from 'lucide-react';
import type { RescheduleBucket, RescheduledItem } from '../api/pebbleApi';

interface NoGuiltQueueProps {
  items: RescheduledItem[];
}

const BUCKET_LABEL: Record<RescheduleBucket, string> = {
  later_today: 'Later Today',
  tomorrow: 'Tomorrow, Gently',
  parking_lot: 'Parking Lot',
  someday_gentle: 'Someday Gentle',
};

export function NoGuiltQueue({ items }: NoGuiltQueueProps) {
  return (
    <section
      aria-label="No-Guilt Tomorrow Queue"
      className="expressive-card animate-surface-enter"
      style={{ padding: '24px' }}
    >
      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          flexWrap: 'wrap',
          gap: '10px',
          marginBottom: '14px',
        }}
      >
        <div>
          <h2 style={{ margin: 0, fontSize: '1.35rem', fontWeight: 600 }}>
            No-Guilt Tomorrow Queue
          </h2>
          <p
            style={{
              margin: '4px 0 0',
              fontSize: '0.92rem',
              color: 'var(--ink-secondary)',
            }}
          >
            Steps tucked away for when your energy is ready. Zero overdue
            badges, zero pressure.
          </p>
        </div>

        <span
          style={{
            display: 'inline-flex',
            alignItems: 'center',
            gap: '6px',
            padding: '5px 12px',
            borderRadius: 'var(--radius-pill)',
            background: 'var(--mint-glow)',
            color: 'var(--on-mint)',
            fontSize: '0.82rem',
            fontWeight: 700,
          }}
        >
          <CalendarHeart size={15} />
          <span>{items.length} tucked safely</span>
        </span>
      </div>

      {items.length === 0 ? (
        <div
          style={{
            padding: '28px 18px',
            borderRadius: 'var(--radius-md)',
            background: 'var(--surface-soft)',
            border: '1px dashed var(--border-strong)',
            textAlign: 'center',
            color: 'var(--ink-secondary)',
            fontSize: '0.92rem',
          }}
        >
          Nothing in your queue yet. Whenever a step feels like &ldquo;not
          today,&rdquo; Pebble will keep it safe here.
        </div>
      ) : (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
          {items.map((item) => (
            <div
              key={`${item.step_id}-${item.rescheduled_at}`}
              style={{
                padding: '14px 16px',
                borderRadius: 'var(--radius-md)',
                background: 'var(--surface-soft)',
                border: '1.5px solid var(--border-subtle)',
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'flex-start',
                flexWrap: 'wrap',
                gap: '10px',
              }}
            >
              <div style={{ flex: '1 1 240px' }}>
                <div style={{ fontWeight: 700, fontSize: '0.96rem' }}>
                  {item.title}
                </div>
                <div
                  style={{
                    marginTop: '4px',
                    fontSize: '0.85rem',
                    color: 'var(--ink-secondary)',
                  }}
                >
                  {item.kind_note}
                </div>
              </div>

              <div style={{ display: 'flex', gap: '8px', alignItems: 'center' }}>
                <span
                  style={{
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: '4px',
                    padding: '4px 10px',
                    borderRadius: 'var(--radius-pill)',
                    background: 'var(--surface-card)',
                    border: '1px solid var(--border-subtle)',
                    fontSize: '0.78rem',
                    fontWeight: 700,
                    color: 'var(--ink-secondary)',
                  }}
                >
                  <Clock size={12} />
                  {item.estimated_minutes}m
                </span>

                <span
                  style={{
                    padding: '4px 11px',
                    borderRadius: 'var(--radius-pill)',
                    background: 'var(--berry-blush)',
                    color: 'var(--on-blush)',
                    fontSize: '0.78rem',
                    fontWeight: 700,
                  }}
                >
                  {BUCKET_LABEL[item.target_bucket]}
                </span>
              </div>
            </div>
          ))}
        </div>
      )}
    </section>
  );
}
