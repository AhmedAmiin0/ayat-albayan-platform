import ar from '@ab/shared/i18n/ar.json';
import { aLeaveLesson } from '@ab/shared/testing';
import { expect, it, vi } from 'vitest';
import {
  changedLine,
  changeStandInMutation,
  isStandInChangeable,
  regularAwayLine,
  standInRowOf,
} from '..';

const S = ar.hr.standIn;
const { lesson, students } = aLeaveLesson().build();
const huda = { name: 'هدى سمير', is_regular: false, has_login: true };
const line = (over: Partial<Parameters<typeof changedLine>[0]> = {}) =>
  changedLine({ row: standInRowOf(lesson), teacher: huda, words: S, separator: '، ', ...over });

it('sends this lesson only, at the hour that was seen, and names no leave', async () => {
  const call = vi.fn(async () => lesson);
  await changeStandInMutation(call).mutationFn({ lesson, teacherId: 't2' });
  const at = lesson.starts_at;
  expect(call).toHaveBeenCalledExactlyOnceWith(
    expect.objectContaining({
      params: { id: lesson.id },
      body: { scope: 'one', startsAt: at, teacherId: 't2', expectedStartsAt: at },
    }),
  );
});

it('a lesson of the schedule is a row of its own students', () => {
  const [student] = lesson.students;
  expect(standInRowOf(lesson).students).toEqual([
    { id: student?.id, name: student?.name, gender: null, guardian_id: null },
  ]);
  expect(standInRowOf(lesson, { students, teacher_has_login: false })).toEqual({
    ...{ lesson, students, teacher_has_login: false },
  });
});

it('says who is told, and whom the office phones', () => {
  expect(line()).toBe(S.toldChanged);
  expect(line({ teacher: { ...huda, is_regular: true } })).toBe(S.toldGivenBack);
  const silent = line({ row: standInRowOf(lesson, { teacher_has_login: false }) });
  expect(silent).toBe(
    'يصل الخبر إلى: الأسرة، البديل/ة. بلا حساب على المنصة: محمود علي. يُرجى الاتصال هاتفيًا.',
  );
  expect(line({ teacher: { ...huda, has_login: false } })).toContain(S.noAccount.before);
});

it('may be changed while the lesson is to come and may still move', () => {
  const to = { starts_at: '2027-01-18T14:00:00Z', allowed_events: ['reschedule' as const] };
  expect(isStandInChangeable(to, new Date('2027-01-18T13:59:00Z'))).toBe(true);
  expect(isStandInChangeable(to, new Date('2027-01-18T14:00:00Z'))).toBe(false);
  expect(isStandInChangeable({ ...to, allowed_events: [] }, new Date(0))).toBe(false);
});

it('says why a lesson cannot go back while the leave of its own teacher covers the hour', () => {
  const held = { ...lesson, regular_teacher: { ...lesson.teacher, display_name_ar: 'سارة حسن' } };
  const words = S.change;
  const ask = { lesson: held, answer: { regular_on_leave: true }, words };
  expect(regularAwayLine(ask)).toBe(
    'ما زالت إجازة سارة حسن تشمل هذا الموعد. لإعادة الحلقة عدّل الإجازة أولًا.',
  );
  expect(regularAwayLine({ ...ask, answer: { regular_on_leave: false } })).toBeNull();
  expect(regularAwayLine({ ...ask, answer: undefined })).toBeNull();
  expect(regularAwayLine({ ...ask, lesson })).toBeNull();
});
