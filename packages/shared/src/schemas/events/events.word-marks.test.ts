import { describe, expect, it } from 'vitest';
import { EVENT_KINDS, parseDomainEvent } from './events.schemas';

const ID = '7d3f6a52-8f4e-4c55-9f0e-5a2b1c3d4e5f';
const OTHER = '0b6c1d2e-3f40-4a51-8b62-7c8d9e0f1a2b';
const AT = '2026-12-19T08:00:00.000+00:00';
const KIND = 'lesson.word_marks.saved';

const saved = (payload: Record<string, unknown>) =>
  parseDomainEvent({ id: ID, kind: KIND, payload, occurred_at: AT });

describe('lesson.word_marks.saved (docs/73)', () => {
  it('is catalogued', () => {
    expect(EVENT_KINDS).toContain(KIND);
  });

  it('carries the lesson, the student and the batch ids only', () => {
    expect(saved({ lesson_id: ID, student_id: OTHER, batch_id: ID }).ok).toBe(true);
  });

  it.each([
    ['without its batch', { lesson_id: ID, student_id: OTHER }],
    ['with a word beside the ids', { lesson_id: ID, student_id: OTHER, batch_id: ID, word: '1:1' }],
    ['with a non-uuid student', { lesson_id: ID, student_id: 'x', batch_id: ID }],
  ])('refuses one %s', (_label, payload) => {
    expect(saved(payload).ok).toBe(false);
  });
});
