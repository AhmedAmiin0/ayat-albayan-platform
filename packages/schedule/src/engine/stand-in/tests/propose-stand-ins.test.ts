import { describe, expect, it } from 'vitest';
import { proposeStandIns } from '../propose-stand-ins';
import type { StandInRow, StandInTeacher } from '../stand-in.types';
import { aRow, aWoman, span, TZ } from './teacher.builder';

const at = (id: string, start: string, end: string) =>
  aRow()
    .named(id)
    .at(span(`2027-01-18T${start}:00Z`, `2027-01-18T${end}:00Z`))
    .build();
const proposed = (rows: StandInRow[], ...teachers: StandInTeacher[]) =>
  proposeStandIns(rows, teachers, TZ).map((p) => [p.row_id, p.proposed?.teacher_id ?? null]);

describe('proposeStandIns: accepting them all never books anybody twice', () => {
  const huda = aWoman('huda').taught('student-1').build();
  const sara = aWoman('sara').build();

  it('takes the best teacher off the rows that overlap theirs', () => {
    const rows = [at('a', '14:00', '15:00'), at('b', '14:30', '15:30')];
    expect(proposed(rows, huda, sara)).toEqual([
      ['a', 'huda'],
      ['b', 'sara'],
    ]);
  });

  it('proposes nobody for the row that is left without a free teacher', () => {
    const rows = [at('a', '14:00', '15:00'), at('b', '14:00', '15:00')];
    expect(proposed(rows, huda)).toEqual([
      ['a', 'huda'],
      ['b', null],
    ]);
  });

  it('gives the same teacher two rows that only touch', () => {
    const rows = [at('a', '14:00', '15:00'), at('b', '15:00', '16:00')];
    expect(proposed(rows, huda, sara)).toEqual([
      ['a', 'huda'],
      ['b', 'huda'],
    ]);
  });

  it('counts a row already given as a lesson of that day', () => {
    const rows = [at('a', '14:00', '15:00'), at('b', '16:00', '17:00')];
    expect(proposed(rows, aWoman('x').build(), aWoman('y').build())).toEqual([
      ['a', 'x'],
      ['b', 'y'],
    ]);
  });

  it('walks the rows by their next lesson, whatever order they come in', () => {
    const rows = [at('late', '14:30', '15:30'), at('early', '14:00', '15:00')];
    expect(proposed(rows, huda)).toEqual([
      ['early', 'huda'],
      ['late', null],
    ]);
  });

  it('holds a teacher back at every hour of a course given to them', () => {
    const course = aRow()
      .named('course')
      .at(
        span('2027-01-18T14:00:00Z', '2027-01-18T15:00:00Z'),
        span('2027-01-25T14:00:00Z', '2027-01-25T15:00:00Z'),
      )
      .build();
    const later = aRow()
      .named('later')
      .at(span('2027-01-25T14:30:00Z', '2027-01-25T15:30:00Z'))
      .build();
    expect(proposed([later, course], huda)).toEqual([
      ['course', 'huda'],
      ['later', null],
    ]);
  });

  it('answers the same for rows at one time in any order', () => {
    const [a, b] = [at('a', '14:00', '15:00'), at('b', '14:00', '15:00')];
    expect(proposed([b, a], huda, sara)).toEqual(proposed([a, b], huda, sara));
  });

  it('has nothing to propose without rows', () => {
    expect(proposeStandIns([], [huda], TZ)).toEqual([]);
  });
});
