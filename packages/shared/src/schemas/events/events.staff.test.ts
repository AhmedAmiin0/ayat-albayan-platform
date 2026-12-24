import { describe, expect, it } from 'vitest';
import { EVENT_KINDS, parseDomainEvent } from './events.schemas';

const ID = '7d3f6a52-8f4e-4c55-9f0e-5a2b1c3d4e5f';
const AT = '2026-12-20T08:00:00.000+00:00';
const event = (kind: string, payload: unknown) =>
  parseDomainEvent({ id: ID, kind, payload, occurred_at: AT });

const PAYLOADS = [
  ['staff_member.changed', { member_id: ID }],
  ['staff_paper.changed', { member_id: ID, paper_id: ID }],
  ['lesson.stand_in_set', { lesson_id: ID, from_lesson_id: ID, time_off_id: ID }],
] as const;

describe('the staff and stand-in events (docs/81-hr-plan)', () => {
  it.each(PAYLOADS)('%s carries ids only', (kind, payload) => {
    expect(EVENT_KINDS).toContain(kind);
    expect(event(kind, payload)).toMatchObject({ ok: true, event: { kind, payload } });
  });

  it.each(PAYLOADS)('%s refuses a name beside the ids and a missing id', (kind, payload) => {
    expect(event(kind, { ...payload, name: 'هدى' }).ok).toBe(false);
    expect(event(kind, {}).ok).toBe(false);
  });

  it('knows a stand-in chosen outside a leave', () => {
    const payload = { lesson_id: ID, from_lesson_id: ID, time_off_id: null };
    expect(event('lesson.stand_in_set', payload).ok).toBe(true);
  });
});
