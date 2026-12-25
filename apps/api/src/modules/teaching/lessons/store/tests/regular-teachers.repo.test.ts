import { describe, expect, it } from 'vitest';
import { fakeDb } from '@/common/db/testing/fake-db';
import {
  LESSON_ID,
  lessonRow,
  OTHER_TEACHER_ID,
  TEACHER_ID,
} from '@/modules/teaching/lessons/lessons.fakes';
import { RegularTeachersRepo } from '@/modules/teaching/lessons/store/regular-teachers.repo';

const HELD = { teacher_id: OTHER_TEACHER_ID, stand_in_for: TEACHER_ID };
const ABRAR = {
  id: TEACHER_ID,
  display_name_ar: 'أبرار',
  display_name_en: null,
  tz: 'Africa/Cairo',
};

describe('RegularTeachersRepo: whose lessons the stand-ins hold (docs/81 §5.4)', () => {
  it('reads each teacher once for the whole page', async () => {
    const { db, trips, argsOf } = fakeDb({ teachers: [{ data: [ABRAR] }] });
    const rows = [lessonRow(HELD), lessonRow({ ...HELD, id: 'next' }), lessonRow()];
    const found = await new RegularTeachersRepo(db).of(rows);
    expect(found).toEqual(new Map([[TEACHER_ID, ABRAR]]));
    expect(trips).toEqual(['teachers']);
    expect(argsOf('teachers', 'in')).toEqual(['id', [TEACHER_ID]]);
  });

  it('asks nothing for a page without a stand-in', async () => {
    const { db, trips } = fakeDb({});
    const rows = [lessonRow({ id: LESSON_ID }), lessonRow({ stand_in_for: null })];
    expect(await new RegularTeachersRepo(db).of(rows)).toEqual(new Map());
    expect(trips).toEqual([]);
  });
});
