import { describe, expect, it } from 'vitest';
import { EVENT_KINDS, parseDomainEvent } from './events.schemas';

const ID = '7d3f6a52-8f4e-4c55-9f0e-5a2b1c3d4e5f';
const LESSON = '8e4a7b63-9a5f-4d66-8a6f-6b3c2d4e5f60';
const AT = '2026-12-24T18:00:00.000+00:00';
const KIND = 'lesson_ring.answered';

const answered = (payload: unknown) =>
  parseDomainEvent({ id: ID, kind: KIND, payload, occurred_at: AT });

describe('lesson_ring.answered (docs/76 §9.8)', () => {
  it('is catalogued', () => {
    expect(EVENT_KINDS).toContain(KIND);
  });

  it('carries the ring and its lesson, ids only', () => {
    expect(answered({ ring_id: ID, lesson_id: LESSON })).toMatchObject({
      ok: true,
      event: { kind: KIND },
    });
  });

  it.each([
    ['without its lesson', { ring_id: ID }],
    ['with the answer beside the ids', { ring_id: ID, lesson_id: LESSON, answer: 'joined' }],
    ['with a non-uuid ring', { ring_id: 'x', lesson_id: LESSON }],
  ])('refuses one %s', (_label, payload) => {
    expect(answered(payload).ok).toBe(false);
  });
});
