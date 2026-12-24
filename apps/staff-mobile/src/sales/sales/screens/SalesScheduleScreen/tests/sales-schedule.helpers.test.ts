import { t } from '@ab/mobile-kit';
import {
  routeDate,
  salesRead,
  salesToday,
  teacherPills,
} from '@/sales/sales/screens/SalesScheduleScreen/sales-schedule.helpers';

test('a route date opens only when it is a calendar day', () => {
  expect(routeDate('2026-10-03')).toBe('2026-10-03');
  expect(routeDate('tomorrow')).toBeUndefined();
  expect(routeDate(undefined)).toBeUndefined();
});

test('the day reads its polled day; the week and the month read the range', () => {
  expect(salesRead('day', { day: 'd', range: 'r' })).toBe('d');
  expect(salesRead('week', { day: 'd', range: 'r' })).toBe('r');
  expect(salesRead('month', { day: 'd', range: 'r' })).toBe('r');
});

test('the day is the Riyadh day; the week and the month are the viewer’s day', () => {
  const o = { now: new Date('2026-12-24T21:30:00.000Z'), tz: 'Africa/Cairo' };
  expect(salesToday('day', o)).toBe('2026-12-25');
  expect(salesToday('week', o)).toBe('2026-12-24');
  expect(salesToday('month', o)).toBe('2026-12-24');
});

test('the teacher she came for leads the pills after «all teachers»', () => {
  const list = [
    { id: 'a', name: 'Teacher A' },
    { id: 'b', name: 'Teacher B', name_en: null },
  ];
  expect(teacherPills(list, 'b').map((p) => p.value)).toEqual(['', 'b', 'a']);
  expect(teacherPills(undefined)).toEqual([{ value: '', label: t.schedule.allTeachers }]);
});
