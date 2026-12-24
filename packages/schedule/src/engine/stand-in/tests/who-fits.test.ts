import { describe, expect, it } from 'vitest';
import { rankStandIns } from '../rank-stand-ins';
import type { StandInRow, StandInTeacher } from '../stand-in.types';
import {
  aMan,
  aRow,
  aWoman,
  boy,
  girl,
  OWN_TEACHER,
  span,
  TZ,
  unknownStudent,
} from './teacher.builder';

const fits = (teacher: StandInTeacher, row: StandInRow): boolean =>
  rankStandIns(row, [teacher], TZ).length === 1;
const monday = { weekday: 1, tz: TZ };

describe('who fits a lesson or a course (docs/81 §5)', () => {
  it('never a man for a girl, also when she is one of a group', () => {
    expect(fits(aWoman('t').build(), aRow().of(girl()).build())).toBe(true);
    expect(fits(aMan('t').build(), aRow().of(girl()).build())).toBe(false);
    expect(fits(aMan('t').build(), aRow().of(boy(), girl()).build())).toBe(false);
    expect(fits(aMan('t').build(), aRow().of(boy()).build())).toBe(true);
  });

  it('treats a student without a gender on file like a girl', () => {
    expect(fits(aMan('t').build(), aRow().of(unknownStudent()).build())).toBe(false);
  });

  it("follows every family's teacher_gender_pref", () => {
    expect(fits(aWoman('t').build(), aRow().of(boy('male')).build())).toBe(false);
    expect(fits(aWoman('t').build(), aRow().of(boy('female')).build())).toBe(true);
    expect(fits(aWoman('t').build(), aRow().of(boy('female'), boy('male')).build())).toBe(false);
  });

  it('teaches every programme of the row', () => {
    const both = aRow().learning('quran', 'arabic').build();
    expect(fits(aWoman('t').build(), both)).toBe(false);
    expect(
      fits(
        aWoman('t')
          .with({ programs: ['arabic', 'quran'] })
          .build(),
        both,
      ),
    ).toBe(true);
  });

  it("is an active teacher and not the lesson's own", () => {
    expect(fits(aWoman('t').with({ status: 'inactive' }).build(), aRow().build())).toBe(false);
    expect(fits(aWoman(OWN_TEACHER).build(), aRow().build())).toBe(false);
  });

  it('is not away for any part of the lesson', () => {
    const away = aWoman('t').away('2027-01-18T14:30:00Z', '2027-01-20T00:00:00Z');
    expect(fits(away.build(), aRow().build())).toBe(false);
    const back = aWoman('t').away('2027-01-10T00:00:00Z', '2027-01-18T14:00:00Z');
    expect(fits(back.build(), aRow().build())).toBe(true);
  });

  it('has no other lesson then; one that only touches it is fine', () => {
    const busy = aWoman('t').teaching('2027-01-18T14:30:00Z', '2027-01-18T15:30:00Z');
    expect(fits(busy.build(), aRow().build())).toBe(false);
    const touching = aWoman('t')
      .teaching('2027-01-18T13:00:00Z', '2027-01-18T14:00:00Z')
      .teaching('2027-01-18T15:00:00Z', '2027-01-18T16:00:00Z');
    expect(fits(touching.build(), aRow().build())).toBe(true);
  });

  it('works at that hour', () => {
    const late = aWoman('t').open({ ...monday, start_time: '17:30', end_time: '20:00' });
    expect(fits(late.build(), aRow().build())).toBe(false);
    const exact = aWoman('t').open({ ...monday, start_time: '17:00', end_time: '18:00' });
    expect(fits(exact.build(), aRow().build())).toBe(true);
  });

  it('is free at every hour of a course, not only at the next one', () => {
    const course = aRow()
      .at(
        span('2027-01-18T14:00:00Z', '2027-01-18T15:00:00Z'),
        span('2027-01-25T14:00:00Z', '2027-01-25T15:00:00Z'),
      )
      .build();
    const busyLater = aWoman('t').teaching('2027-01-25T14:00:00Z', '2027-01-25T15:00:00Z');
    expect(fits(busyLater.build(), course)).toBe(false);
    expect(fits(aWoman('t').build(), course)).toBe(true);
  });

  it('may already hold her maximum of students: that is a hint, not a wall', () => {
    const full = aWoman('t').with({ max_students: 5, students_count: 5 }).build();
    expect(rankStandIns(aRow().build(), [full], TZ)[0]?.over_max).toBe(true);
    const room = aWoman('t').with({ max_students: 5, students_count: 4 }).build();
    expect(rankStandIns(aRow().build(), [room], TZ)[0]?.over_max).toBe(false);
    const open = aWoman('t').with({ max_students: null, students_count: 90 }).build();
    expect(rankStandIns(aRow().build(), [open], TZ)[0]?.over_max).toBe(false);
  });
});
