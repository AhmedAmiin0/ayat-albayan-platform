import { describe, expect, it } from 'vitest';
import { standInRefusal } from '../stand-in-refusal';
import type { StandInPick } from '../stand-in.types';
import { boy, girl, OWN_TEACHER, testStudent, unknownStudent } from './teacher.builder';

const STARTS = new Date('2027-01-18T14:00:00Z');
const NOW = new Date('2027-01-18T13:59:59Z');
const PICK: StandInPick = {
  lesson: {
    starts_at: STARTS,
    teacher_id: OWN_TEACHER,
    regular_teacher_id: null,
    has_open_request: false,
    students: [girl()],
  },
  teacher: { id: 'other', gender: 'female', status: 'active', is_test: false },
};
const lesson = (patch: Partial<StandInPick['lesson']>, from = PICK): StandInPick => ({
  ...from,
  lesson: { ...from.lesson, ...patch },
});
const teacher = (patch: Partial<StandInPick['teacher']>, from = PICK): StandInPick => ({
  ...from,
  teacher: { ...from.teacher, ...patch },
});
const man = teacher({ gender: 'male' });

describe('standInRefusal: what the office may not pick by hand (docs/81 §5.6)', () => {
  it('lets a woman teach anybody and a man a boy', () => {
    expect(standInRefusal(PICK, NOW)).toBeNull();
    expect(standInRefusal(lesson({ students: [unknownStudent()] }), NOW)).toBeNull();
    expect(standInRefusal(lesson({ students: [boy()] }, man), NOW)).toBeNull();
  });

  it('refuses a man for a girl, also when she is one of a group', () => {
    expect(standInRefusal(man, NOW)).toBe('gender_rule');
    expect(standInRefusal(lesson({ students: [boy(), girl('male')] }, man), NOW)).toBe(
      'gender_rule',
    );
  });

  it('asks for the gender first when the file does not say it', () => {
    expect(standInRefusal(lesson({ students: [unknownStudent()] }, man), NOW)).toBe(
      'gender_missing',
    );
    expect(standInRefusal(lesson({ students: [girl(), unknownStudent()] }, man), NOW)).toBe(
      'gender_missing',
    );
  });

  it('gives a girl back to her own male teacher, and to no other man', () => {
    const held = lesson({ regular_teacher_id: 'her-own' }, man);
    expect(standInRefusal(teacher({ id: 'her-own' }, held), NOW)).toBeNull();
    expect(standInRefusal(held, NOW)).toBe('gender_rule');
    expect(standInRefusal(teacher({ id: OWN_TEACHER }, held), NOW)).toBe('gender_rule');
    expect(standInRefusal(teacher({ id: OWN_TEACHER }, man), NOW)).toBeNull();
  });

  it('refuses a test account when one real student is in the lesson', () => {
    const account = teacher({ is_test: true });
    expect(standInRefusal(account, NOW)).toBe('test_account');
    const mixed = lesson({ students: [testStudent(), boy()] }, account);
    expect(standInRefusal(mixed, NOW)).toBe('test_account');
    const tests = lesson({ students: [testStudent(), testStudent()] }, account);
    expect(standInRefusal(tests, NOW)).toBeNull();
    expect(standInRefusal(lesson({ students: [testStudent()] }), NOW)).toBeNull();
  });

  it('gives a lesson back to its regular teacher, a test account too', () => {
    const account = teacher({ id: 'her-own', is_test: true });
    expect(standInRefusal(lesson({ regular_teacher_id: 'her-own' }, account), NOW)).toBeNull();
    expect(standInRefusal(lesson({ regular_teacher_id: 'another' }, account), NOW)).toBe(
      'test_account',
    );
  });

  it('refuses a lesson from its very start on', () => {
    expect(standInRefusal(PICK, STARTS)).toBe('lesson_started');
  });

  it('answers the first refusal in one fixed order', () => {
    const all = lesson(
      { students: [girl(), unknownStudent()], has_open_request: true },
      teacher({ gender: 'male', status: 'inactive', is_test: true }),
    );
    const noRequest = lesson({ has_open_request: false }, all);
    const active = teacher({ status: 'active' }, noRequest);
    const real = teacher({ is_test: false }, active);
    expect([
      standInRefusal(all, STARTS),
      standInRefusal(all, NOW),
      standInRefusal(noRequest, NOW),
      standInRefusal(active, NOW),
      standInRefusal(real, NOW),
      standInRefusal(lesson({ students: [girl()] }, real), NOW),
    ]).toEqual([
      'lesson_started',
      'proposal_pending',
      'teacher_not_active',
      'test_account',
      'gender_missing',
      'gender_rule',
    ]);
  });
});
