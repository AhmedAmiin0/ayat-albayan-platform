import { describe, expect, it } from 'vitest';
import { EVENT_KINDS, parseDomainEvent } from './events.schemas';

const ID = '7d3f6a52-8f4e-4c55-9f0e-5a2b1c3d4e5f';
const OTHER = '0b6c1d2e-3f40-4a51-8b62-7c8d9e0f1a2b';
const AT = '2026-12-18T08:00:00.000+00:00';

const event = (payload: Record<string, unknown>) =>
  parseDomainEvent({ id: ID, kind: 'lesson_ring.updated', payload, occurred_at: AT });

describe('lesson_ring.updated (docs/79 §5)', () => {
  it('is in the catalogue and carries the ring and the lesson ids only', () => {
    expect(EVENT_KINDS).toContain('lesson_ring.updated');
    expect(event({ ring_id: ID, lesson_id: OTHER }).ok).toBe(true);
  });

  it('refuses a payload with a name or without its lesson', () => {
    expect(event({ ring_id: ID }).ok).toBe(false);
    expect(event({ ring_id: ID, lesson_id: OTHER, caller: 'x' }).ok).toBe(false);
  });
});
