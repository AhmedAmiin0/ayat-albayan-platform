import { describe, expect, it } from 'vitest';
import { proposeStandIns } from '../propose-stand-ins';
import { rankStandIns } from '../rank-stand-ins';
import { aMan, aRow, aWoman, girl, TZ } from './teacher.builder';

const row = aRow().of(girl('female')).learning('quran', 'arabic').heldFor('regular').build();
const both = { programs: ['quran', 'arabic'] } as const;
const taught = aWoman('huda').with(both).taught('student-1').build();
const regular = aMan('regular').teaching('2027-01-18T08:00:00Z', '2027-01-18T09:00:00Z');
const ids = (...args: Parameters<typeof rankStandIns>) =>
  rankStandIns(...args).map((t) => [t.teacher_id, t.is_regular]);

describe('the regular teacher of a lesson a stand-in holds (docs/81 §5.5)', () => {
  it('comes first whatever the gender, the wish, the programme and the load', () => {
    expect(ids(row, [taught, regular.build()], TZ)).toEqual([
      ['regular', true],
      ['huda', false],
    ]);
  });

  it('may be a test account, since the student is already theirs', () => {
    expect(ids(row, [regular.with({ is_test: true }).build()], TZ)).toEqual([['regular', true]]);
  });

  it('is never proposed while away, busy or no longer active', () => {
    const away = regular.away('2027-01-17T21:00:00Z', '2027-01-20T21:00:00Z').build();
    const busy = regular.teaching('2027-01-18T14:00:00Z', '2027-01-18T15:00:00Z').build();
    const gone = regular.with({ status: 'inactive' }).build();
    const proposed = [away, busy, gone].map(
      (teacher) => proposeStandIns([row], [teacher, taught], TZ)[0]?.proposed?.teacher_id,
    );
    expect(proposed).toEqual(['huda', 'huda', 'huda']);
  });

  it('another man is still no choice', () => {
    expect(ids(row, [aMan('other').with(both).build()], TZ)).toEqual([]);
  });

  it('is the present teacher when no stand-in holds it, who is never listed', () => {
    const own = { ...row, regular_teacher_id: null, teacher_id: 'regular' };
    expect(ids(own, [regular.build(), taught], TZ)).toEqual([['huda', false]]);
  });
});

describe('over_max: a hint, not a wall', () => {
  const lesson = aRow().heldFor('regular').build();
  const over = (max_students: number | null, students_count: number, id = 't') =>
    rankStandIns(lesson, [aWoman(id).with({ max_students, students_count }).build()], TZ)[0]
      ?.over_max;

  it('says that one more student passes the maximum', () => {
    expect([over(5, 5), over(5, 4), over(null, 90)]).toEqual([true, false, false]);
  });

  it('is not said of the regular teacher, whose student it already is', () => {
    expect(over(5, 5, 'regular')).toBe(false);
  });
});
