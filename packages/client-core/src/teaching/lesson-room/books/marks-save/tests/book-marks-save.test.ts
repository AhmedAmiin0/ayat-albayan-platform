import { pageMarksRoutes } from '@ab/shared';
import { describe, expect, it } from 'vitest';
import { answeringCall } from '../../../../../core/http/testing/answering-call';
import { BOOK_ID, MARK_ID, OTHER_MARK_ID, VERSION } from '../../testing/book-state.builder';
import { LESSON_ID, STUDENT_ID } from '../../testing/lesson-book.builder';
import { bookBatchKey, bookSaveStatus, pageMarksBody, saveBookMarks } from '..';

const ring = (id: string, note: string | null = null) => ({
  id,
  b: BOOK_ID,
  v: VERSION,
  p: 3,
  x: 0.25,
  y: 0.5,
  k: 'note' as const,
  note,
});

describe('book marks save (docs/74 «Report»)', () => {
  it('sends each ring with its book, version, page, spot, kind and note', () => {
    expect(pageMarksBody([ring(MARK_ID, 'مد'), ring(OTHER_MARK_ID)])).toEqual([
      {
        id: MARK_ID,
        book_id: BOOK_ID,
        book_version: VERSION,
        page: 3,
        x: 0.25,
        y: 0.5,
        kind: 'note',
        note: 'مد',
      },
      {
        id: OTHER_MARK_ID,
        book_id: BOOK_ID,
        book_version: VERSION,
        page: 3,
        x: 0.25,
        y: 0.5,
        kind: 'note',
      },
    ]);
  });

  it('keeps one idempotency key for the same student and rings, a new one when they change', () => {
    const keys = new Map<string, string>();
    let n = 0;
    const make = () => `key-${(n += 1)}`;
    const marks = pageMarksBody([ring(MARK_ID)]);
    const first = bookBatchKey(keys, { student: STUDENT_ID, marks, make });
    expect(bookBatchKey(keys, { student: STUDENT_ID, marks, make })).toBe(first);
    const noted = pageMarksBody([ring(MARK_ID, 'مد')]);
    expect(bookBatchKey(keys, { student: STUDENT_ID, marks: noted, make })).not.toBe(first);
    expect(bookBatchKey(keys, { student: 'other', marks, make })).not.toBe(first);
  });

  it('shows «saved» only while the rings and student are still what was saved', () => {
    const now = { studentId: STUDENT_ID, rings: [ring(MARK_ID)], bands: [] };
    expect(bookSaveStatus('success', { last: now, now })).toBe('success');
    const changed = { ...now, rings: [ring(MARK_ID, 'مد')] };
    expect(bookSaveStatus('success', { last: now, now: changed })).toBe('idle');
    expect(bookSaveStatus('success', { last: undefined, now })).toBe('idle');
    expect(bookSaveStatus('error', { last: now, now: changed })).toBe('error');
  });

  it('posts one batch to the lesson', async () => {
    const api = answeringCall({ saved: 1, replayed: false });
    const body = {
      idempotency_key: MARK_ID,
      student_id: STUDENT_ID,
      marks: pageMarksBody([ring(MARK_ID)]),
    };
    expect(await saveBookMarks(api.call, { lessonId: LESSON_ID, body })).toEqual({
      saved: 1,
      replayed: false,
    });
    expect(api.writes()).toEqual([
      { method: 'POST', path: pageMarksRoutes.save.path.replace(':id', LESSON_ID), body },
    ]);
  });
});
