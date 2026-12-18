import { describe, expect, it } from 'vitest';
import { EVENT_KINDS, parseDomainEvent } from './events.schemas';

const ID = '7d3f6a52-8f4e-4c55-9f0e-5a2b1c3d4e5f';
const AT = '2026-12-20T08:00:00.000+00:00';
const KIND = 'lesson_book.updated';

const updated = (payload: unknown) =>
  parseDomainEvent({ id: ID, kind: KIND, payload, occurred_at: AT });

describe('lesson_book.updated (docs/74)', () => {
  it('is catalogued', () => {
    expect(EVENT_KINDS).toContain(KIND);
  });

  it("carries the book's id only", () => {
    expect(updated({ book_id: ID })).toMatchObject({ ok: true, event: { kind: KIND } });
  });

  it.each([
    ['without its book', {}],
    ['with a title beside the id', { book_id: ID, title: 'نور البيان' }],
    ['with a non-uuid book', { book_id: 'x' }],
  ])('refuses one %s', (_label, payload) => {
    expect(updated(payload).ok).toBe(false);
  });
});
