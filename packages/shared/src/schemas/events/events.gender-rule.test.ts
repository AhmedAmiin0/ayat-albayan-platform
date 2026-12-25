import { describe, expect, it } from 'vitest';
import { EVENT_KINDS, parseDomainEvent } from './events.schemas';

const ID = '7d3f6a52-8f4e-4c55-9f0e-5a2b1c3d4e5f';
const BY = '0a2f6a52-8f4e-4c55-9f0e-5a2b1c3d4e5f';
const KIND = 'gender_rule.changed';

const event = (payload: unknown) =>
  parseDomainEvent({ id: ID, kind: KIND, payload, occurred_at: '2026-12-24T08:00:00.000+00:00' });

describe('gender_rule.changed (R-OPEN)', () => {
  it('names who changed it; a listener reads the present value itself', () => {
    expect(EVENT_KINDS).toContain(KIND);
    const parsed = event({ by_id: BY });
    expect(parsed.ok && parsed.event.payload).toEqual({ by_id: BY });
  });

  it.each([
    ['nobody', {}],
    ['the value beside it', { by_id: BY, on: true }],
  ])('refuses %s', (_label, payload) => {
    expect(event(payload).ok).toBe(false);
  });
});
