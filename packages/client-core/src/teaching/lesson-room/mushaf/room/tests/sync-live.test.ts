import { describe, expect, it } from 'vitest';
import type { MushafSender } from '../../model';
import type { MushafStore } from '../../store';
import { aClassroom } from '../../testing/mushaf-classroom';
import { STUDENT, TEACHER } from '../../testing/mushaf-state.builder';

const GUARDIAN: MushafSender = { identity: 'guardian-1', role: null };
const marksOf = (m: MushafStore) => m.state.getState().marks;

describe('mushaf sync: live', () => {
  it('the teacher marks and the student and guardian see it', () => {
    const { join } = aClassroom();
    const [teacher, student, guardian] = [join(TEACHER), join(STUDENT), join(GUARDIAN)];
    teacher.open(3);
    teacher.mark('2:1:1', 'mistake');
    expect(marksOf(student)).toEqual({ '2:1:1': 'mistake' });
    expect(marksOf(guardian)).toEqual({ '2:1:1': 'mistake' });
    expect(guardian.state.getState()).toMatchObject({ open: true, page: 3 });
  });

  it('a guardian mark never reaches anyone', () => {
    const { join, room } = aClassroom();
    const [teacher, student, guardian] = [join(TEACHER), join(STUDENT), join(GUARDIAN)];
    const sent = room.stats().packets;
    guardian.mark('2:1:1', 'mistake');
    expect(room.stats().packets).toBe(sent);
    expect([marksOf(teacher), marksOf(student), marksOf(guardian)]).toEqual([{}, {}, {}]);
  });

  it('a student points only once allowed', () => {
    const { join } = aClassroom();
    const [teacher, student] = [join(TEACHER), join(STUDENT)];
    student.point('1:1:1');
    expect(teacher.state.getState().pointers).toEqual({});
    teacher.setStudentPerm(true);
    student.point('1:1:1');
    expect(teacher.state.getState().pointers).toEqual({
      [STUDENT.identity]: { w: '1:1:1', lead: false },
    });
  });

  it('a burst of 30 marks in one tick loses none and stays small', () => {
    const { join, room } = aClassroom();
    const [teacher, student] = [join(TEACHER), join(STUDENT)];
    Array.from({ length: 30 }, (_, i) => teacher.mark(`2:${i + 1}:1`, 'note'));
    expect(Object.keys(marksOf(student))).toHaveLength(30);
    expect(marksOf(student)).toEqual(marksOf(teacher));
    expect(room.stats().maxLiveBytes).toBeLessThanOrEqual(200);
  });

  it('with follow on the student page follows every goto', () => {
    const { join } = aClassroom();
    const [teacher, student] = [join(TEACHER), join(STUDENT)];
    teacher.open(10);
    teacher.setFollow(true);
    student.next();
    teacher.goto(11);
    expect(student.state.getState()).toMatchObject({ page: 11, local: { browsing: false } });
  });

  it('a student browsing alone keeps the own page until rejoining', () => {
    const { join } = aClassroom();
    const [teacher, student] = [join(TEACHER), join(STUDENT)];
    teacher.open(10);
    student.goto(50);
    teacher.goto(11);
    teacher.goto(12);
    expect(student.state.getState()).toMatchObject({
      page: 12,
      local: { browsing: true, browsePage: 50 },
    });
    student.rejoinTeacher();
    expect(student.state.getState().local).toEqual({ browsing: false, browsePage: 12 });
  });
});
