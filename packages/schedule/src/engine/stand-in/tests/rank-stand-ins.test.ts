import { describe, expect, it } from 'vitest';
import { rankStandIns } from '../rank-stand-ins';
import type { StandInTeacher } from '../stand-in.types';
import { aRow, aWoman, girl, span, TZ } from './teacher.builder';

const row = aRow().build();
const ids = (...teachers: StandInTeacher[]) =>
  rankStandIns(row, teachers, TZ).map((t) => t.teacher_id);

describe('the order of the teachers who fit (docs/81 §5.5)', () => {
  it('who taught the student before comes first, whatever their load', () => {
    const knows = aWoman('knows')
      .taught('student-1')
      .teaching('2027-01-18T08:00:00Z', '2027-01-18T09:00:00Z');
    const other = aWoman('other').taught('student-9');
    expect(ids(other.build(), knows.build())).toEqual(['knows', 'other']);
    const ranked = rankStandIns(row, [other.build(), knows.build()], TZ);
    expect(ranked.map((t) => t.taught_before)).toEqual([true, false]);
  });

  it('counts one student of a group as taught before', () => {
    const group = aRow()
      .of(girl(), { ...girl(), id: 'student-2' })
      .build();
    const [first] = rankStandIns(group, [aWoman('t').taught('student-2').build()], TZ);
    expect(first?.taught_before).toBe(true);
  });

  it('then fewer lessons that day, then the name', () => {
    const busy = aWoman('1').teaching('2027-01-18T08:00:00Z', '2027-01-18T09:00:00Z');
    const teachers = [
      busy.with({ name: 'أمل' }).build(),
      aWoman('2').with({ name: 'نورة' }).build(),
      aWoman('3').with({ name: 'سارة' }).build(),
    ];
    expect(ids(...teachers)).toEqual(['3', '2', '1']);
  });

  it('keeps one order for two people of one name', () => {
    const [a, b] = ['a', 'b'].map((id) => aWoman(id).with({ name: 'هدى' }).build());
    expect(
      rankStandIns(
        row,
        [b, a].flatMap((t) => t ?? []),
        TZ,
      ),
    ).toEqual(
      rankStandIns(
        row,
        [a, b].flatMap((t) => t ?? []),
        TZ,
      ),
    );
  });

  it("counts the lessons of the day in the academy's zone, not in UTC", () => {
    const teacher = aWoman('t')
      .teaching('2027-01-17T21:30:00Z', '2027-01-17T22:30:00Z')
      .teaching('2027-01-18T21:30:00Z', '2027-01-18T22:30:00Z')
      .build();
    expect(rankStandIns(row, [teacher], TZ)).toEqual([
      {
        teacher_id: 't',
        is_regular: false,
        taught_before: false,
        lessons_that_day: 1,
        lessons_that_week: 2,
        over_max: false,
      },
    ]);
  });

  it('counts the lessons of every day a course asks for', () => {
    const course = aRow()
      .at(
        span('2027-01-18T14:00:00Z', '2027-01-18T15:00:00Z'),
        span('2027-01-20T14:00:00Z', '2027-01-20T15:00:00Z'),
      )
      .build();
    const teacher = aWoman('t')
      .teaching('2027-01-18T08:00:00Z', '2027-01-18T09:00:00Z')
      .teaching('2027-01-19T08:00:00Z', '2027-01-19T09:00:00Z')
      .teaching('2027-01-20T08:00:00Z', '2027-01-20T09:00:00Z')
      .build();
    expect(rankStandIns(course, [teacher], TZ)[0]?.lessons_that_day).toBe(2);
  });

  it('counts the lessons of the academy week, Saturday to Friday', () => {
    const teacher = aWoman('t')
      .teaching('2027-01-15T20:00:00Z', '2027-01-15T20:45:00Z')
      .teaching('2027-01-15T21:00:00Z', '2027-01-15T21:45:00Z')
      .teaching('2027-01-22T20:00:00Z', '2027-01-22T20:45:00Z')
      .teaching('2027-01-22T21:00:00Z', '2027-01-22T21:45:00Z')
      .build();
    expect(rankStandIns(row, [teacher], TZ)[0]).toMatchObject({
      lessons_that_day: 0,
      lessons_that_week: 2,
    });
  });
});
