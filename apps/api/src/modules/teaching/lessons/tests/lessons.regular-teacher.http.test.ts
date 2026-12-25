import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import {
  LESSON_ID,
  lessonRow,
  OTHER_TEACHER_ID,
  TEACHER_ID,
} from '@/modules/teaching/lessons/lessons.fakes';
import { RegularTeachersRepo } from '@/modules/teaching/lessons/store/regular-teachers.repo';
import { lessonsApp } from '@/modules/teaching/lessons/test-app';

const NEXT = '00000000-0000-4000-8000-0000000000d2';
const REGULAR = {
  id: TEACHER_ID,
  display_name_ar: 'أبرار',
  display_name_en: null,
  tz: 'Africa/Cairo',
};
const url = '/lessons?from=2026-10-04T00:00:00Z&to=2026-10-05T00:00:00Z';

let h: Awaited<ReturnType<typeof lessonsApp>>;

describe('GET /lessons: whose lesson a stand-in holds (docs/81 §5.4)', () => {
  beforeAll(async () => {
    h = await lessonsApp();
  });
  beforeEach(() => {
    h.reset();
    const found = new Map([[TEACHER_ID, REGULAR]]);
    vi.spyOn(h.app.get(RegularTeachersRepo), 'of').mockResolvedValue(found);
  });
  afterAll(() => h.app.close());

  it('names the regular teacher beside the present one, and nobody on a plain lesson', async () => {
    const held = lessonRow({ teacher_id: OTHER_TEACHER_ID, stand_in_for: TEACHER_ID });
    h.lessons.window.mockResolvedValue([held, lessonRow({ id: NEXT })]);
    const answer = await h.call({ method: 'GET', url });
    expect(answer.statusCode).toBe(200);
    expect(answer.json()).toEqual([
      expect.objectContaining({ id: LESSON_ID, regular_teacher: REGULAR }),
      expect.objectContaining({ id: NEXT, regular_teacher: null }),
    ]);
  });
});
