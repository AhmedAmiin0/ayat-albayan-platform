import { wordMarksRoutes } from '@ab/shared/mushaf';
import { describe, expect, it } from 'vitest';
import { answeringCall } from '../../../../../core/http/testing/answering-call';
import { lessonWordMarksQuery, saveWordMarks, wordMarksKeys } from '..';

const LESSON = 'e1000000-0000-4000-8000-000000000001';
const STUDENT = '51000000-0000-4000-8000-000000000001';
const KEY = 'ab000000-0000-4000-8000-000000000001';

describe('word marks calls (docs/73)', () => {
  it('reads the lesson under the list route key', async () => {
    const marks = { marks: [{ word: '1:1:1', kind: 'note', student_id: STUDENT }] };
    const api = answeringCall(marks);
    const query = lessonWordMarksQuery(api.call, LESSON);
    expect(wordMarksKeys).toBe(wordMarksRoutes.list.key);
    expect(query.queryKey).toEqual(wordMarksKeys.of({ id: LESSON }));
    expect(await query.queryFn()).toEqual(marks);
  });

  it('saves one batch on the lesson and parses the answer', async () => {
    const api = answeringCall({ saved: 1, replayed: false });
    const marks = [{ word: '1:1:1', kind: 'note' as const }];
    const body = { idempotency_key: KEY, student_id: STUDENT, marks };
    const saved = await saveWordMarks(api.call, { lessonId: LESSON, body });
    expect(saved).toEqual({ saved: 1, replayed: false });
    expect(api.writes()).toEqual([{ method: 'POST', path: `/lessons/${LESSON}/word-marks`, body }]);
  });
});
