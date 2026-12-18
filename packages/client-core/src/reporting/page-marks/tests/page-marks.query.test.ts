import { pageMarksRoutes } from '@ab/shared';
import { describe, expect, it } from 'vitest';
import { answeringCall } from '../../../core/http/testing/answering-call';
import { lessonPageMarksQuery, pageMarksKeys, savePageMarks } from '..';

const LESSON = 'e1000000-0000-4000-8000-000000000001';
const STUDENT = '51000000-0000-4000-8000-000000000001';
const BOOK = 'b0000000-0000-4000-8000-000000000001';
const KEY = 'ab000000-0000-4000-8000-000000000001';

describe('page marks calls (docs/74)', () => {
  it('reads the lesson under the list route key', async () => {
    const marks = {
      marks: [
        {
          student_id: STUDENT,
          book_id: BOOK,
          book_title: 'نور البيان',
          page: 1,
          kind: 'note',
          note: null,
        },
      ],
    };
    const api = answeringCall(marks);
    const query = lessonPageMarksQuery(api.call, LESSON);
    expect(pageMarksKeys).toBe(pageMarksRoutes.list.key);
    expect(query.queryKey).toEqual(pageMarksKeys.of({ id: LESSON }));
    expect(await query.queryFn()).toEqual(marks);
  });

  it('saves one batch on the lesson and parses the answer', async () => {
    const api = answeringCall({ saved: 1, replayed: false });
    const marks = [
      {
        id: 'c0000000-0000-4000-8000-000000000001',
        book_id: BOOK,
        book_version: 'a'.repeat(64),
        page: 1,
        x: 0.5,
        y: 0.5,
        kind: 'note' as const,
      },
    ];
    const body = { idempotency_key: KEY, student_id: STUDENT, marks };
    expect(await savePageMarks(api.call, { lessonId: LESSON, body })).toEqual({
      saved: 1,
      replayed: false,
    });
    expect(api.writes()).toEqual([{ method: 'POST', path: `/lessons/${LESSON}/page-marks`, body }]);
  });
});
