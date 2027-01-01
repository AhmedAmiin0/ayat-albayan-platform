import { t } from '@ab/web-kit';
import { expect, it } from 'vitest';
import { ABRAR } from '@/features/teaching/booking/wizard-fixture';
import { teacherFacts, teacherLoad } from './teacher-option.helpers';

it('the count alone without a maximum; at the maximum it says so', () => {
  const load = (max: number) =>
    t.booking.teacherLoad.replace('{n}', '3').replace('{max}', String(max));
  expect(teacherLoad({ students_count: 3, max_students: null })).toBe(
    t.booking.teacherStudents.replace('{n}', '3'),
  );
  expect(teacherLoad({ students_count: 3, max_students: 4 })).toBe(load(4));
  expect(teacherLoad({ students_count: 3, max_students: 3 })).toBe(
    `${load(3)} · ${t.booking.atCapacity}`,
  );
});

it('a zone without a city name is shown as it is', () => {
  expect(teacherFacts({ ...ABRAR, tz: 'Etc/GMT+12' })).toContain('Etc/GMT+12');
  expect(teacherFacts(ABRAR)).toContain(t.teachers.genderLabel[ABRAR.gender]);
});
