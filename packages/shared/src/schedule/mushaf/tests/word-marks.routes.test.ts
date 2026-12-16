import { describe, expect, it } from 'vitest';
import { wordMarksRoutes as routes } from '..';

const LESSON = '0a1b2c3d-4e5f-4a6b-8c7d-9e0f1a2b3c4d';
const STUDENT = '7d3f6a52-8f4e-4c55-9f0e-5a2b1c3d4e5f';

describe('wordMarksRoutes (docs/73 «Saving and the report»)', () => {
  it('saves and lists on the lesson', () => {
    expect(Object.values(routes).map((r) => `${r.method} ${r.path}`)).toEqual([
      'POST /lessons/:id/word-marks',
      'GET /lessons/:id/word-marks',
    ]);
  });

  it('writes on reports.write and reads on reports.read, like the lesson report', () => {
    expect([routes.save.permissions, routes.list.permissions]).toEqual([
      ['reports.write'],
      ['reports.read'],
    ]);
    expect(routes.save.tags).toEqual(['reports']);
  });

  it('takes a lesson id as a uuid only', () => {
    expect(routes.save.params.safeParse({ id: LESSON }).success).toBe(true);
    expect(routes.list.params.safeParse({ id: 'nope' }).success).toBe(false);
  });

  it('a save is one batch with its idempotency key; an empty batch is refused', () => {
    const body = { idempotency_key: LESSON, student_id: STUDENT, marks: [] };
    expect(routes.save.body.safeParse(body).success).toBe(false);
    const one = { ...body, marks: [{ word: '2:255:1', kind: 'mistake' }] };
    expect(routes.save.body.parse(one)).toEqual(one);
  });

  it('answers what was saved and whether it was a replay, and the stored marks', () => {
    expect(routes.save.response.parse({ saved: 2, replayed: false })).toEqual({
      saved: 2,
      replayed: false,
    });
    const list = { marks: [{ word: '1:1:1', kind: 'note', student_id: STUDENT }] };
    expect(routes.list.response.parse(list)).toEqual(list);
  });
});
