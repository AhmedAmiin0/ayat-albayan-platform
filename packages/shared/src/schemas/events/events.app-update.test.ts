import { describe, expect, it } from 'vitest';
import { EVENT_KINDS, parseDomainEvent } from './events.schemas';

const ID = '7d3f6a52-8f4e-4c55-9f0e-5a2b1c3d4e5f';
const AT = '2026-12-19T08:00:00.000+00:00';
const KIND = 'app.min_build_raised';

const event = (payload: unknown) =>
  parseDomainEvent({ id: ID, kind: KIND, payload, occurred_at: AT });

describe('app.min_build_raised (R-MOB-01)', () => {
  it('is catalogued and carries the app side and the new lowest build', () => {
    expect(EVENT_KINDS).toContain(KIND);
    for (const side of ['staff', 'family']) {
      const parsed = event({ side, min_build: 13 });
      expect(parsed.ok && parsed.event.payload).toEqual({ side, min_build: 13 });
    }
  });

  it.each([
    ['a zero build (forced updates off)', { side: 'staff', min_build: 0 }],
    ['a negative build', { side: 'family', min_build: -2 }],
    ['a fractional build', { side: 'staff', min_build: 1.5 }],
    ['an unknown app', { side: 'web', min_build: 13 }],
    ['no build', { side: 'staff' }],
    ['a field beside them', { side: 'staff', min_build: 13, phone: '+966500000000' }],
  ])('refuses %s', (_label, payload) => {
    expect(event(payload).ok).toBe(false);
  });
});
